import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api/crm';

export interface Customer {
    id?: number;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    initial_balance?: string;
    current_balance?: string;
    is_active?: boolean;
    created_at?: string;
}

class CRMService {
    private getAuthHeaders() {
        return {
            'Content-Type': 'application/json',
        };
    }

    async listCustomers(search?: string): Promise<Customer[]> {
        const url = search ? `${API_BASE_URL}/customers/?search=${encodeURIComponent(search)}` : `${API_BASE_URL}/customers/`;
        const response = await axios.get(url, {
            headers: this.getAuthHeaders(),
        });
        return response.data;
    }

    async getCustomer(id: number): Promise<Customer> {
        const response = await axios.get(`${API_BASE_URL}/customers/${id}/`, {
            headers: this.getAuthHeaders(),
        });
        return response.data;
    }

    async createCustomer(customer: Omit<Customer, 'id'>): Promise<Customer> {
        const response = await axios.post(`${API_BASE_URL}/customers/`, customer, {
            headers: this.getAuthHeaders(),
        });
        return response.data;
    }

    async updateCustomer(id: number, customer: Partial<Customer>): Promise<Customer> {
        const response = await axios.patch(`${API_BASE_URL}/customers/${id}/`, customer, {
            headers: this.getAuthHeaders(),
        });
        return response.data;
    }

    async deleteCustomer(id: number): Promise<void> {
        await axios.delete(`${API_BASE_URL}/customers/${id}/`, {
            headers: this.getAuthHeaders(),
        });
    }
}

export default new CRMService();
