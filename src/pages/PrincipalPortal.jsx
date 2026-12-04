import { useCallback, useEffect, useMemo, useState } from 'react';
import PortalHeader from '../components/PortalHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../lib/usePageTitle.js';
import { getMentorResumeUrl, getPrincipalDashboard, reviewMentor } from '../services/principalService.js';
import './portal.css';
import './principal.css';

const FILTERS = [
  { key: 'pending', label: 'Pending review' },
  { key: 'approved', label: 'Approved' },
  { key: 'on_hold', label: 'On Hold' },
  { key: 'all', label: 'All mentors' },
];

const statusClass = {
  pending: 'chip--warn',
  approved: 'chip--good',
  on_hold: 'chip--muted',
};

function display(value) {
  if (Array.isArray(value)) return value.length ? value.join(', ') : 'Not provided';
  return value ? String(value) : 'Not provided';
}

function formatSize(bytes) {
  return bytes ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : 'Size unavailable';
}

export default function PrincipalPortal() {
  usePageTitle('Principal mentor review');
  const { user, profile } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [holdMessages, setHoldMessages] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDashboard(await getPrincipalDashboard());
    } catch (requestError) {
      setError(requestError.message || 'Unable to load mentor profiles for review.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const mentors = useMemo(() => {
    const records = dashboard?.mentors || [];
    return records.filter((mentor) => filter === 'all' || mentor.approvalStatus === filter);
  }, [dashboard, filter]);

  const decide = async (mentorId, decision) => {
    setBusy(mentorId);
    setError('');
    setNotice('');
    try {
      const result = await reviewMentor(mentorId, decision, holdMessages[mentorId] || '');
      const status = decision === 'approved' ? 'approved' : 'on hold';
      setNotice(result.emailSent === false
        ? `Mentor status updated to ${status}, but the email could not be sent. Check SMTP configuration and server logs.`
        : result.emailSent
          ? `Mentor status updated to ${status}; notification email sent.`
          : `Mentor is already ${status}; no email was sent.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update this mentor review.');
    } finally {
      setBusy('');
    }
  };

  const name = profile?.name || user?.name || 'Principal';
  const stats = dashboard?.stats || { registered: 0, pending: 0, approved: 0, on_hold: 0 };

  return (
    <div className="page-soft">
      <PortalHeader
        user={{ id: user?.id, name, role: 'Principal reviewer' }}
        tabs={[{ label: 'Mentor review', to: '/principal' }]}
        view="principal"
        showSampleLabel={false}
      />
      <main className="container page-main principal-page">
        <header className="mentor-welcome">
          <div>
            <p className="mentor-welcome__eyebrow">PRINCIPAL PORTAL</p>
            <h1 className="h2">Mentor profile review</h1>
            <p className="slate">Review mentor experience and resume before enabling account access.</p>
          </div>
          <button type="button" className="btn btn--outline btn--sm" disabled={loading} onClick={refresh}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </header>

        {error ? <p className="status status--warn" role="alert">{error}</p> : null}
        {notice ? <p className="status" role="status">{notice}</p> : null}
        {loading && !dashboard ? <p role="status">Loading mentor profiles…</p> : null}

        {dashboard ? (
          <>
            <section className="principal-stats" aria-label="Mentor review totals">
              <Stat label="Mentors registered" value={stats.registered} />
              <Stat label="Pending review" value={stats.pending} />
              <Stat label="Approved" value={stats.approved} />
              <Stat label="On Hold" value={stats.on_hold} />
            </section>
            <p className="muted small">The registration total includes every mentor profile, including those awaiting review.</p>

            <nav className="principal-filters" aria-label="Filter mentor profiles">
              {FILTERS.map((item) => (
                <button
                  type="button"
                  key={item.key}
                  className={`btn btn--sm ${filter === item.key ? 'btn--navy' : 'btn--outline'}`}
                  aria-pressed={filter === item.key}
                  onClick={() => setFilter(item.key)}
                >
                  {item.label}{item.key !== 'all' ? ` (${stats[item.key]})` : ''}
                </button>
              ))}
            </nav>

            <section className="principal-mentor-list" aria-label="Mentor profiles">
              {mentors.map((mentor) => {
                const item = mentor.profile;
                return (
                  <article className="panel principal-mentor" key={mentor.id}>
                    <div className="principal-mentor__heading">
                      <div>
                        <h2 className="panel__title">{display(item.name)}</h2>
                        <p className="slate">{[item.role, item.org].filter(Boolean).join(' · ') || 'Role and organization not provided'}</p>
                      </div>
                      <span className={`chip ${statusClass[mentor.approvalStatus] || 'chip--muted'}`}>
                        {mentor.approvalStatus === 'on_hold' ? 'On Hold' : mentor.approvalStatus}
                      </span>
                    </div>

                    <dl className="principal-details">
                      <Detail label="Email" value={item.email} />
                      <Detail label="Mobile" value={item.mobile} />
                      <Detail label="PSG Tech batch" value={item.batch} />
                      <Detail label="Degree" value={item.degree} />
                      <Detail label="Department studied" value={item.studyDepartment} />
                      <Detail label="City" value={item.city} />
                      <Detail label="Industry" value={item.industry} />
                      <Detail label="Experience" value={item.experience} />
                      <Detail label="Expertise" value={item.expertise} />
                      <Detail label="Mentoring tracks" value={item.tracks} />
                      <Detail label="Pods this cycle" value={item.pods} />
                      <Detail label="Availability" value={item.slots} />
                      <Detail label="Format" value={item.format} />
                      <Detail label="Time zone" value={item.timezone} />
                      <Detail label="Workplace problem" value={item.problem} />
                    </dl>

                    <div className="principal-mentor__bio">
                      <strong>Department HoD recommendation</strong>
                      <p>
                        {mentor.hodReview
                          ? `${mentor.hodReview.decision.toUpperCase()}${mentor.hodReview.reviewedAt ? ` · ${new Date(mentor.hodReview.reviewedAt).toLocaleString()}` : ''}`
                          : item.studyDepartment
                            ? 'Awaiting the department HoD recommendation.'
                            : 'No studied department is recorded for this mentor.'}
                      </p>
                    </div>

                    <div className="principal-mentor__bio">
                      <strong>Professional bio</strong>
                      <p>{display(item.bio)}</p>
                    </div>

                    {mentor.approvalStatus === 'on_hold' && mentor.reviewMessage ? (
                      <div className="principal-mentor__bio">
                        <strong>On-hold message sent to mentor</strong>
                        <p>{mentor.reviewMessage}</p>
                      </div>
                    ) : null}

                    <div className="row row--between principal-mentor__actions">
                      <div className="stack" style={{ '--gap': '4px' }}>
                        {mentor.resume ? (
                          <>
                            <a className="text-link" href={getMentorResumeUrl(mentor.id)} target="_blank" rel="noreferrer">
                              View resume (PDF)
                            </a>
                            <span className="muted small">{mentor.resume.originalName} · {formatSize(mentor.resume.size)}</span>
                          </>
                        ) : (
                          <span className="status status--warn">No resume was uploaded.</span>
                        )}
                        {item.linkedin ? (
                          <a className="text-link" href={item.linkedin} target="_blank" rel="noreferrer">LinkedIn profile</a>
                        ) : null}
                      </div>
                      {mentor.approvalStatus !== 'approved' ? (
                        <div className="stack principal-mentor__review">
                          {item.studyDepartment && !mentor.hodReview ? (
                            <p className="status status--warn">The department HoD must submit a yes/no recommendation before final review.</p>
                          ) : null}
                          {mentor.approvalStatus === 'pending' ? (
                            <label className="field">
                              <span className="field__label">Message for putting this mentor on hold</span>
                              <textarea
                                className="control"
                                rows="3"
                                maxLength="1000"
                                value={holdMessages[mentor.id] ?? ''}
                                onChange={(event) => setHoldMessages((current) => ({
                                  ...current,
                                  [mentor.id]: event.target.value,
                                }))}
                                placeholder="Explain what needs attention before approval."
                                disabled={Boolean(busy)}
                              />
                            </label>
                          ) : null}
                          <div className="row">
                            <button
                              type="button"
                              className="btn btn--gold btn--sm"
                              disabled={Boolean(busy) || Boolean(item.studyDepartment && !mentor.hodReview)}
                              onClick={() => decide(mentor.id, 'approved')}
                            >
                              {busy === mentor.id ? 'Saving…' : 'Approve mentor'}
                            </button>
                            {mentor.approvalStatus === 'pending' ? (
                              <button
                                type="button"
                                className="btn btn--outline btn--sm"
                                disabled={Boolean(busy) || Boolean(item.studyDepartment && !mentor.hodReview) || !(holdMessages[mentor.id] || '').trim()}
                                onClick={() => decide(mentor.id, 'on_hold')}
                              >
                                Put On Hold
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
              {mentors.length === 0 ? <p className="empty">No mentor profiles match this filter.</p> : null}
            </section>

          </>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="panel principal-stat">
      <span className="kicker">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{display(value)}</dd>
    </div>
  );
}