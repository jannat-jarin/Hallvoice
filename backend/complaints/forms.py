from django import forms

from .models import Complaint


class ComplaintForm(forms.ModelForm):
    class Meta:
        model = Complaint
        fields = [
            "title",
            "description",
            "category",
            "location",
            "is_shared",
            "is_urgent",
            "urgency_reason",
        ]

    def clean(self):
        cleaned_data = super().clean()
        if cleaned_data.get("is_urgent") and not cleaned_data.get("urgency_reason", "").strip():
            self.add_error("urgency_reason", "Please explain why this complaint is urgent.")
        return cleaned_data
