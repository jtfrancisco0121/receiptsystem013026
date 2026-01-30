import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import invoiceService from '../../services/invoiceService';
import type { Invoice, InvoiceItem } from '../../services/invoiceService';
import productService, { type Product } from '../../services/productService';
import templateService, { type Template } from '../../services/templateService';

export default function InvoiceCreator() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = !!id;

    const [customers, setCustomers] = useState<any[]>([]);
    const [customerSearch, setCustomerSearch] = useState('');
    const [templates, setTemplates] = useState<Template[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

    const [invoiceData, setInvoiceData] = useState<Partial<Invoice>>({
        customer_name: '',
        customer_email: '',
        customer_address: '',
        customer_link: undefined,
        template: undefined,
        tax_rate: 12, // Default 12% PH VAT
        status: 'DRAFT',
        items: [],
    });

    // Shopping Cart Search State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Product[]>([]);

    useEffect(() => {
        loadInitialData();
    }, []);

    const loadInitialData = async () => {
        setLoading(true);
        try {
            const [templatesData, productsData, customersData] = await Promise.all([
                templateService.listTemplates(),
                productService.listProducts({ is_active: true }),
                import('../../services/crmService').then(m => m.default.listCustomers())
            ]);
            setTemplates(templatesData);
            setProducts(productsData);
            setCustomers(customersData);

            if (isEdit && id) {
                const invoice = await invoiceService.getInvoice(Number(id));
                setInvoiceData(invoice);
            }
        } catch (error) {
            console.error('Failed to load initial data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectCustomer = (c: any) => {
        setInvoiceData({
            ...invoiceData,
            customer_link: c.id,
            customer_name: c.name,
            customer_email: c.email || '',
            customer_address: c.address || '',
        });
        setCustomerSearch(c.name);
        setShowCustomerDropdown(false);
    };

    const filteredCustomers = customerSearch.length > 0
        ? customers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()))
        : customers;

    // ... (existing helper methods: handleSearchProducts, addItem, removeItem, updateItem) ...

    const handleSearchProducts = (query: string) => {
        setSearchQuery(query);
        if (query.length > 1) {
            const results = products.filter(p =>
                p.name.toLowerCase().includes(query.toLowerCase()) ||
                p.sku.toLowerCase().includes(query.toLowerCase())
            );
            setSearchResults(results);
        } else {
            setSearchResults([]);
        }
    };

    const addItem = (product: Product) => {
        const newItem: InvoiceItem = {
            product: product.id!,
            product_name: product.name,
            description: product.name,
            quantity: 1,
            unit_price: product.default_price,
        };

        setInvoiceData(prev => ({
            ...prev,
            items: [...(prev.items || []), newItem]
        }));

        setSearchQuery('');
        setSearchResults([]);
    };

    const removeItem = (index: number) => {
        const newItems = [...(invoiceData.items || [])];
        newItems.splice(index, 1);
        setInvoiceData({ ...invoiceData, items: newItems });
    };

    const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
        const newItems = [...(invoiceData.items || [])];
        newItems[index] = { ...newItems[index], [field]: value };
        setInvoiceData({ ...invoiceData, items: newItems });
    };

    // Calculations
    const calculateSubtotal = () => {
        return (invoiceData.items || []).reduce((sum, item) => {
            return sum + (Number(item.quantity) * Number(item.unit_price));
        }, 0);
    };

    const subtotal = calculateSubtotal();
    const taxAmount = (subtotal * Number(invoiceData.tax_rate || 0)) / 100;
    const totalAmount = subtotal + taxAmount;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!invoiceData.items || invoiceData.items.length === 0) {
            alert('Please add at least one item to the invoice.');
            return;
        }

        setSaving(true);
        try {
            const dataToSave = {
                ...invoiceData,
                tax_rate: Number(invoiceData.tax_rate),
            } as Invoice;

            if (isEdit && id) {
                await invoiceService.updateInvoice(Number(id), dataToSave);
            } else {
                await invoiceService.createInvoice(dataToSave as any);
            }
            navigate('/invoices');
        } catch (error) {
            console.error('Failed to save invoice:', error);
            alert('Failed to save invoice. Please check the console.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading editor...</div>;

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">{isEdit ? 'Edit Invoice' : 'New Invoice'}</h1>
                <button onClick={() => navigate('/invoices')} className="text-gray-500 hover:text-gray-700">Cancel</button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Customer & Settings */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white p-6 rounded-lg shadow space-y-4">
                        <div className="flex justify-between items-center border-b pb-2">
                            <h2 className="font-semibold text-gray-700">Customer Details</h2>
                            <Link to="/customers/new" className="text-xs text-blue-600 hover:underline">New Customer</Link>
                        </div>

                        <div className="relative">
                            <label className="block text-sm font-medium mb-1">Select Customer</label>
                            <input
                                type="text"
                                className="w-full border rounded px-3 py-2 bg-blue-50/50"
                                placeholder="🔍 Search existing customers..."
                                value={customerSearch}
                                onChange={e => {
                                    setCustomerSearch(e.target.value);
                                    setShowCustomerDropdown(true);
                                }}
                                onFocus={() => setShowCustomerDropdown(true)}
                            />
                            {showCustomerDropdown && filteredCustomers.length > 0 && (
                                <div className="absolute z-20 w-full bg-white border shadow-xl rounded-b-lg mt-0 max-h-48 overflow-y-auto">
                                    {filteredCustomers.map(c => (
                                        <div
                                            key={c.id}
                                            className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-0"
                                            onClick={() => handleSelectCustomer(c)}
                                        >
                                            <div className="font-bold text-sm">{c.name}</div>
                                            <div className="text-[10px] text-gray-400">{c.email || 'No email'}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="pt-2">
                            <label className="block text-sm font-medium mb-1">Display Name *</label>
                            <input
                                required
                                type="text"
                                className="w-full border rounded px-3 py-2"
                                value={invoiceData.customer_name}
                                onChange={e => setInvoiceData({ ...invoiceData, customer_name: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Email</label>
                            <input
                                type="email"
                                className="w-full border rounded px-3 py-2"
                                value={invoiceData.customer_email}
                                onChange={e => setInvoiceData({ ...invoiceData, customer_email: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Address</label>
                            <textarea
                                className="w-full border rounded px-3 py-2"
                                rows={2}
                                value={invoiceData.customer_address}
                                onChange={e => setInvoiceData({ ...invoiceData, customer_address: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg shadow space-y-4">
                        <h2 className="font-semibold border-b pb-2 text-gray-700">Invoice Settings</h2>
                        <div>
                            <label className="block text-sm font-medium mb-1">Design Template</label>
                            <select
                                className="w-full border rounded px-3 py-2"
                                value={invoiceData.template || ''}
                                onChange={e => setInvoiceData({ ...invoiceData, template: e.target.value ? Number(e.target.value) : undefined })}
                            >
                                <option value="">Standard Design</option>
                                {templates.map(t => (
                                    <option key={t.id} value={t.id}>{t.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Tax Rate (%)</label>
                            <input
                                type="number"
                                step="0.01"
                                className="w-full border rounded px-3 py-2"
                                value={invoiceData.tax_rate}
                                onChange={e => setInvoiceData({ ...invoiceData, tax_rate: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Status</label>
                            <select
                                className="w-full border rounded px-3 py-2"
                                value={invoiceData.status}
                                onChange={e => setInvoiceData({ ...invoiceData, status: e.target.value as any })}
                            >
                                <option value="DRAFT">Draft</option>
                                <option value="FINAL">Finalize Immediately</option>
                            </select>
                            <p className="text-xs text-blue-600 mt-1 italic">
                                Finalizing will automatically deduct stock from inventory.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right Column: Shopping Cart (Items) */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h2 className="font-semibold mb-4 text-gray-700">Line Items</h2>

                        {/* Search Bar */}
                        <div className="relative mb-6">
                            <input
                                type="text"
                                placeholder="Search products by name or SKU to add..."
                                className="w-full border-2 border-blue-500 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-300 outline-none"
                                value={searchQuery}
                                onChange={e => handleSearchProducts(e.target.value)}
                            />
                            {searchResults.length > 0 && (
                                <div className="absolute z-10 w-full bg-white border rounded shadow-xl mt-1 max-h-60 overflow-y-auto">
                                    {searchResults.map(p => (
                                        <div
                                            key={p.id}
                                            className="p-3 hover:bg-blue-50 cursor-pointer flex justify-between items-center border-b last:border-0"
                                            onClick={() => addItem(p)}
                                        >
                                            <div>
                                                <div className="font-bold">{p.name}</div>
                                                <div className="text-xs text-gray-500">{p.sku} | In Stock: {p.current_stock}</div>
                                            </div>
                                            <div className="text-blue-600 font-bold">₱{parseFloat(p.default_price).toFixed(2)}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Items Table */}
                        <div className="overflow-x-auto min-h-[200px]">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b text-sm text-gray-500 text-left">
                                        <th className="pb-2">Description</th>
                                        <th className="pb-2 w-24">Qty</th>
                                        <th className="pb-2 w-32">Unit Price</th>
                                        <th className="pb-2 w-32">Total</th>
                                        <th className="pb-2 w-12"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {invoiceData.items?.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="py-8 text-center text-gray-400 italic">No items added yet. Search above to add items.</td>
                                        </tr>
                                    ) : (
                                        invoiceData.items?.map((item, idx) => (
                                            <tr key={idx} className="group hover:bg-gray-50">
                                                <td className="py-3">
                                                    <input
                                                        className="w-full bg-transparent border-b border-transparent focus:border-gray-200 outline-none"
                                                        value={item.description}
                                                        onChange={e => updateItem(idx, 'description', e.target.value)}
                                                    />
                                                </td>
                                                <td className="py-3">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        className="w-20 border rounded px-1 py-1"
                                                        value={item.quantity}
                                                        onChange={e => updateItem(idx, 'quantity', e.target.value)}
                                                        onFocus={e => e.target.select()}
                                                    />
                                                </td>
                                                <td className="py-3 italic">
                                                    ₱<input
                                                        type="number"
                                                        step="0.01"
                                                        className="w-24 bg-transparent border-b border-transparent focus:border-gray-200 outline-none"
                                                        value={item.unit_price}
                                                        onChange={e => updateItem(idx, 'unit_price', e.target.value)}
                                                        onFocus={e => e.target.select()}
                                                    />
                                                </td>
                                                <td className="py-3 font-medium">
                                                    ₱{(Number(item.quantity) * Number(item.unit_price)).toFixed(2)}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem(idx)}
                                                        className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        ✖
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Totals Section */}
                        <div className="mt-8 border-t pt-4 space-y-2">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span>₱{subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                                <span>Tax ({invoiceData.tax_rate}%)</span>
                                <span>₱{taxAmount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-xl font-bold pt-2 border-t text-blue-700">
                                <span>Total Amount</span>
                                <span>₱{totalAmount.toFixed(2)}</span>
                            </div>
                        </div>

                        <div className="mt-8">
                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 shadow-lg disabled:bg-gray-400"
                            >
                                {saving ? 'Saving...' : 'Save Invoice & Generate Layout'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}
