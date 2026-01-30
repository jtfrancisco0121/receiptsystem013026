from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q
from .models import Category, Unit, Product, StockTransaction
from .serializers import (
    CategorySerializer, 
    UnitSerializer, 
    ProductSerializer, 
    StockTransactionSerializer,
    StockAdjustmentSerializer
)


class CategoryViewSet(viewsets.ModelViewSet):
    """API endpoint for product categories"""
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]  # TODO: Change to IsAuthenticated in production
    
    def get_queryset(self):
        queryset = Category.objects.all()
        # Filter by active status if requested
        is_active = self.request.query_params.get('is_active', None)
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        return queryset


class UnitViewSet(viewsets.ModelViewSet):
    """API endpoint for units of measurement"""
    queryset = Unit.objects.all()
    serializer_class = UnitSerializer
    permission_classes = [permissions.AllowAny]  # TODO: Change to IsAuthenticated in production


class ProductViewSet(viewsets.ModelViewSet):
    """API endpoint for products"""
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]  # TODO: Change to IsAuthenticated in production
    
    def get_queryset(self):
        queryset = Product.objects.select_related('category', 'unit')
        
        # Search by name or SKU
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(sku__icontains=search)
            )
        
        # Filter by category
        category = self.request.query_params.get('category', None)
        if category:
            queryset = queryset.filter(category_id=category)
        
        # Filter by active status
        is_active = self.request.query_params.get('is_active', None)
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        return queryset
    
    @action(detail=False, methods=['get'])
    def low_stock(self, request):
        """Get products with stock below reorder level"""
        products = []
        for product in Product.objects.filter(is_active=True):
            if product.is_low_stock:
                products.append(product)
        
        serializer = self.get_serializer(products, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def adjust_stock(self, request, pk=None):
        """Quick stock adjustment for a product"""
        product = self.get_object()
        serializer = StockAdjustmentSerializer(data=request.data)
        
        if serializer.is_valid():
            transaction_type = serializer.validated_data['transaction_type']
            quantity = serializer.validated_data['quantity']
            
            # Negate quantity for OUT transactions if it's positive
            if transaction_type == 'OUT' and quantity > 0:
                quantity = -quantity
            
            # Create stock transaction
            transaction = StockTransaction.objects.create(
                product=product,
                transaction_type=transaction_type,
                quantity=quantity,
                reference=serializer.validated_data.get('reference', ''),
                notes=serializer.validated_data.get('notes', ''),
                created_by=request.user if request.user.is_authenticated else None
            )
            
            return Response({
                'message': 'Stock adjusted successfully',
                'transaction_id': transaction.id,
                'new_stock': product.current_stock
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StockTransactionViewSet(viewsets.ModelViewSet):
    """API endpoint for stock transactions"""
    queryset = StockTransaction.objects.select_related('product', 'created_by')
    serializer_class = StockTransactionSerializer
    permission_classes = [permissions.AllowAny]  # TODO: Change to IsAuthenticated in production
    
    def get_queryset(self):
        queryset = StockTransaction.objects.select_related('product', 'created_by')
        
        # Filter by product
        product = self.request.query_params.get('product', None)
        if product:
            queryset = queryset.filter(product_id=product)
        
        # Filter by transaction type
        transaction_type = self.request.query_params.get('type', None)
        if transaction_type:
            queryset = queryset.filter(transaction_type=transaction_type)
        
        return queryset
    
    def perform_create(self, serializer):
        # Use authenticated user if available, otherwise None
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(created_by=user)
