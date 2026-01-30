import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import productService, { type Product, type Category, type Unit } from '../../services/productService';

export default function ProductForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = !!id;

    const [categories, setCategories] = useState<Category[]>([]);
    const [units, setUnits] = useState<Unit[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        category: '',
        unit: '',
        default_price: '',
        cost: '',
        reorder_level: '0',
        is_active: true,
    });

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [categoriesData, unitsData] = await Promise.all([
                productService.listCategories(),
                productService.listUnits(),
            ]);
            setCategories(categoriesData);
            setUnits(unitsData);

            if (isEdit && id) {
                const product = await productService.getProduct(Number(id));
                setFormData({
                    name: product.name,
                    description: product.description || '',
                    category: product.category.toString(),
                    unit: product.unit.toString(),
                    default_price: product.default_price,
                    cost: product.cost,
                    reorder_level: product.reorder_level,
                    is_active: product.is_active,
                });
            }
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const productData = {
                ...formData,
                category: Number(formData.category),
                unit: Number(formData.unit),
            };

            if (isEdit && id) {
                await productService.updateProduct(Number(id), productData);
            } else {
                await productService.createProduct(productData);
            }

            navigate('/products');
        } catch (error) {
            console.error('Failed to save product:', error);
            alert('Failed to save product. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Loading...</div>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">
                {isEdit ? 'Edit Product' : 'Add New Product'}
            </h1>

            <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
                {/* Product Name */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Product Name *
                    </label>
                    <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Laptop Computer"
                    />
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                    </label>
                    <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                        rows={3}
                        placeholder="Optional product description"
                    />
                </div>

                {/* Category and Unit */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Category *
                        </label>
                        <select
                            required
                            value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">Select category</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Unit *
                        </label>
                        <select
                            required
                            value={formData.unit}
                            onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                            className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">Select unit</option>
                            {units.map((unit) => (
                                <option key={unit.id} value={unit.id}>
                                    {unit.name} ({unit.abbreviation})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Pricing */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Default Price (₱) *
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            required
                            value={formData.default_price}
                            onChange={(e) => setFormData({ ...formData, default_price: e.target.value })}
                            className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                            placeholder="0.00"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Suggested price (can be changed per invoice)
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Cost Price (₱) *
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            required
                            value={formData.cost}
                            onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                            className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                            placeholder="0.00"
                        />
                    </div>
                </div>

                {/* Reorder Level */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Reorder Level
                    </label>
                    <input
                        type="number"
                        step="0.01"
                        value={formData.reorder_level}
                        onChange={(e) => setFormData({ ...formData, reorder_level: e.target.value })}
                        className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                        placeholder="0"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                        Alert when stock falls below this level
                    </p>
                </div>

                {/* Active Status */}
                <div className="flex items-center">
                    <input
                        type="checkbox"
                        id="is_active"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">
                        Active
                    </label>
                </div>

                {/* Actions */}
                <div className="flex gap-4 pt-4">
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                    >
                        {saving ? 'Saving...' : (isEdit ? 'Update Product' : 'Create Product')}
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/products')}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}
