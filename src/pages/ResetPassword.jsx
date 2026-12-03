import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import usePageTitle from '../lib/usePageTitle.js';
import { completePasswordReset } from '../services/authService.js';
import PasswordResetLayout from './PasswordResetLayout.jsx';

export default function ResetPassword() {
  usePageTitle('Reset password');

  const location = useLocation();
  const navigate = useNavigate();
  const resetToken = location.state?.resetToken;
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (typeof resetToken !== 'string' || !resetToken) {
    return <Navigate to="/forgot-password" replace />;
  }

  const passwordValid = password.length >= 8 && new TextEncoder().encode(password).length <= 72;
  const passwordMatches = password === confirmPassword;
  const submit = async (event) => {
    event.preventDefault();
    if (!passwordValid) {
      setError('Password must be at least 8 characters and no more than 72 bytes.');
      return;
    }
    if (!passwordMatches) {
      setError('The passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const result = await completePasswordReset({ resetToken, password, confirmPassword });
      navigate('/login', { replace: true, state: { passwordResetMessage: result.message } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PasswordResetLayout
      title="Create a new password"
      description="Choose a new password for your account. Use at least 8 characters."
    >
      <form className="stack" style={{ '--gap': '18px' }} onSubmit={submit}>
        <div className="field">
          <label className="field__label" htmlFor="new-password">New password</label>
          <input
            id="new-password"
            name="new-password"
            className="control auth-input"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <span className="field__hint">At least 8 characters; maximum 72 bytes.</span>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="confirm-new-password">Confirm new password</label>
          <input
            id="confirm-new-password"
            name="confirm-new-password"
            className="control auth-input"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>
        {error ? <p role="alert" className="status status--warn">{error}</p> : null}
        <button
          type="submit"
          className="btn btn--gold btn--lg btn--block"
          disabled={submitting || !passwordValid || !passwordMatches}
        >
          {submitting ? 'Saving password…' : 'Save new password'}
        </button>
      </form>
    </PasswordResetLayout>
  );
}
