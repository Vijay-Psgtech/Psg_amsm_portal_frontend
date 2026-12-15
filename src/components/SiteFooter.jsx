import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function SiteFooter({ white = false }) {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const LINKS = [
    { to: '/', label: 'Home' },
    { to: '/pillars', label: 'Five pillars', signedInOnly: true },
    { to: '/frameworks', label: 'Frameworks', signedInOnly: true },	
    { to: '/journey', label: 'Mentorship journey', signedInOnly: true },
    { to: '/dashboard', label: 'Impact dashboard' },
    { to: '/student', label: 'Student portal' },
    { to: '/mentor', label: 'Mentor portal' },
  ];
  return (
    <footer className={'site-footer' + (white ? ' site-footer--white' : '')}>
      <div className="container site-footer__inner">
        <div className="stack" style={{ '--gap': '6px' }}>
          <span className="site-footer__title">Mentor – Mentee program at PSG Tech</span>
          <span className="small">
            An initiative of PSG Tech alumni, batch 1994–98.
          </span>
        </div>
        <nav className="site-footer__links" aria-label="Footer">
          {LINKS.filter((link) => signedIn || !link.signedInOnly).map((link) => (
            <Link key={link.to} to={link.to}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="site-footer__credit">
          <span className="site-footer__credit-mark" aria-hidden="true" />
          <span>
            Developed &amp; maintained by{' '}
            <strong>Web Team, Central IT Services</strong>.
          </span>
        </div>
      </div>
    </footer>
  );
}
