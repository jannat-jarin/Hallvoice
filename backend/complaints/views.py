import json


from django.db import transaction
from django.db.models import Count
from django.http import FileResponse, JsonResponse
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_POST
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from accounts.models import User
from .models import ComplaintAssignment, ComplaintEvidence, ComplaintReview, Notification
from .forms import ComplaintForm
from .models import Complaint

MAX_EVIDENCE_IMAGES = 3
MAX_EVIDENCE_SIZE = 5 * 1024 * 1024
ALLOWED_EVIDENCE_TYPES = {"image/jpeg", "image/png"}


def evidence_data(complaint):
    return [
        {
            "id": evidence.id,
            "image_url": (
                f"/api/complaints/{complaint.id}/"
                f"evidence/{evidence.id}/"
            ),
        }
        for evidence in complaint.evidence.all()
    ]


def can_view_evidence(complaint, user):
    if not user.is_authenticated:
        return False

    if complaint.is_shared:
        return True

    return (
        complaint.student_id == user.id
        or user.role in ["staff", "authority"]
    )


def validate_evidence(files):
    errors = []

    if len(files) > MAX_EVIDENCE_IMAGES:
        errors.append("You can attach up to 3 images.")

    for image in files:
        if image.content_type not in ALLOWED_EVIDENCE_TYPES:
            errors.append("Attach JPG or PNG images only.")
            continue

        if image.size > MAX_EVIDENCE_SIZE:
            errors.append("Each image must be 5 MB or smaller.")
            continue

        try:
            from PIL import Image

            picture = Image.open(image)
            picture.verify()
            if picture.format not in ["JPEG", "PNG"]:
                errors.append("Attach JPG or PNG images only.")
            image.seek(0)
        except Exception:
            errors.append("One of the selected files is not a valid image.")

    return errors

def complaint_data(complaint):
    return {
        "id": complaint.id,
        "title": complaint.title,
        "description": complaint.description,
        "category": complaint.category,
        "location": complaint.location,
        "status": complaint.status,
        "created_at": complaint.created_at,
        "is_shared": complaint.is_shared,
        "is_urgent": complaint.is_urgent,
        "priority": complaint.priority,
        "deadline": complaint.deadline,
        "assigned_staff": (
            {
                "id": complaint.assigned_staff_id,
                "username": complaint.assigned_staff.username,
                "full_name": complaint.assigned_staff.full_name,
            }
            if complaint.assigned_staff_id else None
        ),
    }


def notification_data(notification):
    return {
        "id": notification.id,
        "event_type": notification.event_type,
        "is_read": notification.is_read,
        "created_at": notification.created_at,
        "complaint": {
            "id": notification.complaint_id,
            "title": notification.complaint.title,
        },
    }


def student_error(request):
    if not request.user.is_authenticated:
        return JsonResponse(
            {"message": "Please log in first."},
            status=401,
        )

    if request.user.role != "student":
        return JsonResponse(
            {"message": "This action is only available to students."},
            status=403,
        )

    return None


def authority_error(request):
    if not request.user.is_authenticated:
        return JsonResponse({"message": "Please log in first."}, status=401)
    if request.user.role != User.Role.AUTHORITY:
        return JsonResponse(
            {"message": "Only Hall Authority can manage assignments."}, status=403,
        )
    return None


@require_GET
def my_complaints(request):
    if not request.user.is_authenticated:
        return JsonResponse(
            {"message": "Please log in first."},
            status=401,
        )

    complaints = (
        Complaint.objects
        .filter(student=request.user)
        .order_by("-created_at", "-id")
        
    )

    return JsonResponse({
        "complaints": [
            complaint_data(complaint)
            for complaint in complaints
        ]
    })


@require_GET
def authority_complaints(request):
    error = authority_error(request)
    if error is not None:
        return error

    search = request.GET.get("search", "").strip()
    category = request.GET.get("category", "").strip()
    status = request.GET.get("status", "").strip()
    urgency = request.GET.get("urgency", "").strip()
    complaints = Complaint.objects.select_related("student", "assigned_staff").order_by("-created_at", "-id")

    if search:
        from django.db.models import Q
        search_id = search.upper().removeprefix("HV-")
        search_filter = Q(title__icontains=search)
        if search_id.isdigit():
            search_filter |= Q(id=int(search_id))
        complaints = complaints.filter(search_filter)
    if category:
        complaints = complaints.filter(category=category)
    if status:
        complaints = complaints.filter(status=status)
    if urgency == "urgent":
        complaints = complaints.filter(is_urgent=True)
    elif urgency == "normal":
        complaints = complaints.filter(is_urgent=False)

    urgent_queue = Complaint.objects.select_related("student", "assigned_staff").filter(
        is_urgent=True,
        status__in=[Complaint.Status.PENDING, Complaint.Status.IN_PROGRESS],
    ).order_by("created_at", "id")

    return JsonResponse({
        "counts": {
            "total": Complaint.objects.count(),
            "pending": Complaint.objects.filter(status=Complaint.Status.PENDING).count(),
            "in_progress": Complaint.objects.filter(status=Complaint.Status.IN_PROGRESS).count(),
            "awaiting_confirmation": Complaint.objects.filter(status=Complaint.Status.AWAITING_CONFIRMATION).count(),
            "urgent_active": urgent_queue.count(),
        },
        "categories": list(Complaint.objects.order_by().values_list("category", flat=True).distinct()),
        "urgent_queue": [
            {**complaint_data(complaint), "student": {"username": complaint.student.username, "full_name": complaint.student.full_name}}
            for complaint in urgent_queue
        ],
        "complaints": [
            {
                **complaint_data(complaint),
                "student": {
                    "username": complaint.student.username,
                    "full_name": complaint.student.full_name,
                    "block": complaint.student.block,
                    "room_number": complaint.student.room_number,
                },
            }
            for complaint in complaints
        ],
    })


@require_GET
def active_staff(request):
    error = authority_error(request)
    if error is not None:
        return error
    staff = User.objects.filter(role=User.Role.STAFF, is_active=True).order_by("full_name", "username")
    return JsonResponse({"staff": [
        {"id": member.id, "username": member.username, "full_name": member.full_name}
        for member in staff
    ]})


def authority_complaint_details(complaint):
    return {
        **complaint_data(complaint),
        "student": {
            "username": complaint.student.username,
            "full_name": complaint.student.full_name,
            "block": complaint.student.block,
            "room_number": complaint.student.room_number,
        },
        "evidence": evidence_data(complaint),
        "urgency_reason": complaint.urgency_reason if complaint.is_urgent else "",
        "assignments": [
            {
                "id": assignment.id,
                "assigned_by": assignment.assigned_by.full_name or assignment.assigned_by.username,
                "previous_staff": (assignment.previous_staff.full_name or assignment.previous_staff.username) if assignment.previous_staff else None,
                "assigned_staff": assignment.assigned_staff.full_name or assignment.assigned_staff.username,
                "priority": assignment.priority,
                "deadline": assignment.deadline,
                "created_at": assignment.created_at,
            }
            for assignment in complaint.assignments.select_related("assigned_by", "previous_staff", "assigned_staff")
        ],
    }


@require_GET
def authority_complaint_details_view(request, complaint_id):
    error = authority_error(request)
    if error is not None:
        return error
    complaint = Complaint.objects.select_related("student", "assigned_staff").filter(id=complaint_id).first()
    if complaint is None:
        return JsonResponse({"message": "Complaint not found."}, status=404)
    return JsonResponse({"complaint": authority_complaint_details(complaint)})


@require_POST
@csrf_protect
def assign_complaint(request, complaint_id):
    error = authority_error(request)
    if error is not None:
        return error
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"message": "Invalid JSON data."}, status=400)
    if not isinstance(data, dict):
        return JsonResponse({"message": "Expected a JSON object."}, status=400)

    staff_id = data.get("staff_id")
    priority = data.get("priority", "medium")
    deadline_value = data.get("deadline")
    if not isinstance(staff_id, int) or priority not in {"low", "medium", "high"}:
        return JsonResponse({"message": "Choose an active staff member and valid priority."}, status=400)
    deadline = None
    if deadline_value:
        if not isinstance(deadline_value, str):
            return JsonResponse({"message": "Enter a valid deadline."}, status=400)
        deadline = parse_datetime(deadline_value)
        if deadline is None:
            return JsonResponse({"message": "Enter a valid deadline."}, status=400)
        if timezone.is_naive(deadline):
            deadline = timezone.make_aware(deadline)

    with transaction.atomic():
        complaint = Complaint.objects.select_for_update().select_related("assigned_staff", "student").filter(id=complaint_id).first()
        if complaint is None:
            return JsonResponse({"message": "Complaint not found."}, status=404)
        if complaint.status in {Complaint.Status.CLOSED, Complaint.Status.AWAITING_CONFIRMATION}:
            return JsonResponse({"message": "Closed or awaiting-confirmation complaints cannot be assigned."}, status=409)
        staff = User.objects.filter(id=staff_id, role=User.Role.STAFF, is_active=True).first()
        if staff is None:
            return JsonResponse({"message": "Choose an active Staff account."}, status=400)
        unchanged = complaint.assigned_staff_id == staff.id and complaint.priority == priority and complaint.deadline == deadline
        if unchanged:
            return JsonResponse({"message": "This assignment is already up to date.", "complaint": authority_complaint_details(complaint)})
        previous_staff = complaint.assigned_staff
        complaint.assigned_staff = staff
        complaint.priority = priority
        complaint.deadline = deadline
        if complaint.status == Complaint.Status.PENDING:
            complaint.status = Complaint.Status.IN_PROGRESS
        complaint.save(update_fields=["assigned_staff", "priority", "deadline", "status", "updated_at"])
        ComplaintAssignment.objects.create(
            complaint=complaint,
            assigned_by=request.user,
            previous_staff=previous_staff,
            assigned_staff=staff,
            priority=priority,
            deadline=deadline,
        )
        Notification.objects.create(
            recipient=staff,
            complaint=complaint,
            event_type=Notification.EventType.ASSIGNMENT,
        )
    return JsonResponse({"message": "Complaint assigned successfully.", "complaint": authority_complaint_details(complaint)})


@require_POST
@csrf_protect
def authority_workflow(request, complaint_id):
    error = authority_error(request)
    if error is not None:
        return error
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"message": "Invalid JSON data."}, status=400)
    if not isinstance(data, dict) or data.get("action") not in {"start", "send_for_review"}:
        return JsonResponse({"message": "Choose a valid workflow action."}, status=400)

    with transaction.atomic():
        complaint = Complaint.objects.select_for_update().select_related("student", "assigned_staff").filter(id=complaint_id).first()
        if complaint is None:
            return JsonResponse({"message": "Complaint not found."}, status=404)
        if data["action"] == "start":
            if complaint.status != Complaint.Status.PENDING:
                return JsonResponse({"message": "Only Pending complaints can be started."}, status=409)
            complaint.status = Complaint.Status.IN_PROGRESS
            complaint.save(update_fields=["status", "updated_at"])
            message = "Work started. The student has been notified."
        else:
            note = data.get("resolution_note", "")
            if not isinstance(note, str) or not note.strip():
                return JsonResponse({"message": "A resolution note is required before student review."}, status=400)
            if len(note.strip()) > 3000:
                return JsonResponse({"message": "Keep the resolution note within 3000 characters."}, status=400)
            if complaint.status != Complaint.Status.IN_PROGRESS:
                return JsonResponse({"message": "Only In Progress complaints can be sent for student review."}, status=409)
            complaint.status = Complaint.Status.AWAITING_CONFIRMATION
            complaint.resolution_note = note.strip()
            complaint.resolved_at = timezone.now()
            complaint.save(update_fields=["status", "resolution_note", "resolved_at", "updated_at"])
            message = "Sent to the student for confirmation."
    return JsonResponse({"message": message, "complaint": authority_complaint_details(complaint)})


@require_GET
def my_notifications(request):
    if not request.user.is_authenticated:
        return JsonResponse({"message": "Please log in first."}, status=401)

    notifications = (
        Notification.objects
        .filter(recipient=request.user)
        .select_related("complaint")
        .order_by("-created_at", "-id")[:20]
    )

    return JsonResponse({
        "notifications": [notification_data(notification) for notification in notifications],
        "unread_count": Notification.objects.filter(
            recipient=request.user,
            is_read=False,
        ).count(),
    })


@require_POST
@csrf_protect
def mark_notification_read(request, notification_id):
    if not request.user.is_authenticated:
        return JsonResponse({"message": "Please log in first."}, status=401)

    notification = Notification.objects.filter(
        id=notification_id,
        recipient=request.user,
    ).first()

    if notification is None:
        return JsonResponse({"message": "Notification not found."}, status=404)

    if not notification.is_read:
        notification.is_read = True
        notification.save(update_fields=["is_read"])

    return JsonResponse({"notification": notification_data(notification)})


@require_POST
@csrf_protect
def mark_all_notifications_read(request):
    if not request.user.is_authenticated:
        return JsonResponse({"message": "Please log in first."}, status=401)

    Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
    return JsonResponse({"message": "Notifications marked as read."})


@require_POST
@csrf_protect
def create_complaint(request):
    error = student_error(request)
    if error is not None:
        return error

    if request.content_type and request.content_type.startswith("multipart/form-data"):
        data = request.POST.copy()
    else:
        try:
            data = json.loads(request.body)
        except (json.JSONDecodeError, UnicodeDecodeError):
            return JsonResponse(
                {"message": "Invalid JSON data."},
                status=400,
            )

    if not isinstance(data, dict):
        return JsonResponse(
            {"message": "Expected a JSON object."},
            status=400,
        )

    if (
        "is_shared" in data
        and not isinstance(data["is_shared"], bool)
        and data["is_shared"] not in ["true", "false"]
    ):
        return JsonResponse(
            {"message": "Invalid sharing permission."},
            status=400,
        )

    files = request.FILES.getlist("evidence")
    evidence_errors = validate_evidence(files)

    form = ComplaintForm(data)

    if not form.is_valid() or evidence_errors:
        errors = {
            field: [error["message"] for error in messages]
            for field, messages in form.errors.get_json_data().items()
        }
        if evidence_errors:
            errors["evidence"] = evidence_errors

        return JsonResponse(
            {
                "message": "Please correct the form.",
                "errors": errors,
            },
            status=400,
        )

    complaint = form.save(commit=False)
    complaint.student = request.user
    complaint.status = Complaint.Status.PENDING
    complaint.save()

    for image in files:
        ComplaintEvidence.objects.create(
            complaint=complaint,
            image=image,
        )

    return JsonResponse(
        {
            "message": "Complaint submitted successfully.",
            "complaint": complaint_data(complaint),
        },
        status=201,
    )
@require_GET
def hall_issues(request):
    error = student_error(request)
    if error is not None:
        return error

    complaints = (
        Complaint.objects
        .filter(is_shared=True)
        .exclude(status=Complaint.Status.CLOSED)
        .annotate(
            affected_total=Count("affected_students", distinct=True)
        )
        .order_by("-created_at", "-id")
    )

    affected_ids = set(
        request.user.affected_complaints.values_list("id", flat=True)
    )

    issues = []

    for complaint in complaints:
        item = complaint_data(complaint)
        is_owner = complaint.student_id == request.user.id

        item["affected_count"] = complaint.affected_total + 1
        item["is_owner"] = is_owner
        item["has_joined"] = (
            is_owner or complaint.id in affected_ids
        )

        issues.append(item)

    return JsonResponse({"issues": issues})


@require_POST
@csrf_protect
def join_hall_issue(request, complaint_id):
    error = student_error(request)
    if error is not None:
        return error

    with transaction.atomic():
        complaint = (
            Complaint.objects
            .select_for_update()
            .filter(id=complaint_id, is_shared=True)
            .exclude(status=Complaint.Status.CLOSED)
            .first()
        )

        if complaint is None:
            return JsonResponse(
                {"message": "This shared issue is no longer available."},
                status=404,
            )

        if complaint.student_id != request.user.id:
            complaint.affected_students.add(request.user)

        affected_count = complaint.affected_students.count() + 1

    return JsonResponse({
        "message": "You are included among the affected students.",
        "affected_count": affected_count,
        "has_joined": True,
    })

def student_complaint_details(complaint, user):
    item = complaint_data(complaint)
    is_owner = complaint.student_id == user.id

    item["is_owner"] = is_owner
    item["can_review"] = (
        is_owner
        and user.role == "student"
        and complaint.status == Complaint.Status.AWAITING_CONFIRMATION
    )
    item["evidence"] = evidence_data(complaint)

    # Shared issue দেখার অনুমতি মানে private review history দেখার অনুমতি নয়।
    if not is_owner:
        return item

    item["resolution_note"] = complaint.resolution_note
    item["urgency_reason"] = complaint.urgency_reason if complaint.is_urgent else ""
    item["resolved_at"] = complaint.resolved_at
    item["confirmed_at"] = complaint.confirmed_at
    item["reviews"] = [
        {
            "id": review.id,
            "action": review.action,
            "reason": review.reason,
            "resolution_note": review.resolution_snapshot,
            "created_at": review.created_at,
        }
        for review in complaint.reviews.all()
    ]

    return item


@require_GET
def complaint_details(request, complaint_id):
    error = student_error(request)
    if error is not None:
        return error

    complaint = Complaint.objects.filter(id=complaint_id).first()

    if complaint is None:
        return JsonResponse(
            {"message": "Complaint not found."},
            status=404,
        )

    is_owner = complaint.student_id == request.user.id

    if not is_owner and (
        not complaint.is_shared
        or complaint.status == Complaint.Status.CLOSED
    ):
        return JsonResponse(
            {"message": "Complaint not found."},
            status=404,
        )

    return JsonResponse({
        "complaint": student_complaint_details(
            complaint,
            request.user,
        )
    })


@require_GET
def complaint_evidence(request, complaint_id, evidence_id):
    evidence = (
        ComplaintEvidence.objects
        .select_related("complaint")
        .filter(id=evidence_id, complaint_id=complaint_id)
        .first()
    )

    if evidence is None or not can_view_evidence(
        evidence.complaint,
        request.user,
    ):
        return JsonResponse({"message": "Evidence not found."}, status=404)

    evidence.image.open("rb")
    return FileResponse(evidence.image)


@require_POST
@csrf_protect
def review_complaint(request, complaint_id):
    error = student_error(request)
    if error is not None:
        return error

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"message": "Invalid JSON data."},
            status=400,
        )

    if not isinstance(data, dict):
        return JsonResponse(
            {"message": "Expected a JSON object."},
            status=400,
        )

    action = data.get("action")
    reason = data.get("reason", "")

    if action not in ["confirm", "reopen"]:
        return JsonResponse(
            {"message": "Choose confirm or reopen."},
            status=400,
        )

    if not isinstance(reason, str):
        return JsonResponse(
            {"message": "Please enter a valid reason."},
            status=400,
        )

    reason = reason.strip()

    if action == "reopen" and not reason:
        return JsonResponse(
            {"message": "Please explain why the problem is not fixed."},
            status=400,
        )

    if len(reason) > 3000:
        return JsonResponse(
            {"message": "Keep your reason within 3000 characters."},
            status=400,
        )

    with transaction.atomic():
        complaint = (
            Complaint.objects
            .select_for_update()
            .filter(
                id=complaint_id,
                student=request.user,
            )
            .first()
        )

        if complaint is None:
            return JsonResponse(
                {"message": "Complaint not found."},
                status=404,
            )

        if complaint.status != Complaint.Status.AWAITING_CONFIRMATION:
            return JsonResponse(
                {
                    "message": (
                        "This complaint is no longer awaiting confirmation. "
                        "Reload the details to see its current status."
                    )
                },
                status=409,
            )

        if not complaint.resolution_note.strip():
            return JsonResponse(
                {"message": "A maintenance completion note is required before review."},
                status=409,
            )

        ComplaintReview.objects.create(
            complaint=complaint,
            actor=request.user,
            action=(
                ComplaintReview.Action.CONFIRMED
                if action == "confirm"
                else ComplaintReview.Action.REOPENED
            ),
            reason=reason if action == "reopen" else "",
            resolution_snapshot=complaint.resolution_note,
        )

        if action == "confirm":
            complaint.status = Complaint.Status.CLOSED
            complaint.confirmed_at = timezone.now()
            message = "Resolution confirmed. Your complaint is now closed."
        else:
            complaint.status = Complaint.Status.PENDING
            complaint.confirmed_at = None
            message = "Complaint reopened and returned for hall authority review."

        complaint.save(
            update_fields=[
                "status",
                "confirmed_at",
                "updated_at",
            ]
        )

        result = student_complaint_details(
            complaint,
            request.user,
        )

    return JsonResponse({
        "message": message,
        "complaint": result,
    })
