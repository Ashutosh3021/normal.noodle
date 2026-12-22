import { useEffect } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { actions, boot, useApp } from './lib/store';
import { initials } from './lib/format';
import {
  DiaryIcon,
  FeedIcon,
  FriendsIcon,
  MapIcon,
  MeetupIcon,
  RouteIcon,
} from './components/Icons';
import MapPage from './pages/MapPage';
import DiaryListPage from './pages/DiaryListPage';
import EntryEditorPage from './pages/EntryEditorPage';
import RoutesPage from './pages/RoutesPage';
import FeedPage from './pages/FeedPage';
import FriendsPage from './pages/FriendsPage';
import MeetupPage from './pages/MeetupPage';
import ProfilePage from './pages/ProfilePage';
import AuthPage from './pages/AuthPage';

const NAV = [
  { to: '/map', label: 'Map', icon: <MapIcon size={20} /> },
  { to: '/diary', label: 'Diary', icon: <DiaryIcon size={20} /> },
  { to: '/routes', label: 'Routes', icon: <RouteIcon size={20} /> },
  { to: '/feed', label: 'Feed', icon: <FeedIcon size={20} /> },
  { to: '/friends', label: 'Friends', icon: <FriendsIcon size={20} /> },
  { to: '/meetup', label: 'Together', icon: <MeetupIcon size={20} /> },
];

const MOBILE_NAV = ['/map', '/diary', '/routes', '/feed', '/friends'];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  const app = useApp();

  useEffect(() => {
    void boot();
  }, []);

  if (!app.booted) {
    return (
      <div className="boot-screen">
        <div className="page-card boot-card">
          <p className="boot-title">normal.noodle</p>
          <p className="meta">Opening your diary…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <ScrollToTop />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="nav">
        <Link to="/map" className="nav__logo" aria-label="normal.noodle home">
          normal.noodle
          <span className="nav__tagline">a travel diary on a map</span>
        </Link>
        <nav className="nav__tabs" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav__tab${isActive ? ' is-active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="nav__account">
          {app.session ? (
            <button type="button" className="btn btn--small btn--quiet" onClick={() => void actions.logout()}>
              Sign out
            </button>
          ) : (
            <Link to="/signin" className="btn btn--small">
              Sign in
            </Link>
          )}
          <Link to="/profile" className="nav__avatar" aria-label="Your profile" title="Your profile">
            <span className="avatar" aria-hidden="true">
              {initials(app.profile.name) || 'Y'}
            </span>
          </Link>
        </div>
      </header>

      <main id="main" className="main">
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/diary" element={<DiaryListPage />} />
          <Route path="/diary/new" element={<EntryEditorPage />} />
          <Route path="/diary/:id/edit" element={<EntryEditorPage />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="/meetup" element={<MeetupPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/signin" element={<AuthPage />} />
          <Route path="*" element={<MapPage />} />
        </Routes>
      </main>

      <nav className="bottom-tabs" aria-label="Main (mobile)">
        {NAV.filter((n) => MOBILE_NAV.includes(n.to)).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `bottom-tabs__tab${isActive ? ' is-active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
