import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Loader2, Mail, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth, getRoleHome } from '../context/AuthContext';
import AuthShowcaseLayout from '../components/auth/AuthShowcaseLayout';

export default function Login() {
  const { login, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname;

  useEffect(() => {
    if (isAuthenticated) {
      navigate(getRoleHome(user?.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await login(formData.email, formData.password);
      const role = res?.data?.user?.role;
      toast.success('Welcome back!');
      const target = role === 'USER' && from ? from : getRoleHome(role);
      navigate(target, { replace: true });
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || 'Login failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated) return null;

  return (
    <AuthShowcaseLayout
      headlineTop="Your Favourite Food,"
      headlinePrefix="Just a "
      headlineAccent="Click Away."
      subtitle="Discover amazing restaurants, order delicious meals, and track your food in real time."
    >
      <div className="space-y-7">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">Welcome back</h2>
          <p className="mt-2 text-sm text-gray-500">
            Sign in to your account to continue your food journey
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-gray-900 shadow-sm transition focus:border-orange-500 focus:ring-orange-500"
                placeholder="Enter your email"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <button
                type="button"
                onClick={() =>
                  toast('Password reset is not available yet. Please contact support.')
                }
                className="text-xs font-medium text-[#dc5318] hover:text-[#b9410e] transition-colors"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-10 py-2.5 text-sm text-gray-900 shadow-sm transition focus:border-orange-500 focus:ring-orange-500"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400 hover:text-gray-600 transition-colors"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#dc5318] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#c24612] focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in…
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="space-y-2 border-t border-gray-100 pt-5 text-center text-sm text-gray-500">
          <p>
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#dc5318] hover:text-[#b9410e] transition-colors"
            >
              Sign up
            </Link>
          </p>
          <p>
            Own a restaurant?{' '}
            <Link
              to="/partner"
              className="font-semibold text-[#dc5318] hover:text-[#b9410e] transition-colors"
            >
              Partner with us
            </Link>
          </p>
        </div>
      </div>
    </AuthShowcaseLayout>
  );
}
