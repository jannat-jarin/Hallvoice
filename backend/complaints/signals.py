from django.db import transaction
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.contrib.auth import get_user_model

from .models import Complaint, ComplaintReview, Notification


@receiver(pre_save, sender=Complaint)
def remember_previous_status(sender, instance, **kwargs):
    if not instance.pk:
        instance._previous_status = None
        return

    instance._previous_status = (
        sender.objects.filter(pk=instance.pk)
        .values_list("status", flat=True)
        .first()
    )


def status_event_type(complaint, previous_status):
    if complaint.status == Complaint.Status.AWAITING_CONFIRMATION:
        return Notification.EventType.AWAITING_CONFIRMATION

    latest_review = complaint.reviews.order_by("-created_at", "-id").first()
    if (
        previous_status == Complaint.Status.AWAITING_CONFIRMATION
        and complaint.status == Complaint.Status.CLOSED
        and latest_review
        and latest_review.action == ComplaintReview.Action.CONFIRMED
    ):
        return Notification.EventType.STUDENT_CONFIRMED

    if (
        previous_status == Complaint.Status.AWAITING_CONFIRMATION
        and complaint.status == Complaint.Status.PENDING
        and latest_review
        and latest_review.action == ComplaintReview.Action.REOPENED
    ):
        return Notification.EventType.REOPENED

    return Notification.EventType.STATUS_CHANGED


@receiver(post_save, sender=Complaint)
def create_complaint_notification(sender, instance, created, **kwargs):
    previous_status = getattr(instance, "_previous_status", None)

    if created:
        event_type = Notification.EventType.COMPLAINT_SUBMITTED
    elif previous_status != instance.status:
        event_type = status_event_type(instance, previous_status)
    else:
        return

    recipient_id = instance.student_id
    complaint_id = instance.id

    transaction.on_commit(
        lambda: Notification.objects.create(
            recipient_id=recipient_id,
            complaint_id=complaint_id,
            event_type=event_type,
        )
    )

    if created and instance.is_urgent:
        authority_ids = list(
            get_user_model().objects.filter(
                role="authority",
                is_active=True,
            ).values_list("id", flat=True)
        )
        transaction.on_commit(
            lambda: Notification.objects.bulk_create([
                Notification(
                    recipient_id=authority_id,
                    complaint_id=complaint_id,
                    event_type=Notification.EventType.URGENT_COMPLAINT,
                )
                for authority_id in authority_ids
            ])
        )
