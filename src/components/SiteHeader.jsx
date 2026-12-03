import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import MainNavigation from './MainNavigation.jsx';
import { ROLE_HOME } from '../config.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function SiteHeader() {
  const { user, status } = useAuth();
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
    </header>
  );
}
