import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { actions, useApp } from '../lib/store';
import { PLACES } from '../data/catalog';
import { formatINR } from '../lib/format';
import { Avatar } from '../components/ui';

const CITIES = [...PLACES].sort((a, b) => a.name.localeCompare(b.name));

export default function ProfilePage() {
  const app = useApp();
  const [name, setName] = useState(app.profile.name);
  const [username, setUsername] = useState(app.profile.username);
  const [homePlaceId, setHomePlaceId] = useState(app.profile.homePlaceId ?? '');
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearedMsg, setClearedMsg] = useState('');

  const stats = useMemo(() => {
    const marks = Object.values(app.marks);
    const visited = marks.filter((m) => m.status === 'visited');
    const planned = marks.filter((m) => m.status === 'planned');
    const states = new Map<string, number>();
    for (const m of visited) {
      const state = app.places[m.placeId]?.state;
      if (state) states.set(state, (states.get(state) ?? 0) + 1);
    }
    const spend = app.entries.reduce((sum, e) => sum + (e.cost ?? 0), 0);
    const followers = Object.values(app.social.graph).filter((list) => list.includes(app.session?.id ?? '')).length;
    return {
      visited: visited.length,
      planned: planned.length,
      states: [...states.entries()].sort((a, b) => b[1] - a[1]),
      pages: app.entries.length,
      spend,
      followers,
    };
  }, [app.marks, app.places, app.entries, app.social.graph, app.session]);

  async function saveProfile() {
    setError('');
    setSavedMsg('');
    const cleanName = name.trim();
    const cleanUser = username.trim().toLowerCase();
    if (!cleanName) {
      setError('Add a display name.');
      return;
    }
    if (!/^[a-z0-9_]{3,20}$/.test(cleanUser)) {
      setError('Username must be 3 to 20 characters: small letters, numbers, or underscore.');
      return;
    }
    setSaving(true);
    try {
      await actions.updateProfile({ name: cleanName, username: cleanUser, homePlaceId: homePlaceId || null });
      setUsername(cleanUser);
      setSavedMsg(app.session ? 'Profile saved to your account.' : 'Profile saved in this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the profile. Try again.');
    } finally {
      setSaving(false);
    }
  }

  async function clearData() {
    setError('');
    setClearedMsg('');
    try {
      await actions.clearMyData();
      setConfirmClear(false);
      setClearedMsg('Cleared. Your profile is still here.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear your data. Try again.');
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Your profile</h1>
          <p className="page-sub">This is you on normal.noodle. Your home city is used to find meetup points.</p>
        </div>
        <p className="hand-note">@{app.profile.username}</p>
      </header>

      <div className="profile-layout">
        <section className="page-card editor-card">
          <span className="tape" aria-hidden="true" />
          <div className="profile-head">
            <Avatar name={app.profile.name} size={56} />
            <div>
              <p className="profile-name">{app.profile.name}</p>
              <p className="meta">
                {app.profile.homePlaceId ? `Home: ${app.places[app.profile.homePlaceId]?.name ?? '—'}` : 'No home city yet'}
              </p>
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="profile-name">
              Display name
            </label>
            <input
              id="profile-name"
              className="input"
              type="text"
              value={name}
              maxLength={40}
              onChange={(e) => {
                setSavedMsg('');
                setName(e.target.value);
              }}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="profile-username">
              Username
            </label>
            <input
              id="profile-username"
              className="input"
              type="text"
              value={username}
              maxLength={20}
              autoCapitalize="none"
              onChange={(e) => {
                setSavedMsg('');
                setUsername(e.target.value);
              }}
            />
            <p className="field__help">3 to 20 characters. Small letters, numbers, or underscore.</p>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="profile-home">
              Home city
            </label>
            <select
              id="profile-home"
              className="input"
              value={homePlaceId}
              onChange={(e) => {
                setSavedMsg('');
                setHomePlaceId(e.target.value);
              }}
            >
              <option value="">No home city</option>
              {CITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.state ? `, ${p.state}` : ''}
                </option>
              ))}
            </select>
            <p className="field__help">Used as the start point for routes and meetups.</p>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="editor-actions">
            <button type="button" className="btn btn--primary" disabled={saving} onClick={() => void saveProfile()}>
              {saving ? 'Saving…' : 'Save profile'}
            </button>
            {savedMsg && <span className="hint">{savedMsg}</span>}
          </div>
        </section>

        <div className="profile-side">
          <section className="page-card">
            <h2 className="section-title">Account</h2>
            {app.session ? (
              <>
                <p className="page-sub">
                  Signed in as <strong>{app.session.name}</strong> (@{app.session.username})
                  {app.session.email ? ` · ${app.session.email}` : ''}.
                </p>
                <p className="meta">Your marks, diary pages, photos, trips and meetups are saved to this account on the server.</p>
                <div className="editor-actions">
                  <button type="button" className="btn" onClick={() => void actions.logout()}>
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="page-sub">
                  You are using the guest diary. Marks, pages and trips stay in this browser and only you can see them.
                </p>
                <p className="meta">Create an account to keep your diary on the server, follow real travellers, and send meetups.</p>
                <div className="editor-actions">
                  <Link to="/signin" className="btn btn--primary">
                    Sign in or create an account
                  </Link>
                </div>
              </>
            )}
          </section>

          <section className="page-card">
            <h2 className="section-title">Your travel so far</h2>
            <div className="stat-grid">
              <div className="stat-box">
                <p className="stat-num">{stats.visited}</p>
                <p className="meta">places visited</p>
              </div>
              <div className="stat-box">
                <p className="stat-num">{stats.planned}</p>
                <p className="meta">places planned</p>
              </div>
              <div className="stat-box">
                <p className="stat-num">{stats.states.length}</p>
                <p className="meta">states covered</p>
              </div>
              <div className="stat-box">
                <p className="stat-num">{stats.pages}</p>
                <p className="meta">diary pages</p>
              </div>
            </div>
            <p className="spend-row">
              <span className="cost-stamp cost-stamp--large">{formatINR(stats.spend)}</span>
              <span className="meta">total written down in your diary</span>
            </p>

            <h3 className="compare-title">States on your map</h3>
            {stats.states.length === 0 ? (
              <p className="meta">
                Mark a visited place on the{' '}
                <Link to="/map" className="link">
                  map
                </Link>{' '}
                and its state shows here.
              </p>
            ) : (
              <ul className="state-chips">
                {stats.states.map(([state, n]) => (
                  <li key={state} className="state-chip">
                    {state} <span className="chip__count">{n}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="page-card">
            <h2 className="section-title">Your data</h2>
            <p className="page-sub">
              {app.session
                ? 'Your marks, diary pages and trips are saved to your account on this server. Demo travellers are starter accounts.'
                : 'Marks, diary pages and trips stay in this browser. Other travellers in Feed and Friends are demo data.'}
            </p>
            {confirmClear ? (
              <div className="editor-actions">
                <span className="confirm-text">Clear all marks, diary pages and trips?</span>
                <button type="button" className="btn btn--small btn--danger" onClick={() => void clearData()}>
                  Yes, clear
                </button>
                <button type="button" className="btn btn--small btn--quiet" onClick={() => setConfirmClear(false)}>
                  Keep
                </button>
              </div>
            ) : (
              <button type="button" className="btn" onClick={() => setConfirmClear(true)}>
                Clear my marks, diary and trips
              </button>
            )}
            {clearedMsg && <p className="hint">{clearedMsg}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
