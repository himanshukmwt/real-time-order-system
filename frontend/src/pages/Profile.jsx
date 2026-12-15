import {
  LogOut,
  Mail,
  User,
  Shield,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

function getInitials(name) {
  if (!name?.trim()) return '?';

  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';

  return new Date(dateStr).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

const ROLE_LABELS = {
  USER: 'User',
  OWNER: 'Owner',
  ADMIN: 'Admin',
};

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-11 h-11 shrink-0 rounded-xl bg-orange-50 flex items-center justify-center">
        <Icon className="w-5 h-5 text-[#dc5318]" />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-gray-500">
          {label}
        </p>

        <p className="mt-0.5 text-sm font-medium text-gray-900 break-words">
          {value || 'N/A'}
        </p>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, logout } = useAuth();

  const initials = getInitials(user?.name);
  const roleLabel = ROLE_LABELS[user?.role] || user?.role || 'N/A';

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully.');
    } catch (err) {
      toast.error('Failed to log out. Please try again.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          My Profile
        </h1>

        <p className="mt-1.5 text-sm text-gray-500">
          View your personal and account information.
        </p>
      </div>

      {/* Profile Card */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">

        {/* Orange Banner */}
        <div className="relative h-28 sm:h-32 overflow-hidden bg-gradient-to-r from-orange-500 via-[#dc5318] to-orange-700">

          {/* Decorative Circles */}
          <div className="absolute -right-10 -top-16 w-56 h-56 rounded-full bg-white/10" />

          <div className="absolute right-24 -bottom-24 w-48 h-48 rounded-full bg-white/10" />

        </div>

        {/* Profile Information */}
        <div className="px-5 sm:px-6 pb-6">

          {/* Avatar */}
          <div className="relative -mt-10 w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-orange-100 text-[#dc5318] flex items-center justify-center text-3xl font-bold ring-4 ring-white shadow-sm">
            {initials}
          </div>

          {/* Name, Email and Role */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 break-words">
                {user?.name || 'User'}
              </h2>

              <p className="mt-1 text-sm text-gray-500 break-words">
                {user?.email || 'N/A'}
              </p>
            </div>

            <span className="inline-flex self-start sm:self-auto items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#dc5318]">
              <Shield className="w-3.5 h-3.5" />
              {roleLabel}
            </span>

          </div>
        </div>
      </div>

      {/* Account Information Card */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">

        <div className="p-5 sm:p-6">

          <h2 className="text-lg font-semibold text-gray-900">
            Account Information
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Your registered account details.
          </p>

          {/* Account Details */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">

            <InfoItem
              icon={User}
              label="Full Name"
              value={user?.name}
            />

            <InfoItem
              icon={Mail}
              label="Email Address"
              value={user?.email}
            />

            <InfoItem
              icon={Shield}
              label="Account Type"
              value={roleLabel}
            />

            <InfoItem
              icon={Calendar}
              label="Member Since"
              value={formatDate(user?.createdAt)}
            />

          </div>
        </div>

        {/* Logout Section */}
        <div className="border-t border-gray-100 px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              Sign out
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Log out of your FoodFlow account.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>

        </div>
      </div>
    </div>
  );
}