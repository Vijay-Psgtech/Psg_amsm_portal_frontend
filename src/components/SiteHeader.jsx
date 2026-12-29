import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import MainNavigation from './MainNavigation.jsx';
import { ROLE_HOME } from '../config.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useWebsiteContent } from '../context/WebsiteContentContext.jsx';
import './site-announcements.css';

export default function SiteHeader() {
  const { user, status } = useAuth();
  const { items } = useWebsiteContent();
  const announcements = items.filter((item) => item.section === 'announcement');
  const portalPath = user
    ? ROLE_HOME[user.role === 'mentee' ? 'student' : user.role]
    : null;
  const name = user?.profile?.name || user?.name || 'there';

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <MainNavigation />
        {status === 'authenticated' && portalPath ? (
          <div className="site-header__account">
            <span>Welcome, {name}</span>
            <Link to={portalPath} className="site-header__login btn btn--gold btn--sm">
              <Icon name="arrowRight" size={18} strokeWidth={2.2} />
              My portal
            </Link>
          </div>
        ) : status === 'loading' ? null : (
          <Link to="/login" className="site-header__login btn btn--gold btn--sm">
            <Icon name="logIn" size={18} strokeWidth={2.2} />
            Sign in
          </Link>
        )}
      </div>
      {announcements.length ? (
        <aside className="site-announcements" aria-label="Program announcements" aria-live="polite">
          <div className="container site-announcements__inner">
            {announcements.map((item) => (
              <p key={item.id}><strong>{item.title}</strong>{item.body ? ` — ${item.body}` : ''}</p>
            ))}
          </div>
        </aside>
      ) : null}
    </header>
  );
}
