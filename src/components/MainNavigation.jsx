import { NavLink } from 'react-router-dom';
import Icon from './Icon.jsx';
import { ROLE_HOME } from '../config.js';
import { useAuth } from '../context/AuthContext.jsx';

const LINKS = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/student', label: 'Student portal', icon: 'userCheck' },
  { to: '/mentor', label: 'Mentor portal', icon: 'user' },
];

const PORTAL_LINKS = {
  mentee: { to: ROLE_HOME.student, label: 'Student portal', icon: 'userCheck' },
  mentor: { to: ROLE_HOME.mentor, label: 'Mentor portal', icon: 'user' },
  coordinator: { to: ROLE_HOME.coordinator, label: 'Coordinator dashboard', icon: 'presentation' },
  principal: { to: ROLE_HOME.principal, label: 'Principal portal', icon: 'userCheck' },
  admin: { to: ROLE_HOME.admin, label: 'Admin portal', icon: 'presentation' },
};

export default function MainNavigation() {
  const { user, status } = useAuth();
  const portal = status === 'authenticated' ? PORTAL_LINKS[user?.role] : null;
  const links = portal ? [LINKS[0], portal] : LINKS;

  return (
    <nav className="primary-nav" aria-label="Main">
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) => 'primary-nav__link' + (isActive ? ' is-active' : '')}
        >
          <Icon name={link.icon} size={18} />
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}
