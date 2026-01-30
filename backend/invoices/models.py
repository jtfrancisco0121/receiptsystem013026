from django.db import models, transaction
from django.utils import timezone
from django.contrib.auth.models import User
from products.models import Product, StockTransaction

class Invoice(models.Model):
    STATUS_CHOICES = [
        ('DRAFT', 'Draft'),
        ('FINAL', 'Finalized'),
        ('CANCELLED', 'Cancelled'),
    ]

    PAYMENT_STATUS_CHOICES = [
        ('UNPAID', 'Unpaid'),
        ('PARTIAL', 'Partially Paid'),
        ('PAID', 'Paid'),
    ]

    invoice_number = models.CharField(max_length=50, unique=True, blank=True)
    date = models.DateTimeField(default=timezone.now)
    
    # Persistent link
    customer_link = models.ForeignKey('crm.Customer', on_delete=models.SET_NULL, null=True, blank=True, related_name='invoices')
    
    # Manual entry or Snapshots
    customer_name = models.CharField(max_length=255)
    customer_email = models.EmailField(blank=True, null=True)
    customer_address = models.TextField(blank=True, null=True)
    
    template = models.ForeignKey('templates.Template', on_delete=models.SET_NULL, null=True, blank=True, related_name='invoices')
    
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=12.0)  # 12% VAT
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Payment Tracking
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='UNPAID')
    
    notes = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.invoice_number:
            # Auto-generate invoice number: INV-YYYYMMDD-XXX
            date_str = timezone.now().strftime('%Y%m%d')
            last_invoice = Invoice.objects.filter(invoice_number__contains=date_str).order_by('-invoice_number').first()
            
            if last_invoice:
                last_num = int(last_invoice.invoice_number.split('-')[-1])
                new_num = str(last_num + 1).zfill(3)
            else:
                new_num = '001'
            
            self.invoice_number = f'INV-{date_str}-{new_num}'
        
        super().save(*args, **kwargs)

    def __str__(self):
        return self.invoice_number

    class Meta:
        ordering = ['-date', '-invoice_number']


class InvoiceItem(models.Model):
    invoice = models.ForeignKey(Invoice, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, related_name='invoice_items')
    
    # Store a snapshot of the product info at time of sale
    description = models.CharField(max_length=255)
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)

    def save(self, *args, **kwargs):
        # Calculate total price for this item
        self.total_price = self.quantity * self.unit_price
        
        # Check if this is a new item and requires stock deduction
        is_new = self.pk is None
        
        with transaction.atomic():
            super().save(*args, **kwargs)
            
            # If the invoice is finalized (or simple logic for now: all items), deduct stock
            # For simplicity, we create a StockTransaction when an InvoiceItem is saved
            # if the invoice status is 'FINAL'.
            if is_new and self.invoice.status == 'FINAL' and self.product:
                StockTransaction.objects.create(
                    product=self.product,
                    transaction_type='OUT',
                    quantity=-self.quantity,
                    reference=self.invoice.invoice_number,
                    notes=f"Sold via {self.invoice.invoice_number}",
                    created_by=self.invoice.created_by
                )

    def __str__(self):
        return f"{self.invoice.invoice_number} - {self.description}"


class PaymentLog(models.Model):
    invoice = models.ForeignKey(Invoice, related_name='payments', on_delete=models.CASCADE)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    payment_method = models.CharField(max_length=50, default='Cash')
    date = models.DateTimeField(default=timezone.now)
    reference_number = models.CharField(max_length=100, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        with transaction.atomic():
            super().save(*args, **kwargs)
            # Update the invoice amount_paid and status
            invoice = self.invoice
            total_paid = sum(p.amount for p in invoice.payments.all())
            invoice.amount_paid = total_paid
            
            if total_paid >= invoice.total_amount:
                invoice.payment_status = 'PAID'
            elif total_paid > 0:
                invoice.payment_status = 'PARTIAL'
            else:
                invoice.payment_status = 'UNPAID'
            
            invoice.save()

    def __str__(self):
        return f"Payment of {self.amount} for {self.invoice.invoice_number}"
