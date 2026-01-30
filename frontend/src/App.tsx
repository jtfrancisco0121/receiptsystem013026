import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import CanvasEditor from './features/template-editor/CanvasEditor';
import ProductList from './features/products/ProductList';
import ProductForm from './features/products/ProductForm';
import StockAdjustment from './features/products/StockAdjustment';
import InvoiceList from './features/invoices/InvoiceList';
import InvoiceCreator from './features/invoices/InvoiceCreator';
import InvoiceDetail from './features/invoices/InvoiceDetail';

function Dashboard() {
    return (
        <div className="p-8 max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-6">Welcome Back</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded shadow border-l-4 border-blue-500">
                    <h3 className="text-xl font-bold mb-2">Create New Template</h3>
                    <p className="text-gray-600 mb-4">Design your invoice layout from scratch using the blank canvas.</p>
                    <a href="/templates/new" className="inline-block bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Open Editor</a>
                </div>

                <div className="bg-white p-6 rounded shadow border-l-4 border-green-500">
                    <h3 className="text-xl font-bold mb-2">Manage Products</h3>
                    <p className="text-gray-600 mb-4">Add and manage your product inventory.</p>
                    <a href="/products" className="inline-block bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">View Products</a>
                </div>

                <div className="bg-white p-6 rounded shadow border-l-4 border-purple-500">
                    <h3 className="text-xl font-bold mb-2">Create Invoice</h3>
                    <p className="text-gray-600 mb-4">Generate new sales invoices and track payments.</p>
                    <a href="/invoices/new" className="inline-block bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">New Invoice</a>
                </div>

                <div className="bg-white p-6 rounded shadow border-l-4 border-orange-500">
                    <h3 className="text-xl font-bold mb-2">Invoice List</h3>
                    <p className="text-gray-600 mb-4">View and manage all your historical invoices.</p>
                    <a href="/invoices" className="inline-block bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700">View Invoices</a>
                </div>
            </div>
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<MainLayout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="templates/new" element={<CanvasEditor />} />
                    <Route path="products" element={<ProductList />} />
                    <Route path="products/new" element={<ProductForm />} />
                    <Route path="products/:id/edit" element={<ProductForm />} />
                    <Route path="products/:id/stock" element={<StockAdjustment />} />
                    <Route path="invoices" element={<InvoiceList />} />
                    <Route path="invoices/new" element={<InvoiceCreator />} />
                    <Route path="invoices/:id" element={<InvoiceDetail />} />
                    <Route path="invoices/:id/edit" element={<InvoiceCreator />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
