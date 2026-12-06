from django.http import JsonResponse
from .serializers import LoginSerializer, RegistrationSerializer
from django.db import IntegrityError, transaction
from rest_framework.permissions import AllowAny
from rest_framework.decorators import permission_classes
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.contrib.auth import authenticate
from django.middleware.csrf import get_token
from django.views.decorators.http import require_GET, require_POST
from django.contrib.auth import login, logout
from django.views.decorators.csrf import csrf_protect
import json

from django.contrib.auth import update_session_auth_hash
from django.views.decorators.http import require_http_methods

from .serializers import ProfileSerializer, PasswordChangeSerializer
def api_status(request):
    return JsonResponse({
        "message": "HallVoice API is running"
    })

@require_GET
def csrf_token_view(request):
    return JsonResponse({
        "csrfToken": get_token(request)
    })
@csrf_protect
@api_view(["POST"])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = authenticate(
        request=request,
        username=serializer.validated_data["identifier"],
        password=serializer.validated_data["password"],
    )

    if user is None:
        return Response(
            {"message": "Invalid username or password."},
            status=401,
        )
    login(request, user)
    return Response({
        
       "message": "Logged in successfully.",
        "user": {
            "username": user.username,
            "role": user.role,
            "full_name": user.full_name,
        },  
    })
@require_GET
def session_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({"isAuthenticated": False})

    return JsonResponse({
        "isAuthenticated": True,
        "user": {
            "username": request.user.username,
            "role": request.user.role,
            "full_name": request.user.full_name,
        },
    })
@require_POST
@csrf_protect
def logout_view(request):
    logout(request)

    return JsonResponse({
        "message": "Logged out successfully."
    })

@csrf_protect
@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):
    if request.user.is_authenticated:
        return Response(
            {"message": "Please log out before creating an account."},
            status=400,
        )

    serializer = RegistrationSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "message": "Please correct the form.",
                "errors": serializer.errors,
            },
            status=400,
        )

    try:
        with transaction.atomic():
            user = serializer.save()
    except IntegrityError:
        return Response(
            {
                "message": "Could not create the account. Try another user ID.",
            },
            status=400,
        )

    return Response(
        {
            "message": "Account created successfully. Log in with your user ID.",
            "username": user.username,
        },
        status=201,
    )
def profile_access_error(request):
    if not request.user.is_authenticated:
        return JsonResponse(
            {"message": "Please log in first."},
            status=401,
        )

    if request.user.role != "student":
        return JsonResponse(
            {"message": "This profile is only available to students."},
            status=403,
        )

    return None


def read_json_object(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None

    return data if isinstance(data, dict) else None


@require_http_methods(["GET", "POST"])
@csrf_protect
def profile_view(request):
    error = profile_access_error(request)
    if error is not None:
        return error

    if request.method == "GET":
        return JsonResponse({
            "profile": ProfileSerializer(request.user).data
        })

    data = read_json_object(request)
    if data is None:
        return JsonResponse(
            {"message": "Expected a valid JSON object."},
            status=400,
        )

    serializer = ProfileSerializer(
        request.user,
        data=data,
    )

    if not serializer.is_valid():
        return JsonResponse(
            {
                "message": "Please correct the form.",
                "errors": serializer.errors,
            },
            status=400,
        )

    serializer.save()

    return JsonResponse({
        "message": "Profile updated successfully.",
        "profile": serializer.data,
    })


@require_POST
@csrf_protect
def change_password_view(request):
    error = profile_access_error(request)
    if error is not None:
        return error

    data = read_json_object(request)
    if data is None:
        return JsonResponse(
            {"message": "Expected a valid JSON object."},
            status=400,
        )

    serializer = PasswordChangeSerializer(
        data=data,
        context={"user": request.user},
    )

    if not serializer.is_valid():
        return JsonResponse(
            {
                "message": "Please correct the password form.",
                "errors": serializer.errors,
            },
            status=400,
        )

    request.user.set_password(
        serializer.validated_data["new_password"]
    )
    request.user.save(update_fields=["password"])

    update_session_auth_hash(request, request.user)

    return JsonResponse({
        "message": "Password changed successfully."
    })
