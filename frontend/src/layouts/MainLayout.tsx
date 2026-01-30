import { Outlet, Link } from 'react-router-dom';

export default function MainLayout() {
    return (
        <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
            <header className="bg-white shadow p-4 flex justify-between items-center z-10">
                <h1 className="text-xl font-bold text-gray-800">Invoice System</h1>
                <nav className="space-x-4">
                    <Link to="/" className="text-gray-600 hover:text-blue-600">Dashboard</Link>
                    <Link to="/products" className="text-gray-600 hover:text-blue-600">Products</Link>
                    <Link to="/customers" className="text-gray-600 hover:text-blue-600">Customers</Link>
                    <Link to="/invoices" className="text-gray-600 hover:text-blue-600">Invoices</Link>
                    <Link to="/templates/new" className="text-blue-600 font-medium">New Template</Link>
                </nav>
            </header>
            <main className="flex-1 overflow-hidden relative">
                <Outlet />
            </main>
        </div>
    );
}
