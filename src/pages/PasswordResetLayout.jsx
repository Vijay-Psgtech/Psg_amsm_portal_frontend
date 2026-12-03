import { Link } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import Icon from '../components/Icon.jsx';
import './password-reset.css';

export default function PasswordResetLayout({ title, description, children }) {
  return (
    <div className="password-reset-page">
      <header className="site-header">
        <div className="container site-header__inner" style={{ justifyContent: 'space-between' }}>
          <Brand />
          <Link to="/login" className="header-link">
            <Icon name="arrowLeft" size={18} strokeWidth={2.2} />
            Back to sign in
          </Link>
        </div>
      </header>
      <main className="password-reset-main">
        <section className="password-reset-card" aria-labelledby="password-reset-title">
          <div className="stack" style={{ '--gap': '8px' }}>
            <p className="eyebrow">Account security</p>
            <h1 id="password-reset-title" className="auth-form__title">{title}</h1>
            <p className="slate">{description}</p>
          </div>
          {children}
        </section>
      </main>
    </div>
  );
}
