import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api/invoices';

export interface InvoiceItem {
    id?: number;
    product: number;
    product_name?: string;
    description: string;
    quantity: string | number;
    unit_price: string | number;
    total_price?: string;
}

export interface Invoice {
    id?: number;
    invoice_number?: string;
    date: string;
    customer_name: string;
    customer_email?: string;
    customer_address?: string;
    template?: number;
    template_name?: string;
    subtotal?: string;
    tax_rate: string | number;
    tax_amount?: string;
    total_amount?: string;
    notes?: string;
    status: 'DRAFT' | 'FINAL' | 'CANCELLED';
    created_by?: number;
    created_by_username?: string;
    items: InvoiceItem[];
    created_at?: string;
}

class InvoiceService {
    private getHeaders() {
        return {
            'Content-Type': 'application/json',
        };
    }

    async listInvoices(params?: { customer?: string; status?: string; number?: string }): Promise<Invoice[]> {
        const response = await axios.get(`${API_BASE_URL}/`, {
            headers: this.getHeaders(),
            params,
        });
        return response.data;
    }

    async getInvoice(id: number): Promise<Invoice> {
        const response = await axios.get(`${API_BASE_URL}/${id}/`, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async createInvoice(invoice: Omit<Invoice, 'id' | 'invoice_number' | 'subtotal' | 'tax_amount' | 'total_amount' | 'created_at'>): Promise<Invoice> {
        const response = await axios.post(`${API_BASE_URL}/`, invoice, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async updateInvoice(id: number, invoice: Partial<Invoice>): Promise<Invoice> {
        const response = await axios.patch(`${API_BASE_URL}/${id}/`, invoice, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async finalizeInvoice(id: number): Promise<{ status: string }> {
        const response = await axios.post(`${API_BASE_URL}/${id}/finalize/`, {}, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async deleteInvoice(id: number): Promise<void> {
        await axios.delete(`${API_BASE_URL}/${id}/`, {
            headers: this.getHeaders(),
        });
    }
}

export default new InvoiceService();
