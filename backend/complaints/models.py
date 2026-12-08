from django.conf import settings
from django.db import models


class Complaint(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        IN_PROGRESS = "in_progress", "In Progress"
        AWAITING_CONFIRMATION = "awaiting_confirmation", "Awaiting Confirmation"
        CLOSED = "closed", "Closed"

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="complaints",
    )

    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=50)
    location = models.CharField(max_length=200)

    is_shared = models.BooleanField(default=False)

    affected_students = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name="affected_complaints",
    )

    status = models.CharField(
        max_length=30,
        choices=Status.choices,
        default=Status.PENDING,
    )

    
    resolution_note = models.TextField(blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)

    assigned_staff = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_complaints",
        limit_choices_to={"role": "staff", "is_active": True},
    )
    priority = models.CharField(
        max_length=20,
        choices=[("low", "Low"), ("medium", "Medium"), ("high", "High")],
        default="medium",
    )
    deadline = models.DateTimeField(null=True, blank=True)
    is_urgent = models.BooleanField(default=False)
    urgency_reason = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title


class ComplaintEvidence(models.Model):
    complaint = models.ForeignKey(
        Complaint,
        on_delete=models.CASCADE,
        related_name="evidence",
    )
    image = models.ImageField(upload_to="complaint_evidence/%Y/%m/%d")
    created_at = models.DateTimeField(auto_now_add=True)


class ComplaintReview(models.Model):
    class Action(models.TextChoices):
        CONFIRMED = "confirmed", "Resolution confirmed"
        REOPENED = "reopened", "Complaint reopened"

    complaint = models.ForeignKey(
        Complaint,
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
    )
    action = models.CharField(max_length=20, choices=Action.choices)
    reason = models.TextField(blank=True)
    resolution_snapshot = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]


class ComplaintAssignment(models.Model):
    complaint = models.ForeignKey(
        Complaint,
        on_delete=models.CASCADE,
        related_name="assignments",
    )
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="made_complaint_assignments",
    )
    previous_staff = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="previous_complaint_assignments",
    )
    assigned_staff = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="complaint_assignment_history",
    )
    priority = models.CharField(max_length=20)
    deadline = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]


class Notification(models.Model):
    class EventType(models.TextChoices):
        COMPLAINT_SUBMITTED = "complaint_submitted", "Complaint submitted"
        STATUS_CHANGED = "status_changed", "Status changed"
        AWAITING_CONFIRMATION = "awaiting_confirmation", "Awaiting confirmation"
        STUDENT_CONFIRMED = "student_confirmed", "Student confirmed"
        REOPENED = "reopened", "Complaint reopened"
        ASSIGNMENT = "assignment", "Complaint assigned"
        URGENT_COMPLAINT = "urgent_complaint", "Urgent complaint submitted"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    complaint = models.ForeignKey(
        Complaint,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    event_type = models.CharField(max_length=30, choices=EventType.choices)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
