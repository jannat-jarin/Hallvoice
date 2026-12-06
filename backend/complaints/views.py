import json


from django.db import transaction
from django.db.models import Count
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_POST

from .forms import ComplaintForm
from .models import Complaint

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


@require_POST
@csrf_protect
def create_complaint(request):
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

    if "is_shared" in data and not isinstance(data["is_shared"], bool):
        return JsonResponse(
            {"message": "Invalid sharing permission."},
            status=400,
        )

    form = ComplaintForm(data)

    if not form.is_valid():
        errors = {
            field: [error["message"] for error in messages]
            for field, messages in form.errors.get_json_data().items()
        }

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