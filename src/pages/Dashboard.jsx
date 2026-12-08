import { useCallback, useEffect, useState } from 'react';
import PortalHeader from '../components/PortalHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../lib/usePageTitle.js';
import {
  createIndustryProblem,
  getDepartmentConversation,
  getCoordinatorDashboard,
  reviewDepartmentMentor,
  setIndustryProblemStatus,
  updateIndustryProblem,
} from '../services/portalService.js';
import './dashboard.css';
import './portal.css';

const EMPTY_PROBLEM = { title: '', level: '', source: '' };
const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
  withdrawn: 'Withdrawn',
};
const PROBLEM_STATUS_LABELS = {
  pending: 'Pending review',
  open: 'Open',
  closed: 'Closed',
  archived: 'Archived',
};

function formatDate(date) {
  return date ? new Date(date).toLocaleDateString() : 'Date unavailable';
}

function formatSessionDateTime(session) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...(session.timezone ? { timeZone: session.timezone } : {}),
  }).format(new Date(session.scheduledAt));
}

export default function Dashboard() {
  usePageTitle('Program team dashboard');
  const { user, profile } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [problem, setProblem] = useState(EMPTY_PROBLEM);
  const [editingProblem, setEditingProblem] = useState(null);
  const [problemActionId, setProblemActionId] = useState('');
  const [mentorReviewActionId, setMentorReviewActionId] = useState('');
  const [departmentConversations, setDepartmentConversations] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDashboard(await getCoordinatorDashboard());
    } catch (requestError) {
      setError(requestError.message || 'Unable to load the coordinator dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const submitProblem = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await createIndustryProblem({ ...problem, dept: dashboard.department });
      setProblem(EMPTY_PROBLEM);
      setNotice('Problem added as pending review. Review it and publish when ready.');
      await refresh();
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this industry problem.');
    } finally {
      setSaving(false);
    }
  };

  const beginProblemEdit = (item) => {
    setEditingProblem({
      id: item.id,
      title: item.title,
      level: item.level,
      source: item.source,
    });
  };

  const saveProblemEdit = async (event) => {
    event.preventDefault();
    if (!editingProblem) return;
    setProblemActionId(editingProblem.id);
    setError('');
    setNotice('');
    try {
      await updateIndustryProblem(editingProblem.id, {
        title: editingProblem.title,
        level: editingProblem.level,
        source: editingProblem.source,
      });
      setEditingProblem(null);
      setNotice('Industry problem updated.');
      await refresh();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update this industry problem.');
    } finally {
      setProblemActionId('');
    }
  };

  const changeProblemStatus = async (item, status) => {
    if (status === 'archived' && !window.confirm(`Archive “${item.title}”? It cannot be edited or reopened.`)) return;
    setProblemActionId(item.id);
    setError('');
    setNotice('');
    try {
      await setIndustryProblemStatus(item.id, status);
      setNotice(status === 'open'
        ? 'Problem reviewed and published to the student pool.'
        : status === 'closed'
          ? 'Problem closed.'
          : 'Problem archived.');
      await refresh();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update this problem status.');
    } finally {
      setProblemActionId('');
    }
  };

  const decideMentorRecommendation = async (mentorId, decision) => {
    setMentorReviewActionId(mentorId);
    setError('');
    setNotice('');
    try {
      await reviewDepartmentMentor(mentorId, decision);
      setNotice(`HoD recommendation recorded as ${decision.toUpperCase()}. The Principal will make the final decision.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this mentor recommendation.');
    } finally {
      setMentorReviewActionId('');
    }
  };

  const toggleDepartmentConversation = async (requestId) => {
    const current = departmentConversations[requestId];
    if (current?.open) {
      setDepartmentConversations((conversations) => ({
        ...conversations,
        [requestId]: { ...conversations[requestId], open: false },
      }));
      return;
    }

    setDepartmentConversations((conversations) => ({
      ...conversations,
      [requestId]: { ...conversations[requestId], open: true, loading: true, error: '' },
    }));
    try {
      const result = await getDepartmentConversation(requestId);
      setDepartmentConversations((conversations) => ({
        ...conversations,
        [requestId]: { open: true, loading: false, messages: result.messages, error: '' },
      }));
    } catch (requestError) {
      setDepartmentConversations((conversations) => ({
        ...conversations,
        [requestId]: { ...conversations[requestId], open: true, loading: false, error: requestError.message },
      }));
    }
  };

  const name = profile?.name || user?.name || 'Coordinator';
  const stats = dashboard?.stats;
  const mentorshipRows = (dashboard?.mentees || []).flatMap((mentee) =>
    (mentee.requests || []).map((request) => ({ mentee, request }))
  );
  const sessionRows = mentorshipRows.flatMap(({ mentee, request }) =>
    (request.sessions || [])
      .filter((session) => session.scheduledAt || session.heldAt || session.cancelledAt || session.meetingUrl || session.attendance)
      .map((session) => ({ mentee, request, session }))
  );
  const assessmentRows = mentorshipRows.filter(({ request }) => request.status === 'accepted');

  return (
    <div className="page-soft">
      <PortalHeader
        user={{ id: user?.id, name, role: profile?.programRole || 'Program coordinator' }}
        tabs={[{ label: 'Overview', to: '/dashboard' }, { label: 'My profile', to: '/profile?role=coordinator' }]}
        view="coordinator"
        showSampleLabel={false}
      />
      <main className="container page-main">
        <header className="page-title">
          <p className="eyebrow">PROGRAM TEAM PORTAL</p>
          <div className="row row--between">
            <div>
              <h1 className="h2">Program dashboard</h1>
              <p className="sub" style={{ fontSize: 18 }}>
                Department: <strong>{dashboard?.department || 'Loading department'}</strong> · Read-only access to this department’s mentees and progress.
              </p>
            </div>
            <button type="button" className="btn btn--outline btn--sm" disabled={loading} onClick={refresh}>
              {loading ? 'Refreshing…' : 'Refresh data'}
            </button>
          </div>
        </header>

        {error ? <p className="status status--warn" role="alert">{error}</p> : null}
        {notice ? <p className="status" role="status">{notice}</p> : null}
        {loading && !dashboard ? <p role="status">Loading live program data…</p> : null}

        {stats ? (
          <>
            <section className="live-stat-grid" aria-label="Department totals">
              <Stat label="Department" value={dashboard.department} />
              <Stat label="Department mentees" value={stats.mentees} />
              <Stat label="Pending requests" value={stats.requests.pending} />
              <Stat label="Active pairings" value={stats.requests.accepted} />
              <Stat label="Problems pending review" value={stats.problems.pending} />
              <Stat label="Open department problems" value={stats.problems.open} />
              <Stat label="Closed problems" value={stats.problems.closed} />
              <Stat label="Archived problems" value={stats.problems.archived} />
            </section>

            {dashboard.canReviewMentors ? (
            <section className="dash-card" aria-labelledby="mentor-review-title">
              <div>
                <h2 id="mentor-review-title" className="title">Mentor profiles for {dashboard.department}</h2>
                <p className="muted">Review mentors who studied in your department. Your yes/no recommendation is sent to the Principal; the Principal makes the final status decision and sends any notification email.</p>
              </div>
              {(dashboard.mentorReviews || []).map((mentor) => (
                <article className="coordinator-mentor-review" key={mentor.id}>
                  <header className="coordinator-mentee__heading">
                    <div>
                      <h3>{mentor.name}</h3>
                      <span className="muted small">
                        {[mentor.degree, mentor.batch && `PSG Tech batch ${mentor.batch}`].filter(Boolean).join(' · ') || 'Education details not provided'}
                      </span>
                    </div>
                    {mentor.email ? <a className="text-link" href={`mailto:${mentor.email}`}>{mentor.email}</a> : null}
                  </header>
                  <dl className="coordinator-mentor-review__details">
                    <div><dt>Gender</dt><dd>{mentor.gender || 'Not provided'}</dd></div>
                    <div><dt>Department studied</dt><dd>{mentor.studyDepartment}</dd></div>
                    <div><dt>Mobile</dt><dd>{mentor.mobile || 'Not provided'}</dd></div>
                    <div><dt>City</dt><dd>{mentor.city || 'Not provided'}</dd></div>
                    <div><dt>LinkedIn</dt><dd>{mentor.linkedin || 'Not provided'}</dd></div>
                    <div><dt>Current role</dt><dd>{mentor.currentRole || 'Not provided'}</dd></div>
                    <div><dt>Organization</dt><dd>{mentor.organization || 'Not provided'}</dd></div>
                    <div><dt>Organization address</dt><dd>{mentor.organizationAddress || 'Not provided'}</dd></div>
                    <div><dt>Industry</dt><dd>{mentor.industry || 'Not provided'}</dd></div>
                    <div><dt>Experience</dt><dd>{mentor.experience || 'Not provided'}</dd></div>
                    <div><dt>Expertise</dt><dd>{mentor.expertise || 'Not provided'}</dd></div>
                    <div><dt>Mentoring tracks</dt><dd>{mentor.tracks.length ? mentor.tracks.join(', ') : 'Not provided'}</dd></div>
                    <div><dt>Pods</dt><dd>{mentor.pods || 'Not provided'}</dd></div>
                    <div><dt>Format</dt><dd>{mentor.format || 'Not provided'}</dd></div>
                    <div><dt>Time slots</dt><dd>{mentor.slots.length ? mentor.slots.join(', ') : 'Not provided'}</dd></div>
                    <div><dt>Time zone</dt><dd>{mentor.timezone || 'Not provided'}</dd></div>
                    <div><dt>Industry problem</dt><dd>{mentor.problem || 'Not provided'}</dd></div>
                  </dl>
                  {mentor.bio ? <p className="muted coordinator-mentor-review__bio">{mentor.bio}</p> : null}
                  {[
                    mentor.enterpriseName,
                    mentor.enterpriseAddress,
                    mentor.yearEstablished,
                    mentor.domains.length,
                    mentor.entrepreneurBio,
                  ].some(Boolean) ? (
                    <div className="coordinator-mentor-review__bio">
                      <strong>Form 3 · Entrepreneur profile</strong>
                      <dl className="coordinator-mentor-review__details">
                        <div><dt>Enterprise</dt><dd>{mentor.enterpriseName || 'Not provided'}</dd></div>
                        <div><dt>Enterprise address</dt><dd>{mentor.enterpriseAddress || 'Not provided'}</dd></div>
                        <div><dt>Year established</dt><dd>{mentor.yearEstablished || 'Not provided'}</dd></div>
                        <div><dt>Domain strengths</dt><dd>{mentor.domains.length ? mentor.domains.join(', ') : 'Not provided'}</dd></div>
                      </dl>
                      {mentor.entrepreneurBio ? <p>{mentor.entrepreneurBio}</p> : null}
                    </div>
                  ) : null}
                  <div className="row row--between">
                    <span className={`chip ${mentor.recommendation === 'yes' ? 'chip--good' : mentor.recommendation === 'no' ? 'chip--muted' : 'chip--gold'}`}>
                      HoD recommendation: {mentor.recommendation ? mentor.recommendation.toUpperCase() : 'Awaiting decision'}
                      {mentor.reviewedAt ? ` · ${formatDate(mentor.reviewedAt)}` : ''}
                    </span>
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn--gold btn--sm"
                        disabled={Boolean(mentorReviewActionId)}
                        onClick={() => decideMentorRecommendation(mentor.id, 'yes')}
                      >
                        {mentorReviewActionId === mentor.id ? 'Saving…' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={Boolean(mentorReviewActionId)}
                        onClick={() => decideMentorRecommendation(mentor.id, 'no')}
                      >
                        {mentorReviewActionId === mentor.id ? 'Saving…' : 'No'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
              {!dashboard.mentorReviews?.length ? (
                <p className="empty">No mentors are awaiting a department recommendation.</p>
              ) : null}
            </section>
            ) : null}

            <div className="coordinator-dashboard-grid">
              <section className="dash-card" aria-labelledby="session-overview-title">
                <div>
                  <h2 id="session-overview-title" className="title">Sessions &amp; attendance</h2>
                  <p className="muted">Scheduled and completed sessions for mentees in {dashboard.department}.</p>
                </div>
                {sessionRows.length ? (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">Mentee</th>
                          <th scope="col">Mentor</th>
                          <th scope="col">Session</th>
                          <th scope="col">Schedule / status</th>
                          <th scope="col">Attendance</th>
                          <th scope="col">Meeting</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sessionRows.map(({ mentee, request, session }) => (
                          <tr key={`${request.id}-${session.number}`}>
                            <th scope="row">{mentee.name}</th>
                            <td>{request.mentor?.name || 'Mentor unavailable'}</td>
                            <td>{session.number}</td>
                            <td>
                              {session.cancelledAt
                                ? 'Cancelled'
                                : session.heldAt
                                  ? `Held ${formatDate(session.heldAt)}`
                                  : session.scheduledAt
                                    ? formatSessionDateTime(session)
                                    : 'Not scheduled'}
                              {session.scheduledAt && !session.cancelledAt ? ` (${session.timezone || 'local time'})` : ''}
                            </td>
                            <td>{session.attendance || 'Not recorded'}</td>
                            <td>
                              {session.meetingUrl && !session.cancelledAt
                                ? <a className="text-link" href={session.meetingUrl} target="_blank" rel="noreferrer">Open link</a>
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="empty">No session schedules have been recorded for this department yet.</p>}
              </section>

              <section className="dash-card" aria-labelledby="assessment-overview-title">
                <div>
                  <h2 id="assessment-overview-title" className="title">Assessment progress</h2>
                  <p className="muted">Mentor ratings and framework progress for active pairings. Private notes are not shown.</p>
                </div>
                {assessmentRows.length ? (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">Mentee</th>
                          <th scope="col">Mentor</th>
                          <th scope="col">Framework step</th>
                          <th scope="col">Rating</th>
                          <th scope="col">Updated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assessmentRows.map(({ mentee, request }) => (
                          <tr key={request.id}>
                            <th scope="row">{mentee.name}</th>
                            <td>{request.mentor?.name || 'Mentor unavailable'}</td>
                            <td>{request.progressStep ? `Step ${request.progressStep} of 4` : 'Not recorded'}</td>
                            <td>{request.assessment?.rating ? `${request.assessment.rating} / 5` : 'Not assessed'}</td>
                            <td>{request.assessment?.updatedAt ? formatDate(request.assessment.updatedAt) : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="empty">No active mentor pairings are available to assess yet.</p>}
              </section>
            </div>

            <section className="dash-card" aria-labelledby="department-mentees-title">
              <div>
                <h2 id="department-mentees-title" className="title">Mentees in {dashboard.department}</h2>
                <p className="muted">Student profiles, mentorship status, framework progress and session attendance. Viewing only.</p>
              </div>
              {(dashboard.mentees || []).map((mentee) => (
                <article className="coordinator-mentee" key={mentee.id}>
                  <header className="coordinator-mentee__heading">
                    <div>
                      <h3>{mentee.name}</h3>
                      <span className="muted small">
                        {[mentee.roll, mentee.year ? `Year ${mentee.year}` : ''].filter(Boolean).join(' · ') || 'Student details'}
                      </span>
                    </div>
                    {mentee.email ? <a className="text-link" href={`mailto:${mentee.email}`}>{mentee.email}</a> : null}
                  </header>
                  <dl className="coordinator-mentor-review__details">
                    <div><dt>Gender</dt><dd>{mentee.gender || 'Not provided'}</dd></div>
                    <div><dt>Mobile</dt><dd>{mentee.mobile || 'Not provided'}</dd></div>
                    <div><dt>Department tutor</dt><dd>{mentee.tutor || 'Not provided'}</dd></div>
                    <div><dt>Mentoring paths</dt><dd>{mentee.paths.length ? mentee.paths.join(', ') : 'Not provided'}</dd></div>
                    <div><dt>Industries</dt><dd>{mentee.industries.length ? mentee.industries.join(', ') : 'Not provided'}</dd></div>
                    <div><dt>Guidance requested</dt><dd>{mentee.guidance.length ? mentee.guidance.join(', ') : 'Not provided'}</dd></div>
                    <div><dt>Skills</dt><dd>{mentee.skills || 'Not provided'}</dd></div>
                    <div><dt>Project / experience</dt><dd>{mentee.project || 'Not provided'}</dd></div>
                    <div><dt>Preferred format</dt><dd>{mentee.format || 'Not provided'}</dd></div>
                    <div><dt>Frequency</dt><dd>{mentee.frequency || 'Not provided'}</dd></div>
                  </dl>
                  {mentee.requests.length ? (
                    mentee.requests.map((request) => (
                      <div className="coordinator-mentee__request" key={request.id}>
                        <div className="row row--between">
                          <strong>{request.mentor?.name || 'Mentor'} · {request.path}</strong>
                          <span className={`chip ${request.status === 'accepted' ? 'chip--good' : request.status === 'pending' ? 'chip--gold' : 'chip--muted'}`}>
                            {STATUS_LABELS[request.status] || request.status}
                          </span>
                        </div>
                        <p className="muted small">
                          Problem: {request.problem?.title || (request.mentorSuggestion ? 'Mentor to suggest' : 'Not selected')}
                          {request.note ? ` · Note: ${request.note}` : ''}
                        </p>
                        {request.status === 'accepted' ? (
                          <p className="muted small">
                            Framework progress: {request.progressStep ? `Step ${request.progressStep} of 4` : 'Not recorded'}
                            {' · '}
                            Assessment: {request.assessment?.rating ? `${request.assessment.rating} / 5` : 'Not assessed'}
                          </p>
                        ) : null}
                        {request.status === 'accepted' ? (
                          <>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              disabled={Boolean(departmentConversations[request.id]?.loading)}
                              aria-expanded={Boolean(departmentConversations[request.id]?.open)}
                              onClick={() => toggleDepartmentConversation(request.id)}
                            >
                              {departmentConversations[request.id]?.open ? 'Hide conversation' : 'View conversation'}
                            </button>
                            {departmentConversations[request.id]?.open ? (
                              <section className="conversation" aria-label={`Mentor and mentee messages for ${mentee.name}`}>
                                <strong>Mentor–mentee conversation · Read only</strong>
                                {departmentConversations[request.id].loading ? (
                                  <p className="muted small" role="status">Loading messages…</p>
                                ) : null}
                                {departmentConversations[request.id].error ? (
                                  <p className="status status--warn" role="alert">{departmentConversations[request.id].error}</p>
                                ) : null}
                                {!departmentConversations[request.id].loading && !departmentConversations[request.id].error ? (
                                  <div className="conversation__messages" aria-live="polite">
                                    {departmentConversations[request.id].messages?.length ? (
                                      departmentConversations[request.id].messages.map((message) => (
                                        <article className="conversation__message" key={message.id}>
                                          <strong>{message.senderName}</strong>
                                          <span>{message.body}</span>
                                          <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time>
                                        </article>
                                      ))
                                    ) : <p className="muted small">No messages in this conversation yet.</p>}
                                  </div>
                                ) : null}
                              </section>
                            ) : null}
                          </>
                        ) : null}
                        {(request.sessions || []).map((session) => (
                          <div className="coordinator-mentee__session" key={session.number}>
                            <span>
                              Session {session.number}:{' '}
                              {session.cancelledAt
                                ? 'Cancelled'
                                : session.heldAt
                                  ? `Held ${formatDate(session.heldAt)}`
                                  : session.scheduledAt
                                    ? `Scheduled ${formatSessionDateTime(session)} (${session.timezone || 'local time'})`
                                    : 'Not scheduled'}
                              {session.heldAt ? ` · Attendance: ${session.attendance || 'not recorded'}` : ''}
                            </span>
                            {session.meetingUrl && !session.cancelledAt ? (
                              <a className="text-link" href={session.meetingUrl} target="_blank" rel="noreferrer">Open meeting link</a>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ))
                  ) : <p className="muted small">No mentorship requests yet.</p>}
                </article>
              ))}
              {!dashboard.mentees?.length ? <p className="empty">No registered mentees in this department yet.</p> : null}
            </section>

            <section className="dash-card" aria-labelledby="recent-requests-title">
              <div>
                <h2 id="recent-requests-title" className="title">Recent mentor requests</h2>
                <p className="muted">Latest requests from {dashboard.department} mentees.</p>
              </div>
              {(dashboard.recentRequests || []).length ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Mentee</th>
                        <th scope="col">Mentor</th>
                        <th scope="col">Path</th>
                        <th scope="col">Problem</th>
                        <th scope="col">Status</th>
                        <th scope="col">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboard.recentRequests.map((request) => (
                        <tr key={request.id}>
                          <th scope="row">{request.mentee?.name || 'Account unavailable'}{request.mentee?.dept ? ` · ${request.mentee.dept}` : ''}</th>
                          <td>{request.mentor?.name || 'Account unavailable'}</td>
                          <td>{request.path}</td>
                          <td>{request.problem?.title || 'Mentor to suggest'}</td>
                          <td>{STATUS_LABELS[request.status] || request.status}</td>
                          <td>{formatDate(request.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="empty">No mentor requests have been recorded for this department yet.</p>}
            </section>

            <div className="coordinator-dashboard-grid">
              <section className="dash-card" aria-labelledby="problem-pool-title">
                <div>
                  <h2 id="problem-pool-title" className="title">Industry problem pool</h2>
                  <p className="muted">Review your submissions before publishing. You can edit, close or archive only problems you added.</p>
                </div>
                {(dashboard.problems || []).map((item) => (
                  <article className="coordinator-problem" key={item.id}>
                    {editingProblem?.id === item.id ? (
                      <form className="coordinator-problem-form" onSubmit={saveProblemEdit}>
                        <label className="field">
                          <span className="field__label">Problem title</span>
                          <input className="control" required maxLength={180} value={editingProblem.title} onChange={(event) => setEditingProblem((current) => ({ ...current, title: event.target.value }))} />
                        </label>
                        <label className="field">
                          <span className="field__label">Level</span>
                          <input className="control" required maxLength={40} value={editingProblem.level} onChange={(event) => setEditingProblem((current) => ({ ...current, level: event.target.value }))} />
                        </label>
                        <label className="field">
                          <span className="field__label">Source</span>
                          <input className="control" required maxLength={80} value={editingProblem.source} onChange={(event) => setEditingProblem((current) => ({ ...current, source: event.target.value }))} />
                        </label>
                        <div className="row">
                          <button type="submit" className="btn btn--gold btn--sm" disabled={Boolean(problemActionId)}>
                            {problemActionId === item.id ? 'Saving…' : 'Save changes'}
                          </button>
                          <button type="button" className="btn btn--outline btn--sm" disabled={Boolean(problemActionId)} onClick={() => setEditingProblem(null)}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="coordinator-problem__details">
                          <strong>{item.title}</strong>
                          <span className="muted small">{[item.dept, item.level, item.source].filter(Boolean).join(' · ')}</span>
                          {item.reviewedAt ? <span className="muted small">Reviewed {formatDate(item.reviewedAt)}</span> : null}
                          <span className={`chip ${item.status === 'open' ? 'chip--good' : item.status === 'pending' ? 'chip--gold' : 'chip--muted'}`}>
                            {PROBLEM_STATUS_LABELS[item.status] || item.status}
                          </span>
                        </div>
                        {item.manageable && item.status !== 'archived' ? (
                          <div className="coordinator-problem__actions">
                            <button type="button" className="btn btn--outline btn--sm" disabled={Boolean(problemActionId || editingProblem)} onClick={() => beginProblemEdit(item)}>
                              Edit
                            </button>
                            {item.status === 'pending' ? (
                              <button type="button" className="btn btn--gold btn--sm" disabled={Boolean(problemActionId || editingProblem)} onClick={() => changeProblemStatus(item, 'open')}>
                                {problemActionId === item.id ? 'Publishing…' : 'Review & publish'}
                              </button>
                            ) : null}
                            {item.status === 'open' ? (
                              <button type="button" className="btn btn--outline btn--sm" disabled={Boolean(problemActionId || editingProblem)} onClick={() => changeProblemStatus(item, 'closed')}>
                                {problemActionId === item.id ? 'Closing…' : 'Close'}
                              </button>
                            ) : null}
                            {item.status === 'closed' ? (
                              <button type="button" className="btn btn--gold btn--sm" disabled={Boolean(problemActionId || editingProblem)} onClick={() => changeProblemStatus(item, 'open')}>
                                {problemActionId === item.id ? 'Reopening…' : 'Reopen'}
                              </button>
                            ) : null}
                            <button type="button" className="btn btn--outline btn--sm" disabled={Boolean(problemActionId || editingProblem)} onClick={() => changeProblemStatus(item, 'archived')}>
                              {problemActionId === item.id ? 'Archiving…' : 'Archive'}
                            </button>
                          </div>
                        ) : null}
                      </>
                    )}
                  </article>
                ))}
                {!dashboard.problems?.length ? <p className="empty">No industry problems have been added for this department yet.</p> : null}
              </section>

              <section className="dash-card" aria-labelledby="add-problem-title">
                <div>
                  <h2 id="add-problem-title" className="title">Add an industry problem</h2>
                  <p className="muted">New problems stay out of the student pool until you review and publish them.</p>
                </div>
                <form className="coordinator-problem-form" onSubmit={submitProblem}>
                  <label className="field">
                    <span className="field__label">Your department</span>
                    <input className="control" value={dashboard.department} readOnly />
                  </label>
                  <label className="field">
                    <span className="field__label">Problem title</span>
                    <input className="control" required maxLength={180} value={problem.title} onChange={(event) => setProblem((current) => ({ ...current, title: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span className="field__label">Level</span>
                    <input className="control" required maxLength={40} value={problem.level} onChange={(event) => setProblem((current) => ({ ...current, level: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span className="field__label">Source</span>
                    <input className="control" required maxLength={80} value={problem.source} onChange={(event) => setProblem((current) => ({ ...current, source: event.target.value }))} />
                  </label>
                  <button type="submit" className="btn btn--gold" disabled={saving}>
                    {saving ? 'Saving…' : 'Add to problem pool'}
                  </button>
                </form>
              </section>
            </div>
          </>
        ) : null}
      </main>
      <SiteFooter white />
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="live-stat">
      <span className="kpi__label">{label}</span>
      <strong className="kpi__value">{value}</strong>
      <span className="kpi__sub">From current database records</span>
    </div>
  );
}