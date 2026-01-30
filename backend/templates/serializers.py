from rest_framework import serializers
from .models import Template


class TemplateSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source='created_by.username', 
        read_only=True
    )
    
    class Meta:
        model = Template
        fields = [
            'id',
            'name',
            'description',
            'canvas_data',
            'created_by',
            'created_by_username',
            'created_at',
            'updated_at',
            'is_default',
            'is_active',
        ]
        read_only_fields = ['created_by', 'created_at', 'updated_at']
