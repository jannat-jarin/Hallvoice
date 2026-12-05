import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_POST

from .forms import ComplaintForm
from .models import Complaint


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
        .values(
            "id",
            "title",
            "description",
            "category",
            "location",
            "status",
            "created_at",
        )
    )

    return JsonResponse({
        "complaints": list(complaints)
    })


@require_POST
@csrf_protect
def create_complaint(request):
    if not request.user.is_authenticated:
        return JsonResponse(
            {"message": "Please log in first."},
            status=401,
        )

    if request.user.role != "student":
        return JsonResponse(
            {"message": "Only students can submit complaints."},
            status=403,
        )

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
            "complaint": {
                "id": complaint.id,
                "title": complaint.title,
                "description": complaint.description,
                "category": complaint.category,
                "location": complaint.location,
                "status": complaint.status,
                "created_at": complaint.created_at,
            },
        },
        status=201,
    )