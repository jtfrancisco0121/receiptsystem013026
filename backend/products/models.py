from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
from decimal import Decimal


class Category(models.Model):
    """Product category"""
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name_plural = "Categories"
        ordering = ['name']
    
    def __str__(self):
        return self.name


class Unit(models.Model):
    """Unit of measurement"""
    name = models.CharField(max_length=50, unique=True)
    abbreviation = models.CharField(max_length=10)
    
    class Meta:
        ordering = ['name']
    
    def __str__(self):
        return f"{self.name} ({self.abbreviation})"


class Product(models.Model):
    """Product/Item in inventory"""
    sku = models.CharField(max_length=50, unique=True, editable=False)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    category = models.ForeignKey(
        Category, 
        on_delete=models.PROTECT, 
        related_name='products'
    )
    unit = models.ForeignKey(
        Unit, 
        on_delete=models.PROTECT, 
        related_name='products'
    )
    default_price = models.DecimalField(
        max_digits=10, 
        decimal_places=2,
        help_text="Suggested selling price (can be overridden per invoice)"
    )
    cost = models.DecimalField(
        max_digits=10, 
        decimal_places=2,
        help_text="Cost price"
    )
    reorder_level = models.DecimalField(
        max_digits=10, 
        decimal_places=2,
        default=0,
        help_text="Minimum stock level before alert"
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def save(self, *args, **kwargs):
        if not self.sku:
            # Auto-generate SKU: PRD-YYYYMMDD-XXX
            today = timezone.now().strftime('%Y%m%d')
            last_product = Product.objects.filter(
                sku__startswith=f'PRD-{today}'
            ).order_by('sku').last()
            
            if last_product:
                last_number = int(last_product.sku.split('-')[-1])
                new_number = last_number + 1
            else:
                new_number = 1
            
            self.sku = f'PRD-{today}-{new_number:03d}'
        
        super().save(*args, **kwargs)
    
    @property
    def current_stock(self):
        """Calculate current stock from transactions"""
        total = self.stock_transactions.aggregate(
            total=models.Sum('quantity')
        )['total']
        return total or Decimal('0.00')
    
    @property
    def is_low_stock(self):
        """Check if stock is below reorder level"""
        return self.current_stock <= self.reorder_level
    
    def __str__(self):
        return f"{self.sku} - {self.name}"


class StockTransaction(models.Model):
    """Stock movement transaction"""
    
    TRANSACTION_TYPES = [
        ('IN', 'Stock In'),
        ('OUT', 'Stock Out'),
        ('ADJUSTMENT', 'Adjustment'),
    ]
    
    product = models.ForeignKey(
        Product, 
        on_delete=models.CASCADE, 
        related_name='stock_transactions'
    )
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)
    quantity = models.DecimalField(
        max_digits=10, 
        decimal_places=2,
        help_text="Positive for IN, negative for OUT"
    )
    reference = models.CharField(
        max_length=100, 
        blank=True,
        help_text="Reference number (e.g., PO-001, INV-123)"
    )
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True,
        related_name='stock_transactions'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.transaction_type} - {self.product.sku} - {self.quantity}"
