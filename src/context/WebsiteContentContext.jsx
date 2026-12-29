import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/apiClient.js';

const WebsiteContentContext = createContext(null);

export function WebsiteContentProvider({ children }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const result = await apiRequest('/content');
      setItems(result.items);
      setStatus('ready');
    } catch (requestError) {
      setError(requestError);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ items, status, error, refresh }), [items, status, error, refresh]);
  return <WebsiteContentContext.Provider value={value}>{children}</WebsiteContentContext.Provider>;
}

export function useWebsiteContent() {
  const context = useContext(WebsiteContentContext);
  if (!context) throw new Error('useWebsiteContent must be used within a WebsiteContentProvider.');
  return context;
}
