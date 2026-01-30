from rest_framework import viewsets, permissions
from .models import Template
from .serializers import TemplateSerializer


class TemplateViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing invoice templates
    """
    queryset = Template.objects.all()
    serializer_class = TemplateSerializer
    permission_classes = [permissions.AllowAny]  # TODO: Change to IsAuthenticated in production
    
    def perform_create(self, serializer):
        # Use authenticated user if available, otherwise None
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(created_by=user)
