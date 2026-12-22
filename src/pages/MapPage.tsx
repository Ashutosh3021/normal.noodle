import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import MapView, { type MapMarker } from '../components/MapView';
import { actions, useApp } from '../lib/store';
import { searchPlaces } from '../lib/places';
import { Badge, EmptyState, StatusStamp } from '../components/ui';
import { ClockIcon, CloseIcon, CrossIcon, DiaryIcon, SearchIcon } from '../components/Icons';
import type { MarkStatus, Place } from '../types';

type Filter = 'all' | MarkStatus;

export default function MapPage() {
  const app = useApp();
  const [searchParams] = useSearchParams();
  const friendId = searchParams.get('friend');
  const friend = friendId ? app.social.users.find((u) => u.id === friendId) : undefined;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom: number; key: number } | null>(null);

  // debounced place search: catalog first, then OpenStreetMap
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    const ctrl = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      const found = await searchPlaces(q, ctrl.signal);
      if (!ctrl.signal.aborted) {
        setResults(found);
        setSearching(false);
      }
    }, 350);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const myMarks = useMemo(
    () =>
      Object.values(app.marks)
        .map((m) => ({ ...m, place: app.places[m.placeId] }))
        .filter((m): m is typeof m & { place: Place } => Boolean(m.place))
        .sort((a, b) => b.createdAt - a.createdAt),
    [app.marks, app.places],
  );

  const counts = useMemo(
    () => ({
      visited: myMarks.filter((m) => m.status === 'visited').length,
      planned: myMarks.filter((m) => m.status === 'planned').length,
    }),
    [myMarks],
  );

  const visibleMarks = filter === 'all' ? myMarks : myMarks.filter((m) => m.status === filter);
  const selectedPlace = selectedId ? app.places[selectedId] : undefined;
  const selectedStatus: MarkStatus | undefined = selectedId ? app.marks[selectedId]?.status : undefined;
  const selectedEntry = selectedId ? app.entries.find((e) => e.placeId === selectedId) : undefined;

  const markers: MapMarker[] = useMemo(() => {
    const list: MapMarker[] = visibleMarks.map((m) => ({
      id: m.placeId,
      place: m.place,
      status: m.status,
      selected: m.placeId === selectedId,
    }));
    if (selectedPlace && !list.some((m) => m.id === selectedPlace.id)) {
      list.push({
        id: selectedPlace.id,
        place: selectedPlace,
        status: app.marks[selectedPlace.id]?.status ?? 'search',
        selected: true,
      });
    }
    if (friend?.canCompare) {
      for (const fm of friend.marks) {
        const place = app.places[fm.placeId];
        const id = `friend-${fm.placeId}`;
        if (place && !list.some((m) => m.id === id)) {
          list.push({ id, place, status: fm.status, layer: 'friend' });
        }
      }
    }
    return list;
  }, [visibleMarks, selectedId, selectedPlace, app.marks, app.places, friend]);

  function selectPlace(place: Place) {
    actions.addPlace(place);
    setSelectedId(place.id);
    setFocus({ lat: place.lat, lng: place.lng, zoom: 8, key: Date.now() });
    setQuery('');
    setResults([]);
  }

  function pickMark(placeId: string) {
    const place = app.places[placeId];
    setSelectedId(placeId);
    if (place) setFocus({ lat: place.lat, lng: place.lng, zoom: 7, key: Date.now() });
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Where have you been?</h1>
          <p className="page-sub">Search a place on the map of India. Stamp it visited or planned. Write the page later.</p>
        </div>
        <p className="hand-note">
          {counts.visited} visited · {counts.planned} planned
        </p>
      </header>

      <div className="map-layout">
        <section className="map-frame" aria-label="Map of your places">
          <MapView
            markers={markers}
            selectedId={selectedId}
            onSelect={pickMark}
            focus={focus}
            ariaLabel="Map of India with your visited and planned places"
          />
          {friend && friend.canCompare && friend.marks.length > 0 && (
            <div className="map-legend map-legend--friend">
              <span className="map-legend__item">
                <span className="legend-friend-dot" aria-hidden="true" /> Showing {friend.name}'s marks (dashed)
              </span>
              <Link to="/map" className="link">
                Hide
              </Link>
            </div>
          )}
        </section>

        <aside className="panel paper-sheet">
          <div className="search-wrap">
            <label className="sr-only" htmlFor="place-search">
              Search a place in India
            </label>
            <SearchIcon size={20} className="search-wrap__icon" />
            <input
              id="place-search"
              className="search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a place in India…"
              autoComplete="off"
              aria-describedby="search-note"
            />
            {query && (
              <button type="button" className="icon-btn search-wrap__clear" onClick={() => setQuery('')} aria-label="Clear search">
                <CloseIcon size={18} />
              </button>
            )}
            {query.trim().length >= 2 && (
              <div className="search-results" role="listbox" aria-label="Search results">
                {searching && <p className="search-results__msg">Looking on the map…</p>}
                {!searching && results.length === 0 && (
                  <p className="search-results__msg">No place found with that name. Try another spelling.</p>
                )}
                {results.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="search-result"
                    onClick={() => selectPlace(place)}
                  >
                    <span className="search-result__name">{place.name}</span>
                    <span className="meta">{place.state ?? (place.id.startsWith('osm-') ? 'India' : '')}</span>
                  </button>
                ))}
              </div>
            )}
            <p id="search-note" className="meta search-note">
              Search uses OpenStreetMap. Your marks stay in this browser for now.
            </p>
          </div>

          {selectedPlace ? (
            <section className="selected-card" aria-live="polite">
              <div className="selected-card__top">
                <div>
                  <h2 className="selected-card__name">{selectedPlace.name}</h2>
                  <p className="meta">
                    {[selectedPlace.state, selectedPlace.category && selectedPlace.category !== 'place' ? selectedPlace.category : null]
                      .filter(Boolean)
                      .join(' · ') || 'India'}
                  </p>
                </div>
                {selectedStatus && <StatusStamp status={selectedStatus} />}
              </div>
              <div className="selected-card__actions">
                <button
                  type="button"
                  className={`btn${selectedStatus === 'visited' ? ' btn--primary' : ''}`}
                  aria-pressed={selectedStatus === 'visited'}
                  onClick={() => actions.setMark(selectedPlace.id, 'visited')}
                >
                  <CrossIcon size={18} /> Visited
                </button>
                <button
                  type="button"
                  className={`btn${selectedStatus === 'planned' ? ' btn--primary' : ''}`}
                  aria-pressed={selectedStatus === 'planned'}
                  onClick={() => actions.setMark(selectedPlace.id, 'planned')}
                >
                  <ClockIcon size={18} /> Planned
                </button>
              </div>
              <p className="hint">Tap an active button again to remove the mark.</p>
              {selectedStatus === 'visited' &&
                (selectedEntry ? (
                  <Link className="btn btn--dashed" to={`/diary/${selectedEntry.id}/edit`}>
                    <DiaryIcon size={18} /> Open diary page
                  </Link>
                ) : (
                  <Link className="btn btn--dashed" to={`/diary/new?place=${selectedPlace.id}`}>
                    <DiaryIcon size={18} /> Write a diary page
                  </Link>
                ))}
            </section>
          ) : (
            <p className="panel-hint">Pick a place from the search, or tap a mark on the map.</p>
          )}

          <section className="marks-section">
            <div className="section-head">
              <h2 className="section-title">My marks</h2>
              <div className="chips" role="group" aria-label="Filter marks">
                {(
                  [
                    ['all', 'All', counts.visited + counts.planned],
                    ['visited', 'Visited', counts.visited],
                    ['planned', 'Planned', counts.planned],
                  ] as const
                ).map(([key, label, n]) => (
                  <button
                    key={key}
                    type="button"
                    className={`chip${filter === key ? ' is-on' : ''}`}
                    aria-pressed={filter === key}
                    onClick={() => setFilter(key)}
                  >
                    {label} <span className="chip__count">{n}</span>
                  </button>
                ))}
              </div>
            </div>

            {visibleMarks.length === 0 ? (
              <EmptyState title={myMarks.length === 0 ? 'No marks yet.' : 'Nothing here yet.'}>
                {myMarks.length === 0
                  ? 'Search a place above, pick it, then choose Visited or Planned.'
                  : 'Change the filter to see your other marks.'}
              </EmptyState>
            ) : (
              <ul className="mark-list">
                {visibleMarks.map((m) => (
                  <li key={m.placeId}>
                    <button
                      type="button"
                      className={`mark-row${selectedId === m.placeId ? ' is-selected' : ''}`}
                      onClick={() => pickMark(m.placeId)}
                    >
                      <span className={`mark-row__glyph mark-row__glyph--${m.status}`} aria-hidden="true">
                        {m.status === 'visited' ? <CrossIcon size={20} /> : <ClockIcon size={20} />}
                      </span>
                      <span className="mark-row__text">
                        <span className="mark-row__name">{m.place.name}</span>
                        <span className="meta">{m.place.state ?? 'India'}</span>
                      </span>
                      <Badge status={m.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
