import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

export interface Category {
    id: number;
    name: string;
    description?: string;
    is_active: boolean;
    product_count: number;
    created_at: string;
}

export interface Unit {
    id: number;
    name: string;
    abbreviation: string;
}

export interface Product {
    id?: number;
    sku: string;
    name: string;
    description?: string;
    category: number;
    category_name?: string;
    unit: number;
    unit_name?: string;
    unit_abbr?: string;
    default_price: string;
    cost: string;
    current_stock: string;
    reorder_level: string;
    is_low_stock?: boolean;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface StockTransaction {
    id?: number;
    product: number;
    product_sku?: string;
    product_name?: string;
    transaction_type: 'IN' | 'OUT' | 'ADJUSTMENT';
    quantity: string;
    reference?: string;
    notes?: string;
    created_by?: number;
    created_by_username?: string;
    created_at?: string;
}

class ProductService {
    private getHeaders() {
        return {
            'Content-Type': 'application/json',
        };
    }

    // Categories
    async listCategories(): Promise<Category[]> {
        const response = await axios.get(`${API_BASE_URL}/categories/`, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async createCategory(category: Omit<Category, 'id' | 'product_count' | 'created_at'>): Promise<Category> {
        const response = await axios.post(`${API_BASE_URL}/categories/`, category, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    // Units
    async listUnits(): Promise<Unit[]> {
        const response = await axios.get(`${API_BASE_URL}/units/`, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    // Products
    async listProducts(params?: { search?: string; category?: number; is_active?: boolean }): Promise<Product[]> {
        const response = await axios.get(`${API_BASE_URL}/products/`, {
            headers: this.getHeaders(),
            params,
        });
        return response.data;
    }

    async getProduct(id: number): Promise<Product> {
        const response = await axios.get(`${API_BASE_URL}/products/${id}/`, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async createProduct(product: Omit<Product, 'id' | 'sku' | 'current_stock' | 'is_low_stock' | 'created_at' | 'updated_at'>): Promise<Product> {
        const response = await axios.post(`${API_BASE_URL}/products/`, product, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async updateProduct(id: number, product: Partial<Product>): Promise<Product> {
        const response = await axios.patch(`${API_BASE_URL}/products/${id}/`, product, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async deleteProduct(id: number): Promise<void> {
        await axios.delete(`${API_BASE_URL}/products/${id}/`, {
            headers: this.getHeaders(),
        });
    }

    async getLowStockProducts(): Promise<Product[]> {
        const response = await axios.get(`${API_BASE_URL}/products/low_stock/`, {
            headers: this.getHeaders(),
        });
        return response.data;
    }

    async adjustStock(productId: number, data: {
        transaction_type: 'IN' | 'OUT' | 'ADJUSTMENT';
        quantity: string;
        reference?: string;
        notes?: string;
    }): Promise<{ message: string; transaction_id: number; new_stock: string }> {
        const response = await axios.post(
            `${API_BASE_URL}/products/${productId}/adjust_stock/`,
            { ...data, product_id: productId },
            { headers: this.getHeaders() }
        );
        return response.data;
    }

    // Stock Transactions
    async listTransactions(params?: { product?: number; type?: string }): Promise<StockTransaction[]> {
        const response = await axios.get(`${API_BASE_URL}/transactions/`, {
            headers: this.getHeaders(),
            params,
        });
        return response.data;
    }

    async createTransaction(transaction: Omit<StockTransaction, 'id' | 'created_at' | 'created_by'>): Promise<StockTransaction> {
        const response = await axios.post(`${API_BASE_URL}/transactions/`, transaction, {
            headers: this.getHeaders(),
        });
        return response.data;
    }
}

export default new ProductService();
