import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import Icon from '../components/Icon.jsx';
import { submitMentorResume } from '../services/mentorResumeService.js';
import usePageTitle from '../lib/usePageTitle.js';

export default function MentorResumeSubmission() {
  usePageTitle('Submit mentor resume');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resume, setResume] = useState(null);
  const resumeInputRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const result = await submitMentorResume({ email, password, resume });
      setMessage(result.message);
      setPassword('');
      setResume(null);
      if (resumeInputRef.current) resumeInputRef.current.value = '';
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <header className="site-header">
        <div className="container site-header__inner" style={{ justifyContent: 'space-between' }}>
          <Brand />
          <Link to="/login?role=mentor" className="header-link">
            <Icon name="arrowLeft" size={18} strokeWidth={2.2} />
            Mentor sign in
          </Link>
        </div>
      </header>
      <main className="auth-main">
        <div className="auth-card" style={{ display: 'block', maxWidth: 620 }}>
          <section className="auth-form">
            <div className="stack" style={{ '--gap': '8px' }}>
              <p className="eyebrow">Principal review</p>
              <h1 className="auth-form__title">Submit your mentor resume</h1>
              <p className="slate">
                Use the email and password on your existing mentor account. Submitting a new resume
                returns your profile to pending review; you can sign in after a principal approves it.
              </p>
            </div>
            <form className="stack" style={{ '--gap': '18px' }} onSubmit={submit}>
              <div className="field">
                <label className="field__label" htmlFor="mentor-resume-email">Mentor account email</label>
                <input
                  id="mentor-resume-email"
                  className="control auth-input"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="mentor-resume-password">Account password</label>
                <input
                  id="mentor-resume-password"
                  className="control auth-input"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="mentor-resume-file">Resume (PDF, max 5 MB)</label>
                <input
                  id="mentor-resume-file"
                  ref={resumeInputRef}
                  className="control"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(event) => setResume(event.target.files?.[0] || null)}
                  required
                />
              </div>
              {error ? <p role="alert" className="status status--warn">{error}</p> : null}
              {message ? <p role="status" className="status status--good">{message}</p> : null}
              <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit for principal review'}
                <Icon name="arrowRight" size={18} strokeWidth={2.2} />
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> origin/vijay
