import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Store, Clock, CheckCircle2, XCircle, UtensilsCrossed, ArrowRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    dishes: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const [pendingRes, approvedRes, rejectedRes, productsRes] = await Promise.all([
          api.get('/admin/restaurants?status=PENDING'),
          api.get('/admin/restaurants?status=APPROVED'),
          api.get('/admin/restaurants?status=REJECTED'),
          api.get('/products'),
        ]);
        setStats({
          pending: pendingRes.data?.data?.restaurants?.length ?? 0,
          approved: approvedRes.data?.data?.restaurants?.length ?? 0,
          rejected: rejectedRes.data?.data?.restaurants?.length ?? 0,
          dishes: productsRes.data?.data?.products?.length ?? 0,
        });
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard summary');
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  const cards = [
    {
      label: 'Pending Restaurants',
      value: stats.pending,
      icon: Clock,
      bg: 'bg-orange-50 text-[#dc5318]',
    },
    {
      label: 'Approved Restaurants',
      value: stats.approved,
      icon: CheckCircle2,
      bg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Rejected Restaurants',
      value: stats.rejected,
      icon: XCircle,
      bg: 'bg-red-50 text-red-600',
    },
    {
      label: 'Published Dishes',
      value: stats.dishes,
      icon: UtensilsCrossed,
      bg: 'bg-blue-50 text-blue-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Live platform overview across restaurant applications and approved dishes
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white flex justify-center py-14 shadow-sm">
          <Loader2 className="h-7 w-7 animate-spin text-[#dc5318]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {cards.map(({ label, value, icon: Icon, bg }) => (
              <div
                key={label}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm flex items-center gap-4"
              >
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${bg}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500">{label}</p>
                  <p className="text-2xl font-extrabold text-gray-900">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[#dc5318] font-semibold text-sm">
                  <Store className="h-4 w-4" />
                  Restaurant Approvals
                </div>
                <h2 className="mt-2 text-lg font-bold text-gray-900">
                  {stats.pending} application{stats.pending === 1 ? '' : 's'} waiting for review
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Approve new partner restaurants or reject incomplete applications with feedback.
                </p>
              </div>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#dc5318] hover:text-[#b9410e]"
              >
                Review Restaurants
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[#dc5318] font-semibold text-sm">
                  <UtensilsCrossed className="h-4 w-4" />
                  Menu Management
                </div>
                <h2 className="mt-2 text-lg font-bold text-gray-900">
                  {stats.dishes} active dish{stats.dishes === 1 ? '' : 'es'} across approved restaurants
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Add, edit, or remove dishes for any approved restaurant on the platform.
                </p>
              </div>
              <Link
                to="/admin/products"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#dc5318] hover:text-[#b9410e]"
              >
                Manage Dishes
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
