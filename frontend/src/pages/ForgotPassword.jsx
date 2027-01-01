import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Loader2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import AuthShowcaseLayout from '../components/auth/AuthShowcaseLayout';

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Email is required');
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword(email.trim());
      toast.success(
        res?.message || 'If an account with that email exists, a password reset OTP has been sent',
      );
      navigate('/reset-password', { state: { email: email.trim() } });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not process request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShowcaseLayout
      headlineTop="Locked Out?"
      headlinePrefix="Reset Your "
      headlineAccent="Password."
      subtitle="Enter your registered email address and we will send a 6-digit verification code to reset your password."
    >
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">Forgot password</h2>
          <p className="mt-2 text-sm text-gray-500">
            We&apos;ll send a 6-digit OTP to your email address
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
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
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full rounded-xl border-gray-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-gray-900 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                placeholder="Enter your email"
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
                Sending OTP…
              </>
            ) : (
              <>
                Send Reset OTP
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="space-y-2 border-t border-gray-100 pt-4 text-center text-sm text-gray-500">
          <p>
            Already have a code?{' '}
            <Link to="/reset-password" className="font-semibold text-[#dc5318] hover:text-[#b9410e]">
              Reset password
            </Link>
          </p>
          <p>
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-[#dc5318] hover:text-[#b9410e]">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </AuthShowcaseLayout>
  );
}
