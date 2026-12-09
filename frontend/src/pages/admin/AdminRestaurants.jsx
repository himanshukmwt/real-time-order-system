import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Check, X, Store, Loader2 } from 'lucide-react';
import api from '../../api/axios';

const STATUS_TABS = ['PENDING', 'APPROVED', 'REJECTED'];

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
};

export default function AdminRestaurants() {
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchRestaurants = useCallback(async (status) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/restaurants?status=${status}`);
      setRestaurants(data?.data?.restaurants || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load restaurants');
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRestaurants(statusFilter);
  }, [statusFilter, fetchRestaurants]);

  const handleApprove = async (restaurant) => {
    setActionId(restaurant.id);
    try {
      const { data } = await api.patch(`/admin/restaurants/${restaurant.id}/approve`);
      toast.success(data.message || `"${restaurant.name}" approved`);
      await fetchRestaurants(statusFilter);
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
      await fetchRestaurants(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject restaurant');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Restaurant Approvals</h1>
        <p className="mt-1 text-sm text-gray-500">
          Review, approve, or reject restaurant applications
        </p>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-3">
        {STATUS_TABS.map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              statusFilter === status
                ? 'bg-brand-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : restaurants.length === 0 ? (
          <div className="py-12 text-center text-gray-500">
            <Store className="mx-auto h-10 w-10 text-gray-300 mb-2" />
            <p className="text-sm">No {statusFilter.toLowerCase()} restaurants found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-3 font-medium">Restaurant</th>
                  <th className="px-4 py-3 font-medium">Owner</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {restaurants.map((rest) => (
                  <tr key={rest.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{rest.name}</p>
                      {rest.description && (
                        <p className="text-xs text-gray-500 line-clamp-1">{rest.description}</p>
                      )}
                      {rest.status === 'REJECTED' && rest.rejectionReason && (
                        <p className="text-xs text-red-600 mt-0.5">
                          Reason: {rest.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{rest.owner?.name || '—'}</p>
                      <p className="text-xs text-gray-500">{rest.owner?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {new Date(rest.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGE[rest.status] || 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {rest.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {rest.status !== 'APPROVED' && (
                          <button
                            onClick={() => handleApprove(rest)}
                            disabled={actionId === rest.id}
                            className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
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
                            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="card w-full max-w-md p-6 space-y-4 bg-white"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              Reject &ldquo;{rejectTarget.name}&rdquo;
            </h2>
            <div>
              <label htmlFor="reject-reason" className="block text-sm font-medium text-gray-700 mb-1">
                Rejection Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="input-field"
                placeholder="Explain why this application is being rejected..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="btn-secondary text-sm py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionId === rejectTarget.id}
                className="btn-danger text-sm py-2 px-4"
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
