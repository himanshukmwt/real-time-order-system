import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  UtensilsCrossed,
  ClipboardList,
  Users,
  ArrowLeft,
  Utensils,
  User,
  ChevronDown,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const sidebarLinks = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin', label: 'Restaurants', icon: Store, end: true },
  { to: '/admin/products', label: 'Dishes', icon: UtensilsCrossed },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/users', label: 'Users', icon: Users },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#dc5318] text-white shadow-sm'
        : 'text-gray-300 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen bg-[#f8f9fb]">
      {/* Sidebar */}
      <aside className="hidden md:flex md:w-64 flex-col bg-[#161926] text-white shrink-0">
        {/* Brand Title */}
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-6">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#dc5318] text-white shadow-sm">
            <Utensils className="h-4 w-4" />
          </span>
          <span className="text-base font-bold tracking-tight text-white">FoodFlow Admin</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5 px-3 py-5">
          {sidebarLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Back to store */}
        <div className="border-t border-white/10 px-3 py-4">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Store
          </Link>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 flex h-14 items-center justify-between bg-[#161926] px-4 text-white">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#dc5318]">
            <Utensils className="h-3.5 w-3.5 text-white" />
          </span>
          <span className="text-base font-bold">FoodFlow Admin</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/" className="text-xs text-gray-300 hover:text-white">
            ← Store
          </Link>
          <button onClick={handleLogout} className="text-xs text-red-400 hover:text-red-300">
            Logout
          </button>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 flex border-t border-white/10 bg-[#161926]">
        {sidebarLinks.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#dc5318]' : 'text-gray-400 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </div>

      {/* Main Content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop top bar with Admin dropdown */}
        <header className="hidden md:flex h-16 items-center justify-end px-8 bg-white border-b border-gray-200/80">
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-[#dc5318]">
                <User className="h-4 w-4" />
              </span>
              <span>{user?.name || 'Admin'}</span>
              <ChevronDown
                className={`h-4 w-4 text-gray-400 transition-transform ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl border border-gray-200 bg-white py-1.5 shadow-lg z-50">
                <div className="px-3.5 py-2 border-b border-gray-100">
                  <p className="text-xs font-semibold text-gray-900 truncate">{user?.name}</p>
                  <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                </div>
                <Link
                  to="/"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-sm text-gray-700 hover:bg-orange-50/60"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Store
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 md:overflow-y-auto">
          <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8 mt-14 md:mt-0 mb-16 md:mb-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
