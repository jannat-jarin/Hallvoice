"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from accounts.views import (
    api_status,
    login_view,
    csrf_token_view,
    session_view,
    logout_view,
    register_view,
    profile_view,
    change_password_view,
)
from django.contrib import admin
from django.urls import path
from complaints.views import (
    my_complaints,
    create_complaint,
    hall_issues,
    join_hall_issue,
    complaint_details,
    complaint_evidence,
    review_complaint,
    my_notifications,
    mark_notification_read,
    mark_all_notifications_read,
    authority_complaints,
    authority_complaint_details_view,
    active_staff,
    assign_complaint,
    authority_workflow,
)


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/status/', api_status, name='api-status'),
    path('api/login/', login_view, name='api-login'),
    path('api/csrf/', csrf_token_view, name='api-csrf'),
    path('api/session/', session_view, name='api-session'),
    path('api/logout/', logout_view, name='api-logout'),
    path('api/complaints/my/', my_complaints, name='my-complaints'),
    path('api/authority/complaints/', authority_complaints, name='authority-complaints'),
    path('api/authority/staff/', active_staff, name='active-staff'),
    path('api/authority/complaints/<int:complaint_id>/', authority_complaint_details_view, name='authority-complaint-details'),
    path('api/authority/complaints/<int:complaint_id>/assign/', assign_complaint, name='assign-complaint'),
    path('api/authority/complaints/<int:complaint_id>/workflow/', authority_workflow, name='authority-workflow'),
    path('api/notifications/', my_notifications, name='my-notifications'),
    path(
        'api/notifications/<int:notification_id>/read/',
        mark_notification_read,
        name='mark-notification-read',
    ),
    path(
        'api/notifications/read-all/',
        mark_all_notifications_read,
        name='mark-all-notifications-read',
    ),
    path(
    'api/complaints/create/',
    create_complaint,
    name='create-complaint',
),
    path(
        "api/complaints/hall/",
        hall_issues,
        name="hall-issues",
    ),
    path(
        "api/complaints/hall/<int:complaint_id>/join/",
        join_hall_issue,
        name="join-hall-issue",
    ),
        path(
        "api/register/",
        register_view,
        name="api-register",
    ),
        path(
        "api/profile/",
        profile_view,
        name="api-profile",
    ),
    path(
        "api/password/change/",
        change_password_view,
        name="api-password-change",
    ),
        path(
        "api/complaints/<int:complaint_id>/",
        complaint_details,
        name="complaint-details",
    ),
    path(
        "api/complaints/<int:complaint_id>/evidence/<int:evidence_id>/",
        complaint_evidence,
        name="complaint-evidence",
    ),
    path(
        "api/complaints/<int:complaint_id>/review/",
        review_complaint,
        name="review-complaint",
    ),
]
