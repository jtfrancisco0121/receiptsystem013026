import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import CanvasEditor from './features/template-editor/CanvasEditor';
import ProductList from './features/products/ProductList';
import ProductForm from './features/products/ProductForm';
import StockAdjustment from './features/products/StockAdjustment';
import InvoiceList from './features/invoices/InvoiceList';
import InvoiceCreator from './features/invoices/InvoiceCreator';
import InvoiceDetail from './features/invoices/InvoiceDetail';
import InvoicePreview from './features/invoices/InvoicePreview';
import CustomerList from './features/crm/CustomerList';
import CustomerForm from './features/crm/CustomerForm';
import Dashboard from './features/dashboard/Dashboard';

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
                    <Route path="invoices/:id/print/:templateId" element={<InvoicePreview />} />
                    <Route path="customers" element={<CustomerList />} />
                    <Route path="customers/new" element={<CustomerForm />} />
                    <Route path="customers/:id/edit" element={<CustomerForm />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
