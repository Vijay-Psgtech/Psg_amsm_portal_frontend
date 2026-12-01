import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PortalHeader from '../components/PortalHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import { FRAMEWORKS } from '../data/taxonomy.js';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../lib/usePageTitle.js';
import {
  getMentorDashboard,
  recordMenteeSession,
  updateMenteeProgress,
  updateMentorRequest,
} from '../services/portalService.js';
import './portal.css';

const TABS = [
  { label: 'Overview', to: '/mentor' },
  { label: 'My mentees', to: '/mentor/mentees' },
  { label: 'Industry problems', to: '/mentor/problems' },
  { label: 'My profile', to: '/profile?role=mentor' },
];

const formatDate = (date) => (date ? new Date(date).toLocaleDateString() : 'Date unavailable');

export default function MentorPortal() {
  const { pathname } = useLocation();
  const { user, profile } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [feedback, setFeedback] = useState({});
  const actionLocks = useRef(new Set());
  const view = pathname.endsWith('/mentees') ? 'mentees' : pathname.endsWith('/problems') ? 'problems' : 'overview';
  const titles = { overview: 'Mentor overview', mentees: 'My mentees', problems: 'Industry problems' };
  usePageTitle(titles[view]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDashboard(await getMentorDashboard());
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your mentor dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleRequest = async (requestId, status) => {
    const lock = `request:${requestId}`;
    if (actionLocks.current.has(lock)) return;
    actionLocks.current.add(lock);
    setBusy(requestId);
    setError('');
    setNotice('');
    try {
      await updateMentorRequest(requestId, status);
      setNotice(status === 'accepted' ? 'Mentee request accepted.' : 'Mentee request declined.');
      await refresh();
    } catch (requestError) {
      if (requestError.status === 404 || requestError.status === 409) await refresh();
      setError(requestError.message || 'Unable to update this mentor request.');
    } finally {
      actionLocks.current.delete(lock);
      setBusy('');
    }
  };

  const saveMenteeUpdate = async (menteeId, action) => {
    const lock = `mentee:${menteeId}`;
    if (actionLocks.current.has(lock)) return;
    actionLocks.current.add(lock);
    setBusy(menteeId);
    setError('');
    setNotice('');
    try {
      const request = action === 'session'
        ? await recordMenteeSession(menteeId, feedback[menteeId] || '')
        : await updateMenteeProgress(menteeId, Number(action));
      setDashboard((current) => current && ({
        ...current,
        requests: current.requests.map((item) => item.id === request.id ? request : item),
        stats: {
          ...current.stats,
          sessionsHeld: current.requests
            .filter((item) => item.status === 'accepted')
            .reduce((sum, item) => sum + (item.id === request.id ? request.sessionsHeld : item.sessionsHeld), 0),
        },
      }));
      if (action === 'session') setFeedback((current) => ({ ...current, [menteeId]: '' }));
      setNotice(action === 'session' ? 'Session and feedback saved.' : 'Mentee progress saved.');
    } catch (requestError) {
      if (requestError.status === 404 || requestError.status === 409) await refresh();
      setError(requestError.message || 'Unable to save this mentee update.');
    } finally {
      actionLocks.current.delete(lock);
      setBusy('');
    }
  };

  const displayName = profile?.name || user?.name || 'Mentor';
  const requests = dashboard?.requests || [];
  const pendingRequests = requests.filter((request) => request.status === 'pending');
  const mentees = requests.filter((request) => request.status === 'accepted');
  const problems = dashboard?.problems || [];

  return (
    <div className="page-soft">
      <PortalHeader
        user={{ id: user?.id, name: displayName, role: 'Mentor' }}
        tabs={TABS}
        view="mentor"
        showSampleLabel={false}
      />
      <main className="container page-main mentor-page">
        <header className="mentor-welcome">
          <div>
            <p className="mentor-welcome__eyebrow">MENTOR PORTAL</p>
            <h1 className="h2">{titles[view]}{view === 'overview' ? ` · ${displayName}` : ''}</h1>
            <p className="slate">Live requests, mentee progress and program challenges from your portal records.</p>
          </div>
          <button type="button" className="btn btn--outline btn--sm" onClick={refresh} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </header>

        {error ? <p className="status status--warn" role="alert">{error}</p> : null}
        {notice ? <p className="status" role="status">{notice}</p> : null}
        {loading && !dashboard ? <p role="status">Loading your mentor dashboard…</p> : null}

        {!loading && dashboard ? (
          <>
            <section className="mentor-live-stats" aria-label="Your program activity">
              <div className="panel"><span className="kicker">PENDING REQUESTS</span><strong>{dashboard.stats.pendingRequests}</strong></div>
              <div className="panel"><span className="kicker">ACTIVE MENTEES</span><strong>{dashboard.stats.activeMentees}</strong></div>
              <div className="panel"><span className="kicker">SESSIONS RECORDED</span><strong>{dashboard.stats.sessionsHeld}</strong></div>
            </section>

            {view !== 'problems' ? (
              <>
                {view === 'overview' ? (
                  <section className="panel" aria-labelledby="mentor-requests-title">
                    <div className="panel__head">
                      <div>
                        <h2 id="mentor-requests-title" className="panel__title">Pending mentee requests</h2>
                        <p className="muted small">Requests currently assigned to your mentor account.</p>
                      </div>
                      <Link className="text-link" to="/mentor/mentees">View mentees</Link>
                    </div>
                    {pendingRequests.map((request) => (
                      <article key={request.id} className="mini-card">
                        <div className="mini-card__body">
                          <strong className="mini-card__name">{request.mentee?.name || 'Student'}</strong>
                          <span className="slate small">
                            {[request.mentee?.dept, request.mentee?.year, request.path].filter(Boolean).join(' · ')}
                          </span>
                          <span className="slate small">{request.problem?.title || 'Mentor to suggest an industry problem'}</span>
                          {request.note ? <span className="muted small">Student note: {request.note}</span> : null}
                          <span className="muted small">Requested {formatDate(request.createdAt)}</span>
                        </div>
                        <div className="row">
                          <button type="button" className="btn btn--navy btn--sm" disabled={Boolean(busy)} onClick={() => handleRequest(request.id, 'accepted')}>
                            {busy === request.id ? 'Saving…' : 'Accept'}
                          </button>
                          <button type="button" className="btn btn--outline btn--sm" disabled={Boolean(busy)} onClick={() => handleRequest(request.id, 'declined')}>
                            Decline
                          </button>
                        </div>
                      </article>
                    ))}
                    {pendingRequests.length === 0 ? <p className="empty">There are no pending requests for your account.</p> : null}
                  </section>
                ) : null}

                <section className="panel" aria-labelledby="mentor-mentees-title">
                  <div className="panel__head">
                    <div>
                      <h2 id="mentor-mentees-title" className="panel__title">Accepted mentees</h2>
                      <p className="muted small">Update each mentee's framework step, record sessions and share feedback.</p>
                    </div>
                  </div>
                  {mentees.map((request) => (
                    <article key={request.id} className="mentor-live-mentee">
                      <div className="row row--between">
                        <div>
                          <strong>{request.mentee?.name || 'Student'}</strong>
                          <p className="muted small">
                            {[request.mentee?.dept, request.mentee?.year, request.path].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <span className="chip chip--navy">{request.sessionsHeld} of 4 sessions</span>
                      </div>
                      <label className="field">
                        <span className="field__label">Framework step reached</span>
                        <select
                          className="control"
                          value={request.progressStep}
                          disabled={busy === request.mentee?.id}
                          onChange={(event) => saveMenteeUpdate(request.mentee.id, event.target.value)}
                        >
                          {[1, 2, 3, 4].map((step) => (
                            <option key={step} value={step}>
                              Step {step}{FRAMEWORKS[request.path]?.steps?.[step - 1] ? ` · ${FRAMEWORKS[request.path].steps[step - 1]}` : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        <span className="field__label">Session feedback (optional)</span>
                        <textarea
                          className="control"
                          rows={2}
                          maxLength={1000}
                          value={feedback[request.mentee?.id] || ''}
                          onChange={(event) => setFeedback((current) => ({ ...current, [request.mentee.id]: event.target.value }))}
                          placeholder="A note for the mentee about their next steps"
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn--gold btn--sm"
                        disabled={busy === request.mentee?.id || request.sessionsHeld >= 4}
                        onClick={() => saveMenteeUpdate(request.mentee.id, 'session')}
                      >
                        {busy === request.mentee?.id ? 'Saving…' : request.sessionsHeld >= 4 ? 'All sessions recorded' : 'Record next session'}
                      </button>
                      {request.feedback ? <p className="muted small">Latest feedback: {request.feedback}</p> : null}
                    </article>
                  ))}
                  {mentees.length === 0 ? <p className="empty">Accepted mentees and their recorded progress will appear here.</p> : null}
                </section>
              </>
            ) : null}

            {view !== 'mentees' ? (
              <section className="panel" aria-labelledby="mentor-problems-title">
                <div className="panel__head">
                  <div>
                    <h2 id="mentor-problems-title" className="panel__title">Open industry problems</h2>
                    <p className="muted small">Current challenges available to mentees and mentors.</p>
                  </div>
                  {view === 'overview' ? <Link className="text-link" to="/mentor/problems">View all</Link> : null}
                </div>
                {problems.map((problem) => (
                  <article className="mini-card" key={problem.id}>
                    <div className="mini-card__body">
                      <strong>{problem.title}</strong>
                      <span className="muted small">{[problem.dept, problem.level, problem.source].filter(Boolean).join(' · ')}</span>
                    </div>
                  </article>
                ))}
                {problems.length === 0 ? <p className="empty">No open industry problems are recorded yet.</p> : null}
              </section>
            ) : null}
          </>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
