import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Check,
  X,
  Store,
  Loader2,
  Clock,
  CheckCircle2,
  XCircle,
  User,
  Mail,
} from 'lucide-react';
import api from '../../api/axios';

const STATUS_TABS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

const STATUS_PILL = {
  PENDING: {
    label: 'Pending Review',
    classes: 'bg-orange-50 text-[#dc5318] border border-orange-200/80',
    icon: Clock,
  },
  APPROVED: {
    label: 'Approved',
    classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    icon: CheckCircle2,
  },
  REJECTED: {
    label: 'Rejected',
    classes: 'bg-red-50 text-red-700 border border-red-200/80',
    icon: XCircle,
  },
};

export default function AdminRestaurants() {
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [restaurantsByStatus, setRestaurantsByStatus] = useState({
    PENDING: [],
    APPROVED: [],
    REJECTED: [],
  });
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchAllStatuses = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingRes, approvedRes, rejectedRes] = await Promise.all([
        api.get('/admin/restaurants?status=PENDING'),
        api.get('/admin/restaurants?status=APPROVED'),
        api.get('/admin/restaurants?status=REJECTED'),
      ]);

      setRestaurantsByStatus({
        PENDING: pendingRes.data?.data?.restaurants || [],
        APPROVED: approvedRes.data?.data?.restaurants || [],
        REJECTED: rejectedRes.data?.data?.restaurants || [],
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load restaurants');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllStatuses();
  }, [fetchAllStatuses]);

  const handleApprove = async (restaurant) => {
    setActionId(restaurant.id);
    try {
      const { data } = await api.patch(`/admin/restaurants/${restaurant.id}/approve`);
      toast.success(data.message || `"${restaurant.name}" approved`);
      await fetchAllStatuses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve restaurant');
    } finally {
      setActionId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      toast.error('Rejection reason is required');
      return;
    }

    setActionId(rejectTarget.id);
    try {
      const { data } = await api.patch(`/admin/restaurants/${rejectTarget.id}/reject`, {
        reason: rejectReason.trim(),
      });
      toast.success(data.message || `"${rejectTarget.name}" rejected`);
      setRejectTarget(null);
      setRejectReason('');
      await fetchAllStatuses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject restaurant');
    } finally {
      setActionId(null);
    }
  };

  const restaurants = restaurantsByStatus[statusFilter] || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
          Restaurant Approvals
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Review, approve, or reject restaurant applications
        </p>
      </div>

      {/* Status Filter Pills with Live Counts */}
      <div className="flex flex-wrap gap-2.5">
        {STATUS_TABS.map(({ key, label }) => {
          const count = restaurantsByStatus[key]?.length ?? 0;
          const active = statusFilter === key;
          return (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                active
                  ? 'bg-[#dc5318] text-white shadow-sm'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      {/* Restaurant Cards */}
      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white flex justify-center py-14 shadow-sm">
          <Loader2 className="h-7 w-7 animate-spin text-[#dc5318]" />
        </div>
      ) : restaurants.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white py-14 text-center text-gray-500 shadow-sm">
          <Store className="mx-auto h-11 w-11 text-gray-300 mb-2.5" />
          <p className="text-sm font-medium">
            No {statusFilter.toLowerCase()} restaurants found.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {restaurants.map((rest) => {
            const statusMeta = STATUS_PILL[rest.status] || STATUS_PILL.PENDING;
            const StatusIcon = statusMeta.icon;
            const appliedText = new Date(rest.createdAt).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            });

            return (
              <div
                key={rest.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                {/* Left: Thumbnail + Info */}
                <div className="flex flex-col sm:flex-row items-start gap-4 min-w-0 flex-1">
                  {rest.imageUrl ? (
                    <img
                      src={rest.imageUrl}
                      alt={rest.name}
                      className="h-24 w-full sm:w-32 rounded-xl object-cover bg-gray-100 shrink-0"
                    />
                  ) : (
                    <div className="flex h-24 w-full sm:w-32 items-center justify-center rounded-xl bg-orange-50 text-[#dc5318] shrink-0">
                      <Store className="h-9 w-9" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 truncate">{rest.name}</h3>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-500">
                      {rest.owner?.name && (
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-gray-400" />
                          {rest.owner.name}
                        </span>
                      )}
                      {rest.owner?.email && (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-gray-400" />
                          {rest.owner.email}
                        </span>
                      )}
                    </div>

                    {rest.description && (
                      <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                        {rest.description}
                      </p>
                    )}

                    {rest.status === 'REJECTED' && rest.rejectionReason && (
                      <p className="mt-2 text-xs font-medium text-red-600">
                        Rejection reason: {rest.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Status Pill, Date, Actions */}
                <div className="flex flex-col items-start lg:items-end justify-between gap-2.5 shrink-0 lg:min-w-[260px]">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.classes}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {statusMeta.label}
                  </span>

                  <p className="text-xs text-gray-500">Applied on: {appliedText}</p>

                  <div className="flex items-center gap-2.5 pt-1 w-full sm:w-auto">
                    {rest.status !== 'APPROVED' && (
                      <button
                        onClick={() => handleApprove(rest)}
                        disabled={actionId === rest.id}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 transition-colors"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    )}
                    {rest.status !== 'REJECTED' && (
                      <button
                        onClick={() => {
                          setRejectTarget(rest);
                          setRejectReason('');
                        }}
                        disabled={actionId === rest.id}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-5 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h2 className="text-lg font-bold text-gray-900">
              Reject &ldquo;{rejectTarget.name}&rdquo;
            </h2>
            <div>
              <label
                htmlFor="reject-reason"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                Rejection Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="block w-full rounded-xl border-gray-300 text-sm shadow-sm focus:border-orange-500 focus:ring-orange-500"
                placeholder="Explain why this application is being rejected..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionId === rejectTarget.id}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {actionId === rejectTarget.id ? 'Rejecting…' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
