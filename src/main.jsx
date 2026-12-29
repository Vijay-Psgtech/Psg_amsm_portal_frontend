// Global styles load first, so each page's own stylesheet can refine them.
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/portal-polish.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { WebsiteContentProvider } from './context/WebsiteContentContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <WebsiteContentProvider>
          <App />
        </WebsiteContentProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
