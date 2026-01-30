import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import invoiceService from '../../services/invoiceService';
import productService from '../../services/productService';
import { Link } from 'react-router-dom';

export default function Dashboard() {
    const [stats, setStats] = useState<any>(null);
    const [lowStock, setLowStock] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            // Fetch stats from our new endpoint
            const statsData = await (invoiceService as any).getStats(); // Need to add to service
            setStats(statsData);

            // Fetch low stock products
            const lowStockData = await productService.getLowStockProducts();
            setLowStock(lowStockData);
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading Dashboard...</div>;

    return (
        <div className="p-6 space-y-8 max-w-7xl mx-auto">
            <header>
                <h1 className="text-3xl font-bold text-gray-800 tracking-tight">System Overview</h1>
                <p className="text-gray-500">Real-time business performance and inventory alerts.</p>
            </header>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Today's Revenue"
                    value={`₱${parseFloat(stats?.today?.revenue || '0').toLocaleString()}`}
                    trend={stats?.today?.comparison_yesterday >= 0 ? 'up' : 'down'}
                    trendValue={`₱${Math.abs(stats?.today?.comparison_yesterday || 0).toLocaleString()} vs yesterday`}
                    color="blue"
                />
                <StatCard
                    title="Invoices Today"
                    value={stats?.today?.count || 0}
                    subtitle="Total finalized sales"
                    color="purple"
                />
                <StatCard
                    title="Low Stock Items"
                    value={stats?.low_stock_count || 0}
                    subtitle="Products needing restock"
                    color="orange"
                    link="/products"
                    alert={stats?.low_stock_count > 0}
                />
                <StatCard
                    title="Total Products"
                    value="Dashboard" // Placeholder for now, could fetch total count
                    subtitle="Navigation hub"
                    color="green"
                    link="/products"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Sales Trend Chart */}
                <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h2 className="text-lg font-bold mb-6 text-gray-700">30-Day Sales Trend</h2>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minHeight={300}>
                            <AreaChart data={stats?.trend || []}>
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis
                                    dataKey="day"
                                    tick={{ fontSize: 12 }}
                                    tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    tick={{ fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(val) => `₱${val}`}
                                />
                                <Tooltip
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#3b82f6"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorRevenue)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Low Stock Alerts */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-lg font-bold text-gray-700">Inventory Alerts</h2>
                        <Link to="/products" className="text-xs text-blue-600 font-medium hover:underline">View All</Link>
                    </div>
                    <div className="space-y-4">
                        {lowStock.length === 0 ? (
                            <p className="text-sm text-gray-400 italic text-center py-8">All items are sufficiently stocked.</p>
                        ) : (
                            lowStock.slice(0, 5).map(product => (
                                <div key={product.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <div>
                                        <div className="text-sm font-bold text-gray-800">{product.name}</div>
                                        <div className="text-xs text-gray-500">Stock: {product.current_stock} / Min: {product.reorder_level}</div>
                                    </div>
                                    <Link
                                        to={`/products/${product.id}/stock`}
                                        className="px-2 py-1 bg-white border border-orange-200 text-orange-600 text-[10px] font-bold rounded uppercase hover:bg-orange-50"
                                    >
                                        Restock
                                    </Link>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-lg font-bold mb-6 text-gray-700">Recent Sales Activity</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-xs font-bold text-gray-400 uppercase tracking-widest border-b">
                                <th className="pb-4">Invoice #</th>
                                <th className="pb-4">Customer</th>
                                <th className="pb-4">Date</th>
                                <th className="pb-4 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {stats?.recent_sales?.map((invoice: any) => (
                                <tr key={invoice.id} className="group hover:bg-gray-50 transition-colors">
                                    <td className="py-4 font-mono text-sm font-bold text-blue-600">
                                        <Link to={`/invoices/${invoice.id}`}>{invoice.invoice_number}</Link>
                                    </td>
                                    <td className="py-4 text-sm text-gray-700">{invoice.customer_name}</td>
                                    <td className="py-4 text-sm text-gray-500">{new Date(invoice.date).toLocaleDateString()}</td>
                                    <td className="py-4 text-sm font-bold text-right">₱{parseFloat(invoice.total_amount).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function StatCard({ title, value, trend, trendValue, subtitle, color, link, alert }: any) {
    const colors: any = {
        blue: 'border-blue-500 text-blue-600',
        purple: 'border-purple-500 text-purple-600',
        orange: 'border-orange-500 text-orange-600',
        green: 'border-green-500 text-green-600'
    };

    const Content = (
        <div className={`bg-white p-6 rounded-xl shadow-sm border-t-4 ${colors[color]} ${alert ? 'bg-orange-50/30' : ''}`}>
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-1">{title}</h3>
            <div className="text-2xl font-black text-gray-800">{value}</div>
            {trend && (
                <div className={`text-xs mt-2 font-medium ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                    {trend === 'up' ? '▲' : '▼'} {trendValue}
                </div>
            )}
            {subtitle && <div className="text-xs text-gray-400 mt-1">{subtitle}</div>}
        </div>
    );

    return link ? <Link to={link}>{Content}</Link> : Content;
}
