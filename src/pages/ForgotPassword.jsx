import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import usePageTitle from '../lib/usePageTitle.js';
import { requestPasswordReset } from '../services/authService.js';
import PasswordResetLayout from './PasswordResetLayout.jsx';

export default function ForgotPassword() {
  usePageTitle('Forgot password');

  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await requestPasswordReset(email.trim());
      navigate('/verify-otp', { state: { email: email.trim().toLowerCase() } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PasswordResetLayout
      title="Forgot password?"
      description="Enter the email address on your profile. If it matches an account, we’ll send a verification code."
    >
      <form className="stack" style={{ '--gap': '18px' }} onSubmit={submit}>
        <div className="field">
          <label className="field__label" htmlFor="reset-email">Registered email</label>
          <input
            id="reset-email"
            name="email"
            className="control auth-input"
            type="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        {error ? <p role="alert" className="status status--warn">{error}</p> : null}
        <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting}>
          {submitting ? 'Sending code…' : 'Send verification code'}
        </button>
      </form>
      <div className="password-reset-actions">
        <p className="status status--info" role="note">
          For your privacy, the confirmation is the same whether or not an account matches.
        </p>
        <Link to="/login" className="text-link" style={{ alignSelf: 'center' }}>
          Return to sign in
        </Link>
      </div>
    </PasswordResetLayout>
  );
}
