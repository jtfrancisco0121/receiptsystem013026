from rest_framework import serializers
from .models import Invoice, InvoiceItem, PaymentLog
from products.serializers import ProductSerializer

class InvoiceItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    
    class Meta:
        model = InvoiceItem
        fields = ['id', 'product', 'product_name', 'description', 'quantity', 'unit_price', 'total_price']
        read_only_fields = ['total_price']

class PaymentLogSerializer(serializers.ModelSerializer):
    created_by_username = serializers.ReadOnlyField(source='created_by.username')
    
    class Meta:
        model = PaymentLog
        fields = ['id', 'amount', 'payment_method', 'date', 'reference_number', 'notes', 'created_by_username', 'created_at']

class InvoiceSerializer(serializers.ModelSerializer):
    items = InvoiceItemSerializer(many=True)
    payments = PaymentLogSerializer(many=True, read_only=True)
    created_by_username = serializers.ReadOnlyField(source='created_by.username')
    template_name = serializers.ReadOnlyField(source='template.name')
    customer_name_display = serializers.ReadOnlyField(source='customer_link.name')

    class Meta:
        model = Invoice
        fields = [
            'id', 'invoice_number', 'date', 'customer_link', 'customer_name_display',
            'customer_name', 'customer_email', 'customer_address', 
            'template', 'template_name', 'subtotal', 
            'tax_rate', 'tax_amount', 'total_amount', 
            'amount_paid', 'payment_status', 'notes', 'status', 
            'created_by', 'created_by_username', 'items', 'payments', 'created_at'
        ]
        read_only_fields = [
            'invoice_number', 'subtotal', 'tax_amount', 'total_amount', 
            'amount_paid', 'payment_status', 'created_by'
        ]

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        
        # Calculate subtotal first
        subtotal = sum(item['quantity'] * item['unit_price'] for item in items_data)
        
        # Create the invoice
        invoice = Invoice.objects.create(
            subtotal=subtotal,
            **validated_data
        )
        
        # Calculate tax and total based on subtotal and rate
        invoice.tax_amount = (invoice.subtotal * invoice.tax_rate) / 100
        invoice.total_amount = invoice.subtotal + invoice.tax_amount
        invoice.save()

        # Create the items
        for item_data in items_data:
            InvoiceItem.objects.create(invoice=invoice, **item_data)
            
        return invoice

    def update(self, instance, validated_data):
        items_data = validated_data.pop('items', None)
        
        # Update basic fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
            
        if items_data is not None:
            # For simplicity in Phase 3, we replace items on update
            instance.items.all().delete()
            subtotal = 0
            for item_data in items_data:
                InvoiceItem.objects.create(invoice=instance, **item_data)
                subtotal += item_data['quantity'] * item_data['unit_price']
            
            instance.subtotal = subtotal
            instance.tax_amount = (instance.subtotal * instance.tax_rate) / 100
            instance.total_amount = instance.subtotal + instance.tax_amount
            
        instance.save()
        return instance
