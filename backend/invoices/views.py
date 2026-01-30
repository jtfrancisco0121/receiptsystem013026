from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Invoice, InvoiceItem
from .serializers import InvoiceSerializer, InvoiceItemSerializer
from django.db import models
from django.db.models import Sum, Count
from django.db.models.functions import TruncDate
from datetime import timedelta
from django.utils import timezone

class InvoiceViewSet(viewsets.ModelViewSet):
    """API endpoint for invoices and their items"""
    queryset = Invoice.objects.all().prefetch_related('items', 'items__product')
    serializer_class = InvoiceSerializer
    permission_classes = [permissions.AllowAny]  # TODO: Change to IsAuthenticated in production
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Filter by customer name
        customer = self.request.query_params.get('customer', None)
        if customer:
            queryset = queryset.filter(customer_name__icontains=customer)
            
        # Filter by status
        status_filter = self.request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
            
        # Filter by invoice number
        number = self.request.query_params.get('number', None)
        if number:
            queryset = queryset.filter(invoice_number__icontains=number)
            
        return queryset

    def perform_create(self, serializer):
        # Use authenticated user if available
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(created_by=user)

    @action(detail=True, methods=['post'])
    def finalize(self, request, pk=None):
        """Finalize a draft invoice and trigger stock deduction"""
        invoice = self.get_object()
        if invoice.status != 'DRAFT':
            return Response({'error': 'Only draft invoices can be finalized.'}, status=status.HTTP_400_BAD_REQUEST)
            
        invoice.status = 'FINAL'
        invoice.save()
        
        # Note: Stock deduction is triggered in InvoiceItem.save() for new items if status is FINAL.
        # But if we finalize an existing draft, we need to trigger it for all items here.
        for item in invoice.items.all():
            if item.product:
                from products.models import StockTransaction
                StockTransaction.objects.create(
                    product=item.product,
                    transaction_type='OUT',
                    quantity=-item.quantity,
                    reference=invoice.invoice_number,
                    notes=f"Sold via {invoice.invoice_number}",
                    created_by=request.user if request.user.is_authenticated else None
                )
                
        return Response({'status': 'Invoice finalized and stock deducted.'})

    @action(detail=True, methods=['post'])
    def add_payment(self, request, pk=None):
        """Record a payment for an invoice"""
        invoice = self.get_object()
        amount = request.data.get('amount')
        
        if not amount:
            return Response({'error': 'Amount is required.'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            from .models import PaymentLog
            from .serializers import PaymentLogSerializer
            
            payment = PaymentLog.objects.create(
                invoice=invoice,
                amount=amount,
                payment_method=request.data.get('payment_method', 'Cash'),
                reference_number=request.data.get('reference_number', ''),
                notes=request.data.get('notes', ''),
                created_by=request.user if request.user.is_authenticated else None
            )
            
            return Response(PaymentLogSerializer(payment).data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Dashboard statistics and reporting data"""
        today = timezone.now().date()
        yesterday = today - timedelta(days=1)
        last_30_days = today - timedelta(days=30)

        # 1. Total Revenue Today
        today_stats = Invoice.objects.filter(
            status='FINAL', 
            date__date=today
        ).aggregate(
            revenue=Sum('total_amount'),
            count=Count('id')
        )

        # 2. Total Revenue Yesterday
        yesterday_stats = Invoice.objects.filter(
            status='FINAL', 
            date__date=yesterday
        ).aggregate(
            revenue=Sum('total_amount')
        )

        # 3. Monthly Trend (Daily revenue)
        trend_data = Invoice.objects.filter(
            status='FINAL',
            date__date__gte=last_30_days
        ).annotate(
            day=TruncDate('date')
        ).values('day').annotate(
            revenue=Sum('total_amount'),
            count=Count('id')
        ).order_by('day')

        # 4. Recent activity
        recent_sales = Invoice.objects.filter(status='FINAL').order_by('-date')[:5]
        
        # 5. Low stock count (Importing from products)
        from products.models import Product
        from django.db.models.functions import Coalesce
        from decimal import Decimal
        
        low_stock_count = Product.objects.annotate(
            calc_stock=Coalesce(Sum('stock_transactions__quantity'), Decimal('0.00'))
        ).filter(calc_stock__lte=models.F('reorder_level'), is_active=True).count()

        return Response({
            'today': {
                'revenue': today_stats['revenue'] or 0,
                'count': today_stats['count'],
                'comparison_yesterday': (today_stats['revenue'] or 0) - (yesterday_stats['revenue'] or 0)
            },
            'trend': list(trend_data),
            'recent_sales': InvoiceSerializer(recent_sales, many=True).data,
            'low_stock_count': low_stock_count
        })
