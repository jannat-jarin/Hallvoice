from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("complaints", "0006_complaint_assignment")]

    operations = [
        migrations.AddField(model_name="complaint", name="is_urgent", field=models.BooleanField(default=False)),
        migrations.AddField(model_name="complaint", name="urgency_reason", field=models.TextField(blank=True)),
        migrations.AlterField(model_name="notification", name="event_type", field=models.CharField(choices=[("complaint_submitted", "Complaint submitted"), ("status_changed", "Status changed"), ("awaiting_confirmation", "Awaiting confirmation"), ("student_confirmed", "Student confirmed"), ("reopened", "Complaint reopened"), ("assignment", "Complaint assigned"), ("urgent_complaint", "Urgent complaint submitted")], max_length=30)),
    ]
