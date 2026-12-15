import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  Utensils,
  ArrowRight,
  ShoppingBag,
  Loader2,
  Store,
  CalendarDays,
} from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  PENDING: 'bg-yellow-50 text-yellow-700',
  CONFIRMED: 'bg-blue-50 text-blue-700',
  PREPARING: 'bg-orange-50 text-orange-700',
  OUT_FOR_DELIVERY: 'bg-indigo-50 text-indigo-700',
  DELIVERED: 'bg-green-50 text-green-700',
  CANCELLED: 'bg-red-50 text-red-700',
  FAILED: 'bg-red-50 text-red-700',
};

const COMPLETED_STATUSES = [
  'DELIVERED',
  'CANCELLED',
  'FAILED',
];

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';

  return new Date(dateStr).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function UserOrder() {
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchRecentOrders = async () => {
      try {
        const { data } = await api.get('/orders/recent');
        setRecentOrders(data?.data?.orders || []);
      } catch (err) {
        setError(true);
        toast.error(
          err.response?.data?.message ||
          'Failed to fetch recent orders'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRecentOrders();
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          My Orders
        </h1>

        <p className="mt-1.5 text-sm text-gray-500">
          View and track your recent food orders.
        </p>
      </div>

      {/* Orders Card */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">

        {/* Card Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-5 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Orders
          </h2>

          {!loading && !error && (
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              {recentOrders.length} order
              {recentOrders.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {loading ? (

          /* Loading State */
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <Loader2 className="h-8 w-8 animate-spin text-[#dc5318]" />

            <p className="text-sm text-gray-500">
              Loading your orders...
            </p>
          </div>

        ) : error ? (

          /* Error State */
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-red-600">
              Unable to load your orders.
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Please refresh the page and try again.
            </p>
          </div>

        ) : recentOrders.length === 0 ? (

          /* Empty State */
          <div className="text-center py-16 px-4">

            <div className="w-20 h-20 mx-auto rounded-full bg-orange-50 flex items-center justify-center mb-4">
              <ShoppingBag className="w-9 h-9 text-[#dc5318]" />
            </div>

            <h3 className="text-lg font-semibold text-gray-900">
              No orders yet
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Your delicious food orders will appear here.
            </p>

            <Link
              to="/"
              className="inline-flex items-center gap-2 mt-5 rounded-xl bg-[#dc5318] px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 transition-colors"
            >
              Explore Menu
              <ArrowRight className="w-4 h-4" />
            </Link>

          </div>

        ) : (

          /* Orders List */
          <div className="divide-y divide-gray-100">

            {recentOrders.map((order) => {
              const orderId = order.id || order.orderId;

              const productNames = order.items
                ?.map((item) => item.product?.name)
                .filter(Boolean)
                .join(', ');

              const restaurantNames = [
                ...new Set(
                  (order.items || [])
                    .map((item) => item.product?.restaurant?.name)
                    .filter(Boolean)
                ),
              ].join(', ');

              const isCompleted = COMPLETED_STATUSES.includes(
                order.status
              );

              return (
                <div
                  key={orderId}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-5 sm:px-6 py-5 hover:bg-gray-50/60 transition-colors"
                >

                  {/* Order Information */}
                  <div className="flex items-center gap-4 min-w-0">

                    {/* Food Icon */}
                    <div className="w-14 h-14 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
                      <Utensils className="w-6 h-6 text-[#dc5318]" />
                    </div>

                    <div className="min-w-0">

                      {/* Product Names */}
                      <p className="text-sm sm:text-base font-semibold text-gray-900 truncate">
                        {productNames || 'Food Order'}
                      </p>

                      {/* Restaurant Name */}
                      <div className="flex items-center gap-1.5 mt-1 text-sm text-gray-600">
                        <Store className="w-3.5 h-3.5 shrink-0" />

                        <span className="truncate">
                          {restaurantNames || 'Restaurant'}
                        </span>
                      </div>

                      {/* Order Date */}
                      <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-400">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {formatDate(order.createdAt)}
                      </div>

                    </div>
                  </div>

                  {/* Price, Status and Action */}
                  <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">

                    <div className="sm:text-right space-y-1.5">

                      {/* Total Amount */}
                      <p className="text-base font-bold text-gray-900">
                        ₹{Number(order.totalAmount || 0).toFixed(2)}
                      </p>

                      {/* Order Status */}
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          STATUS_COLORS[order.status] ||
                          'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {order.status?.replaceAll('_', ' ') || 'Unknown'}
                      </span>

                    </div>

                    {/* Track Order */}
                    <Link
                      to={`/orders/${orderId}/status`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 px-3 py-2 text-xs font-semibold text-[#dc5318] hover:bg-orange-50 transition-colors whitespace-nowrap"
                    >
                      {isCompleted ? 'View Details' : 'Track Order'}

                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
