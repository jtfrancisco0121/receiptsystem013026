from django.db import models
from django.contrib.auth.models import User


class Template(models.Model):
    """Invoice/Receipt template with canvas design"""
    
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    
    # Canvas configuration
    canvas_data = models.JSONField(
        help_text="JSON representation of canvas elements and layout"
    )
    
    page_width = models.IntegerField(default=794)  # Default A4 width at 96 DPI
    page_height = models.IntegerField(default=1123) # Default A4 height
    font_family = models.CharField(max_length=100, default='sans-serif')
    
    # Metadata
    created_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        related_name='templates'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        ordering = ['-updated_at']
    
    def __str__(self):
        return self.name
