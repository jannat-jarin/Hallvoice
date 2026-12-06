from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        STUDENT = "student", "Student"
        AUTHORITY = "authority", "Hall Authority"
        STAFF = "staff", "Staff"

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.STUDENT,
    )

    full_name = models.CharField(max_length=150, blank=True)
    block = models.CharField(max_length=50, blank=True)
    room_number = models.CharField(max_length=30, blank=True)