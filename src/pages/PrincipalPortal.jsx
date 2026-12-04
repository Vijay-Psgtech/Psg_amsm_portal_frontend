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
  { key: 'on_hold', label: 'On hold' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All mentors' },
];

const statusClass = {
  pending: 'chip--warn',
  approved: 'chip--good',
  on_hold: 'chip--warn',
  rejected: 'chip--muted',
};
const statusLabel = { on_hold: 'On hold' };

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
      const result = await reviewMentor(mentorId, decision);
      await refresh();
      if (result.emailDelivery?.sent) {
        setNotice(`${decision === 'approved' ? 'Mentor approved' : 'Mentor put on hold'} and email sent.`);
      } else {
        setError(result.emailDelivery?.message || 'Decision saved, but email delivery status is unavailable.');
      }
    } catch (requestError) {
      setError(requestError.message || 'Unable to update this mentor review.');
    } finally {
      setBusy('');
    }
  };

  const name = profile?.name || user?.name || 'Principal';
  const stats = dashboard?.stats || { registered: 0, pending: 0, approved: 0, on_hold: 0, rejected: 0 };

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
            <p className="slate">Review the mentor profile, resume and department HOD recommendation before making the final decision.</p>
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
              <Stat label="On hold" value={stats.on_hold} />
              <Stat label="Rejected" value={stats.rejected} />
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
                        {statusLabel[mentor.approvalStatus] || mentor.approvalStatus}
                      </span>
                    </div>

                    <dl className="principal-details">
                      <Detail label="Email" value={item.email} />
                      <Detail label="Mobile" value={item.mobile} />
                      <Detail label="PSG Tech batch" value={item.batch} />
                      <Detail label="Degree" value={item.degree} />
                      <Detail label="Department studied" value={item.departmentStudied} />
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
                      <strong>Department HOD recommendation</strong>
                      <p>
                        {mentor.hodReview
                          ? `${mentor.hodReview.decision.toUpperCase()}${mentor.hodReview.reviewedAt ? ` · ${new Date(mentor.hodReview.reviewedAt).toLocaleString()}` : ''}`
                          : 'Pending'}
                      </p>
                    </div>

                    {mentor.approvalStatus !== 'pending' ? (
                      <p className={mentor.finalDecisionEmailStatus === 'failed' ? 'status status--warn' : 'muted small'}>
                        Final decision email: {mentor.finalDecisionEmailStatus || 'Not recorded'}
                        {mentor.finalDecisionEmailSentAt ? ` · Sent ${new Date(mentor.finalDecisionEmailSentAt).toLocaleString()}` : ''}
                      </p>
                    ) : null}

                    <div className="principal-mentor__bio">
                      <strong>Professional bio</strong>
                      <p>{display(item.bio)}</p>
                    </div>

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
                      {mentor.approvalStatus === 'pending' && mentor.hodReview?.decision ? (
                        <div className="row">
                          <button
                            type="button"
                            className="btn btn--gold btn--sm"
                            disabled={Boolean(busy)}
                            onClick={() => decide(mentor.id, 'approved')}
                          >
                            {busy === mentor.id ? 'Saving…' : 'Approve mentor'}
                          </button>
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            disabled={Boolean(busy)}
                            onClick={() => decide(mentor.id, 'on_hold')}
                          >
                            Put on hold
                          </button>
                        </div>
                      ) : mentor.approvalStatus === 'pending' ? (
                        <span className="status status--warn">Awaiting department HOD recommendation.</span>
                      ) : mentor.finalDecisionEmailStatus === 'failed' ? (
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={Boolean(busy)}
                          onClick={() => decide(mentor.id, mentor.approvalStatus)}
                        >
                          {busy === mentor.id ? 'Sending…' : 'Retry decision email'}
                        </button>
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