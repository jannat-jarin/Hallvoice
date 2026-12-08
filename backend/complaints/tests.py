from django.contrib.auth import get_user_model
from django.db import transaction
from django.test import Client, TestCase

from .models import Complaint, ComplaintReview, Notification


class NotificationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="student1",
            password="test-password",
            role="student",
        )
        self.other_user = get_user_model().objects.create_user(
            username="student2",
            password="test-password",
            role="student",
        )

    def create_complaint(self):
        with self.captureOnCommitCallbacks(execute=True):
            complaint = Complaint.objects.create(
                student=self.user,
                title="Broken light",
                description="The light is not working.",
                category="Electrical",
                location="Block A",
            )
        return complaint

    def test_submission_creates_one_notification_after_commit(self):
        complaint = self.create_complaint()

        notification = Notification.objects.get(complaint=complaint)
        self.assertEqual(notification.recipient, self.user)
        self.assertEqual(
            notification.event_type,
            Notification.EventType.COMPLAINT_SUBMITTED,
        )

    def test_unchanged_status_save_creates_no_notification(self):
        complaint = self.create_complaint()
        Notification.objects.all().delete()

        with self.captureOnCommitCallbacks(execute=True):
            complaint.title = "Broken study room light"
            complaint.save(update_fields=["title", "updated_at"])

        self.assertFalse(Notification.objects.exists())

    def test_admin_like_status_change_creates_status_notification_once(self):
        complaint = self.create_complaint()
        Notification.objects.all().delete()

        with self.captureOnCommitCallbacks(execute=True):
            complaint.status = Complaint.Status.IN_PROGRESS
            complaint.save(update_fields=["status", "updated_at"])

        self.assertEqual(Notification.objects.count(), 1)
        self.assertEqual(
            Notification.objects.get().event_type,
            Notification.EventType.STATUS_CHANGED,
        )

    def test_awaiting_confirmation_and_review_events_are_distinct(self):
        complaint = self.create_complaint()
        Notification.objects.all().delete()

        with self.captureOnCommitCallbacks(execute=True):
            complaint.status = Complaint.Status.AWAITING_CONFIRMATION
            complaint.save(update_fields=["status", "updated_at"])

        self.assertEqual(
            Notification.objects.get().event_type,
            Notification.EventType.AWAITING_CONFIRMATION,
        )

        Notification.objects.all().delete()
        ComplaintReview.objects.create(
            complaint=complaint,
            actor=self.user,
            action=ComplaintReview.Action.CONFIRMED,
        )
        with self.captureOnCommitCallbacks(execute=True):
            complaint.status = Complaint.Status.CLOSED
            complaint.save(update_fields=["status", "updated_at"])

        self.assertEqual(
            Notification.objects.get().event_type,
            Notification.EventType.STUDENT_CONFIRMED,
        )

        Notification.objects.all().delete()
        with self.captureOnCommitCallbacks(execute=True):
            complaint.status = Complaint.Status.AWAITING_CONFIRMATION
            complaint.save(update_fields=["status", "updated_at"])
        Notification.objects.all().delete()
        ComplaintReview.objects.create(
            complaint=complaint,
            actor=self.user,
            action=ComplaintReview.Action.REOPENED,
            reason="The light is still broken.",
        )
        with self.captureOnCommitCallbacks(execute=True):
            complaint.status = Complaint.Status.PENDING
            complaint.save(update_fields=["status", "updated_at"])

        self.assertEqual(
            Notification.objects.get().event_type,
            Notification.EventType.REOPENED,
        )

    def test_rollback_does_not_create_notification(self):
        with self.assertRaises(RuntimeError):
            with transaction.atomic():
                Complaint.objects.create(
                    student=self.user,
                    title="Rolled back",
                    description="This transaction rolls back.",
                    category="Other",
                    location="Block B",
                )
                raise RuntimeError("rollback")

        self.assertFalse(Notification.objects.exists())

    def test_notifications_api_only_returns_recipient_records(self):
        complaint = self.create_complaint()
        notification = Notification.objects.get(complaint=complaint)
        self.client.force_login(self.other_user)

        response = self.client.get("/api/notifications/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["notifications"], [])

        self.client.force_login(self.user)
        response = self.client.post(f"/api/notifications/{notification.id}/read/")
        self.assertEqual(response.status_code, 200)
        notification.refresh_from_db()
        self.assertTrue(notification.is_read)

    def test_mark_read_api_requires_csrf(self):
        complaint = self.create_complaint()
        notification = Notification.objects.get(complaint=complaint)
        csrf_client = Client(enforce_csrf_checks=True)
        csrf_client.force_login(self.user)

        response = csrf_client.post(
            f"/api/notifications/{notification.id}/read/"
        )
        self.assertEqual(response.status_code, 403)
