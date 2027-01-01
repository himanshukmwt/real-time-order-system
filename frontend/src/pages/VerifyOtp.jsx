import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, KeyRound, Loader2, CheckCircle2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import AuthShowcaseLayout from '../components/auth/AuthShowcaseLayout';

export default function VerifyOtp() {
  const { verifyOtp, resendOtp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const initialEmail = location.state?.email || '';
  const isOwnerState = Boolean(location.state?.isOwner);
  const restaurantNameState = location.state?.restaurantName || '';

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(initialEmail ? 60 : 0);
  const [verifiedOwnerRestaurant, setVerifiedOwnerRestaurant] = useState(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Email is required');
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtp({ email: email.trim(), otp: otp.trim() });
      const restaurant = res?.data?.restaurant;
      if (restaurant || isOwnerState) {
        setVerifiedOwnerRestaurant(restaurant?.name || restaurantNameState || 'your restaurant');
        toast.success(res?.message || 'Email verified successfully!');
      } else {
        toast.success(res?.message || 'Email verified! Please sign in.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast.error('Enter your email address first');
      return;
    }
    setResending(true);
    try {
      const res = await resendOtp(email.trim());
      toast.success(res?.message || 'OTP re-sent');
      setCooldown(60);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShowcaseLayout
      headlineTop="Almost There,"
      headlinePrefix="Verify Your "
      headlineAccent="Email."
      subtitle="Enter the 6-digit verification code sent to your inbox to activate your FoodFlow account."
    >
      {verifiedOwnerRestaurant ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900">
            Application submitted, approval pending
          </h2>
          <p className="text-sm text-gray-600">
            Your email is verified and <span className="font-semibold">{verifiedOwnerRestaurant}</span>{' '}
            is awaiting admin review. You can sign in anytime to check your status.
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
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-gray-900">Verify your email</h2>
            <p className="mt-2 text-sm text-gray-500">
              Enter the 6-digit code sent to your email address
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-gray-900 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-1.5">
                Verification Code (OTP)
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-3.5 py-2.5 text-sm tracking-[0.35em] font-semibold text-gray-900 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                  placeholder="000000"
                />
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
                  Verifying…
                </>
              ) : (
                'Verify & Complete Registration'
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
      )}
    </AuthShowcaseLayout>
  );
}
