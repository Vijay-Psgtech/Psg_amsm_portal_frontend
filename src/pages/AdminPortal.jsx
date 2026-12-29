import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import { TextField } from '../components/Field.jsx';
import UiIcon from '../components/Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useWebsiteContent } from '../context/WebsiteContentContext.jsx';
import usePageTitle from '../lib/usePageTitle.js';
import {
  deleteAdminMaster,
  deleteWebsiteContent,
  downloadAdminReport,
  getAdminDashboard,
  getAdminReport,
  getAdminReportFilterOptions,
  getAdminReportRecord,
  listAdminMasters,
  listWebsiteContent,
  updateAdminPassword,
  updateAdminProfile,
  saveAdminMaster,
  saveWebsiteContent,
} from '../services/adminService.js';
import './admin.css';

const TABS = [
  ['overview', 'Dashboard'],
  ['departments', 'Departments'],
  ['batches', 'Batches'],
  ['reports', 'Reports'],
  ['profile', 'Profile'],
  // ['content', 'Website content'],
];
const TAB_ICONS = { overview: 'overview', departments: 'department', batches: 'batch', reports: 'reports', profile: 'profile', content: 'content' };
const REPORTS = [
  ['mentors', 'Mentor list'],
  ['mentees', 'Mentee list'],
  ['pods', 'POD list'],
  ['program-team', 'Program team list'],
];
const REPORT_FIELDS = {
  mentors: ['name', 'email', 'department', 'batch', 'status', 'phone', 'degree', 'organization', 'industry'],
  mentees: ['name', 'email', 'department', 'batch', 'roll', 'year', 'tutor'],
  pods: ['name', 'mentorEmail', 'department', 'batch', 'menteeCount', 'mentorStatus'],
  'program-team': ['name', 'email', 'department', 'batch', 'programRole', 'staffId'],
};
const CONTENT_SECTIONS = [
  ['banner', 'Homepage banner'],
  ['about', 'About Us'],
  ['program', 'Program information'],
  ['announcement', 'Announcement / notification'],
  ['pillars', 'Five pillars page'],
  ['frameworks', 'Frameworks page'],
  ['journey', 'Mentorship journey page'],
  ['other', 'Other website content'],
];
const EMPTY_CONTENT = { section: 'banner', title: '', body: '', imageUrl: '', linkUrl: '', order: 0, active: true };

const ICON_PATHS = {
  overview: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  mentor: 'M12 3 2 8l10 5 10-5-10-5ZM6 10.5V16c3.5 3 8.5 3 12 0v-5.500M22 8v6',
  mentee: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
  pod: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2 20a7 7 0 0 1 14 0M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14a7 7 0 0 1 4 6',
  department: 'M4 21V4h11v17M15 9h5v12M2 21h20M8 8h3M8 12h3M8 16h3',
  batch: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  team: 'M3 8h18v12H3zM9 8V4h6v4M3 13h18',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
  approved: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 12l3 3 5-6',
  hold: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 9v6M14 9v6',
  reports: 'M4 20V4M4 20h16M8 16v-5M13 16V7M18 16v-8',
  content: 'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h8',
};
function Icon({ name }) {
  return (
    <span className="admin-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON_PATHS[name]} /></svg>
    </span>
  );
}

const labelFor = (field) => field.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase());
const displayValue = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

export default function AdminPortal() {
  usePageTitle('Admin portal');
  const navigate = useNavigate();
  const { user, logout, replaceUser } = useAuth();
  const { refresh: refreshPublicContent } = useWebsiteContent();
  const [activeTab, setActiveTab] = useState('overview');
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  const signOut = async () => {
    setSigningOut(true);
    setSignOutError('');
    try {
      await logout();
      navigate('/admin/login', { replace: true });
    } catch (error) {
      setSignOutError(error.message);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="admin-sidebar__brand"><Brand /><span className="admin-sidebar__brand-text">Admin Portal</span></div>
          <nav className="admin-nav" aria-label="Admin portal">
            {TABS.map(([id, label]) => (
              <button
                type="button"
                key={id}
                className={`admin-nav__link${activeTab === id ? ' is-active' : ''}`}
                aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
              >
                <Icon name={TAB_ICONS[id]} />{label}
              </button>
            ))}
          </nav>
          <div className="admin-account">
            <div className="admin-account__profile">
              <span className="admin-account__avatar" aria-hidden="true"><UiIcon name="user" size={20} /></span>
              <div className="admin-account__who">
                <strong title={user?.name || 'Administrator'}>{user?.name || 'Administrator'}</strong>
                <span className="admin-account__role">Administrator</span>
              </div>
            </div>
            <Link className="admin-account__action" to="/">
              <UiIcon name="home" size={18} />
              <span>View website</span>
              <UiIcon className="admin-account__trailing-icon" name="arrowRight" size={16} />
            </Link>
            <button className="admin-account__action admin-account__action--signout" type="button" onClick={signOut} disabled={signingOut}>
              <UiIcon name="logOut" size={18} />
              <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
            </button>
            {signOutError ? <span className="admin-account__error" role="alert">{signOutError}</span> : null}
          </div>
        </aside>
        <main className="admin-main">
          {activeTab === 'overview' ? <AdminOverview onNavigate={setActiveTab} /> : null}
          {['departments', 'batches'].includes(activeTab) ? <MasterManager key={activeTab} type={activeTab} /> : null}
          {activeTab === 'reports' ? <Reports /> : null}
          {activeTab === 'profile' ? <AdminProfile user={user} onUserUpdated={replaceUser} /> : null}
          {activeTab === 'content' ? <ContentManager onChanged={refreshPublicContent} /> : null}
        </main>
      </div>
    </>
  );
}

function AdminProfile({ user, onUserUpdated }) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileNotice, setProfileNotice] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    setProfileError('');
    setProfileNotice('');
    try {
      const updatedUser = await updateAdminProfile({ name, email });
      onUserUpdated(updatedUser);
      setProfileNotice('Profile updated.');
    } catch (requestError) {
      setProfileError(requestError.message || 'Unable to update your profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordSaving(true);
    setPasswordError('');
    setPasswordNotice('');
    try {
      await updateAdminPassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordNotice('Password updated.');
    } catch (requestError) {
      setPasswordError(requestError.message || 'Unable to update your password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="admin-stack">
      <header className="admin-page-heading">
        <div><h1>Admin profile</h1><p>Update your account details and password.</p></div>
      </header>
      <section className="dash-card admin-panel">
        <h2>Account details</h2>
        {profileError ? <AdminMessage tone="error">{profileError}</AdminMessage> : null}
        {profileNotice ? <AdminMessage>{profileNotice}</AdminMessage> : null}
        <form className="admin-form-row" onSubmit={saveProfile}>
          <label className="field admin-form-grow">
            <span className="field__label">Name</span>
            <input className="control" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} autoComplete="name" required />
          </label>
          <label className="field admin-form-grow">
            <span className="field__label">Email</span>
            <input className="control" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} autoComplete="email" required />
          </label>
          <button type="submit" className="btn btn--gold" disabled={profileSaving}>{profileSaving ? 'Saving…' : 'Save profile'}</button>
        </form>
      </section>
      <section className="dash-card admin-panel">
        <h2>Change password</h2>
        <p>Enter your current password and choose a new password of at least 12 characters.</p>
        {passwordError ? <AdminMessage tone="error">{passwordError}</AdminMessage> : null}
        {passwordNotice ? <AdminMessage>{passwordNotice}</AdminMessage> : null}
        <form className="admin-form-row" onSubmit={savePassword}>
          <div className="admin-form-grow">
            <TextField id="admin-current-password" label="Current password" type="password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" required />
          </div>
          <div className="admin-form-grow">
            <TextField id="admin-new-password" label="New password" type="password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" minLength={12} maxLength={72} required />
          </div>
          <div className="admin-form-grow">
            <TextField id="admin-confirm-password" label="Confirm new password" type="password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" minLength={12} maxLength={72} required />
          </div>
          <button type="submit" className="btn btn--gold" disabled={passwordSaving}>{passwordSaving ? 'Updating…' : 'Update password'}</button>
        </form>
      </section>
    </div>
  );
}

function AdminOverview({ onNavigate }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getAdminDashboard();
      setStats(result.stats);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const count = (key) => Number(stats?.[key] ?? 0);
  const metrics = [
    ['totalMentors', 'Mentors', 'mentor'],
    ['totalMentees', 'Mentees', 'mentee'],
    ['totalPods', 'PODs', 'pod'],
    ['totalProgramTeamMembers', 'Program team', 'team'],
  ];
  const approved = count('approvedMentors');
  const onHold = count('onHoldMentors');
  const approval = [
    ['approved', 'Approved', approved],
    ['hold', 'On hold', onHold],
    ['other', 'Not yet approved or held', Math.max(0, count('totalMentors') - approved - onHold)],
  ];
  return (
    <div className="admin-stack">
      <header className="admin-page-heading">
        <div>
          <h1>Program overview</h1>
          <p>Live totals from the mentorship database.</p>
        </div>
        <button type="button" className="btn btn--outline" onClick={refresh} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>
      {error ? <AdminMessage tone="error" onRetry={refresh}>{error}</AdminMessage> : null}
      {loading && !stats ? <p className="admin-state" role="status">Loading live program statistics…</p> : null}
      {stats ? (
        <>
          <div className="admin-stat-grid">
            {metrics.map(([key, label, icon]) => (
              <article className={`admin-stat admin-stat--${icon}`} key={key}>
                <Icon name={icon} />
                <span className="admin-stat__label">{label}</span>
                <strong>{count(key).toLocaleString()}</strong>
              </article>
            ))}
          </div>
          <div className="admin-split">
            <section className="admin-card">
              <h2>Mentor approval</h2>
              <div className="admin-bar" aria-hidden="true">
                {approval.map(([id, , value]) => value ? <span key={id} className={`is-${id}`} style={{ flexGrow: value }} /> : null)}
              </div>
              <ul className="admin-rows">
                {approval.map(([id, label, value]) => (
                  <li key={id}><span><i className={`is-${id}`} />{label}</span><strong>{value.toLocaleString()}</strong></li>
                ))}
              </ul>
            </section>
            <section className="admin-card">
              <h2>Program setup</h2>
              <ul className="admin-rows">
                {[['departments', 'Departments', 'totalDepartments'], ['batches', 'Batches', 'totalBatches']].map(([id, label, key]) => (
                  <li key={id}>
                    <span>{label}<strong>{count(key).toLocaleString()}</strong></span>
                    <button type="button" className="text-link" onClick={() => onNavigate(id)}>Manage {label.toLowerCase()}</button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      ) : null}
      <div className="admin-shortcuts">
        {[['reports', 'reports', 'Reports', 'Search and export participant and POD lists.'],
          // ['content', 'content', 'Website content', 'Publish banners, program information and announcements.']
        ].map(([id, icon, title, text]) => (
          <button type="button" className="admin-shortcut" key={id} onClick={() => onNavigate(id)}>
            <Icon name={icon} /><strong>{title}</strong><span>{text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function AdminMessage({ tone = 'success', children, onRetry }) {
  return (
    <div className={`admin-message admin-message--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onRetry ? <button type="button" className="text-link" onClick={onRetry}>Try again</button> : null}
    </div>
  );
}

function MasterManager({ type }) {
  const title = type === 'departments' ? 'Departments' : 'Batches';
  const singular = type === 'departments' ? 'Department' : 'Batch';
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [status, setStatus] = useState('active');
  const [editing, setEditing] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listAdminMasters(type, { q: query, status: statusFilter });
      setItems(result.items);
    } catch (requestError) {
      setError(requestError.message || `Unable to load ${title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, title, type]);
  useEffect(() => { refresh(); }, [refresh]);

  const beginEdit = (item) => {
    setEditing(item.id);
    setName(item.name);
    setStatus(item.status);
    setNotice('');
    setError('');
  };
  const cancelEdit = () => {
    setEditing('');
    setName('');
    setStatus('active');
  };
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveAdminMaster(type, { id: editing || undefined, name, status });
      cancelEdit();
      setNotice(`${singular} ${editing ? 'updated' : 'created'}.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message || `Unable to save this ${singular.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  };
  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    setError('');
    setNotice('');
    try {
      await deleteAdminMaster(type, item.id);
      if (editing === item.id) cancelEdit();
      setNotice(`${singular} deleted.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message || `Unable to delete this ${singular.toLowerCase()}.`);
    }
  };

  return (
    <div className="admin-stack">
      <header className="admin-page-heading">
        <div><h1>{title}</h1></div>
      </header>
      <section className="dash-card admin-panel">
        <h2 className="title">{editing ? `Edit ${singular.toLowerCase()}` : `Add ${singular.toLowerCase()}`}</h2>
        <form className="admin-form-row" onSubmit={submit}>
          <label className="field admin-form-grow">
            <span className="field__label">{singular} name</span>
            <input className="control" value={name} onChange={(event) => setName(event.target.value)} maxLength={type === 'batches' ? 80 : 100} required />
          </label>
          <label className="field admin-form-status">
            <span className="field__label">Status</span>
            <select className="control" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
          </label>
          <div className="row">
            <button type="submit" className="btn btn--gold" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add'}</button>
            {editing ? <button type="button" className="btn btn--outline" onClick={cancelEdit}>Cancel</button> : null}
          </div>
        </form>
      </section>
      {error ? <AdminMessage tone="error">{error}</AdminMessage> : null}
      {notice ? <AdminMessage>{notice}</AdminMessage> : null}
      <section className="dash-card admin-panel">
        <div className="admin-list-toolbar">
          <h2 className="title">All {title.toLowerCase()}</h2>
          <div className="admin-filters">
            <label className="sr-only" htmlFor={`master-search-${type}`}>Search {title.toLowerCase()}</label>
            <input id={`master-search-${type}`} className="control" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${title.toLowerCase()}`} />
            <label className="sr-only" htmlFor={`master-status-${type}`}>Filter by status</label>
            <select id={`master-status-${type}`} className="control" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
            <button type="button" className="btn btn--outline" onClick={refresh} disabled={loading}>Refresh</button>
          </div>
        </div>
        {loading ? <p className="admin-state" role="status">Loading {title.toLowerCase()}…</p> : items.length ? (
          <div className="table-wrap admin-table-wrap">
            <table className="data-table admin-table">
              <thead><tr><th>Name</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
              <tbody>{items.map((item) => (
                <tr key={item.id}>
                  <th scope="row" data-label="Name">{item.name}</th>
                  <td data-label="Status"><span className={`admin-status admin-status--${item.status}`}>{item.status}</span></td>
                  <td data-label="Created">{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}</td>
                  <td data-label="Actions"><div className="row">
                    {item.inUse ? <span className="admin-status" title={`This ${singular.toLowerCase()} is assigned to one or more users.`}>In use</span> : null}
                    <button type="button" className="text-link" onClick={() => beginEdit(item)} disabled={item.inUse} title={item.inUse ? `This ${singular.toLowerCase()} cannot be edited while assigned to users.` : undefined}>Edit</button>
                    <button type="button" className="text-link admin-danger" onClick={() => remove(item)} disabled={item.inUse} title={item.inUse ? `This ${singular.toLowerCase()} cannot be deleted while assigned to users.` : undefined}>Delete</button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="empty">{query || statusFilter ? 'No matching records.' : `No ${title.toLowerCase()} yet. Add one above.`}</p>}
      </section>
    </div>
  );
}

function Reports() {
  const [type, setType] = useState(REPORTS[0][0]);
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const [batch, setBatch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [departments, setDepartments] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    let active = true;
    getAdminReportFilterOptions(type)
      .then((result) => {
        if (!active) return;
        setDepartments(result.departments.map((name) => ({ id: name, name })));
        setBatches(result.batches.map((name) => ({ id: name, name })));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load report filters.');
      });
    return () => { active = false; };
  }, [type]);

  const filters = useMemo(() => ({
    q: query,
    department,
    batch,
    status,
    page: String(page),
    limit: '20',
  }), [batch, department, page, query, status]);
  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getAdminReport(type, filters);
      setItems(result.items);
      setPagination(result.pagination);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load this report.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filters, type]);
  useEffect(() => { loadReport(); }, [loadReport]);

  const selectReport = (nextType) => {
    setType(nextType);
    setPage(1);
    setStatus('');
    setDepartment('');
    setBatch('');
    setSelected(null);
  };
  const selectDetail = async (id) => {
    setSelected(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const result = await getAdminReportRecord(type, id);
      setSelected(result.item);
    } catch (requestError) {
      setDetailError(requestError.message || 'Unable to load the selected record.');
    } finally {
      setDetailLoading(false);
    }
  };
  const exportAs = async (format) => {
    setExporting(format);
    setError('');
    try {
      await downloadAdminReport(type, { q: query, department, batch, status }, format);
    } catch (requestError) {
      setError(requestError.message || 'Unable to export this report.');
    } finally {
      setExporting('');
    }
  };

  return (
    <div className="admin-stack">
      <header className="admin-page-heading">
        <div><h1>Program reports</h1></div>
      </header>
      <section className="dash-card admin-panel">
        <div className="admin-report-tabs" role="tablist" aria-label="Report type">
          {REPORTS.map(([id, label]) => (
            <button type="button" role="tab" aria-selected={type === id} className={`btn ${type === id ? 'btn--gold' : 'btn--outline'}`} key={id} onClick={() => selectReport(id)}>{label}</button>
          ))}
        </div>
        <div className="admin-report-toolbar">
          <label className="field admin-report-search"><span className="field__label">Search</span><input className="control" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Name, email, roll number…" /></label>
          <label className="field"><span className="field__label">Department</span><select className="control" value={department} onChange={(event) => { setDepartment(event.target.value); setPage(1); }}><option value="">All departments</option>{departments.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label>
          <label className="field"><span className="field__label">Batch / year</span><select className="control" value={batch} onChange={(event) => { setBatch(event.target.value); setPage(1); }}><option value="">All batches</option>{batches.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label>
          {type === 'mentors' ? <label className="field"><span className="field__label">Mentor status</span><select className="control" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="on_hold">On hold</option></select></label> : null}
          <div className="admin-export-actions">
            <button type="button" className="btn btn--outline" onClick={() => exportAs('xlsx')} disabled={Boolean(exporting)}>{exporting === 'xlsx' ? 'Preparing…' : 'Export Excel (.xlsx)'}</button>
            {/* <button type="button" className="btn btn--outline" onClick={() => exportAs('pdf')} disabled={Boolean(exporting)}>{exporting === 'pdf' ? 'Preparing…' : 'Export PDF'}</button> */}
          </div>
        </div>
        {error ? <AdminMessage tone="error">{error}</AdminMessage> : null}
        {detailError ? <AdminMessage tone="error">{detailError}</AdminMessage> : null}
        {loading ? <p className="admin-state" role="status">Loading live report data…</p> : items.length ? (
          <div className="table-wrap admin-table-wrap">
            <table className="data-table admin-table">
              <thead><tr>{REPORT_FIELDS[type].map((field) => <th key={field}>{labelFor(field)}</th>)}<th>Details</th></tr></thead>
              <tbody>{items.map((item) => (
                <tr key={item.id}>
                  {REPORT_FIELDS[type].map((field) => <td key={field} data-label={labelFor(field)}>{displayValue(item[field])}</td>)}
                  <td data-label="Details"><button type="button" className="text-link" onClick={() => selectDetail(item.id)}>View</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="empty">No matching records found.</p>}
        <div className="admin-pagination">
          <span>{pagination.total} record{pagination.total === 1 ? '' : 's'} · Page {pagination.pages ? pagination.page : 0} of {pagination.pages}</span>
          <div className="row">
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading}>Previous</button>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setPage((current) => Math.min(pagination.pages, current + 1))} disabled={page >= pagination.pages || loading}>Next</button>
          </div>
        </div>
      </section>
      {detailLoading ? <p className="admin-state" role="status">Loading record details…</p> : null}
      {selected ? <DetailDialog item={selected} onClose={() => setSelected(null)} /> : null}
    </div>
  );
}

function DetailDialog({ item, onClose }) {
  const details = Object.entries(item.profile || {}).filter(([, value]) => value !== null && value !== undefined && value !== '');
  const topLevel = Object.entries(item).filter(([key, value]) => key !== 'profile' && key !== 'mentees' && value !== null && value !== undefined && value !== '');
  return (
    <div className="admin-dialog-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-detail-title">
        <header className="admin-page-heading">
          <div><h2 id="admin-detail-title" className="h3">{item.name || 'POD details'}</h2></div>
          <button type="button" className="btn btn--outline btn--sm" onClick={onClose}>Close</button>
        </header>
        <dl className="admin-detail-grid">
          {[...topLevel, ...details.map(([key, value]) => [`profile.${key}`, value])].map(([key, value]) => (
            <div key={key}><dt>{labelFor(key)}</dt><dd>{displayValue(value)}</dd></div>
          ))}
        </dl>
        {Array.isArray(item.mentees) ? (
          <section className="admin-pod-roster">
            <h3 className="title">Mentees ({item.mentees.length})</h3>
            {item.mentees.length ? <ul>{item.mentees.map((mentee) => <li key={mentee.id}>{mentee.name} · {mentee.email} · {mentee.department} · {mentee.batch}</li>)}</ul> : <p className="empty">No mentees in this POD.</p>}
          </section>
        ) : null}
      </section>
    </div>
  );
}

function ContentManager({ onChanged }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_CONTENT);
  const [editing, setEditing] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listWebsiteContent();
      setItems(result.items);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load website content.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const visibleItems = sectionFilter ? items.filter((item) => item.section === sectionFilter) : items;
  const resetForm = () => {
    setForm(EMPTY_CONTENT);
    setEditing('');
  };
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveWebsiteContent({ ...form, id: editing || undefined, order: Number(form.order) });
      resetForm();
      setNotice(`Website content ${editing ? 'updated' : 'published'}.`);
      await Promise.all([refresh(), onChanged()]);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save website content.');
    } finally {
      setSaving(false);
    }
  };
  const edit = (item) => {
    setForm({
      section: item.section,
      title: item.title,
      body: item.body || '',
      imageUrl: item.imageUrl || '',
      linkUrl: item.linkUrl || '',
      order: item.order || 0,
      active: item.active,
    });
    setEditing(item.id);
    setNotice('');
    setError('');
  };
  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.title}" from the website?`)) return;
    setError('');
    setNotice('');
    try {
      await deleteWebsiteContent(item.id);
      if (editing === item.id) resetForm();
      setNotice('Website content deleted.');
      await Promise.all([refresh(), onChanged()]);
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete website content.');
    }
  };

  return (
    <div className="admin-stack">
      <header className="admin-page-heading">
        <div><h1>Manage public content</h1><p className="sub">Published entries appear on the public homepage. Inactive entries stay hidden.</p></div>
      </header>
      {error ? <AdminMessage tone="error">{error}</AdminMessage> : null}
      {notice ? <AdminMessage>{notice}</AdminMessage> : null}
      <section className="dash-card admin-panel">
        <h2 className="title">{editing ? 'Edit content' : 'Add content'}</h2>
        <form className="admin-content-form" onSubmit={submit}>
          <label className="field"><span className="field__label">Section</span><select className="control" value={form.section} onChange={(event) => setForm((value) => ({ ...value, section: event.target.value }))}>{CONTENT_SECTIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <label className="field admin-content-title"><span className="field__label">Title / heading</span><input className="control" value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} maxLength={160} required /></label>
          <label className="field admin-content-body"><span className="field__label">Content</span><textarea className="control" rows="4" value={form.body} onChange={(event) => setForm((value) => ({ ...value, body: event.target.value }))} maxLength={5000} /></label>
          <label className="field"><span className="field__label">Image URL (optional)</span><input className="control" value={form.imageUrl} onChange={(event) => setForm((value) => ({ ...value, imageUrl: event.target.value }))} placeholder="https://… or /images/…" /></label>
          <label className="field"><span className="field__label">Link URL (optional)</span><input className="control" value={form.linkUrl} onChange={(event) => setForm((value) => ({ ...value, linkUrl: event.target.value }))} placeholder="/journey or https://…" /></label>
          <label className="field"><span className="field__label">Display order</span><input className="control" type="number" min="0" max="10000" value={form.order} onChange={(event) => setForm((value) => ({ ...value, order: event.target.value }))} /></label>
          <label className="admin-checkbox"><input type="checkbox" checked={form.active} onChange={(event) => setForm((value) => ({ ...value, active: event.target.checked }))} /> Publish this content</label>
          <div className="row"><button type="submit" className="btn btn--gold" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Publish content'}</button>{editing ? <button type="button" className="btn btn--outline" onClick={resetForm}>Cancel</button> : null}</div>
        </form>
      </section>
      <section className="dash-card admin-panel">
        <div className="admin-list-toolbar">
          <h2 className="title">Existing content</h2>
          <label className="admin-filter"><span className="field__label">Section</span><select className="control" value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)}><option value="">All sections</option>{CONTENT_SECTIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        </div>
        {loading ? <p className="admin-state" role="status">Loading website content…</p> : visibleItems.length ? (
          <div className="table-wrap admin-table-wrap">
            <table className="data-table admin-table admin-table--content">
              <thead><tr><th>Title</th><th>Section</th><th>Status</th><th>Order</th><th>Actions</th></tr></thead>
              <tbody>{visibleItems.map((item) => (
                <tr key={item.id}>
                  <th scope="row" data-label="Title">
                    <div className="admin-content-copy">
                      <span>{item.title}</span>
                      <small>{item.body || 'No body content.'}</small>
                      {item.imageUrl ? <small>Image: {item.imageUrl}</small> : null}
                    </div>
                  </th>
                  <td data-label="Section">{CONTENT_SECTIONS.find(([id]) => id === item.section)?.[1] || labelFor(item.section)}</td>
                  <td data-label="Status"><span className={`admin-status admin-status--${item.active ? 'active' : 'inactive'}`}>{item.active ? 'Published' : 'Hidden'}</span></td>
                  <td data-label="Order">{item.order ?? 0}</td>
                  <td data-label="Actions"><div className="row"><button type="button" className="text-link" onClick={() => edit(item)}>Edit</button><button type="button" className="text-link admin-danger" onClick={() => remove(item)}>Delete</button></div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="empty">No content exists in this section yet.</p>}
      </section>
    </div>
  );
}