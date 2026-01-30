from rest_framework import serializers
from .models import Category, Unit, Product, StockTransaction


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Category
        fields = ['id', 'name', 'description', 'is_active', 'product_count', 'created_at']
    
    def get_product_count(self, obj):
        return obj.products.filter(is_active=True).count()


class UnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Unit
        fields = ['id', 'name', 'abbreviation']


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    unit_name = serializers.CharField(source='unit.name', read_only=True)
    unit_abbr = serializers.CharField(source='unit.abbreviation', read_only=True)
    current_stock = serializers.DecimalField(
        max_digits=10, 
        decimal_places=2, 
        read_only=True
    )
    is_low_stock = serializers.BooleanField(read_only=True)
    
    class Meta:
        model = Product
        fields = [
            'id',
            'sku',
            'name',
            'description',
            'category',
            'category_name',
            'unit',
            'unit_name',
            'unit_abbr',
            'default_price',
            'cost',
            'current_stock',
            'reorder_level',
            'is_low_stock',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['sku', 'current_stock', 'is_low_stock', 'created_at', 'updated_at']


class StockTransactionSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = StockTransaction
        fields = [
            'id',
            'product',
            'product_sku',
            'product_name',
            'transaction_type',
            'quantity',
            'reference',
            'notes',
            'created_by',
            'created_by_username',
            'created_at',
        ]
        read_only_fields = ['created_by', 'created_at']


class StockAdjustmentSerializer(serializers.Serializer):
    """Simplified serializer for quick stock adjustments"""
    product_id = serializers.IntegerField()
    transaction_type = serializers.ChoiceField(choices=['IN', 'OUT', 'ADJUSTMENT'])
    quantity = serializers.DecimalField(max_digits=10, decimal_places=2)
    reference = serializers.CharField(max_length=100, required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
