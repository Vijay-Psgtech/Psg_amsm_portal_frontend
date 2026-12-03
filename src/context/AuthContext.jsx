import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as authService from '../services/authService.js';
import * as studentService from '../services/studentService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const requestVersion = useRef(0);
  const studentDashboardVersion = useRef(0);
  const [studentDashboard, setStudentDashboard] = useState(null);
  const [studentDashboardStatus, setStudentDashboardStatus] = useState('idle');
  const [studentDashboardError, setStudentDashboardError] = useState(null);
  const [studentRequestLoading, setStudentRequestLoading] = useState(false);
  const [studentRequestError, setStudentRequestError] = useState(null);

  const clearStudentDashboard = useCallback(() => {
    studentDashboardVersion.current += 1;
    setStudentDashboard(null);
    setStudentDashboardStatus('idle');
    setStudentDashboardError(null);
    setStudentRequestLoading(false);
    setStudentRequestError(null);
  }, []);

  const refreshStudentDashboard = useCallback(async () => {
    const version = ++studentDashboardVersion.current;
    setStudentDashboardStatus('loading');
    setStudentDashboardError(null);
    try {
      const dashboard = await studentService.getStudentDashboard();
      if (version === studentDashboardVersion.current) {
        setStudentDashboard(dashboard);
        setStudentDashboardStatus('ready');
      }
      return dashboard;
    } catch (requestError) {
      if (version === studentDashboardVersion.current) {
        setStudentDashboardStatus('error');
        setStudentDashboardError(requestError);
      }
      return null;
    }
  }, []);

  const submitStudentRequest = useCallback(async (request) => {
    const version = studentDashboardVersion.current;
    setStudentRequestLoading(true);
    setStudentRequestError(null);
    try {
      const savedRequest = await studentService.createMentorRequest(request);
      if (version === studentDashboardVersion.current) {
        setStudentDashboard((current) => current ? {
          ...current,
          request: savedRequest,
          requests: [savedRequest, ...(current.requests || []).filter((item) => item.id !== savedRequest.id)],
        } : current);
      }
      return savedRequest;
    } catch (requestError) {
      if (version === studentDashboardVersion.current) setStudentRequestError(requestError);
      return null;
    } finally {
      if (version === studentDashboardVersion.current) setStudentRequestLoading(false);
    }
  }, []);

  const withdrawStudentRequest = useCallback(async (requestId) => {
    const version = studentDashboardVersion.current;
    setStudentRequestLoading(true);
    setStudentRequestError(null);
    try {
      const updatedRequest = await studentService.withdrawMentorRequest(requestId);
      if (version === studentDashboardVersion.current) {
        setStudentDashboard((current) => current ? {
          ...current,
          request: current.request?.id === updatedRequest.id ? updatedRequest : current.request,
          requests: (current.requests || []).map((item) => item.id === updatedRequest.id ? updatedRequest : item),
        } : current);
      }
      return updatedRequest;
    } catch (requestError) {
      if (version === studentDashboardVersion.current) setStudentRequestError(requestError);
      return null;
    } finally {
      if (version === studentDashboardVersion.current) setStudentRequestLoading(false);
    }
  }, []);

  const clearStudentRequestError = useCallback(() => {
    setStudentRequestError(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const version = ++requestVersion.current;
    setStatus('loading');
    setError(null);
    try {
      const currentUser = await authService.getCurrentUser();
      if (version === requestVersion.current) {
        setUser(currentUser);
        setStatus('authenticated');
      }
      return currentUser;
    } catch (requestError) {
      if (version === requestVersion.current) {
        setUser(null);
        if (requestError.status === 401) {
          setStatus('unauthenticated');
          setError(null);
          clearStudentDashboard();
        } else {
          setStatus('error');
          setError(requestError);
        }
      }
      return null;
    }
  }, [clearStudentDashboard]);

  const replaceUser = useCallback((nextUser) => {
    requestVersion.current += 1;
    setUser(nextUser);
    setStatus('authenticated');
    setError(null);
  }, []);

  const login = useCallback(async (credentials) => {
    const version = ++requestVersion.current;
    clearStudentDashboard();
    setStatus('loading');
    setError(null);
    try {
      const currentUser = await authService.login(credentials);
      if (version === requestVersion.current) {
        setUser(currentUser);
        setStatus('authenticated');
      }
      return currentUser;
    } catch (requestError) {
      if (version === requestVersion.current) {
        setUser(null);
        setStatus('unauthenticated');
        setError(requestError);
      }
      throw requestError;
    }
  }, [clearStudentDashboard]);

  const logout = useCallback(async () => {
    const version = ++requestVersion.current;
    setStatus('loading');
    setError(null);
    try {
      await authService.logout();
      if (version === requestVersion.current) {
        setUser(null);
        setStatus('unauthenticated');
        clearStudentDashboard();
      }
    } catch (requestError) {
      if (version === requestVersion.current) {
        setStatus(user ? 'authenticated' : 'error');
        setError(requestError);
      }
      throw requestError;
    }
  }, [user, clearStudentDashboard]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const value = useMemo(
    () => ({
      user,
      profile: user?.profile || null,
      status,
      error,
      isLoading: status === 'loading',
      isAuthenticated: status === 'authenticated' && Boolean(user),
      login,
      logout,
      refreshUser,
      replaceUser,
      studentDashboard,
      studentDashboardStatus,
      studentDashboardError,
      refreshStudentDashboard,
      studentRequestLoading,
      studentRequestError,
      submitStudentRequest,
      withdrawStudentRequest,
      clearStudentRequestError,
    }),
    [
      user,
      status,
      error,
      login,
      logout,
      refreshUser,
      replaceUser,
      studentDashboard,
      studentDashboardStatus,
      studentDashboardError,
      refreshStudentDashboard,
      studentRequestLoading,
      studentRequestError,
      submitStudentRequest,
      withdrawStudentRequest,
      clearStudentRequestError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
