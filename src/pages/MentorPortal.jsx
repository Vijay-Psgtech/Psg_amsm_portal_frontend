<<<<<<< HEAD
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
=======
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PortalHeader from '../components/PortalHeader.jsx';
import Icon from '../components/Icon.jsx';
import ToggleChip from '../components/ToggleChip.jsx';
import StepChips, { StepLegend } from '../components/StepChips.jsx';
import { FrameworkChip, TrackChip } from '../components/FrameworkChip.jsx';
import { SHOW_ANNOTATIONS } from '../config.js';
import { JOURNEY } from '../data/content.js';
import { DEPARTMENTS, FRAMEWORKS, TRACKS } from '../data/taxonomy.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cx, initials } from '../lib/format.js';
import {
  getMentorDashboard,
  recordMentorSession,
  respondToMentorRequest,
  saveMentorFeedback,
  suggestIndustryProblem,
  updateMenteeProgress,
} from '../services/mentorService.js';
import usePageTitle from '../lib/usePageTitle.js';
import SiteFooter from '../components/SiteFooter.jsx';
>>>>>>> origin/vijay
import './portal.css';

const TABS = [
  { label: 'Overview', to: '/mentor' },
  { label: 'My mentees', to: '/mentor/mentees' },
  { label: 'Industry problems', to: '/mentor/problems' },
  { label: 'My profile', to: '/profile?role=mentor' },
];

<<<<<<< HEAD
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
=======
const MENTORS_PREVIEW = 3;
const PROBLEMS_PREVIEW = 4;
const ANNOTATIONS = ['Mentors and their profiles', 'Industry problems from every department', 'Mentee requests to accept', 'Mentee progress'];

export default function MentorPortal() {
  const { pathname } = useLocation();
  const view = pathname.endsWith('/mentees') ? 'mentees' : pathname.endsWith('/problems') ? 'problems' : 'overview';
  usePageTitle(view === 'mentees' ? 'My mentees' : view === 'problems' ? 'Industry problems' : 'Mentor home');
  const { user, profile } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [dashboardStatus, setDashboardStatus] = useState('loading');
  const [dashboardError, setDashboardError] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const mentorName = profile?.name || user?.name || 'Mentor';
  const firstName = mentorName.trim().split(/\s+/)[0];

  const refreshDashboard = async () => {
    if (!dashboard) setDashboardStatus('loading');
    setDashboardError('');
    try {
      setDashboard(await getMentorDashboard());
      setDashboardStatus('ready');
    } catch (error) {
      if (dashboard) {
        setActionError(error.message);
      } else {
        setDashboardError(error.message);
        setDashboardStatus('error');
      }
    }
  };
  useEffect(() => {
    refreshDashboard();
  }, []);

  // Mentors panel
  const [track, setTrack] = useState('all');
  const [industry, setIndustry] = useState('all');
  const [allMentors, setAllMentors] = useState(false);
  // Problems panel
  const [dept, setDept] = useState('all');
  const [allProblems, setAllProblems] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDept, setDraftDept] = useState('Production');
  const requests = dashboard?.requests || [];
  const pending = requests.filter((request) => request.status === 'pending');
  const members = requests.filter((request) => request.status === 'accepted');
  const podCapacity = dashboard?.podCapacity || 5;
  const session = dashboard?.sessionNumber || 1;
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState('');

  const mentorList = (dashboard?.mentors || []).filter(
    (m) => (track === 'all' || m.tracks.includes(track)) && (industry === 'all' || m.industry === industry)
  );
  const mentorsShown = allMentors ? mentorList : mentorList.slice(0, MENTORS_PREVIEW);

  const pool = dashboard?.problems || [];
  const problemList = pool.filter((p) => dept === 'all' || p.dept === dept);
  const problemsShown = allProblems ? problemList : problemList.slice(0, PROBLEMS_PREVIEW);
  const problemDepartments = [...new Set([...DEPARTMENTS, ...pool.map((problem) => problem.dept)])].sort();
  const industries = [...new Set((dashboard?.mentors || []).map((mentor) => mentor.industry).filter(Boolean))].sort();

  const podFull = members.length >= podCapacity;
  const open = Math.max(0, podCapacity - members.length);
  const allHeld = session > 4;
  const lastHeld = Math.max(0, Math.min(4, session - 1));
  const sessionText = allHeld ? 'All 4 sessions held' : `Session ${session} of 4`;
  const nextSession = JOURNEY.find((item) => item.session === session);

  const runAction = async (action, successMessage = '') => {
    setSaving(true);
    setActionError('');
    setSaved('');
    try {
      await action();
      if (successMessage) setSaved(successMessage);
      await refreshDashboard();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setSaving(false);
    }
  };
  const accept = (id) => runAction(
    () => respondToMentorRequest(id, 'accepted'),
    'Mentee request accepted.'
  );
  const decline = (id) => runAction(
    () => respondToMentorRequest(id, 'declined'),
    'Mentee request declined.'
  );
  const updateProgress = (id, progressStep) => runAction(
    () => updateMenteeProgress(id, progressStep),
    'Mentee progress saved.'
  );
  const addProblem = async () => {
    const title = draftTitle.trim();
    if (!title || saving) return;
    await runAction(async () => {
      await suggestIndustryProblem({ title, dept: draftDept });
      setDraftTitle('');
      setSuggesting(false);
      setDept('all');
    }, 'Problem submitted for program review.');
  };
  const recordSession = () => runAction(
    () => recordMentorSession(),
    `Session ${session} recorded for your mentees.`
  );
  const savePodFeedback = () => {
    if (!feedback.trim() || !lastHeld || saving) return;
    runAction(async () => {
      await saveMentorFeedback(lastHeld, feedback);
      setFeedback('');
      setFeedbackOpen(false);
    }, `Feedback saved for Session ${lastHeld} and shared with your mentees.`);
  };

  return (
    <div className="page-soft">
      <PortalHeader user={{ id: user?.id, name: mentorName, role: 'Mentor' }} tabs={TABS} view="mentor" showSampleLabel={false} />
      {dashboardStatus === 'loading' ? (
        <main className="container page-main" role="status">Loading your mentor dashboard…</main>
      ) : dashboardStatus === 'error' ? (
        <main className="container page-main">
          <div className="panel stack" role="alert">
            <p>{dashboardError || 'Unable to load your mentor dashboard.'}</p>
            <button type="button" className="btn btn--outline" onClick={refreshDashboard}>Try again</button>
          </div>
        </main>
      ) : (
      <main id="overview" className="container page-main mentor-page">
        {actionError ? <p className="status status--warn" role="alert">{actionError}</p> : null}
        {saved ? <p className="status" role="status">{saved}</p> : null}
        {view === 'overview' ? (
          <>
        <header className="mentor-welcome">
          <div>
            <p className="mentor-welcome__eyebrow">MENTOR PORTAL</p>
            <h1 className="h2">Welcome back, {firstName}</h1>
            <p className="slate">Your next session, mentee requests and pod at a glance.</p>
          </div>
          <span className="head-chip">{members.length} active mentees</span>
        </header>

        <div className="mentor-overview-grid">
          <div className="mentor-overview-main">
            <section id="next-session" className="mentor-session" aria-labelledby="session-title">
              <div className="mentor-session__head">
                <div>
                  <p className="mentor-session__eyebrow">{allHeld ? 'PROGRAM UPDATE' : 'NEXT MENTORSHIP SESSION'}</p>
                  <h2 id="session-title">
                    {nextSession ? `Session ${session}: ${nextSession.title}` : 'All four sessions are complete'}
                  </h2>
                  <p className="mentor-session__meta">
                    {nextSession ? `${nextSession.phase} · Date and time to be confirmed · Online, 1.5–2 hours` : sessionText}
                  </p>
                </div>
                <span className="mentor-session__number">{nextSession ? `0${session}` : '✓'}</span>
              </div>
              {nextSession ? (
                <>
                  <div className="mentor-session__plan">
                    <span className="mentor-session__label">SESSION PLAN</span>
                    <ul>
                      {nextSession.points.map((point) => <li key={point}>{point}</li>)}
                    </ul>
                  </div>
                  <div className="row" style={{ '--gap': '8px' }}>
                    <button type="button" className="btn btn--gold btn--sm" onClick={recordSession} disabled={!members.length || saving}>
                      Mark Session {session} as held
                    </button>
                    <Link className="btn btn--session-quiet btn--sm" to="/mentor/mentees">Record mentee progress</Link>
                  </div>
                </>
              ) : (
                <p className="mentor-session__meta">Your pod has completed the planned mentorship cycle.</p>
              )}
            </section>

            <section id="mentees" className="panel panel--tight" aria-labelledby="r-title">
              <Annotation n={3} />
              <div className="row row--between" style={{ '--gap': '8px 12px' }}>
                <div>
                  <h2 id="r-title" className="panel-title">Mentee requests</h2>
                  <p className="slate small">Review students who would like to join your pod.</p>
                </div>
                {pending.length ? <span className="chip chip--gold">{pending.length} new</span> : null}
              </div>
              <div className="seat-meter">
                <span className="small" style={{ fontWeight: 700 }}>
                  {members.length} of {podCapacity} mentees
                </span>
                <span className="row" style={{ '--gap': '5px' }} aria-hidden="true">
                  {Array.from({ length: Math.min(podCapacity, 20) }, (_, i) => (
                    <span key={i} className={cx('seat', i < members.length && 'is-taken')} />
                  ))}
                </span>
                <span className="small" style={{ fontWeight: 700, color: podFull ? 'var(--gold-ink)' : 'var(--good)' }}>
                  {podFull ? 'Pod full' : `${open} ${open === 1 ? 'slot' : 'slots'} open`}
                </span>
              </div>
              {pending.map((request) => {
                const p = request.mentee;
                if (!p) return null;
                return (
                  <article key={request.id} className="mini-card request">
                    <span className="avatar tone-blue" aria-hidden="true" style={{ width: 42, height: 42 }}>
                      {initials(p.name)}
                    </span>
                    <div className="mini-card__body" style={{ flex: '1 1 150px', gap: 2 }}>
                      <span className="row" style={{ '--gap': '6px' }}>
                        <span className="mini-card__name" style={{ fontSize: 16 }}>{p.name}</span>
                        {FRAMEWORKS[request.path] ? <FrameworkChip fw={request.path} /> : null}
                      </span>
                      <span className="muted" style={{ fontSize: 13 }}>{[p.dept, p.year].filter(Boolean).join(' · ')}</span>
                      <span className="slate" style={{ fontSize: 13 }}>
                        Problem: {request.problem?.title || (request.mentorSuggestion ? 'Mentor to suggest one' : 'Not selected')}
                      </span>
                      {request.note ? <span className="muted" style={{ fontSize: 13 }}>{request.note}</span> : null}
                    </div>
                    <div className="row" style={{ '--gap': '6px' }}>
                      <button
                        type="button"
                        className="btn btn--navy pill-btn"
                        disabled={podFull || saving}
                        aria-label={`Accept ${p.name}`}
                        onClick={() => accept(request.id)}
                      >
                        Accept
                      </button>
                      <button type="button" className="btn btn--quiet pill-btn" aria-label={`Decline ${p.name}`} onClick={() => decline(request.id)} disabled={saving}>
                        Decline
                      </button>
                    </div>
                  </article>
                );
              })}
              {pending.length === 0 ? <p className="empty">No pending requests. New requests from students appear here.</p> : null}
            </section>
          </div>

          <aside className="panel panel--tight mentor-pod" aria-labelledby="pod-title">
            <div className="row row--between" style={{ '--gap': '8px' }}>
              <div>
                <p className="mentor-pod__eyebrow">YOUR GROUP</p>
                <h2 id="pod-title" className="panel-title">My pod</h2>
              </div>
              <span className="chip chip--navy">Current cycle</span>
            </div>
            <p className="mentor-pod__mentor">
              <span className="avatar avatar--sm tone-gold" aria-hidden="true">{initials(mentorName)}</span>
              <span><strong>{mentorName}</strong><small>Mentor</small></span>
            </p>
            <div className="mentor-pod__roster">
              <h3>Mentees <span>{members.length}/{podCapacity}</span></h3>
              {members.map((request) => {
                const mentee = request.mentee;
                if (!mentee) return null;
                return (
                  <div key={request.id} className="mentor-pod__member">
                    <span className="avatar avatar--sm tone-blue" aria-hidden="true">{initials(mentee.name)}</span>
                    <span><strong>{mentee.name}</strong><small>{[mentee.dept, mentee.year].filter(Boolean).join(' · ')}</small></span>
                  </div>
                );
              })}
              {members.length === 0 ? <p className="slate small">No mentees have joined the pod yet.</p> : null}
            </div>
            <div className="mentor-pod__capacity">
              <span className="small">{podFull ? 'Pod capacity reached' : `${open} ${open === 1 ? 'place' : 'places'} available`}</span>
              <div className="mentor-pod__seats" role="img" aria-label={`${members.length} of ${podCapacity} mentee places filled`}>
                {Array.from({ length: Math.min(podCapacity, 20) }, (_, i) => <span key={i} className={i < members.length ? 'is-filled' : ''} />)}
              </div>
            </div>
          </aside>
        </div>

        <section className="mentor-quick-actions" aria-labelledby="quick-actions-title">
          <div className="mentor-quick-actions__heading">
            <div>
              <p className="mentor-welcome__eyebrow">KEEP THINGS MOVING</p>
              <h2 id="quick-actions-title">Quick actions</h2>
            </div>
          </div>
          <div className="mentor-quick-actions__grid">
            <Link className="mentor-quick-action" to="/mentor/mentees">
              <strong>Record progress</strong>
              <span>Update each mentee’s framework steps.</span>
            </Link>
            <Link className="mentor-quick-action" to="/mentor/problems" onClick={() => setSuggesting(true)}>
              <strong>Suggest a problem</strong>
              <span>Share a real industry challenge with the program.</span>
            </Link>
            <Link className="mentor-quick-action" to="/frameworks">
              <strong>Mentor guide</strong>
              <span>Review the frameworks for guiding your pod.</span>
            </Link>
            <a className="mentor-quick-action" href="#next-session">
              <strong>Session plans</strong>
              <span>See the topic and plan for your next session.</span>
            </a>
          </div>
        </section>
          </>
        ) : null}

        {view === 'problems' ? (
          <>
        <header className="mentor-welcome">
          <div>
            <p className="mentor-welcome__eyebrow">MENTOR PORTAL</p>
            <h1 className="h2">Industry problems</h1>
            <p className="slate">Browse challenges from mentors and share a problem from your workplace.</p>
          </div>
          <span className="head-chip">{problemList.length} problems</span>
        </header>
        <div className="mentor-resource-grid">
          <section id="problems" className="panel panel--tight" aria-labelledby="p-title">
            <Annotation n={2} />
            <div className="row row--between" style={{ '--gap': '8px 12px' }}>
              <div>
                <h2 id="p-title" className="panel-title">Industry problems</h2>
                <p className="slate small">Explore challenges shared by mentors across departments.</p>
              </div>
              <select
                className="control control--inline pill-select"
                aria-label="Filter problems by department"
                value={dept}
                onChange={(e) => setDept(e.target.value)}
              >
                <option value="all">All departments</option>
                {problemDepartments.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            {problemsShown.map((p) => (
              <article key={p.id} className="mini-card" style={{ alignItems: 'center' }}>
                <div className="mini-card__body">
                  <span className="mini-card__name" style={{ fontSize: 16 }}>{p.title}</span>
                  <span className="row" style={{ '--gap': '6px' }}>
                    <span className="chip chip--navy">{p.dept}</span>
                    <span className="chip chip--outline">{p.status === 'pending' ? 'Awaiting review' : p.level}</span>
                    <span className="muted" style={{ fontSize: 13 }}>From: {p.source}</span>
                  </span>
                </div>
                {p.status === 'pending' ? (
                  <span className="chip" style={{ flex: 'none', background: FRAMEWORKS.STAR.tint, color: FRAMEWORKS.STAR.ink }}>New</span>
                ) : (
                  <span className={cx('chip', p.pods ? 'chip--outline' : 'chip--gold')} style={{ flex: 'none' }}>
                    {p.pods ? `${p.pods} ${p.pods === 1 ? 'pod' : 'pods'} on it` : 'Open'}
                  </span>
                )}
              </article>
            ))}
            {problemList.length === 0 ? <p className="slate" style={{ fontSize: 15 }}>No problems from this department yet.</p> : null}
            <div className="row row--between" style={{ '--gap': '8px' }}>
              {problemList.length > PROBLEMS_PREVIEW ? (
                <MoreButton expanded={allProblems} onClick={() => setAllProblems((v) => !v)}>
                  {allProblems ? 'Show fewer problems' : `View all ${problemList.length} problems`}
                </MoreButton>
              ) : <span />}
              <button
                type="button"
                className="btn btn--sm btn--dashed"
                style={{ borderColor: 'var(--navy)', borderWidth: 1 }}
                aria-expanded={suggesting}
                aria-controls="suggest-form"
                onClick={() => setSuggesting((v) => !v)}
              >
                <Icon name="plus" size={16} strokeWidth={2.6} />
                Suggest one from your workplace
              </button>
            </div>
            {suggesting ? (
              <div id="suggest-form" className="suggest">
                <div className="field">
                  <label className="field__label" htmlFor="draft-title">Problem, in one line</label>
                  <input
                    id="draft-title"
                    className="control"
                    value={draftTitle}
                    maxLength={180}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') addProblem(); }}
                    placeholder="e.g. Reduce idle time on a stamping press"
                  />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="draft-dept">Best suited to</label>
                  <select id="draft-dept" className="control" value={draftDept} onChange={(e) => setDraftDept(e.target.value)}>
                    {problemDepartments.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="row" style={{ '--gap': '8px' }}>
                  <button type="button" className="btn btn--navy btn--sm" disabled={!draftTitle.trim() || saving} onClick={addProblem}>
                    {saving ? 'Submitting…' : 'Add to the pool'}
                  </button>
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => setSuggesting(false)}>Cancel</button>
                </div>
                <p className="muted" style={{ fontSize: 13 }}>The college team reviews and tags new problems before pods can pick them.</p>
              </div>
            ) : null}
          </section>

          <section id="mentors" className="panel panel--tight" aria-labelledby="m-title">
            <Annotation n={1} />
            <div>
              <h2 id="m-title" className="panel-title">Mentor directory</h2>
              <p className="slate small">Browse other mentors in the program.</p>
            </div>
            <div className="row" style={{ '--gap': '6px' }} role="group" aria-label="Filter mentors by track">
              {['all', ...TRACKS].map((t) => (
                <ToggleChip key={t} small on={track === t} onClick={() => setTrack(t)}>
                  {t === 'all' ? 'All' : t}
                </ToggleChip>
              ))}
            </div>
            <div className="inline-filter" style={{ display: 'flex' }}>
              <label htmlFor="mentor-industry">Industry</label>
              <select
                id="mentor-industry"
                className="control control--inline"
                style={{ flex: '1 1 200px', minHeight: 40, fontSize: 14 }}
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
              >
                <option value="all">All industries</option>
                {industries.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
            {mentorsShown.map((m) => (
              <article key={m.id} className="mini-card">
                <span className="avatar tone-navy" aria-hidden="true">{initials(m.name)}</span>
                <div className="mini-card__body">
                  <div className="row row--between" style={{ '--gap': '4px 8px' }}>
                    <span className="mini-card__name">{m.name}</span>
                    <span className={cx('chip', m.slots ? 'chip--good' : 'chip--muted')}>
                      {m.slots ? `${m.slots} ${m.slots === 1 ? 'slot' : 'slots'} open` : 'Pod full'}
                    </span>
                  </div>
                  <span className="slate small">{m.role}</span>
                  <span className="row" style={{ '--gap': '6px' }}>
                    <span className="chip chip--navy">{m.industry}</span>
                    {m.tracks.map((t) => <TrackChip key={t} track={t} />)}
                  </span>
                </div>
              </article>
            ))}
            {mentorList.length === 0 ? <p className="slate" style={{ fontSize: 15 }}>No mentors match these filters yet.</p> : null}
            {mentorList.length > MENTORS_PREVIEW ? (
              <MoreButton expanded={allMentors} onClick={() => setAllMentors((v) => !v)}>
                {allMentors ? 'Show fewer mentors' : `View all ${mentorList.length} mentors`}
              </MoreButton>
            ) : null}
          </section>
        </div>
          </>
        ) : null}

        {view === 'mentees' ? (
          <>
        <header className="mentor-welcome">
          <div>
            <p className="mentor-welcome__eyebrow">MENTOR PORTAL</p>
            <h1 className="h2">My mentees</h1>
            <p className="slate">Review progress across your pod and leave notes for the next session.</p>
          </div>
          <span className="head-chip">{members.length} mentees · {sessionText}</span>
        </header>
        <section id="progress" className="panel panel--tight" aria-labelledby="g-title">
          <Annotation n={4} />
          <div className="row row--between" style={{ alignItems: 'baseline', '--gap': '4px 12px' }}>
            <div>
              <h2 id="g-title" className="panel-title">Mentee progress</h2>
              <p className="slate small">Select a framework step to record where each student is.</p>
            </div>
            <span className="muted small">{members.length} mentees · {sessionText}</span>
          </div>
          {members.map((request) => {
            const p = request.mentee;
            if (!p) return null;
            const f = FRAMEWORKS[request.path] || FRAMEWORKS.STAR;
            return (
              <div key={request.id} className="progress-row">
                <span className="row" style={{ '--gap': '8px', flexWrap: 'nowrap', minWidth: 0 }}>
                  <span className="avatar avatar--sm tone-navy" aria-hidden="true">{initials(p.name)}</span>
                  <span className="stack" style={{ '--gap': '0', minWidth: 0 }}>
                    <strong style={{ fontSize: 15 }}>{p.name}</strong>
                    <span style={{ fontSize: 12, fontWeight: 700, color: f.ink }}>{f.key} · {f.name}</span>
                  </span>
                </span>
                <StepChips
                  large
                  fw={request.path}
                  name={p.name}
                  reached={request.progressStep || 0}
                  onSelect={(no) => updateProgress(request.id, no)}
                />
              </div>
            );
          })}
          {members.length === 0 ? <p className="empty">Mentee progress will appear here when students join your pod.</p> : null}
          <StepLegend />
          <div className="row" style={{ '--gap': '8px' }}>
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              disabled={!lastHeld || saving}
              aria-expanded={feedbackOpen}
              aria-controls="feedback-form"
              onClick={() => setFeedbackOpen((v) => !v)}
            >
              Add session feedback
            </button>
          </div>
          {feedbackOpen ? (
            <div id="feedback-form" className="stack" style={{ '--gap': '8px' }}>
              <label className="field__label" htmlFor="feedback">Feedback for the pod after Session {lastHeld}</label>
              <textarea
                id="feedback"
                className="control"
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="What went well, and what each student should prepare next"
              />
              <button type="button" className="btn btn--navy btn--sm" style={{ alignSelf: 'flex-start' }} disabled={!feedback.trim() || saving} onClick={savePodFeedback}>
                Save feedback
              </button>
            </div>
          ) : null}
        </section>
          </>
        ) : null}

        {SHOW_ANNOTATIONS && view === 'overview' ? (
          <ul className="annotations list-reset" aria-label="Annotations">
            {ANNOTATIONS.map((text, i) => (
              <li key={text}>
                <span className="annotations__n" aria-hidden="true">
                  {i + 1}
                </span>
                {text}
              </li>
            ))}
          </ul>
        ) : null}
      </main>
      )}
>>>>>>> origin/vijay
      <SiteFooter />
    </div>
  );
}
<<<<<<< HEAD
=======

function Annotation({ n }) {
  if (!SHOW_ANNOTATIONS) return null;
  return (
    <span className="anno" aria-hidden="true">
      {n}
    </span>
  );
}

function MoreButton({ expanded, onClick, children }) {
  return (
    <button type="button" className="btn btn--link more-btn" aria-expanded={expanded} onClick={onClick}>
      {children}
      <Icon name="chevronRight" size={16} strokeWidth={2.4} style={{ transform: `rotate(${expanded ? -90 : 90}deg)` }} />
    </button>
  );
}
>>>>>>> origin/vijay
