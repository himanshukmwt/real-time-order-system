import { useState, useEffect, useMemo } from 'react';
import { Users, Store, User, Shield, Mail, Search, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const ROLE_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'OWNER', label: 'Restaurant' },
  { key: 'USER', label: 'User' },
];

const ROLE_TAG = {
  OWNER: {
    label: 'Restaurant',
    classes: 'bg-orange-50 text-[#dc5318] border border-orange-200',
    icon: Store,
  },
  USER: {
    label: 'User',
    classes: 'bg-blue-50 text-blue-700 border border-blue-200',
    icon: User,
  },
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/admin/users');
        setUsers(data?.data?.users || []);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load users');
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const counts = useMemo(() => {
    return {
      ALL: users.length,
      OWNER: users.filter((u) => u.role === 'OWNER').length,
      USER: users.filter((u) => u.role === 'USER').length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.restaurant?.name?.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Users</h1>
        <p className="mt-1 text-sm text-gray-500">
          View all registered customers and restaurant owners
        </p>
      </div>

      {/* Role Filter Pills + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {ROLE_TABS.map(({ key, label }) => {
            const active = roleFilter === key;
            return (
              <button
                key={key}
                onClick={() => setRoleFilter(key)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#dc5318] text-white shadow-sm'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {label} ({counts[key] ?? 0})
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search name, email, restaurant…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-3.5 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-500 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="h-7 w-7 animate-spin text-[#dc5318]" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-14 text-center text-gray-500">
            <Users className="mx-auto h-10 w-10 text-gray-300 mb-2" />
            <p className="text-sm font-medium">No matching users found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500 bg-gray-50/70">
                  <th className="px-5 py-3.5 font-semibold">Name</th>
                  <th className="px-5 py-3.5 font-semibold">Email</th>
                  <th className="px-5 py-3.5 font-semibold">Type</th>
                  <th className="px-5 py-3.5 font-semibold">Restaurant</th>
                  <th className="px-5 py-3.5 font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredUsers.map((u) => {
                  const tag = ROLE_TAG[u.role] || ROLE_TAG.USER;
                  const TagIcon = tag.icon;

                  return (
                    <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-gray-900">{u.name}</td>
                      <td className="px-5 py-3.5 text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-gray-400" />
                          {u.email}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${tag.classes}`}
                        >
                          <TagIcon className="h-3.5 w-3.5" />
                          {tag.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-gray-700">
                        {u.restaurant ? (
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{u.restaurant.name}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                u.restaurant.status === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : u.restaurant.status === 'REJECTED'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-orange-50 text-[#dc5318]'
                              }`}
                            >
                              {u.restaurant.status}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-gray-500">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
