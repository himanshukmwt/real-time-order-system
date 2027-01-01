import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, KeyRound, Lock, Eye, EyeOff, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import AuthShowcaseLayout from '../components/auth/AuthShowcaseLayout';

export default function ResetPassword() {
  const { resetPassword, forgotPassword } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const initialEmail = location.state?.email || '';

  const [formData, setFormData] = useState({
    email: initialEmail,
    otp: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(initialEmail ? 60 : 0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email.trim()) {
      toast.error('Email is required');
      return;
    }
    if (!/^\d{6}$/.test(formData.otp.trim())) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }
    if (formData.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long');
      return;
    }
    if (formData.newPassword !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword({
        email: formData.email.trim(),
        otp: formData.otp.trim(),
        newPassword: formData.newPassword,
      });
      toast.success(res?.message || 'Password reset successful. Please login again.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!formData.email.trim()) {
      toast.error('Enter your email address first');
      return;
    }
    setResending(true);
    try {
      const res = await forgotPassword(formData.email.trim());
      toast.success(
        res?.message || 'If an account with that email exists, a password reset OTP has been sent',
      );
      setCooldown(60);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShowcaseLayout
      headlineTop="Fresh Start,"
      headlinePrefix="Choose a New "
      headlineAccent="Password."
      subtitle="Enter your verification code and set a new password to secure your FoodFlow account."
    >
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">Reset password</h2>
          <p className="mt-2 text-sm text-gray-500">
            Enter the OTP from your email and choose a new password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-gray-900 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                placeholder="Enter your email"
              />
            </div>
          </div>

          <div>
            <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-1.5">
              6-Digit OTP
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={formData.otp}
                onChange={(e) =>
                  setFormData((p) => ({
                    ...p,
                    otp: e.target.value.replace(/\D/g, '').slice(0, 6),
                  }))
                }
                className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-3.5 py-2.5 text-sm tracking-[0.35em] font-semibold text-gray-900 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                placeholder="000000"
              />
            </div>
          </div>

          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
              New Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="newPassword"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={formData.newPassword}
                onChange={(e) => setFormData((p) => ({ ...p, newPassword: e.target.value }))}
                className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-10 py-2.5 text-sm text-gray-900 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                placeholder="Enter new password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-gray-700 mb-1.5"
            >
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData((p) => ({ ...p, confirmPassword: e.target.value }))}
                className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-10 py-2.5 text-sm text-gray-900 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                placeholder="Confirm new password"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((p) => !p)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#dc5318] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#c24612] focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Resetting password…
              </>
            ) : (
              'Reset Password'
            )}
          </button>
        </form>

        <div className="flex items-center justify-between border-t border-gray-100 pt-4 text-sm">
          <button
            type="button"
            onClick={handleResend}
            disabled={resending || cooldown > 0}
            className="inline-flex items-center gap-1.5 font-semibold text-[#dc5318] hover:text-[#b9410e] disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
          </button>
          <Link to="/login" className="text-gray-500 hover:text-gray-800">
            Back to Login
          </Link>
        </div>
      </div>
    </AuthShowcaseLayout>
  );
}
