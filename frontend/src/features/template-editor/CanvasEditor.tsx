import { Stage, Layer, Rect, Text, Group, Transformer } from 'react-konva';
import { useState, useRef, useEffect } from 'react';
import type Konva from 'konva';
import templateService from '../../services/templateService';

// A4 dimensions at 96 DPI (approx)
const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;

interface CanvasElement {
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

export default function CanvasEditor() {
    const [scale, setScale] = useState(0.8);
    const [elements, setElements] = useState<CanvasElement[]>([
        {
            id: 'sample-1',
            type: 'text',
            x: PAGE_WIDTH - 200,
            y: 50,
            text: 'INVOICE',
            fontSize: 40,
            fill: 'black',
        },
    ]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [templateName, setTemplateName] = useState('Untitled Template');
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState('');
    const transformerRef = useRef<Konva.Transformer>(null);
    const layerRef = useRef<Konva.Layer>(null);

    // Update transformer when selection changes
    useEffect(() => {
        if (selectedId && transformerRef.current && layerRef.current) {
            const selectedNode = layerRef.current.findOne(`#${selectedId}`);
            if (selectedNode) {
                transformerRef.current.nodes([selectedNode]);
                transformerRef.current.getLayer()?.batchDraw();
            }
        }
    }, [selectedId]);

    const handleZoom = (delta: number) => {
        setScale((s) => Math.max(0.1, Math.min(3, s + delta)));
    };

    const addElement = (type: CanvasElement['type'], variableName?: string) => {
        const newElement: CanvasElement = {
            id: `element-${Date.now()}`,
            type,
            x: 100,
            y: 100,
            fill: type === 'variable' ? '#3b82f6' : '#000000',
        };

        if (type === 'text') {
            newElement.text = 'New Text';
            newElement.fontSize = 16;
        } else if (type === 'variable' && variableName) {
            newElement.text = `{${variableName}}`;
            newElement.fontSize = 16;
            newElement.variableName = variableName;
        } else if (type === 'shape') {
            newElement.width = 100;
            newElement.height = 100;
            newElement.fill = '#e5e7eb';
        }

        setElements([...elements, newElement]);
        setSelectedId(newElement.id);
    };

    const updateElement = (id: string, updates: Partial<CanvasElement>) => {
        setElements(elements.map((el) => (el.id === id ? { ...el, ...updates } : el)));
    };

    const deleteSelected = () => {
        if (selectedId) {
            setElements(elements.filter((el) => el.id !== selectedId));
            setSelectedId(null);
        }
    };

    const saveTemplate = async () => {
        setIsSaving(true);
        setSaveMessage('');
        try {
            const templateData = {
                name: templateName,
                description: 'Canvas template',
                canvas_data: {
                    elements,
                    scale,
                },
            };
            await templateService.create(templateData);
            setSaveMessage('✓ Template saved successfully!');
            setTimeout(() => setSaveMessage(''), 3000);
        } catch (error) {
            console.error('Failed to save template:', error);
            setSaveMessage('✗ Failed to save template');
        } finally {
            setIsSaving(false);
        }
    };

    // Handle keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
                e.preventDefault();
                deleteSelected();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedId]);

    return (
        <div className="h-full flex flex-col md:flex-row bg-gray-200">
            {/* Toolbox */}
            <div className="w-full md:w-64 bg-white shadow-lg p-4 flex flex-col gap-4 z-20 overflow-y-auto">
                <h2 className="font-bold text-lg border-b pb-2">Toolbox</h2>

                <div className="space-y-2">
                    <p className="text-xs text-gray-500 uppercase font-semibold">Base Elements</p>
                    <button
                        onClick={() => addElement('text')}
                        className="w-full p-2 bg-gray-50 border rounded text-left hover:bg-gray-100 flex items-center gap-2"
                    >
                        🔤 Text Block
                    </button>
                    <button
                        onClick={() => addElement('shape')}
                        className="w-full p-2 bg-gray-50 border rounded text-left hover:bg-gray-100 flex items-center gap-2"
                    >
                        ⬜ Shape
                    </button>
                </div>

                <div className="space-y-2 mt-4">
                    <p className="text-xs text-gray-500 uppercase font-semibold">Data Variables</p>
                    <button
                        onClick={() => addElement('variable', 'Customer.Name')}
                        className="w-full p-2 bg-blue-50 border border-blue-100 rounded text-left hover:bg-blue-100 text-blue-800 text-sm"
                    >
                        {`{Customer.Name}`}
                    </button>
                    <button
                        onClick={() => addElement('variable', 'Invoice.Date')}
                        className="w-full p-2 bg-blue-50 border border-blue-100 rounded text-left hover:bg-blue-100 text-blue-800 text-sm"
                    >
                        {`{Invoice.Date}`}
                    </button>
                    <button
                        onClick={() => addElement('variable', 'Invoice.Total')}
                        className="w-full p-2 bg-blue-50 border border-blue-100 rounded text-left hover:bg-blue-100 text-blue-800 text-sm"
                    >
                        {`{Invoice.Total}`}
                    </button>
                    <button
                        onClick={() => addElement('variable', 'Invoice.Subtotal')}
                        className="w-full p-2 bg-blue-50 border border-blue-100 rounded text-left hover:bg-blue-100 text-blue-800 text-sm"
                    >
                        {`{Invoice.Subtotal}`}
                    </button>
                    <button
                        onClick={() => addElement('variable', 'Invoice.Tax')}
                        className="w-full p-2 bg-blue-50 border border-blue-100 rounded text-left hover:bg-blue-100 text-blue-800 text-sm"
                    >
                        {`{Invoice.Tax}`}
                    </button>
                    <button
                        onClick={() => addElement('variable', 'Invoice.ItemsTable')}
                        className="w-full p-2 bg-blue-50 border border-blue-100 rounded text-left hover:bg-blue-100 text-blue-800 text-sm"
                    >
                        {`{Invoice.ItemsTable}`}
                    </button>
                    <button
                        onClick={() => addElement('variable', 'Invoice.Notes')}
                        className="w-full p-2 bg-blue-50 border border-blue-100 rounded text-left hover:bg-blue-100 text-blue-800 text-sm"
                    >
                        {`{Invoice.Notes}`}
                    </button>
                </div>

                {selectedId && (
                    <div className="mt-4 pt-4 border-t">
                        <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Selected Element</p>
                        <button
                            onClick={deleteSelected}
                            className="w-full p-2 bg-red-50 border border-red-200 rounded text-left hover:bg-red-100 text-red-700 text-sm"
                        >
                            🗑️ Delete (Del)
                        </button>
                    </div>
                )}

                {/* Save Template Section */}
                <div className="mt-auto pt-4 border-t space-y-2">
                    <p className="text-xs text-gray-500 uppercase font-semibold">Save Template</p>
                    <input
                        type="text"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        placeholder="Template name"
                        className="w-full p-2 border rounded text-sm"
                    />
                    <button
                        onClick={saveTemplate}
                        disabled={isSaving}
                        className="w-full p-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400 text-sm font-medium"
                    >
                        {isSaving ? 'Saving...' : '💾 Save Template'}
                    </button>
                    {saveMessage && (
                        <p className={`text-xs ${saveMessage.includes('✓') ? 'text-green-600' : 'text-red-600'}`}>
                            {saveMessage}
                        </p>
                    )}
                </div>
            </div>

            {/* Canvas Workspace */}
            <div className="flex-1 overflow-hidden relative flex items-center justify-center bg-gray-200">
                {/* Toolbar */}
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-white rounded-full shadow px-4 py-2 flex gap-4 z-30">
                    <button onClick={() => handleZoom(-0.1)} className="hover:bg-gray-100 px-2 rounded">
                        -
                    </button>
                    <span className="text-sm font-mono">{Math.round(scale * 100)}%</span>
                    <button onClick={() => handleZoom(0.1)} className="hover:bg-gray-100 px-2 rounded">
                        +
                    </button>
                </div>

                {/* The Konva Stage */}
                <Stage
                    width={window.innerWidth}
                    height={window.innerHeight}
                    onClick={(e) => {
                        // Deselect when clicking on empty area
                        if (e.target === e.target.getStage()) {
                            setSelectedId(null);
                        }
                    }}
                >
                    <Layer ref={layerRef}>
                        {/* The "Paper" Group */}
                        <Group x={50} y={50} scaleX={scale} scaleY={scale}>
                            {/* Paper Background */}
                            <Rect
                                width={PAGE_WIDTH}
                                height={PAGE_HEIGHT}
                                fill="white"
                                shadowColor="black"
                                shadowBlur={10}
                                shadowOpacity={0.1}
                                shadowOffsetX={2}
                                shadowOffsetY={2}
                            />

                            {/* Grid Lines */}
                            {[...Array(10)].map((_, i) => (
                                <Rect
                                    key={i}
                                    x={0}
                                    y={i * (PAGE_HEIGHT / 10)}
                                    width={PAGE_WIDTH}
                                    height={1}
                                    fill="#f0f0f0"
                                />
                            ))}

                            {/* Render Elements */}
                            {elements.map((element) => {
                                if (element.type === 'text' || element.type === 'variable') {
                                    return (
                                        <Text
                                            key={element.id}
                                            id={element.id}
                                            text={element.text}
                                            x={element.x}
                                            y={element.y}
                                            fontSize={element.fontSize}
                                            fill={element.fill}
                                            draggable
                                            onClick={() => setSelectedId(element.id)}
                                            onDragEnd={(e) => {
                                                updateElement(element.id, {
                                                    x: e.target.x(),
                                                    y: e.target.y(),
                                                });
                                            }}
                                        />
                                    );
                                } else if (element.type === 'shape') {
                                    return (
                                        <Rect
                                            key={element.id}
                                            id={element.id}
                                            x={element.x}
                                            y={element.y}
                                            width={element.width}
                                            height={element.height}
                                            fill={element.fill}
                                            draggable
                                            onClick={() => setSelectedId(element.id)}
                                            onDragEnd={(e) => {
                                                updateElement(element.id, {
                                                    x: e.target.x(),
                                                    y: e.target.y(),
                                                });
                                            }}
                                        />
                                    );
                                }
                                return null;
                            })}
                        </Group>

                        {/* Transformer for selected element */}
                        <Transformer ref={transformerRef} />
                    </Layer>
                </Stage>
            </div>
        </div>
    );
}
