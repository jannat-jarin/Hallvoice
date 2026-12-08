import json

from django.contrib.auth import get_user_model
from django.test import TestCase

from .models import Complaint, Notification


class UrgencyWorkflowTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.student = User.objects.create_user(username="student-u", password="test-password", role="student")
        self.authority = User.objects.create_user(username="authority-u", password="test-password", role="authority")
        self.complaint = Complaint.objects.create(student=self.student, title="Water leak", description="Leak", category="Plumbing", location="Block A", is_urgent=True, urgency_reason="Water is entering the corridor.")

    def test_urgent_complaint_notifies_active_authority_once(self):
        self.assertEqual(Notification.objects.filter(recipient=self.authority, event_type=Notification.EventType.URGENT_COMPLAINT, complaint=self.complaint).count(), 1)

    def test_authority_workflow_without_assignment(self):
        self.client.force_login(self.authority)
        start = self.client.post(f"/api/authority/complaints/{self.complaint.id}/workflow/", data=json.dumps({"action": "start"}), content_type="application/json")
        self.assertEqual(start.status_code, 200)
        self.complaint.refresh_from_db()
        self.assertEqual(self.complaint.status, Complaint.Status.IN_PROGRESS)
        review = self.client.post(f"/api/authority/complaints/{self.complaint.id}/workflow/", data=json.dumps({"action": "send_for_review", "resolution_note": "Leak sealed."}), content_type="application/json")
        self.assertEqual(review.status_code, 200)
        self.complaint.refresh_from_db()
        self.assertEqual(self.complaint.status, Complaint.Status.AWAITING_CONFIRMATION)

    def test_student_cannot_run_authority_workflow(self):
        self.client.force_login(self.student)
        response = self.client.post(f"/api/authority/complaints/{self.complaint.id}/workflow/", data=json.dumps({"action": "start"}), content_type="application/json")
        self.assertEqual(response.status_code, 403)
