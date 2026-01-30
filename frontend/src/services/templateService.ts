import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

export interface CanvasElement {
    id: string;
    type: 'text' | 'variable' | 'shape' | 'image';
    x: number;
    y: number;
    width?: number;
    height?: number;
    text?: string;
    fontSize?: number;
    fill?: string;
    variableName?: string;
}

export interface Template {
    id?: number;
    name: string;
    description?: string;
    canvas_data: {
        elements: CanvasElement[];
        scale?: number;
    };
    created_by?: number;
    created_by_username?: string;
    created_at?: string;
    updated_at?: string;
    is_default?: boolean;
    is_active?: boolean;
}

class TemplateService {
    private getAuthHeaders() {
        // For now, we'll add auth later
        return {
            'Content-Type': 'application/json',
        };
    }

    async listTemplates(): Promise<Template[]> {
        const response = await axios.get(`${API_BASE_URL}/templates/`, {
            headers: this.getAuthHeaders(),
        });
        return response.data;
    }

    async get(id: number): Promise<Template> {
        const response = await axios.get(`${API_BASE_URL}/templates/${id}/`, {
            headers: this.getAuthHeaders(),
        });
        return response.data;
    }

    async create(template: Omit<Template, 'id'>): Promise<Template> {
        const response = await axios.post(`${API_BASE_URL}/templates/`, template, {
            headers: this.getAuthHeaders(),
        });
        return response.data;
    }

    async update(id: number, template: Partial<Template>): Promise<Template> {
        const response = await axios.patch(`${API_BASE_URL}/templates/${id}/`, template, {
            headers: this.getAuthHeaders(),
        });
        return response.data;
    }

    async delete(id: number): Promise<void> {
        await axios.delete(`${API_BASE_URL}/templates/${id}/`, {
            headers: this.getAuthHeaders(),
        });
    }
}

export default new TemplateService();
