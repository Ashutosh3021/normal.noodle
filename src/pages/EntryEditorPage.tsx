import { useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { actions, useApp } from '../lib/store';
import { resizePhoto } from '../lib/photos';
import { todayISO, TRANSPORT_LABELS, TRANSPORTS, tiltFor, uid } from '../lib/format';
import { EmptyState, Stars } from '../components/ui';
import { CloseIcon, PlusIcon, TransportIcon } from '../components/Icons';
import type { DiaryEntry, Transport, Visibility } from '../types';

const MAX_PHOTOS = 6;

const VISIBILITY_OPTIONS: { value: Visibility; label: string; note: string }[] = [
  { value: 'public', label: 'Public', note: 'Anyone on normal.noodle can see this page in the feed.' },
  { value: 'followers', label: 'Followers', note: 'Only people who follow you can see this page.' },
  { value: 'private', label: 'Private', note: 'Only you can see this page. It still shows on your map.' },
];

export default function EntryEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const app = useApp();

  const existing = id ? app.entries.find((e) => e.id === id) : undefined;
  const isEdit = Boolean(id);

  const visitedMarks = useMemo(
    () =>
      Object.values(app.marks)
        .filter((m) => m.status === 'visited' && app.places[m.placeId])
        .map((m) => app.places[m.placeId]),
    [app.marks, app.places],
  );

  const placeOptions = useMemo(() => {
    const list = [...visitedMarks];
    const currentId = existing?.placeId ?? params.get('place');
    if (currentId && app.places[currentId] && !list.some((p) => p.id === currentId)) {
      list.unshift(app.places[currentId]);
    }
    return list;
  }, [visitedMarks, existing, params, app.places]);

  const [placeId, setPlaceId] = useState<string>(existing?.placeId ?? params.get('place') ?? '');
  const [visitedOn, setVisitedOn] = useState(existing?.visitedOn ?? todayISO());
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [cost, setCost] = useState(existing?.cost != null ? String(existing.cost) : '');
  const [transport, setTransport] = useState<Transport>(existing?.transport ?? 'train');
  const [note, setNote] = useState(existing?.note ?? '');
  const [photos, setPhotos] = useState<string[]>(existing?.photos ?? []);
  const [visibility, setVisibility] = useState<Visibility>(existing?.visibility ?? 'public');
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);

  if (isEdit && !existing) {
    return (
      <div className="page page--narrow">
        <EmptyState
          title="This diary page is not here."
          action={
            <Link to="/diary" className="btn">
              Back to my diary
            </Link>
          }
        >
          It may have been deleted.
        </EmptyState>
      </div>
    );
  }

  const place = placeId ? app.places[placeId] : undefined;

  async function handlePhotos(files: FileList | null) {
    if (!files || files.length === 0) return;
    setPhotoError('');
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setPhotoError(`You can add up to ${MAX_PHOTOS} photos.`);
      return;
    }
    const picked = Array.from(files).slice(0, room);
    if (files.length > room) setPhotoError(`Only ${MAX_PHOTOS} photos fit on one page. Extra photos were skipped.`);
    setPhotoBusy(true);
    try {
      const resized: string[] = [];
      for (const file of picked) {
        if (!file.type.startsWith('image/')) continue;
        resized.push(await resizePhoto(file));
      }
      setPhotos((prev) => [...prev, ...resized].slice(0, MAX_PHOTOS));
    } catch {
      setPhotoError('One photo could not be read. Try another file.');
    } finally {
      setPhotoBusy(false);
    }
  }

  function handleSave() {
    setError('');
    if (!placeId || !app.places[placeId]) {
      setError('Pick a place for this page.');
      return;
    }
    if (!visitedOn) {
      setError('Add the date you visited.');
      return;
    }
    if (rating < 1) {
      setError('Give the place a star rating.');
      return;
    }
    const costNum = cost.trim() === '' ? null : Number(cost);
    if (costNum !== null && (!Number.isFinite(costNum) || costNum < 0)) {
      setError('Total cost must be a number of rupees, like 4500.');
      return;
    }
    const entry: DiaryEntry = {
      id: existing?.id ?? uid('entry'),
      placeId,
      authorId: 'me',
      visitedOn,
      rating,
      cost: costNum === null ? null : Math.round(costNum),
      transport,
      note: note.trim(),
      photos,
      visibility,
      createdAt: existing?.createdAt ?? Date.now(),
    };
    actions.saveEntry(entry);
    if (app.marks[placeId]?.status !== 'visited') actions.setMark(placeId, 'visited');
    navigate('/diary');
  }

  return (
    <div className="page page--narrow">
      <header className="page-header">
        <div>
          <p className="meta">
            <Link to="/diary" className="link">
              ← My diary
            </Link>
          </p>
          <h1>{isEdit ? 'Edit this page' : 'Write a diary page'}</h1>
          <p className="page-sub">
            {place ? `${place.name}${place.state ? `, ${place.state}` : ''}` : 'Pick a visited place, then fill the page.'}
          </p>
        </div>
      </header>

      <div className="page-card editor-card">
        <span className="tape" aria-hidden="true" />
        <div className="field">
          <label className="field__label" htmlFor="entry-place">
            Place
          </label>
          {isEdit ? (
            <p className="field__fixed">{place?.name ?? 'Unknown place'}</p>
          ) : placeOptions.length === 0 ? (
            <p className="field__help">
              No visited places yet.{' '}
              <Link to="/map" className="link">
                Mark a place as visited on the map
              </Link>{' '}
              first.
            </p>
          ) : (
            <select
              id="entry-place"
              className="input"
              value={placeId}
              onChange={(e) => setPlaceId(e.target.value)}
            >
              <option value="">Choose a place…</option>
              {placeOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.state ? `, ${p.state}` : ''}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="field-row">
          <div className="field">
            <label className="field__label" htmlFor="entry-date">
              Date visited
            </label>
            <input
              id="entry-date"
              className="input"
              type="date"
              value={visitedOn}
              max={todayISO()}
              onChange={(e) => setVisitedOn(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="entry-cost">
              Total cost (₹)
            </label>
            <input
              id="entry-cost"
              className="input"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              placeholder="e.g. 4500"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
            <p className="field__help">For the whole visit, in rupees. Leave empty if you do not remember.</p>
          </div>
        </div>

        <div className="field">
          <span className="field__label" id="rating-label">
            Rating
          </span>
          <Stars value={rating} onChange={setRating} size={30} />
        </div>

        <div className="field">
          <span className="field__label" id="transport-label">
            How did you get there?
          </span>
          <div className="transport-grid" role="group" aria-labelledby="transport-label">
            {TRANSPORTS.map((t) => (
              <button
                key={t}
                type="button"
                className={`transport-btn${transport === t ? ' is-on' : ''}`}
                aria-pressed={transport === t}
                onClick={() => setTransport(t)}
              >
                <TransportIcon transport={t} size={22} />
                {TRANSPORT_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="entry-note">
            Note
          </label>
          <textarea
            id="entry-note"
            className="textarea textarea--ruled"
            rows={6}
            maxLength={4000}
            placeholder="What do you want to remember about this place?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <p className="field__help">{note.length} / 4000</p>
        </div>

        <div className="field">
          <span className="field__label">Photos (optional)</span>
          <div className="photo-upload">
            <label className={`btn${photoBusy ? ' is-busy' : ''}`}>
              <PlusIcon size={18} />
              {photoBusy ? 'Shrinking photos…' : 'Add photos'}
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={photoBusy || photos.length >= MAX_PHOTOS}
                onChange={(e) => {
                  void handlePhotos(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
            <span className="meta">Up to {MAX_PHOTOS}. Photos are shrunk before they are saved.</span>
          </div>
          {photoError && (
            <p className="form-error" role="alert">
              {photoError}
            </p>
          )}
          {photos.length > 0 && (
            <div className="photo-strip photo-strip--edit">
              {photos.map((src, i) => (
                <figure
                  key={`${src.slice(-16)}-${i}`}
                  className="photo photo--edit"
                  style={{ '--tilt': `${tiltFor(`${src.slice(-12)}-${i}`, 2.5)}deg` } as CSSProperties}
                >
                  <img src={src} alt={`Photo ${i + 1}`} />
                  <button
                    type="button"
                    className="photo__remove"
                    aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                  >
                    <CloseIcon size={16} />
                  </button>
                </figure>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <span className="field__label" id="visibility-label">
            Who can see this page?
          </span>
          <div className="segmented" role="group" aria-labelledby="visibility-label">
            {VISIBILITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`segmented__btn${visibility === opt.value ? ' is-on' : ''}`}
                aria-pressed={visibility === opt.value}
                onClick={() => setVisibility(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="field__help">{VISIBILITY_OPTIONS.find((o) => o.value === visibility)?.note}</p>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="editor-actions">
          <button type="button" className="btn btn--primary" onClick={handleSave}>
            {isEdit ? 'Save changes' : 'Save diary page'}
          </button>
          <Link to="/diary" className="btn btn--quiet">
            Cancel
          </Link>
        </div>
      </div>
    </div>
  );
}
