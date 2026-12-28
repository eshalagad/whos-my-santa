import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { Header } from './components/Header';
import { Snowfall } from './components/Snowfall';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { LandingPage } from './pages/LandingPage';
import { ParticipantRevealPage } from './pages/ParticipantRevealPage';
import type { AuthSession } from './types';

function extractRevealToken(pathname: string, search: string): string | null {
  if (pathname.startsWith('/reveal/')) {
    const raw = pathname.slice('/reveal/'.length).split('/')[0];
    if (raw) {
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  const params = new URLSearchParams(search);
  const queryToken = params.get('token');
  if (queryToken) return queryToken;
  return null;
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [search, setSearch] = useState(() => window.location.search);
  // Session token kept strictly in JS/React memory (never localStorage/sessionStorage)
  const [session, setSession] = useState<AuthSession | null>(null);

  const navigate = useCallback((nextPath: string) => {
    const url = new URL(nextPath, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setPathname(url.pathname);
    setSearch(url.search);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Re-verify active session token if admin navigates into /admin
  useEffect(() => {
    if (!session) return;
    let active = true;
    api.getMe(session.token).catch(() => {
      if (active) setSession(null);
    });
    return () => {
      active = false;
    };
  }, [session]);

  const handleAuthenticated = useCallback((nextSession: AuthSession) => {
    setSession(nextSession);
  }, []);

  const handleLogout = useCallback(() => {
    setSession(null);
    navigate('/');
  }, [navigate]);

  const handleSessionExpired = useCallback(() => {
    setSession(null);
    navigate('/admin/login');
  }, [navigate]);

  const revealToken = extractRevealToken(pathname, search);
  const isLoginRoute = pathname === '/admin/login' || pathname === '/login';
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  let content = (
    <LandingPage isSignedIn={Boolean(session)} onNavigate={navigate} />
  );

  if (revealToken) {
    content = <ParticipantRevealPage participantToken={revealToken} />;
  } else if (isLoginRoute) {
    content = (
      <AdminLoginPage
        onAuthenticated={handleAuthenticated}
        onNavigate={navigate}
      />
    );
  } else if (isAdminRoute) {
    content = session ? (
      <AdminDashboardPage
        token={session.token}
        adminEmail={session.email}
        onSessionExpired={handleSessionExpired}
      />
    ) : (
      <AdminLoginPage
        onAuthenticated={handleAuthenticated}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden text-plum">
      <Snowfall intensity={revealToken ? 'festive' : 'subtle'} />
      <Header
        route={pathname}
        adminEmail={session?.email ?? null}
        onNavigate={navigate}
        onLogout={handleLogout}
      />
      {content}
    </div>
  );
}
