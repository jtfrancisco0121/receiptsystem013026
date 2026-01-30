import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import crmService from '../../services/crmService';
import type { Customer } from '../../services/crmService';

export default function CustomerForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const [formData, setFormData] = useState<Omit<Customer, 'id' | 'current_balance' | 'created_at'>>({
        name: '',
        email: '',
        phone: '',
        address: '',
        initial_balance: '0.00',
        is_active: true
    });

    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (id) {
            loadCustomer();
        }
    }, [id]);

    const loadCustomer = async () => {
        try {
            const data = await crmService.getCustomer(Number(id));
            setFormData({
                name: data.name,
                email: data.email || '',
                phone: data.phone || '',
                address: data.address || '',
                initial_balance: data.initial_balance || '0.00',
                is_active: data.is_active ?? true
            });
        } catch (error) {
            console.error('Failed to load customer:', error);
            alert('Error loading customer details');
            navigate('/customers');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (isEdit) {
                await crmService.updateCustomer(Number(id), formData);
            } else {
                await crmService.createCustomer(formData);
            }
            navigate('/customers');
        } catch (error) {
            console.error('Failed to save customer:', error);
            alert('Error saving customer');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-6 max-w-2xl mx-auto">
            <div className="flex items-center gap-4 mb-8">
                <button onClick={() => navigate('/customers')} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
                    ←
                </button>
                <h1 className="text-2xl font-bold text-gray-800">{isEdit ? 'Edit Customer' : 'Add New Customer'}</h1>
            </div>

            <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-lg border border-gray-100 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Customer Name / Company *</label>
                        <input
                            type="text"
                            required
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="e.g. Acme Corp or John Doe"
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
                        <input
                            type="email"
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="email@example.com"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Phone Number</label>
                        <input
                            type="text"
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="09xx-xxx-xxxx"
                            value={formData.phone}
                            onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        />
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Business Address</label>
                        <textarea
                            rows={3}
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="Street, City, Province, ZIP"
                            value={formData.address}
                            onChange={e => setFormData({ ...formData, address: e.target.value })}
                        />
                    </div>

                    {!isEdit && (
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Opening Balance (₱)</label>
                            <input
                                type="number"
                                step="0.01"
                                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono"
                                value={formData.initial_balance}
                                onChange={e => setFormData({ ...formData, initial_balance: e.target.value })}
                            />
                            <p className="text-[10px] text-gray-400 mt-1">Starting debt or credit for this customer</p>
                        </div>
                    )}
                </div>

                <div className="border-t pt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => navigate('/customers')}
                        className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="px-8 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 shadow-lg disabled:bg-gray-400 transition-all active:scale-95"
                    >
                        {saving ? 'Saving...' : (isEdit ? 'Update Customer' : 'Save Customer')}
                    </button>
                </div>
            </form>
        </div>
    );
}
