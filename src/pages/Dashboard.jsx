import { useCallback, useEffect, useState } from 'react';
import PortalHeader from '../components/PortalHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../lib/usePageTitle.js';
import { createIndustryProblem, getCoordinatorDashboard } from '../services/portalService.js';
import './dashboard.css';
import './portal.css';

const EMPTY_PROBLEM = { title: '', dept: '', level: '', source: '' };
const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
  withdrawn: 'Withdrawn',
};

function formatDate(date) {
  return date ? new Date(date).toLocaleDateString() : 'Date unavailable';
}

export default function Dashboard() {
  usePageTitle('Program coordinator dashboard');
  const { user, profile } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [problem, setProblem] = useState(EMPTY_PROBLEM);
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
      await createIndustryProblem(problem);
      setProblem(EMPTY_PROBLEM);
      setNotice('Industry problem saved to the live problem pool.');
      await refresh();
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this industry problem.');
    } finally {
      setSaving(false);
    }
  };

  const name = profile?.name || user?.name || 'Coordinator';
  const stats = dashboard?.stats;

  return (
    <div className="page-soft">
      <PortalHeader
        user={{ id: user?.id, name, role: 'Program coordinator' }}
        tabs={[{ label: 'Overview', to: '/dashboard' }, { label: 'My profile', to: '/profile?role=coordinator' }]}
        view="coordinator"
        showSampleLabel={false}
      />
      <main className="container page-main">
        <header className="page-title">
          <p className="eyebrow">PROGRAM COORDINATOR PORTAL</p>
          <div className="row row--between">
            <div>
              <h1 className="h2">Program dashboard</h1>
              <p className="sub" style={{ fontSize: 18 }}>Live totals from registered accounts, mentor requests and the industry problem pool.</p>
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
            <section className="live-stat-grid" aria-label="Program totals">
              <Stat label="Registered mentors" value={stats.mentors} />
              <Stat label="Registered mentees" value={stats.mentees} />
              <Stat label="Pending requests" value={stats.requests.pending} />
              <Stat label="Active pairings" value={stats.requests.accepted} />
              <Stat label="Open industry problems" value={stats.problems.open} />
            </section>

            <section className="dash-card" aria-labelledby="recent-requests-title">
              <div>
                <h2 id="recent-requests-title" className="title">Recent mentor requests</h2>
                <p className="muted">Latest requests recorded in the system.</p>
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
              ) : <p className="empty">No mentor requests have been recorded yet.</p>}
            </section>

            <div className="coordinator-dashboard-grid">
              <section className="dash-card" aria-labelledby="problem-pool-title">
                <div>
                  <h2 id="problem-pool-title" className="title">Industry problem pool</h2>
                  <p className="muted">Most recently added problems and their current status.</p>
                </div>
                {(dashboard.problems || []).map((item) => (
                  <article className="coordinator-problem" key={item.id}>
                    <strong>{item.title}</strong>
                    <span className="muted small">{[item.dept, item.level, item.source].filter(Boolean).join(' · ')}</span>
                    <span className="chip chip--navy">{item.status}</span>
                  </article>
                ))}
                {!dashboard.problems?.length ? <p className="empty">No industry problems have been added yet.</p> : null}
              </section>

              <section className="dash-card" aria-labelledby="add-problem-title">
                <div>
                  <h2 id="add-problem-title" className="title">Add an industry problem</h2>
                  <p className="muted">New problems are immediately available in the live mentee and mentor portals.</p>
                </div>
                <form className="coordinator-problem-form" onSubmit={submitProblem}>
                  <label className="field">
                    <span className="field__label">Problem title</span>
                    <input className="control" required maxLength={180} value={problem.title} onChange={(event) => setProblem((current) => ({ ...current, title: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span className="field__label">Department</span>
                    <input className="control" required maxLength={80} value={problem.dept} onChange={(event) => setProblem((current) => ({ ...current, dept: event.target.value }))} />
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
<<<<<<< HEAD
}
=======
}
>>>>>>> origin/vijay
