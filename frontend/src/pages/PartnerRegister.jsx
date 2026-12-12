import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Store,
  Loader2,
  CheckCircle2,
  Info,
  User,
  Mail,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth, getRoleHome } from '../context/AuthContext';
import AuthShowcaseLayout from '../components/auth/AuthShowcaseLayout';

export default function PartnerRegister() {
  const { user, isAuthenticated, registerOwner } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    restaurantName: '',
    description: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.name.trim()) nextErrors.name = 'Full name is required.';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!emailRegex.test(formData.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!formData.password || formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (!formData.restaurantName.trim()) {
      nextErrors.restaurantName = 'Restaurant name is required.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await registerOwner({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        restaurantName: formData.restaurantName.trim(),
        description: formData.description.trim() || undefined,
      });
      setSubmitted(true);
      toast.success('Application submitted!');
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || 'Registration failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShowcaseLayout
      headlineTop="Grow Your Kitchen,"
      headlinePrefix="Partner With "
      headlineAccent="FoodFlow."
      subtitle="Reach hungry customers nearby, manage your menu easily, and track incoming orders in real time."
    >
      {submitted ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900">
            Application submitted, approval pending
          </h2>
          <p className="text-sm text-gray-600">
            Your restaurant <span className="font-semibold">{formData.restaurantName}</span> has been
            registered and is awaiting admin review. You can sign in anytime to check your status.
          </p>
          <div className="pt-2">
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#dc5318] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#c24612] transition-colors"
            >
              Go to Login
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-gray-900">Register your restaurant</h2>
            <p className="mt-2 text-sm text-gray-500">
              Submit your partner application for admin review
            </p>
          </div>

          {isAuthenticated && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-xs text-orange-900 flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-[#dc5318] mt-0.5" />
              <div className="space-y-1">
                <p>
                  Signed in as <span className="font-semibold">{user?.email}</span>. One email can
                  only have one role—use a different email to apply as an owner.
                </p>
                <Link
                  to={getRoleHome(user?.role)}
                  className="inline-block font-semibold text-[#dc5318] underline hover:text-[#b9410e]"
                >
                  Return to your dashboard
                </Link>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Owner Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className={`block w-full rounded-xl bg-white pl-10 pr-3.5 py-2.5 text-sm text-gray-900 shadow-sm transition ${
                    errors.name
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                      : 'border-gray-300 focus:border-orange-500 focus:ring-orange-500'
                  }`}
                  placeholder="Ravi Sharma"
                />
              </div>
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className={`block w-full rounded-xl bg-white pl-10 pr-3.5 py-2.5 text-sm text-gray-900 shadow-sm transition ${
                    errors.email
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                      : 'border-gray-300 focus:border-orange-500 focus:ring-orange-500'
                  }`}
                  placeholder="owner@restaurant.com"
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className={`block w-full rounded-xl bg-white pl-10 pr-10 py-2.5 text-sm text-gray-900 shadow-sm transition ${
                    errors.password
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                      : 'border-gray-300 focus:border-orange-500 focus:ring-orange-500'
                  }`}
                  placeholder="Create a password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
            </div>

            <div>
              <label
                htmlFor="restaurantName"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Restaurant Name
              </label>
              <div className="relative">
                <Store className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="restaurantName"
                  name="restaurantName"
                  type="text"
                  required
                  value={formData.restaurantName}
                  onChange={handleChange}
                  className={`block w-full rounded-xl bg-white pl-10 pr-3.5 py-2.5 text-sm text-gray-900 shadow-sm transition ${
                    errors.restaurantName
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                      : 'border-gray-300 focus:border-orange-500 focus:ring-orange-500'
                  }`}
                  placeholder="Spice Hub"
                />
              </div>
              {errors.restaurantName && (
                <p className="mt-1 text-xs text-red-600">{errors.restaurantName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Description <span className="text-gray-400">(optional)</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows={2}
                value={formData.description}
                onChange={handleChange}
                className="block w-full rounded-xl border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 shadow-sm transition focus:border-orange-500 focus:ring-orange-500"
                placeholder="Tell customers about your kitchen..."
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#dc5318] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#c24612] focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting application…
                </>
              ) : (
                <>
                  <Store className="w-4 h-4" />
                  Submit Application
                </>
              )}
            </button>
          </form>

          <p className="border-t border-gray-100 pt-4 text-center text-sm text-gray-500">
            Already registered?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#dc5318] hover:text-[#b9410e] transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      )}
    </AuthShowcaseLayout>
  );
}
