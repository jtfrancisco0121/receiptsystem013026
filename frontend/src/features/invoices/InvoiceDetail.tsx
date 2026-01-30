import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import invoiceService from '../../services/invoiceService';
import type { Invoice } from '../../services/invoiceService';
import templateService from '../../services/templateService';
import type { Template } from '../../services/templateService';

export default function InvoiceDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [invoice, setInvoice] = useState<Invoice | null>(null);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loading, setLoading] = useState(true);
    const [finalizing, setFinalizing] = useState(false);
    const [showTemplatePicker, setShowTemplatePicker] = useState(false);

    useEffect(() => {
        if (id) {
            loadInvoice();
            loadTemplates();
        }
    }, [id]);

    const loadInvoice = async () => {
        setLoading(true);
        try {
            const data = await invoiceService.getInvoice(Number(id));
            setInvoice(data);
        } catch (error) {
            console.error('Failed to load invoice:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadTemplates = async () => {
        try {
            const data = await templateService.listTemplates();
            setTemplates(data);
        } catch (error) {
            console.error('Failed to load templates:', error);
        }
    };

    const handlePrintClick = () => {
        if (templates.length === 0) {
            alert('Please create at least one template first in the Template Editor.');
            navigate('/templates/new');
            return;
        }

        if (invoice?.template) {
            navigate(`/invoices/${id}/print/${invoice.template}`);
        } else if (templates.length === 1) {
            navigate(`/invoices/${id}/print/${templates[0].id}`);
        } else {
            setShowTemplatePicker(true);
        }
    };

    const handleFinalize = async () => {
        if (!invoice || !id) return;
        if (!window.confirm('Are you sure you want to finalize this invoice? This will deduct items from stock and cannot be undone (except by cancellation).')) return;

        setFinalizing(true);
        try {
            await invoiceService.finalizeInvoice(Number(id));
            await loadInvoice();
            alert('Invoice finalized and inventory updated!');
        } catch (error) {
            console.error('Finalization failed:', error);
            alert('Failed to finalize invoice.');
        } finally {
            setFinalizing(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading invoice details...</div>;
    if (!invoice) return <div className="p-8 text-center text-red-500">Invoice not found.</div>;

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Invoice: {invoice.invoice_number}</h1>
                <div className="space-x-3">
                    <button onClick={() => navigate('/invoices')} className="text-gray-500 hover:text-gray-700">Back to List</button>
                    {invoice.status === 'DRAFT' && (
                        <>
                            <Link to={`/invoices/${invoice.id}/edit`} className="bg-blue-100 text-blue-700 px-4 py-2 rounded hover:bg-blue-200">Edit</Link>
                            <button
                                onClick={handleFinalize}
                                disabled={finalizing}
                                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:bg-gray-400"
                            >
                                {finalizing ? 'Finalizing...' : 'Finalize & Deduct Stock'}
                            </button>
                        </>
                    )}
                    <button
                        onClick={handlePrintClick}
                        className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
                    >
                        Print / PDF
                    </button>
                </div>
            </div>

            {/* Template Picker Modal */}
            {showTemplatePicker && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
                        <h2 className="text-xl font-bold mb-4">Select Template</h2>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                            {templates.map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => navigate(`/invoices/${id}/print/${t.id}`)}
                                    className="w-full text-left p-3 hover:bg-blue-50 border rounded transition-colors"
                                >
                                    <div className="font-bold">{t.name}</div>
                                    <div className="text-sm text-gray-500">{t.description}</div>
                                </button>
                            ))}
                        </div>
                        <button
                            onClick={() => setShowTemplatePicker(false)}
                            className="mt-4 w-full text-center py-2 text-gray-500 hover:text-gray-700 font-medium"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
                {/* Invoice Header Details */}
                <div className="p-8 border-b bg-gray-50 grid grid-cols-2 gap-8">
                    <div>
                        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Customer</h2>
                        <div className="text-lg font-bold text-gray-800">{invoice.customer_name}</div>
                        <div className="text-gray-600">{invoice.customer_email}</div>
                        <div className="text-gray-500 mt-2 whitespace-pre-wrap">{invoice.customer_address}</div>
                    </div>
                    <div className="text-right">
                        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Invoice Info</h2>
                        <div className="text-sm font-medium">Date: {new Date(invoice.date).toLocaleDateString()}</div>
                        <div className="text-sm font-medium mt-1">Status:
                            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${invoice.status === 'DRAFT' ? 'bg-gray-200' : 'bg-green-200 text-green-800'
                                }`}>
                                {invoice.status}
                            </span>
                        </div>
                        <div className="text-sm font-medium mt-1">Design: {invoice.template_name || 'Standard'}</div>
                    </div>
                </div>

                {/* Invoice Items Table */}
                <div className="p-0">
                    <table className="w-full">
                        <thead className="bg-gray-100 border-b">
                            <tr className="text-left text-xs font-bold text-gray-500 uppercase">
                                <th className="px-8 py-4">Description</th>
                                <th className="px-8 py-4 w-32 text-right">Qty</th>
                                <th className="px-8 py-4 w-40 text-right">Unit Price</th>
                                <th className="px-8 py-4 w-40 text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {invoice.items.map((item, idx) => (
                                <tr key={idx} className="text-sm">
                                    <td className="px-8 py-4 font-medium">{item.description}</td>
                                    <td className="px-8 py-4 text-right">{item.quantity}</td>
                                    <td className="px-8 py-4 text-right">₱{parseFloat(String(item.unit_price)).toFixed(2)}</td>
                                    <td className="px-8 py-4 text-right font-bold">₱{parseFloat(String(item.total_price)).toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals Section */}
                <div className="p-8 bg-gray-50 flex justify-end">
                    <div className="w-64 space-y-3">
                        <div className="flex justify-between text-sm text-gray-600">
                            <span>Subtotal</span>
                            <span>₱{parseFloat(invoice.subtotal || '0').toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm text-gray-600">
                            <span>Tax ({invoice.tax_rate}%)</span>
                            <span>₱{parseFloat(invoice.tax_amount || '0').toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold border-t pt-3 text-blue-900">
                            <span>Total</span>
                            <span>₱{parseFloat(invoice.total_amount || '0').toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                {/* Notes */}
                {invoice.notes && (
                    <div className="p-8 border-t text-sm">
                        <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">Notes</h3>
                        <p className="text-gray-600 italic">"{invoice.notes}"</p>
                    </div>
                )}
            </div>
        </div>
    );
}
