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

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title