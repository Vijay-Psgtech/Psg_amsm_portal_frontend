import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import usePageTitle from '../lib/usePageTitle.js';
import { requestPasswordReset, verifyPasswordResetOtp } from '../services/authService.js';
import PasswordResetLayout from './PasswordResetLayout.jsx';

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyOtp() {
  usePageTitle('Verify reset code');

  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN_SECONDS);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('If an account matches this email, a verification code has been sent.');

  useEffect(() => {
    if (!email || countdown <= 0) return undefined;
    const timer = window.setTimeout(() => setCountdown((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [email, countdown]);

  if (typeof email !== 'string' || !email) {
    return <Navigate to="/forgot-password" replace />;
  }

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { resetToken } = await verifyPasswordResetOtp({ email, otp });
      navigate('/reset-password', { state: { resetToken } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setError('');
    try {
      const result = await requestPasswordReset(email);
      setMessage(result.message);
      setOtp('');
      setCountdown(RESEND_COOLDOWN_SECONDS);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <PasswordResetLayout
      title="Verify your email"
      description={`Enter the 6-digit code sent to ${email}, if the address matches an account.`}
    >
      <form className="stack" style={{ '--gap': '18px' }} onSubmit={submit}>
        <div className="field">
          <label className="field__label" htmlFor="reset-otp">Verification code</label>
          <input
            id="reset-otp"
            name="otp"
            className="control auth-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
        </div>
        {message ? <p role="status" className="status status--info">{message}</p> : null}
        {error ? <p role="alert" className="status status--warn">{error}</p> : null}
        <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting || otp.length !== 6}>
          {submitting ? 'Verifying…' : 'Verify code'}
        </button>
      </form>
      <div className="password-reset-actions">
        <button type="button" className="btn btn--outline btn--block" onClick={resend} disabled={resending || countdown > 0}>
          {resending ? 'Requesting code…' : countdown > 0 ? `Resend code in ${countdown}s` : 'Resend code'}
        </button>
        <Link to="/forgot-password" className="text-link" style={{ alignSelf: 'center' }}>
          Use a different email
        </Link>
      </div>
    </PasswordResetLayout>
  );
}
