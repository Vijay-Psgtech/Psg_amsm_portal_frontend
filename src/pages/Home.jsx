import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import Icon from '../components/Icon.jsx';
import { HERO_IMAGE, HERO_IMAGE_ALT, ROLE_HOME } from '../config.js';
import { JOURNEY, MISSION, ORIGIN, ORIGIN_STEPS, VISION } from '../data/content.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useWebsiteContent } from '../context/WebsiteContentContext.jsx';
import { getImpactStats } from '../services/impactService.js';
import { getMentorDashboard } from '../services/mentorService.js';
import usePageTitle from '../lib/usePageTitle.js';
import './home.css';

const IMPACT_STAT_ITEMS = [
  { key: 'mentors', label: 'Alumni mentors', icon: 'users' },
  { key: 'students', label: 'Students reached', icon: 'cap' },
  { key: 'pods', label: 'Mentor pods', icon: 'network' },
  { key: 'sessions', label: 'Sessions held', icon: 'monitor' },
  { key: 'attendance', label: 'Average attendance', icon: 'userCheck', suffix: '%' },
];

const ABOUT_CARDS = [
  {
    to: '/pillars',
    icon: 'network',
    eyebrow: 'Five pillars',
    title: 'What students build',
    text: 'Connect ideas, think through problems, explore options, choose a direction and build through practice.',
  },
  {
    to: '/frameworks',
    icon: 'compass',
    eyebrow: 'The framework',
    title: 'Three paths, one rhythm',
    text: 'STAR, IDEA and GRAD bring a shared four-step mentoring rhythm to different student goals.',
  },
  {
    to: '/journey',
    icon: 'route',
    eyebrow: 'Mentorship journey',
    title: 'Four sessions, real progress',
    text: 'Move from getting to know each other to a practical, personal 90-day roadmap.',
  },
];

export default function Home() {
  const { user, status } = useAuth();
  const { items: contentItems, status: contentStatus } = useWebsiteContent();
  const signedIn = status === 'authenticated';
  const isMentor = signedIn && user?.role === 'mentor';
  const banners = contentItems.filter((item) => item.section === 'banner');
  const programItems = contentItems.filter((item) => ['program', 'other'].includes(item.section));
  usePageTitle(isMentor ? 'Mentor home' : undefined);

  return (
    <>
      <SiteHeader />
      <main>
        {isMentor ? <MentorHome user={user} /> : <Hero user={signedIn ? user : null} status={status} banner={banners[0]} />}
        {banners.length > 1 ? <PublicContentSection items={banners.slice(1)} title="More from the program" /> : null}
        {!signedIn && status === 'unauthenticated' ? <ImpactStrip /> : null}
        <VisionMission items={contentItems.filter((item) => item.section === 'about')} />
        {programItems.length ? <PublicContentSection items={programItems} title="Program information" /> : null}
        {contentStatus === 'error' ? <p className="container muted small" role="status">Some public updates could not be loaded. Please refresh to try again.</p> : null}
        {signedIn && <AboutCards />}
        {!signedIn && status === 'unauthenticated' ? (
          <>
            <ProgramEntry />
            <JoinCta />
          </>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}

const PORTAL_INFO = {
  mentee: { label: 'Student portal', path: ROLE_HOME.student },
  coordinator: { label: 'Coordinator dashboard', path: ROLE_HOME.coordinator },
  principal: { label: 'Principal portal', path: ROLE_HOME.principal },
  admin: { label: 'Admin dashboard', path: ROLE_HOME.admin },
};

function Hero({ user, status, banner }) {
  const name = user?.profile?.name || user?.name || 'there';
  const portal = user ? PORTAL_INFO[user.role] : null;

  return (
    <section className="home-hero" aria-labelledby="hero-title">
      <div className="container home-hero__inner">
        <div className="home-hero__copy">
          <p className="eyebrow">
            {user ? 'YOUR PROGRAM SPACE' : 'From classroom learning to industry readiness'}
          </p>
          <h1 id="hero-title" className="h1">
            {user ? `Welcome back, ${name}` : banner?.title || 'Mentor – Mentee program at PSG Tech'}
          </h1>
          <p className="lead">
            {user
              ? 'Your account is ready. Continue to your portal to view your program activity and updates.'
              : banner?.body || 'An alumni-led bridge between academia and industry. PSG Tech alumni mentor pre-final year students in small pods, helping them understand what industry expects and plan their early careers.'}
          </p>
          {user && portal ? (
            <div className="row home-hero__actions">
              <Link to={portal.path} className="btn btn--gold btn--lg">
                Open {portal.label} <Icon name="arrowRight" size={20} strokeWidth={2.2} />
              </Link>
            </div>
          ) : !user && status === 'unauthenticated' ? (
            <>
              <div className="row home-hero__actions">
                <Link to="/student/request" className="btn btn--gold btn--lg">
                  Request a mentor <Icon name="arrowRight" size={20} strokeWidth={2.2} />
                </Link>
                {banner?.linkUrl
                    ? (banner.linkUrl.startsWith('/')
                      ? <Link to={banner.linkUrl} className="btn btn--outline btn--lg">Learn more</Link>
                      : <a href={banner.linkUrl} className="btn btn--outline btn--lg" target="_blank" rel="noreferrer">Explore</a>)
                  : <Link to="/profile?role=mentor" className="btn btn--outline btn--lg">Become a mentor</Link>}
              </div>
              <p className="muted">Four digital sessions over three months · One mentor · Five students · One tutor</p>
            </>
          ) : (
            <p className="muted" role="status">
              {status === 'loading' ? 'Checking your sign-in…' : 'Your sign-in could not be verified. Please sign in again.'}
            </p>
          )}
        </div>
        <div className="home-hero__media">
          <img className="home-hero__img" src={banner?.imageUrl || HERO_IMAGE} alt={HERO_IMAGE_ALT} width="1252" height="704" />
          <div className="home-hero__badge">
            <span className="icon-circle tone-gold"><Icon name="users" size={22} /></span>
            <span className="stack" style={{ '--gap': '2px' }}>
              <span className="eyebrow eyebrow--light" style={{ fontSize: 12 }}>One pod</span>
              <span className="serif home-hero__badge-text">1 mentor · 5 students · 1 tutor</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function MentorHome({ user }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDashboard(await getMentorDashboard());
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your mentor activity.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const name = user.profile?.name || user.name || 'Mentor';
  const firstName = name.trim().split(/\s+/)[0];
  const requests = dashboard?.requests || [];
  const members = requests.filter((request) => request.status === 'accepted');
  const pending = requests.filter((request) => request.status === 'pending');
  const sessionNumber = dashboard?.sessionNumber || 1;
  const sessionsComplete = Math.min(4, sessionNumber - 1);
  const nextSession = JOURNEY.find((session) => session.session === sessionNumber);
  const lastSession = members
    .flatMap((request) => request.sessions || [])
    .filter((session) => session.heldAt)
    .sort((left, right) => new Date(right.heldAt) - new Date(left.heldAt))[0];

  return (
    <section className="home-hero home-mentor" aria-labelledby="hero-title">
      <div className="container home-hero__inner">
        <div className="home-hero__copy">
          <p className="eyebrow">MENTOR PORTAL</p>
          <h1 id="hero-title" className="h1">Welcome back, {firstName}</h1>
          <p className="lead">Your pod, mentorship sessions and requests, all in one place.</p>

          {error ? (
            <div className="home-mentor__error" role="alert">
              <span>{error}</span>
              <button type="button" className="btn btn--outline btn--sm" onClick={refresh} disabled={loading}>
                {loading ? 'Retrying…' : 'Try again'}
              </button>
            </div>
          ) : loading ? (
            <p className="muted" role="status">Loading your live mentor activity…</p>
          ) : dashboard ? (
            <>
              <div className="home-mentor__metrics" aria-label="Your mentorship summary">
                <div className="home-mentor__metric">
                  <span className="eyebrow">SESSIONS</span>
                  <strong>{sessionsComplete} of 4</strong>
                  <span>completed</span>
                </div>
                <div className="home-mentor__metric">
                  <span className="eyebrow">ACTIVE MENTEES</span>
                  <strong>{members.length} of {dashboard.podCapacity}</strong>
                  <span>in your pod</span>
                </div>
                <div className="home-mentor__metric">
                  <span className="eyebrow">REQUESTS</span>
                  <strong>{pending.length}</strong>
                  <span>awaiting your response</span>
                </div>
              </div>

              <section className="home-mentor__session" aria-label="Session details">
                <p className="eyebrow">{nextSession ? `NEXT SESSION · ${nextSession.phase}` : 'PROGRAM UPDATE'}</p>
                <h2>{nextSession ? `Session ${sessionNumber}: ${nextSession.title}` : 'All four sessions are complete'}</h2>
                <p>
                  {nextSession
                    ? `${nextSession.outcome}. Date and time can be coordinated with your pod.`
                    : 'Your mentorship session plan is complete.'}
                </p>
                {nextSession ? (
                  <ul className="home-mentor__agenda">
                    {nextSession.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                ) : null}
                {lastSession ? (
                  <p className="home-mentor__last-session">
                    Last recorded: Session {lastSession.number} · {new Date(lastSession.heldAt).toLocaleDateString()}
                  </p>
                ) : null}
              </section>
            </>
          ) : null}

          <div className="row home-hero__actions">
            <Link to="/mentor" className="btn btn--gold btn--lg">
              Open mentor dashboard <Icon name="arrowRight" size={20} strokeWidth={2.2} />
            </Link>
            <Link to="/profile?role=mentor" className="btn btn--outline btn--lg">Edit my profile</Link>
          </div>
        </div>
        <div className="home-hero__media">
          <img className="home-hero__img" src={HERO_IMAGE} alt={HERO_IMAGE_ALT} width="1252" height="704" />
          <div className="home-hero__badge">
            <span className="icon-circle tone-gold"><Icon name="monitor" size={22} /></span>
            <span className="stack" style={{ '--gap': '2px' }}>
              <span className="eyebrow eyebrow--light" style={{ fontSize: 12 }}>MENTORSHIP JOURNEY</span>
              <span className="serif home-hero__badge-text">{loading || !dashboard ? 'Four sessions · Real progress' : nextSession ? `Session ${sessionNumber} of 4` : 'Journey complete'}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ImpactStrip() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await getImpactStats());
    } catch (requestError) {
      setError(requestError.message || 'Unable to load program impact figures.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <section className="home-impact" aria-labelledby="impact-title">
      <div className="container">
        <div className="row row--between" style={{ alignItems: 'baseline', marginBottom: 18 }}>
          <h2 id="impact-title" className="eyebrow">The program at a glance</h2>
          <Link className="text-link" to="/dashboard">
            Explore the impact dashboard <Icon name="arrowRight" size={17} />
          </Link>
        </div>
        <div className="home-impact__grid">
          {IMPACT_STAT_ITEMS.map((stat) => (
            <div className="home-impact__item" key={stat.label}>
              <span className="icon-circle tone-navy"><Icon name={stat.icon} size={21} /></span>
              <strong>{stats ? `${stats[stat.key]}${stat.suffix || ''}` : '—'}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
        {loading ? <p className="muted small" role="status">Loading live program figures…</p> : null}
        {error ? (
          <p className="muted small" role="alert" style={{ marginTop: 12 }}>
            {error}{' '}
            <button type="button" className="text-link" onClick={refresh} disabled={loading}>
              Try again
            </button>
          </p>
        ) : (
          <p className="muted small" style={{ marginTop: 12 }}>
            Figures reflect approved mentors, accepted mentor matches and recorded session attendance.
          </p>
        )}
      </div>
    </section>
  );
}

function VisionMission({ items }) {
  const aboutItems = items.length ? items : [
    { id: 'vision', title: 'Our vision', body: VISION },
    { id: 'mission', title: 'Our mission', body: MISSION },
  ];
  return (
    <section id="about" className="section section--soft home-about" aria-labelledby="about-title">
      <div className="container stack" style={{ '--gap': '20px' }}>
        <header className="page-title">
          <p className="eyebrow">Why we do this</p>
          <h2 id="about-title" className="h2">A mentorship program rooted in PSG Tech</h2>
          <p className="sub">A shared vision, made practical through alumni guidance and real-world experience.</p>
        </header>
        <div className="home-about__grid">
          {aboutItems.map((item, index) => (
            <details className={`home-disclosure${index === 0 ? ' home-disclosure--dark' : ''}`} key={item.id} open>
              <summary><Icon name={index === 0 ? 'eye' : 'target'} size={22} /> {item.title}</summary>
              <p>{item.body}</p>
            </details>
          ))}
        </div>
        <details className="home-story" open>
          <summary>Where it all started</summary>
          <p>{ORIGIN}</p>
          <ol className="home-story__steps">
            {ORIGIN_STEPS.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </details>
      </div>
    </section>
  );
}

function PublicContentSection({ items, title }) {
  return (
    <section className="section section--soft" aria-label={title}>
      <div className="container stack" style={{ '--gap': '18px' }}>
        <h2 className="h2">{title}</h2>
        <div className="grid-auto" style={{ '--min': '260px', '--gap': '16px' }}>
          {items.map((item) => (
            <article className="card stack" style={{ '--gap': '10px' }} key={item.id}>
              {item.imageUrl ? <img src={item.imageUrl} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 12 }} /> : null}
              <h3 className="h3">{item.title}</h3>
              {item.body ? <p>{item.body}</p> : null}
              {item.linkUrl ? (item.linkUrl.startsWith('/')
                ? <Link className="text-link" to={item.linkUrl}>Learn more <Icon name="arrowRight" size={17} /></Link>
                : <a className="text-link" href={item.linkUrl} target="_blank" rel="noreferrer">Learn more <Icon name="arrowRight" size={17} /></a>) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function AboutCards() {
  return (
    <section className="section" aria-labelledby="about-pages-title">
      <div className="container stack" style={{ '--gap': '24px' }}>
        <header className="page-title">
          <p className="eyebrow">About the program</p>
          <h2 id="about-pages-title" className="h2">How the program helps students grow</h2>
        </header>
        <div className="grid-auto" style={{ '--min': '260px', '--gap': '16px' }}>
          {ABOUT_CARDS.map((card) => (
            <Link className="home-about-card lift" key={card.to} to={card.to}>
              <span className="icon-circle tone-navy"><Icon name={card.icon} size={22} /></span>
              <span className="eyebrow">{card.eyebrow}</span>
              <h3 className="serif">{card.title}</h3>
              <p>{card.text}</p>
              <span className="text-link">Explore <Icon name="arrowRight" size={17} /></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProgramEntry() {
  return (
    <section className="section section--soft" aria-labelledby="entry-title">
      <div className="container stack" style={{ '--gap': '22px' }}>
        <header className="page-title">
          <p className="eyebrow">Already in the program?</p>
          <h2 id="entry-title" className="h2">Continue to your portal</h2>
        </header>
        <div className="grid-auto" style={{ '--min': '280px', '--gap': '16px' }}>
          <Link className="home-entry-card" to="/student">
            <Icon name="cap" size={24} />
            <span><strong>Student portal</strong><small>Request a mentor and follow your progress.</small></span>
            <Icon name="arrowRight" size={18} />
          </Link>
          <Link className="home-entry-card" to="/mentor">
            <Icon name="user" size={24} />
            <span><strong>Mentor portal</strong><small>Manage your pod, sessions and industry problems.</small></span>
            <Icon name="arrowRight" size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function JoinCta() {
  return (
    <section className="section section--navy home-join" aria-labelledby="join-title">
      <div className="container">
        <div className="section-head">
          <h2 id="join-title" className="h2">Once a PSGian, always a PSGian</h2>
          <p className="sub home-join__sub">Join as a student looking for direction or an alumnus ready to give back.</p>
        </div>
        <div className="grid-auto" style={{ '--min': '320px' }}>
          <div className="join-card">
            <span className="eyebrow eyebrow--light">For students</span>
            <h3 className="h3">Request a mentor</h3>
            <p className="join-card__text">Choose your path and find a mentor for your pod.</p>
            <Link to="/profile?role=mentee" className="btn btn--gold">
              Create a student profile <Icon name="arrowRight" size={18} strokeWidth={2.2} />
            </Link>
          </div>
          <div className="join-card">
            <span className="eyebrow eyebrow--light">For alumni</span>
            <h3 className="h3">Become a mentor</h3>
            <p className="join-card__text">Give 6–8 hours over three months to a pod of five students, from anywhere.</p>
            <Link to="/profile?role=mentor" className="btn btn--outline-light">
              Create a mentor profile <Icon name="arrowRight" size={18} strokeWidth={2.2} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}