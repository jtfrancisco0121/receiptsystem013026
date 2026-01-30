import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Stage, Layer, Rect, Text, Group } from 'react-konva';
import invoiceService from '../../services/invoiceService';
import templateService from '../../services/templateService';
import type { Invoice } from '../../services/invoiceService';
import type { Template, CanvasElement } from '../../services/templateService';

const PAGE_WIDTH = 794; // A4 at 96 DPI
const PAGE_HEIGHT = 1123;

export default function InvoicePreview() {
    const { id, templateId } = useParams();
    const navigate = useNavigate();
    const [invoice, setInvoice] = useState<Invoice | null>(null);
    const [template, setTemplate] = useState<Template | null>(null);
    const [loading, setLoading] = useState(true);
    const [printing, setPrinting] = useState(false);
    const [printImage, setPrintImage] = useState<string | null>(null);
    const stageRef = useRef<any>(null);

    useEffect(() => {
        if (id && templateId) {
            loadData();
        }
    }, [id, templateId]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [invoiceData, templateData] = await Promise.all([
                invoiceService.getInvoice(Number(id)),
                templateService.get(Number(templateId))
            ]);
            setInvoice(invoiceData);
            setTemplate(templateData);
        } catch (error) {
            console.error('Failed to load print preview data:', error);
        } finally {
            setLoading(false);
        }
    };

    const replaceTokens = (text: string): string => {
        if (!invoice) return text;
        const tokens: { [key: string]: string } = {
            'Invoice.Number': invoice.invoice_number || '',
            'Invoice.Date': new Date(invoice.date).toLocaleDateString(),
            'Invoice.Total': `₱${parseFloat(invoice.total_amount || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
            'Invoice.Subtotal': `₱${parseFloat(invoice.subtotal || '0').toLocaleString()}`,
            'Invoice.Tax': `₱${parseFloat(invoice.tax_amount || '0').toLocaleString()}`,
            'Customer.Name': invoice.customer_name || '',
            'Customer.Email': invoice.customer_email || '',
            'Customer.Address': invoice.customer_address || '',
            'Invoice.Notes': invoice.notes || '',
        };

        let result = text;
        Object.keys(tokens).forEach(key => {
            result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), tokens[key]);
        });
        return result;
    };

    const handlePrint = () => {
        // High-DPI Snapshot (3x resolution for crisp prints)
        if (stageRef.current) {
            const dataUrl = stageRef.current.toDataURL({ pixelRatio: 3 });
            setPrintImage(dataUrl);
            setPrinting(true);

            // Give time for image to render in DOM
            setTimeout(() => {
                window.print();
                setPrinting(false);
                setPrintImage(null);
            }, 150);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500 italic">Preparing document preview...</div>;
    if (!invoice || !template) return <div className="p-8 text-center text-red-500">Error loading invoice or template.</div>;

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col items-center">
            {/* Header / Controls - Hidden during print */}
            <div className={`p-8 w-full max-w-[794px] flex justify-between items-center print:hidden transition-opacity ${printing ? 'opacity-0' : 'opacity-100'}`}>
                <div>
                    <h1 className="text-xl font-bold text-gray-800">Print Preview</h1>
                    <p className="text-sm text-gray-500 italic">Template: {template.name}</p>
                </div>
                <div className="flex gap-4">
                    <button
                        onClick={() => navigate(`/invoices/${id}`)}
                        className="px-4 py-2 bg-white border rounded text-gray-600 hover:bg-gray-50 font-medium transition-colors"
                    >
                        Back
                    </button>
                    <button
                        onClick={handlePrint}
                        className="px-6 py-2 bg-blue-600 text-white rounded font-bold shadow-lg hover:bg-blue-700 flex items-center gap-2 transition-transform active:scale-95"
                    >
                        🖨️ Print Invoice
                    </button>
                </div>
            </div>

            {/* The A4 Document Area */}
            <div className="relative bg-white shadow-2xl mb-20 print:shadow-none print:m-0 print:p-0 print-area">
                {/* Visual Stage */}
                <div className={printing ? 'hidden' : 'block'}>
                    <Stage
                        width={PAGE_WIDTH}
                        height={PAGE_HEIGHT}
                        ref={stageRef}
                    >
                        <Layer>
                            <Rect width={PAGE_WIDTH} height={PAGE_HEIGHT} fill="white" />

                            <Group>
                                {template.canvas_data.elements.map((el: CanvasElement) => {
                                    if (el.type === 'variable' && el.variableName === 'Invoice.ItemsTable') {
                                        return (
                                            <Group key={el.id} x={el.x} y={el.y}>
                                                <Rect width={PAGE_WIDTH - el.x - 40} height={25} fill="#f3f4f6" />
                                                <Text text="Description" x={5} y={5} fontSize={12} fontStyle="bold" />
                                                <Text text="Qty" x={380} y={5} fontSize={12} fontStyle="bold" />
                                                <Text text="Price" x={450} y={5} fontSize={12} fontStyle="bold" />
                                                <Text text="Total" x={550} y={5} fontSize={12} fontStyle="bold" />

                                                {invoice.items.map((item, idx) => (
                                                    <Group key={idx} y={25 + (idx * 25)}>
                                                        <Text text={item.description} x={5} y={5} fontSize={11} width={370} />
                                                        <Text text={String(item.quantity)} x={380} y={5} fontSize={11} />
                                                        <Text text={parseFloat(String(item.unit_price)).toLocaleString()} x={450} y={5} fontSize={11} />
                                                        <Text text={parseFloat(String(item.total_price)).toLocaleString()} x={550} y={5} fontSize={11} fontStyle="bold" />
                                                        <Rect y={24} width={PAGE_WIDTH - el.x - 40} height={0.5} fill="#e5e7eb" />
                                                    </Group>
                                                ))}
                                            </Group>
                                        );
                                    }
                                    if (el.type === 'text' || el.type === 'variable') {
                                        return (
                                            <Text
                                                key={el.id}
                                                x={el.x}
                                                y={el.y}
                                                text={replaceTokens(el.text || '')}
                                                fontSize={el.fontSize}
                                                fill={el.fill}
                                                fontFamily="sans-serif"
                                            />
                                        );
                                    } else if (el.type === 'shape') {
                                        return (
                                            <Rect
                                                key={el.id}
                                                x={el.x}
                                                y={el.y}
                                                width={el.width}
                                                height={el.height}
                                                fill={el.fill}
                                            />
                                        );
                                    }
                                    return null;
                                })}
                            </Group>
                        </Layer>
                    </Stage>
                </div>

                {/* Print Snapshot */}
                {printImage && (
                    <img
                        src={printImage}
                        alt="To Print"
                        className="w-[794px] h-[1123px] block"
                    />
                )}
            </div>

            {/* Print CSS */}
            <style>{`
                @media print {
                    body * {
                        visibility: hidden;
                        margin: 0 !important;
                    }
                    .print-area, .print-area * {
                        visibility: visible;
                    }
                    .print-area {
                        position: fixed;
                        left: 0;
                        top: 0;
                        width: 100%;
                        height: 100%;
                        display: block !important;
                    }
                    img {
                        width: 100% !important;
                        height: auto !important;
                    }
                    @page {
                        size: A4;
                        margin: 0;
                    }
                }
            `}</style>
        </div>
    );
}
