import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { actions, useApp } from '../lib/store';
import { PLACES } from '../data/catalog';

const CITIES = [...PLACES].sort((a, b) => a.name.localeCompare(b.name));

type Mode = 'login' | 'register';

export default function AuthPage() {
  const app = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('login');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [homePlaceId, setHomePlaceId] = useState(app.profile.homePlaceId ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (app.session) {
    return (
      <div className="page page--narrow">
        <header className="page-header">
          <div>
            <h1>You are signed in</h1>
            <p className="page-sub">
              Signed in as {app.session.name} (@{app.session.username})
              {app.session.email ? ` · ${app.session.email}` : ''}.
            </p>
          </div>
        </header>
        <div className="page-card">
          <p className="page-sub">Your marks, diary pages, trips and meetups are saved to this account on the server.</p>
          <div className="editor-actions">
            <Link to="/profile" className="btn btn--primary">
              Go to your profile
            </Link>
            <button type="button" className="btn btn--quiet" onClick={() => void actions.logout()}>
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  async function submit() {
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        if (!identifier.trim()) throw new Error('Enter your email or username.');
        if (!password) throw new Error('Enter your password.');
        await actions.login(identifier.trim(), password);
      } else {
        await actions.register({
          email: email.trim(),
          username: username.trim().toLowerCase(),
          displayName: displayName.trim(),
          password,
          homePlaceId: homePlaceId || null,
        });
      }
      navigate('/map');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you in. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page page--narrow">
      <header className="page-header">
        <div>
          <h1>{mode === 'login' ? 'Welcome back' : 'Make your diary account'}</h1>
          <p className="page-sub">
            {mode === 'login'
              ? 'Sign in to keep your marks, pages, routes and meetups on this server.'
              : 'One account for your marks, diary pages, trips and meetups. Your guest diary in this browser comes along.'}
          </p>
        </div>
        <p className="hand-note">no password? no problem, it is just one</p>
      </header>

      <div className="page-card editor-card auth-card">
        <span className="tape" aria-hidden="true" />
        <div className="segmented" role="group" aria-label="Sign in or create account">
          <button
            type="button"
            className={`segmented__btn${mode === 'login' ? ' is-on' : ''}`}
            aria-pressed={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`segmented__btn${mode === 'register' ? ' is-on' : ''}`}
            aria-pressed={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create account
          </button>
        </div>

        {mode === 'login' ? (
          <>
            <div className="field">
              <label className="field__label" htmlFor="auth-identifier">
                Email or username
              </label>
              <input
                id="auth-identifier"
                className="input"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                className="input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </>
        ) : (
          <>
            <div className="field-row">
              <div className="field">
                <label className="field__label" htmlFor="auth-name">
                  Display name
                </label>
                <input
                  id="auth-name"
                  className="input"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  maxLength={40}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="auth-username">
                  Username
                </label>
                <input
                  id="auth-username"
                  className="input"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  maxLength={20}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <p className="field__help">3 to 20 characters: small letters, numbers, or underscore.</p>
              </div>
            </div>
            <div className="field">
              <label className="field__label" htmlFor="auth-email">
                Email
              </label>
              <input
                id="auth-email"
                className="input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="auth-new-password">
                Password
              </label>
              <input
                id="auth-new-password"
                className="input"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="field__help">At least 8 characters.</p>
            </div>
            <div className="field">
              <label className="field__label" htmlFor="auth-home">
                Home city (optional)
              </label>
              <select id="auth-home" className="input" value={homePlaceId} onChange={(e) => setHomePlaceId(e.target.value)}>
                <option value="">No home city yet</option>
                {CITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.state ? `, ${p.state}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="editor-actions">
          <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void submit()}>
            {busy ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
          <Link to="/map" className="btn btn--quiet">
            Stay as guest
          </Link>
        </div>
        <p className="hint">
          Guest mode works too: marks and pages stay in this browser. Demo travellers in the feed cannot sign in.
        </p>
      </div>
    </div>
  );
}
