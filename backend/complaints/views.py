from django.http import JsonResponse
from django.views.decorators.http import require_GET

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