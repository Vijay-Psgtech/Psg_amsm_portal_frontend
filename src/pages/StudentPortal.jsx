import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PortalHeader from '../components/PortalHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import Icon from '../components/Icon.jsx';
import { TrackChip } from '../components/FrameworkChip.jsx';
import ConversationPanel from '../components/ConversationPanel.jsx';
import { JOURNEY } from '../data/content.js';
import { FRAMEWORKS, FRAMEWORK_KEYS } from '../data/taxonomy.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cx, initials } from '../lib/format.js';
import usePageTitle from '../lib/usePageTitle.js';
import './portal.css';

const TABS = [
  { label: 'Overview', to: '/student' },
  { label: 'Request a mentor', to: '/student/request' },
  { label: 'My progress', to: '/student/progress' },
  { label: 'My profile', to: '/profile?role=mentee' },
];
const SUGGEST = 'mentor';
const pathLabel = (key) => `${key} · ${FRAMEWORKS[key].name}`;
const formatSessionDateTime = (session) => new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
  ...(session.timezone ? { timeZone: session.timezone } : {}),
}).format(new Date(session.scheduledAt));

export default function StudentPortal() {
  const { pathname } = useLocation();
  const {
    user,
    profile,
    studentDashboard: dashboard,
    studentDashboardStatus,
    studentDashboardError,
    refreshStudentDashboard,
    studentRequestLoading: saving,
    studentRequestError,
    submitStudentRequest,
    withdrawStudentRequest,
    clearStudentRequestError,
  } = useAuth();
  const view = pathname.endsWith('/request') ? 'request' : pathname.endsWith('/progress') ? 'progress' : 'overview';
  const pageTitles = { overview: 'Student overview', request: 'Request a mentor', progress: 'My progress' };
  usePageTitle(pageTitles[view]);

  const [path, setPath] = useState(FRAMEWORK_KEYS.includes(profile?.path) ? profile.path : '');
  const [mentorId, setMentorId] = useState('');
  const [problemId, setProblemId] = useState('');
  const [industry, setIndustry] = useState('all');
  const [dept, setDept] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const [note, setNote] = useState('');
  const [wizardStep, setWizardStep] = useState(1);

  useEffect(() => {
    refreshStudentDashboard();
  }, [refreshStudentDashboard]);

  const requests = dashboard?.requests || (dashboard?.request ? [dashboard.request] : []);
  const request = dashboard?.request || requests[0] || null;
  const activeRequest = request?.status === 'pending';
  const sent = request?.status === 'pending';
  useEffect(() => {
    if (view === 'request' && !sent) {
      setWizardStep(1);
      setMentorId('');
      setProblemId('');
      setNote('');
    }
  }, [view, sent, request?.id]);
  const currentPath = request?.path || path;
  const f = path ? FRAMEWORKS[path] : null;
  const mentorsFromDatabase = dashboard?.mentors || [];
  const problemsFromDatabase = dashboard?.problems || [];
  const mentor = mentorsFromDatabase.find((item) => item.id === mentorId) || null;
  const problem = problemsFromDatabase.find((item) => item.id === problemId) || null;
  const suggest = problemId === SUGGEST;
  const hasProblem = Boolean(problem) || suggest;
  const canSend = Boolean(mentor && hasProblem);
  const mentors = mentorsFromDatabase.filter((item) => (showAll || !f || item.tracks.includes(f.track)))
    .filter((item) => industry === 'all' || item.industry === industry)
    .sort((a, b) => Number(Boolean(f && b.tracks.includes(f.track))) - Number(Boolean(f && a.tracks.includes(f.track))) || a.name.localeCompare(b.name));
  const problems = problemsFromDatabase.filter((item) => dept === 'all' || item.dept === dept);
  const problemDepartments = [...new Set(problemsFromDatabase.map((item) => item.dept))].sort();
  const industries = [...new Set(mentorsFromDatabase.map((item) => item.industry).filter(Boolean))].sort();
  const studentName = profile?.name || user?.name || 'Student';
  const stepLabels = ['Choose your path', 'Pick a mentor', 'Attach a problem', 'Check and send'];
  const steps = stepLabels.map((label, index) => ({
    label,
    done: sent || index + 1 < wizardStep,
    current: !sent && index + 1 === wizardStep,
  }));
  const canContinue = wizardStep === 1 ? Boolean(f) : wizardStep === 2 ? Boolean(mentor) : wizardStep === 3 ? hasProblem : canSend;

  const pickPath = (key) => {
    setPath(key);
    if (mentor && !mentor.tracks.includes(FRAMEWORKS[key].track)) setMentorId('');
    clearStudentRequestError();
  };
  const pickMentor = (item) => {
    setMentorId((current) => current === item.id ? '' : item.id);
    clearStudentRequestError();
  };
  const pickProblem = (id) => {
    setProblemId((current) => current === id ? '' : id);
    clearStudentRequestError();
  };
  const advance = async () => {
    if (!canContinue || saving) return;
    if (wizardStep === 4) {
      await submitStudentRequest({
        path,
        mentorId,
        problemId: suggest ? null : problemId,
        mentorSuggestion: suggest,
        note,
      });
      return;
    }
    setWizardStep((step) => Math.min(4, step + 1));
  };
  const withdraw = async () => {
    if (!request || saving) return;
    await withdrawStudentRequest(request.id);
  };

  return (
    <div className="page-soft">
      <PortalHeader user={{ id: user?.id, name: studentName, role: 'Student' }} tabs={TABS} view="student" showSampleLabel={false} />
      {studentDashboardStatus === 'idle' || studentDashboardStatus === 'loading' ? (
        <main className="container page-main" role="status">Loading your student dashboard…</main>
      ) : studentDashboardStatus === 'error' ? (
        <main className="container page-main">
          <div className="panel stack" role="alert">
            <p>{studentDashboardError?.message || 'Unable to load your student dashboard.'}</p>
            <button type="button" className="btn btn--outline" onClick={refreshStudentDashboard}>Try again</button>
          </div>
        </main>
      ) : view === 'overview' ? (
        <StudentOverview name={studentName} request={request} requests={requests} actionError={studentRequestError?.message} />
      ) : view === 'progress' ? (
        <StudentProgress path={currentPath} request={request} requests={requests} userId={user?.id} />
      ) : (
        <RequestWizard
          path={path}
          framework={f}
          mentor={mentor}
          problem={problem}
          suggest={suggest}
          hasProblem={hasProblem}
          canSend={canSend}
          canContinue={canContinue}
          mentors={mentors}
          problems={problems}
          problemDepartments={problemDepartments}
          industries={industries}
          industry={industry}
          dept={dept}
          showAll={showAll}
          wizardStep={wizardStep}
          steps={steps}
          note={note}
          sent={sent}
          request={request}
          activeRequest={activeRequest}
          actionError={studentRequestError?.message}
          saving={saving}
          onPickPath={pickPath}
          onPickMentor={pickMentor}
          onPickProblem={pickProblem}
          onIndustryChange={setIndustry}
          onDeptChange={setDept}
          onShowAllChange={setShowAll}
          onNoteChange={setNote}
          onAdvance={advance}
          onBack={() => setWizardStep((step) => Math.max(1, step - 1))}
          onWithdraw={withdraw}
        />
      )}
      <SiteFooter white />
    </div>
  );
}

function StudentOverview({ name, request, requests, actionError }) {
  const active = request?.status === 'pending' || request?.status === 'accepted';
  const statusLabel = {
    pending: 'Awaiting response',
    accepted: 'Mentor accepted',
    declined: 'Request declined',
    withdrawn: 'Request withdrawn',
  }[request?.status] || 'Not started';
  return (
    <main className="container page-main">
      <header className="page-title">
        <p className="eyebrow">STUDENT PORTAL</p>
        <h1 className="h2">Welcome, {name}</h1>
        <p className="sub" style={{ fontSize: 18 }}>
          {request?.status === 'pending'
            ? 'Your mentor request is waiting for a response.'
            : request?.status === 'accepted'
              ? 'Your mentor accepted your request. Check your progress for the next steps.'
              : 'Find a mentor and join a pod in three quick steps.'}
        </p>
      </header>
      <div className="student-overview-grid">
        <section className="panel student-overview-card" aria-labelledby="student-next-title">
          <div className="row row--between">
            <div>
              <p className="kicker">YOUR NEXT STEP</p>
              <h2 id="student-next-title" className="panel-title">{active ? 'Mentor request' : 'Request a mentor'}</h2>
            </div>
            <span className={cx('chip', active ? 'chip--gold' : request?.status === 'declined' ? 'chip--muted' : 'chip--navy')}>{statusLabel}</span>
          </div>
          {request ? (
            <>
              {actionError ? <p className="status status--warn" role="alert">{actionError}</p> : null}
              <p className="slate">Your request is with {request.mentor?.name || 'your selected mentor'}.</p>
              <dl className="summary__list">
                <div><dt className="kicker">Path</dt><dd>{pathLabel(request.path)}</dd></div>
                <div><dt className="kicker">Problem</dt><dd>{request.mentorSuggestion ? 'Mentor to suggest one' : request.problem?.title || 'Not selected'}</dd></div>
              </dl>
            </>
          ) : (
            <p className="slate">
                Choose a path, find a mentor, and attach an industry problem for your pod to work on.
            </p>
          )}
          <Link to="/student/request" className="btn btn--gold btn--lg" style={{ alignSelf: 'flex-start' }}>
            {request?.status === 'pending'
              ? 'Review pending request'
              : request?.status === 'accepted'
                ? 'Request another mentor'
                : request ? 'Send another request' : 'Start a request'} <Icon name="arrowRight" size={20} />
          </Link>
        </section>
        <section className="panel student-overview-card" aria-labelledby="student-progress-title">
          <div>
            <p className="kicker">MY PROGRESS</p>
            <h2 id="student-progress-title" className="panel-title">Sessions and framework steps</h2>
          </div>
          <p className="slate">
            {request?.status === 'accepted'
              ? 'Your mentor accepted your request. Session details will appear here when they are recorded.'
              : request?.status === 'pending'
                ? 'Session and framework updates will appear after your mentor accepts and your pod begins.'
                : 'Your sessions and framework progress will appear here once your pod is formed.'}
          </p>
          <Link to="/student/progress" className="text-link">View my progress <Icon name="arrowRight" size={18} /></Link>
        </section>
      </div>
      <section className="panel student-history" aria-labelledby="student-history-title">
        <div>
          <p className="kicker">MENTORSHIP HISTORY</p>
          <h2 id="student-history-title" className="panel-title">All mentor requests</h2>
        </div>
        {requests.length ? requests.map((item) => (
          <div className="student-history__item" key={item.id}>
            <strong>{item.mentor?.name || 'Mentor request'} · {pathLabel(item.path)}</strong>
            <span className="muted small">{item.status} · {new Date(item.createdAt).toLocaleDateString()}</span>
          </div>
        )) : <p className="empty">Your mentorship history will appear here when you send a request.</p>}
      </section>
    </main>
  );
}

function RequestWizard({
  path, framework, mentor, problem, suggest, hasProblem, canSend, canContinue, mentors, problems, problemDepartments,
  industries, industry, dept, showAll, wizardStep, steps, note, sent, request, activeRequest, actionError, saving,
  onPickPath, onPickMentor, onPickProblem, onIndustryChange, onDeptChange, onShowAllChange, onNoteChange, onAdvance,
  onBack, onWithdraw,
}) {
  const problemText = suggest ? 'Mentor to suggest one in Session 1' : problem?.title || 'Not chosen yet';
  const mentorHint = framework
    ? `Mentors who list ${framework.track} as a track, for your ${path} path`
    : 'Choose a path to see mentors who can guide you.';

  return (
    <main className="container page-main">
      <div className="page-title">
        <p className="eyebrow">STUDENT PORTAL · REQUEST</p>
        <h1 className="h2">Request a mentor</h1>
        <p className="sub" style={{ fontSize: 18 }}>
          Choose your path, pick a mentor, and attach an industry problem for your pod.
        </p>
      </div>
      {activeRequest ? (
        <section className="panel request-sent" role="status">
          <span className={cx('icon-circle icon-circle--lg', request.status === 'accepted' ? 'tone-good' : 'tone-gold')}>
            <Icon name={request.status === 'accepted' ? 'check' : 'info'} size={26} strokeWidth={2.6} />
          </span>
          <h2 className="panel-title">{request.status === 'accepted' ? 'Request accepted' : 'Request sent'}</h2>
          <p className="slate">
            {request.status === 'accepted'
              ? `${request.mentor?.name || 'Your mentor'} accepted your request. Session details will appear here when they are recorded.`
              : `${request.mentor?.name || 'Your mentor'} will accept or decline your request.`}
          </p>
          <dl className="summary__list">
            <div><dt className="kicker">Path</dt><dd>{pathLabel(request.path)}</dd></div>
            <div><dt className="kicker">Problem</dt><dd>{request.mentorSuggestion ? 'Mentor to suggest one' : request.problem?.title || 'Not selected'}</dd></div>
            <div><dt className="kicker">Status</dt><dd>{request.status === 'accepted' ? 'Accepted' : 'Waiting for mentor response'}</dd></div>
          </dl>
          <div className="row">
            <Link to="/student" className="btn btn--gold">Go to my overview <Icon name="arrowRight" size={18} /></Link>
            {request.status === 'pending' ? (
              <button type="button" className="btn btn--outline" onClick={onWithdraw} disabled={saving}>
                {saving ? 'Withdrawing…' : 'Withdraw request'}
              </button>
            ) : null}
          </div>
          {actionError ? <p className="status status--warn" role="alert">{actionError}</p> : null}
        </section>
      ) : (
        <>
          <ol className="stepper list-reset" aria-label="Request steps">
            {steps.map((step, index) => (
              <li key={step.label} className={cx('stepper__item', step.done && 'is-done', step.current && 'is-current')}>
                <span className="stepper__dot" aria-hidden="true">
                  {step.done ? <Icon name="check" size={16} strokeWidth={3} /> : index + 1}
                </span>
                {step.label}
              </li>
            ))}
          </ol>
          <div className="portal-layout">
            <div className="portal-layout__main">
              {wizardStep === 1 ? <PathPicker path={path} onPick={onPickPath} /> : null}
              {wizardStep === 2 ? (
                <MentorPicker
                  framework={framework}
                  mentors={mentors}
                  selected={mentor}
                  industry={industry}
                  industries={industries}
                  showAll={showAll}
                  hint={mentorHint}
                  onIndustryChange={onIndustryChange}
                  onShowAllChange={onShowAllChange}
                  onPick={onPickMentor}
                />
              ) : null}
              {wizardStep === 3 ? (
                <ProblemPicker
                  problems={problems}
                  departments={problemDepartments}
                  selected={problem}
                  suggest={suggest}
                  dept={dept}
                  onDeptChange={onDeptChange}
                  onPick={onPickProblem}
                />
              ) : null}
              {wizardStep === 4 ? (
                <section className="panel stack" aria-labelledby="request-review-title">
                  <div className="panel__head">
                    <div>
                      <p className="kicker">STEP 4 · FINAL CHECK</p>
                      <h2 id="request-review-title" className="panel__title">Check and send</h2>
                    </div>
                  </div>
                  <dl className="summary__list">
                    <div><dt className="kicker">Path</dt><dd>{pathLabel(path)}</dd></div>
                    <div><dt className="kicker">Mentor</dt><dd>{mentor?.name || 'Not chosen'}</dd></div>
                    <div><dt className="kicker">Industry problem</dt><dd>{problemText}</dd></div>
                  </dl>
                  <label className="field__label" htmlFor="request-note">A line about you (optional)</label>
                  <textarea id="request-note" className="control" rows={3} value={note} onChange={(event) => onNoteChange(event.target.value)} placeholder="What you hope to get from the program" />
                </section>
              ) : null}
              <div className="request-wizard-actions">
                <button type="button" className="btn btn--outline" onClick={onBack} disabled={wizardStep === 1}>
                  <Icon name="arrowLeft" size={18} /> Back
                </button>
                <span className="muted small" role="status">
                  {wizardStep === 1 && !framework ? 'Pick one path to continue.' : null}
                  {wizardStep === 2 && !mentor ? 'Select a mentor for your path.' : null}
                  {wizardStep === 3 && !hasProblem ? 'Attach a problem or let your mentor suggest one.' : null}
                </span>
                <button type="button" className="btn btn--gold" onClick={onAdvance} disabled={!canContinue || saving}>
                  {saving ? 'Sending…' : wizardStep === 4 ? 'Send request' : 'Continue'} <Icon name="arrowRight" size={18} />
                </button>
              </div>
              {actionError ? <p className="status status--warn" role="alert">{actionError}</p> : null}
            </div>
            <aside className="portal-layout__side summary" aria-labelledby="request-summary-title">
              <h2 id="request-summary-title" className="summary__title">Your request</h2>
              <dl className="summary__list">
                <div><dt className="kicker">Path</dt><dd className={path ? '' : 'is-empty'}>{path ? pathLabel(path) : 'Not chosen yet'}</dd></div>
                <div><dt className="kicker">Mentor</dt><dd className={mentor ? '' : 'is-empty'}>{mentor?.name || 'Not chosen yet'}</dd></div>
                <div><dt className="kicker">Industry problem</dt><dd className={hasProblem ? '' : 'is-empty'}>{problemText}</dd></div>
              </dl>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}

function PathPicker({ path, onPick }) {
  return (
    <section className="panel" aria-labelledby="path-title">
      <div className="panel__head">
        <div>
          <p className="kicker">STEP 1</p>
          <h2 id="path-title" className="panel__title">Choose your path</h2>
        </div>
        <Link to="/frameworks" className="text-link">How the frameworks work <Icon name="arrowRight" size={17} /></Link>
      </div>
      <div className="path-grid" role="group" aria-label="Your path">
        {FRAMEWORK_KEYS.map((key) => {
          const item = FRAMEWORKS[key];
          const selected = key === path;
          return (
            <button
              key={key}
              type="button"
              className="path-btn"
              aria-pressed={selected}
              onClick={() => onPick(key)}
              style={selected ? { background: item.tint, borderColor: item.color } : undefined}
            >
              <span className="row" style={{ '--gap': '10px' }}>
                <span className="path-btn__icon" style={{ background: item.color, color: item.onColor }}><Icon name={item.icon} size={20} /></span>
                <span className="path-btn__key" style={{ color: item.ink }}>{key}</span>
              </span>
              <span className="path-btn__want">{item.want}</span>
              <span className="slate small">{item.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function MentorPicker({ framework, mentors, selected, industry, industries, showAll, hint, onIndustryChange, onShowAllChange, onPick }) {
  return (
    <section className="panel" aria-labelledby="mentors-title">
      <div className="panel__head">
        <div>
          <p className="kicker">STEP 2</p>
          <h2 id="mentors-title" className="panel__title">Pick a mentor</h2>
          <p className="muted small">{hint}</p>
        </div>
        <div className="row" style={{ '--gap': '8px' }}>
          <label className="inline-filter" htmlFor="ind-filter">Industry</label>
          <select id="ind-filter" className="control control--inline" value={industry} onChange={(event) => onIndustryChange(event.target.value)}>
            <option value="all">All industries</option>
            {industries.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <button type="button" className="btn btn--quiet btn--sm" aria-pressed={showAll} onClick={() => onShowAllChange((value) => !value)}>
            {showAll ? 'Show mentors for my path' : 'Show all mentors'}
          </button>
        </div>
      </div>
      <div className="mentor-grid">
        {mentors.map((item) => {
          const on = selected?.id === item.id;
          return (
            <article key={item.id} className={cx('mentor-card', on && 'is-on')}>
              <div className="mentor-card__head">
                <span className={cx('avatar', on ? 'tone-gold' : 'tone-navy')} aria-hidden="true">{initials(item.name)}</span>
                <div className="mentor-card__who">
                  <span className="mentor-card__name">{item.name}</span>
                  <span className="muted small">{[item.role, item.org].filter(Boolean).join(' · ') || 'Alumni mentor'}</span>
                </div>
              </div>
              <div className="row" style={{ '--gap': '6px' }}>
                <span className="chip chip--navy">{item.industry}</span>
                {item.tracks.map((track) => <TrackChip key={track} track={track} />)}
              </div>
              <PublicMentorDetails mentor={item} />
              {framework && !item.tracks.includes(framework.track) ? <span className="small" style={{ color: 'var(--gold-ink)' }}>Does not list {framework.track} as a track</span> : null}
              <button
                type="button"
                className={cx('btn btn--sm', on ? 'btn--navy' : 'btn--outline')}
                disabled={Boolean(framework && !item.tracks.includes(framework.track))}
                aria-pressed={on}
                onClick={() => onPick(item)}
              >
                {on ? 'Selected' : framework && !item.tracks.includes(framework.track) ? 'Track unavailable' : 'Select mentor'}
              </button>
            </article>
          );
        })}
      </div>
      {mentors.length === 0 ? <p className="empty">No mentors match this filter. Try another industry or show all mentors.</p> : null}
    </section>
  );
}

function PublicMentorDetails({ mentor }) {
  const availability = [
    mentor.format,
    mentor.slots?.join(', '),
    mentor.timezone,
  ].filter(Boolean).join(' · ');
  const workProfile = [
    ['Education', [mentor.degree, mentor.studyDepartment, mentor.batch].filter(Boolean).join(' · ')],
    ['Location', mentor.city],
    ['Experience', mentor.experience],
    ['Specialist areas', mentor.expertise],
    ['Professional bio', mentor.bio],
    ['Organization', [mentor.org, mentor.orgAddress].filter(Boolean).join(' · ')],
    ['Enterprise', [mentor.enterpriseName, mentor.enterpriseAddress, mentor.yearEstablished].filter(Boolean).join(' · ')],
    ['Domain strengths', mentor.domains?.join(', ')],
    ['Entrepreneur bio', mentor.entrepreneurBio],
    ['Availability', availability],
    ['Mentoring capacity', mentor.pods ? `${mentor.pods} pod${mentor.pods === '1' ? '' : 's'}` : ''],
    ['Industry problem', mentor.problem],
    ['LinkedIn', mentor.linkedin],
  ].filter(([, value]) => value);

  if (!workProfile.length) return null;
  return (
    <dl className="summary__list">
      {workProfile.map(([label, value]) => (
        <div key={label}><dt className="kicker">{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

function ProblemPicker({ problems, departments, selected, suggest, dept, onDeptChange, onPick }) {
  return (
    <section className="panel" aria-labelledby="problems-title">
      <div className="panel__head">
        <div>
          <p className="kicker">STEP 3</p>
          <h2 id="problems-title" className="panel__title">Attach an industry problem</h2>
          <p className="muted small">Your pod works on it in Session 3, solving it as professionals would, not as an exam.</p>
        </div>
        <div className="row" style={{ '--gap': '8px' }}>
          <label className="inline-filter" htmlFor="prob-dept">Department</label>
          <select id="prob-dept" className="control control--inline" value={dept} onChange={(event) => onDeptChange(event.target.value)}>
            <option value="all">All departments</option>
            {departments.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
      </div>
      <ul className="list-reset stack" style={{ '--gap': '10px' }}>
        {problems.map((item) => {
          const on = selected?.id === item.id;
          return (
            <li key={item.id} className={cx('problem-item', on && 'is-on')}>
              <div className="problem-item__copy">
                <span className="problem-item__title">{item.title}</span>
                <span className="row" style={{ '--gap': '6px' }}>
                  <span className="chip chip--navy">{item.dept}</span>
                  <span className="chip chip--outline">{item.level}</span>
                  <span className="muted small">From: {item.source}</span>
                </span>
              </div>
              <span className="chip chip--gold">Open</span>
              <button type="button" className={cx('btn btn--sm', on ? 'btn--navy' : 'btn--outline')} aria-pressed={on} onClick={() => onPick(item.id)}>
                {on ? 'Attached' : 'Attach'}
              </button>
            </li>
          );
        })}
      </ul>
      {problems.length === 0 ? <p className="empty">No open problems from this department yet. Try another department.</p> : null}
      <button type="button" className={cx('btn btn--sm btn--dashed', suggest && 'is-on')} aria-pressed={suggest} onClick={() => onPick(SUGGEST)}>
        Not sure yet? Let my mentor suggest one
      </button>
    </section>
  );
}

function StudentProgress({ path, request, requests, userId }) {
  const history = requests.length ? requests : request ? [request] : [];
  return (
    <main className="container page-main">
      <header className="page-title">
        <p className="eyebrow">STUDENT PORTAL</p>
        <h1 className="h2">My progress and mentorship history</h1>
        <p className="sub" style={{ fontSize: 18 }}>
          {history.length
            ? `${history.length} mentor ${history.length === 1 ? 'relationship or request' : 'relationships and requests'}`
            : path ? pathLabel(path) : 'Your sessions and framework steps will appear here when your pod begins.'}
        </p>
      </header>
      {history.map((item) => <StudentProgressRecord key={item.id} request={item} userId={userId} />)}
      {history.length === 0 ? (
        <p className="status">No mentor requests yet. <Link to="/student/request">Request a mentor</Link></p>
      ) : null}
    </main>
  );
}

function StudentProgressRecord({ request, userId }) {
  const [conversationOpen, setConversationOpen] = useState(false);
  const framework = FRAMEWORKS[request.path];
  const sessions = new Map((request.sessions || []).map((session) => [session.number, session]));
  const progressStep = request.progressStep || null;
  const statusMessages = {
    pending: 'Waiting for the mentor to respond.',
    accepted: 'Your mentorship is active.',
    declined: 'This request was declined.',
    withdrawn: 'This request was withdrawn.',
  };
  const recordedSessions = [...sessions.values()].filter((session) => session.heldAt).length;
  return (
    <article className="panel stack student-progress-record">
      <header className="row row--between">
        <div>
          <p className="kicker">{framework ? pathLabel(request.path) : 'MENTORSHIP REQUEST'}</p>
          <h2 className="panel-title">{request.mentor?.name || 'Mentor request'}</h2>
        </div>
        <span className={cx('chip', request.status === 'accepted' ? 'chip--good' : request.status === 'pending' ? 'chip--gold' : 'chip--muted')}>
          {request.status}
        </span>
      </header>
      <p className="slate">{statusMessages[request.status] || 'Mentorship status updated.'}</p>
      {request.status === 'accepted' && request.assessment?.rating ? (
        <section className="assessment-result" aria-label="Mentor assessment">
          <strong>Mentor assessment: {request.assessment.rating} / 5</strong>
          <span className="muted small">Updated {new Date(request.assessment.updatedAt).toLocaleDateString()}. Private mentor notes are not shown here.</span>
          {(request.assessmentHistory || []).length > 1 ? (
            <ol className="assessment-history">
              {request.assessmentHistory.map((entry, index) => (
                <li key={`${entry.updatedAt}-${index}`}>
                  {entry.rating} / 5 · {new Date(entry.updatedAt).toLocaleDateString()}
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      ) : null}
      {framework ? (
        <section className="stack" aria-label={`${framework.key} framework progress`}>
          <div className="row row--between">
            <h3 className="panel-title">{framework.key} framework progress</h3>
            <Link to="/frameworks" className="text-link">Framework guide <Icon name="arrowRight" size={17} /></Link>
          </div>
          <p className="muted small">
            {request.status === 'accepted'
              ? progressStep
                ? `Your mentor has recorded progress through ${framework.steps[progressStep - 1]}.`
                : 'Your mentor has not recorded framework progress yet.'
              : 'Framework progress appears after your mentor accepts the request.'}
          </p>
          <ol className="list-reset progress-steps" aria-label="Framework steps">
            {framework.letters.map((letter, index) => (
              <li className="progress-step" key={letter + index}>
                <span className="step step--lg" aria-hidden="true">{letter}</span>
                <span className="stack" style={{ '--gap': 0 }}>
                  <strong style={{ fontSize: 15 }}>{framework.steps[index]}</strong>
                  <span className="muted small">
                    {request.status !== 'accepted'
                      ? 'Not started'
                      : !progressStep
                        ? 'Not recorded yet'
                        : index + 1 < progressStep
                          ? 'Completed'
                          : index + 1 === progressStep
                            ? 'Current step'
                            : 'Not started'}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      <section className="stack" aria-label="Mentorship sessions">
        <div>
          <p className="kicker">SESSIONS</p>
          <h3 className="panel-title">The mentorship journey</h3>
        </div>
        <ol className="list-reset session-list">
          {JOURNEY.map((journeySession) => {
            const session = sessions.get(journeySession.session);
            return (
              <li
                key={journeySession.session}
                className={`session-item${session?.scheduledAt && !session.cancelledAt ? ' session-item--scheduled' : ''}`}
              >
                <span className="kicker" style={{ color: 'var(--gold-text)' }}>Session {journeySession.session} · {journeySession.phase}</span>
                <strong style={{ fontSize: 15 }}>{journeySession.title}</strong>
                {session?.cancelledAt ? (
                  <span className="status status--warn">
                    Cancelled {new Date(session.cancelledAt).toLocaleDateString()}
                    {session.cancellationNote ? ` · ${session.cancellationNote}` : ''}
                  </span>
                ) : session?.scheduledAt ? (
                  <div className="session-details">
                    <div className="session-details__when">
                      <span className="kicker">DATE &amp; TIME</span>
                      <strong>{formatSessionDateTime(session)}</strong>
                      <span className="muted small">{session.timezone || 'Your local time'}</span>
                    </div>
                    {session.meetingUrl ? (
                      <a className="session-details__join" href={session.meetingUrl} target="_blank" rel="noreferrer">
                        <strong>Join meeting</strong>
                        <span>{session.meetingUrl}</span>
                      </a>
                    ) : (
                      <p className="muted small">The meeting link will appear here once your mentor adds it.</p>
                    )}
                  </div>
                ) : (
                  <span className="muted small">{request.status === 'accepted' ? 'Not scheduled yet' : 'Not started'}</span>
                )}
                {session?.heldAt ? (
                  <span className="muted small">
                    Held {new Date(session.heldAt).toLocaleDateString()} · Attendance: {session.attendance || 'not recorded'}
                  </span>
                ) : null}
                {session?.feedback ? <span className="muted small">Mentor pod feedback: {session.feedback}</span> : null}
                {(session?.scheduleHistory || []).map((previous, index) => (
                  <span className="muted small" key={`${previous.changedAt}-${index}`}>
                    Previously scheduled for {formatSessionDateTime(previous)}.
                  </span>
                ))}
              </li>
            );
          })}
        </ol>
        {recordedSessions ? <p className="muted small">{recordedSessions} session{recordedSessions === 1 ? '' : 's'} recorded.</p> : null}
      </section>
      {request.status === 'accepted' ? (
        <>
          <button type="button" className="btn btn--outline btn--sm" style={{ alignSelf: 'flex-start' }} onClick={() => setConversationOpen((value) => !value)}>
            {conversationOpen ? 'Close private messages' : 'Message your mentor'}
          </button>
          {conversationOpen ? (
            <ConversationPanel
              requestId={request.id}
              userId={userId}
              personName={request.mentor?.name || 'your mentor'}
              onClose={() => setConversationOpen(false)}
            />
          ) : null}
        </>
      ) : null}
    </article>
  );
}
