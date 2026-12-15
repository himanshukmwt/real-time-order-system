
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  Package,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import toast from 'react-hot-toast';

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function truncateId(id) {
  if (!id) return '';
  if (id.length <= 12) return id;
  return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

// Deterministic color based on name
const avatarColors = [
  'bg-brand-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-cyan-600',
  'bg-violet-600',
  'bg-teal-600',
  'bg-pink-600',
];


export default function UserOrder() {
    const [recentOrders, setRecentOrders] = useState([]);
    const [loading, setLoading] = useState(true);

  useEffect(() => {
  const fetchRecentOrders = async () => {
    try {
      const { data } = await api.get('/orders/recent');
      setRecentOrders(data?.data?.orders || []);
    } catch (err) {
      toast.error('Failed to fetch recent orders');
    } finally {
      setLoading(false);
    }
  };

  fetchRecentOrders();
}, []);


  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* My Orders */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">My Recent Orders</h2>
          {recentOrders.length > 0 && (
            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
              {recentOrders.length} order{recentOrders.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {loading ? (
            <div className="py-12 text-center text-gray-500">
                Loading orders...
            </div>
            ) : recentOrders.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">No orders yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              When you place orders, they&apos;ll appear here.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium text-brand-600 hover:text-brand-500 transition-colors"
            >
              Start shopping
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentOrders.map((order, idx) => (
              <div
                key={order.orderId || idx}
                className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center shrink-0">
                    <Package className="w-4.5 h-4.5 text-brand-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {order?.items?.[0]?.product?.name}  ({order?.items?.[0]?.product?.restaurant?.name})
                    </p>
                    <p className="text-xs text-gray-500">{formatDate(order.createdAt)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-sm font-semibold text-gray-900">
                    ${Number(order.totalAmount || 0).toFixed(2)}
                  </span>
                  <Link
                    to={`/orders/${order.orderId}/status`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-500 transition-colors"
                  >
                    Track
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
