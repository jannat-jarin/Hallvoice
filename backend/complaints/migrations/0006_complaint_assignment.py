from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("complaints", "0005_notification"),
    ]

    operations = [
        migrations.AddField(
            model_name="complaint",
            name="assigned_staff",
            field=models.ForeignKey(blank=True, limit_choices_to={"is_active": True, "role": "staff"}, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="assigned_complaints", to=settings.AUTH_USER_MODEL),
        ),
        migrations.AddField(
            model_name="complaint",
            name="deadline",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="complaint",
            name="priority",
            field=models.CharField(choices=[("low", "Low"), ("medium", "Medium"), ("high", "High")], default="medium", max_length=20),
        ),
        migrations.CreateModel(
            name="ComplaintAssignment",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("priority", models.CharField(max_length=20)),
                ("deadline", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("assigned_by", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="made_complaint_assignments", to=settings.AUTH_USER_MODEL)),
                ("assigned_staff", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="complaint_assignment_history", to=settings.AUTH_USER_MODEL)),
                ("complaint", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="assignments", to="complaints.complaint")),
                ("previous_staff", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="previous_complaint_assignments", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at", "-id"]},
        ),
        migrations.AlterField(
            model_name="notification",
            name="event_type",
            field=models.CharField(choices=[("complaint_submitted", "Complaint submitted"), ("status_changed", "Status changed"), ("awaiting_confirmation", "Awaiting confirmation"), ("student_confirmed", "Student confirmed"), ("reopened", "Complaint reopened"), ("assignment", "Complaint assigned")], max_length=30),
        ),
    ]
