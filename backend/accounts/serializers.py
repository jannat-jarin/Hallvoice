from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.validators import UniqueValidator

User = get_user_model()



class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField()
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )
class RegistrationSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(max_length=150, required=True)
    block = serializers.CharField(max_length=50, required=True)
    room_number = serializers.CharField(max_length=30, required=True)
    email = serializers.EmailField(required=True)

    username = serializers.CharField(
        max_length=150,
        validators=[
            *User._meta.get_field("username").validators,
            UniqueValidator(
                queryset=User.objects.all(),
                lookup="iexact",
                message="This student ID is already registered.",
            ),
        ],
    )

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )
    confirm_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )

    class Meta:
        model = User
        fields = [
            "full_name",
            "username",
            "email",
            "block",
            "room_number",
            "password",
            "confirm_password",
        ]

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({
                "confirm_password": ["Passwords do not match."]
            })

        candidate = User(
            username=attrs["username"],
            email=attrs["email"],
            full_name=attrs["full_name"],
            first_name=attrs["full_name"].split()[0],
        )

        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({
                "password": error.messages
            })

        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        validated_data["first_name"] = validated_data["full_name"].split()[0]

        return User.objects.create_user(
            **validated_data,
            role=User.Role.STUDENT,
        )
class ProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(max_length=150, required=True)
    email = serializers.EmailField(required=True)
    block = serializers.CharField(max_length=50, required=True)
    room_number = serializers.CharField(max_length=30, required=True)

    class Meta:
        model = User
        fields = [
            "username",
            "role",
            "full_name",
            "email",
            "block",
            "room_number",
        ]
        read_only_fields = ["username", "role"]

    def update(self, instance, validated_data):
        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.first_name = instance.full_name.split()[0]
        instance.save()

        return instance


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )
    new_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )
    confirm_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )

    def validate(self, attrs):
        user = self.context["user"]

        if not user.check_password(attrs["current_password"]):
            raise serializers.ValidationError({
                "current_password": ["Current password is incorrect."]
            })

        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({
                "confirm_password": ["Passwords do not match."]
            })

        if attrs["current_password"] == attrs["new_password"]:
            raise serializers.ValidationError({
                "new_password": ["Choose a different password."]
            })

        try:
            validate_password(attrs["new_password"], user=user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({
                "new_password": error.messages
            })

        return attrs