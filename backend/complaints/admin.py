from django.contrib import admin
from .models import Complaint


@admin.register(Complaint)
class ComplaintAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "title",
        "student",
        "status",
        "created_at",
    )
    list_filter = ("status", "category")
    search_fields = ("title", "description", "student__username")
    readonly_fields = ("created_at", "updated_at")