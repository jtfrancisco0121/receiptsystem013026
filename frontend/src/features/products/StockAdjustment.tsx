import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import productService, { type Product, type StockTransaction } from '../../services/productService';

export default function StockAdjustment() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [transactions, setTransactions] = useState<StockTransaction[]>([]);

    const [formData, setFormData] = useState({
        transaction_type: 'IN' as 'IN' | 'OUT' | 'ADJUSTMENT',
        quantity: '1',
        reference: '',
        notes: '',
    });

    useEffect(() => {
        if (id) {
            loadData();
        }
    }, [id]);

    const loadData = async () => {
        setLoading(true);
        try {
            const productId = Number(id);
            const [productData, transactionsData] = await Promise.all([
                productService.getProduct(productId),
                productService.listTransactions({ product: productId }),
            ]);
            setProduct(productData);
            setTransactions(transactionsData);
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!product || !id) return;

        setSaving(true);
        try {
            await productService.adjustStock(Number(id), {
                transaction_type: formData.transaction_type,
                quantity: formData.quantity,
                reference: formData.reference,
                notes: formData.notes,
            });

            // Refresh data
            await loadData();

            // Reset form
            setFormData({
                transaction_type: 'IN',
                quantity: '1',
                reference: '',
                notes: '',
            });

            alert('Stock adjusted successfully!');
        } catch (error) {
            console.error('Failed to adjust stock:', error);
            alert('Failed to adjust stock. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Loading product details...</div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="p-6 text-center text-red-600">
                Product not found.
            </div>
        );
    }

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Stock Adjustment: {product.name}</h1>
                <button
                    onClick={() => navigate('/products')}
                    className="text-blue-600 hover:text-blue-800"
                >
                    &larr; Back to Products
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Adjustment Form */}
                <div className="md:col-span-1">
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold mb-4 text-gray-800">New Adjustment</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Transaction Type
                                </label>
                                <select
                                    value={formData.transaction_type}
                                    onChange={(e) => setFormData({ ...formData, transaction_type: e.target.value as any })}
                                    className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="IN">Stock In (+)</option>
                                    <option value="OUT">Stock Out (-)</option>
                                    <option value="ADJUSTMENT">Manual Adjustment</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Quantity ({product.unit_abbr})
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    value={formData.quantity}
                                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                    className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                                    placeholder="0.00"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Reference
                                </label>
                                <input
                                    type="text"
                                    value={formData.reference}
                                    onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                                    className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                                    placeholder="e.g., PO-001, INV-123"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Notes
                                </label>
                                <textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                                    rows={2}
                                    placeholder="Optional notes"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 font-medium transition-colors"
                            >
                                {saving ? 'Processing...' : 'Record Adjustment'}
                            </button>
                        </form>
                    </div>

                    {/* Product Summary */}
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mt-6">
                        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Inventory Status</h2>
                        <div className="flex justify-between items-end">
                            <div>
                                <p className="text-3xl font-bold text-gray-900">{product.current_stock}</p>
                                <p className="text-sm text-gray-500">{product.unit_name}</p>
                            </div>
                            {parseFloat(product.current_stock) <= parseFloat(product.reorder_level) && (
                                <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-bold animate-pulse">
                                    LOW STOCK
                                </span>
                            )}
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-200">
                            <p className="text-xs text-gray-500">Reorder Level: {product.reorder_level} {product.unit_abbr}</p>
                            <p className="text-xs text-gray-500 mt-1">Default Price: ₱{parseFloat(product.default_price).toFixed(2)}</p>
                        </div>
                    </div>
                </div>

                {/* History Table */}
                <div className="md:col-span-2">
                    <div className="bg-white rounded-lg shadow overflow-hidden">
                        <div className="bg-gray-50 px-6 py-4 border-b">
                            <h2 className="font-semibold text-gray-800">Recent History</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ref</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">By</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {transactions.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-4 text-center text-gray-500 italic">
                                                No transactions found for this product.
                                            </td>
                                        </tr>
                                    ) : (
                                        transactions.map((t) => (
                                            <tr key={t.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {new Date(t.created_at!).toLocaleDateString()}
                                                    <span className="block text-xs opacity-50">{new Date(t.created_at!).toLocaleTimeString()}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 py-1 text-xs rounded-full font-medium ${t.transaction_type === 'IN' ? 'bg-green-100 text-green-800' :
                                                        t.transaction_type === 'OUT' ? 'bg-red-100 text-red-800' :
                                                            'bg-blue-100 text-blue-800'
                                                        }`}>
                                                        {t.transaction_type}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {parseFloat(t.quantity) > 0 ? `+${t.quantity}` : t.quantity}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {t.reference || '-'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {t.created_by_username || 'Admin'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
