import json

from django.contrib.auth import get_user_model
from django.test import TestCase

from .models import Complaint, ComplaintAssignment, Notification


class AuthorityAssignmentTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.authority = User.objects.create_user(username="authority", password="test-password", role="authority")
        self.student = User.objects.create_user(username="student", password="test-password", role="student")
        self.staff = User.objects.create_user(username="staff", password="test-password", role="staff")
        self.complaint = Complaint.objects.create(
            student=self.student, title="Broken light", description="Broken", category="Electrical", location="Block A"
        )

    def post_assignment(self, user, payload):
        self.client.force_login(user)
        return self.client.post(
            f"/api/authority/complaints/{self.complaint.id}/assign/",
            data=json.dumps(payload), content_type="application/json",
        )

    def test_only_authority_can_assign(self):
        response = self.post_assignment(self.student, {"staff_id": self.staff.id, "priority": "high"})
        self.assertEqual(response.status_code, 403)

    def test_assignment_moves_pending_to_in_progress_and_notifies_staff_once(self):
        response = self.post_assignment(self.authority, {"staff_id": self.staff.id, "priority": "high"})
        self.assertEqual(response.status_code, 200)
        self.complaint.refresh_from_db()
        self.assertEqual(self.complaint.status, Complaint.Status.IN_PROGRESS)
        self.assertEqual(self.complaint.assigned_staff, self.staff)
        self.assertEqual(ComplaintAssignment.objects.count(), 1)
        self.assertEqual(Notification.objects.filter(recipient=self.staff, event_type=Notification.EventType.ASSIGNMENT).count(), 1)
        response = self.post_assignment(self.authority, {"staff_id": self.staff.id, "priority": "high"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(ComplaintAssignment.objects.count(), 1)
        self.assertEqual(Notification.objects.filter(recipient=self.staff, event_type=Notification.EventType.ASSIGNMENT).count(), 1)

    def test_closed_and_awaiting_confirmation_cannot_be_assigned(self):
        for status in [Complaint.Status.CLOSED, Complaint.Status.AWAITING_CONFIRMATION]:
            self.complaint.status = status
            self.complaint.save()
            response = self.post_assignment(self.authority, {"staff_id": self.staff.id, "priority": "medium"})
            self.assertEqual(response.status_code, 409)
