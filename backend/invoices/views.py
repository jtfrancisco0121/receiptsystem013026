from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Invoice, InvoiceItem
from .serializers import InvoiceSerializer, InvoiceItemSerializer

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
