import type { CSSProperties, ReactNode } from 'react';
import type { DiaryEntry, Place } from '../types';
import { formatDate, formatINR, timeAgo, tiltFor, TRANSPORT_LABELS } from '../lib/format';
import { Avatar, Stars } from './ui';
import { BookmarkIcon, FlagIcon, HeartIcon, TransportIcon } from './Icons';

interface DiaryCardProps {
  entry: DiaryEntry;
  place?: Place;
  author?: { name: string; username: string };
  /** feed extras */
  why?: string;
  liked?: boolean;
  saved?: boolean;
  likeCount?: number;
  saveCount?: number;
  following?: boolean;
  onLike?: () => void;
  onSave?: () => void;
  onToggleFollow?: () => void;
  onReport?: () => void;
  /** my-entry extras */
  actions?: ReactNode;
  showVisibility?: boolean;
  variant?: 'mine' | 'feed';
}

const VISIBILITY_LABEL: Record<DiaryEntry['visibility'], string> = {
  public: 'Public',
  followers: 'Followers only',
  private: 'Private',
};

export default function DiaryCard({
  entry,
  place,
  author,
  why,
  liked,
  saved,
  likeCount,
  saveCount,
  following,
  onLike,
  onSave,
  onToggleFollow,
  onReport,
  actions,
  showVisibility,
  variant = 'mine',
}: DiaryCardProps) {
  return (
    <article className={`page-card diary-card diary-card--${variant}`}>
      <span className="tape" aria-hidden="true" />

      {author && (
        <div className="diary-card__author">
          <Avatar name={author.name} size={42} />
          <div className="diary-card__who">
            <p className="diary-card__name">
              {author.name} <span className="diary-card__handle">@{author.username}</span>
            </p>
            <p className="meta">{timeAgo(entry.createdAt)}</p>
          </div>
          <div className="diary-card__author-actions">
            {onToggleFollow && (
              <button
                type="button"
                className={`btn btn--small${following ? ' btn--quiet' : ''}`}
                aria-pressed={following}
                onClick={onToggleFollow}
              >
                {following ? 'Following' : 'Follow'}
              </button>
            )}
            {onReport && (
              <button type="button" className="icon-btn" onClick={onReport} aria-label="Report this page" title="Report">
                <FlagIcon size={18} />
              </button>
            )}
          </div>
        </div>
      )}

      <header className="diary-card__head">
        <div>
          {why && <p className="why-chip">{why}</p>}
          <h3 className="diary-card__place">{place?.name ?? 'Somewhere in India'}</h3>
          <p className="meta">
            {place?.state ? `${place.state} · ` : ''}
            {formatDate(entry.visitedOn)}
            {showVisibility ? ` · ${VISIBILITY_LABEL[entry.visibility]}` : ''}
          </p>
        </div>
        <Stars value={entry.rating} />
      </header>

      <p className="meta-row">
        <span className="cost-stamp" aria-label={`Total cost ${formatINR(entry.cost)}`}>
          {formatINR(entry.cost)}
        </span>
        <span className="meta-item">
          <TransportIcon transport={entry.transport} size={20} />
          {TRANSPORT_LABELS[entry.transport]}
        </span>
      </p>

      {entry.note && <p className="diary-card__note">{entry.note}</p>}

      {entry.photos.length > 0 && (
        <div className="photo-strip">
          {entry.photos.map((src, i) => (
            <figure
              key={`${entry.id}-photo-${i}`}
              className="photo"
              style={{ '--tilt': `${tiltFor(`${entry.id}-${i}`, 2.5)}deg` } as CSSProperties}
            >
              <img src={src} alt={`Photo of ${place?.name ?? 'the place'}`} loading="lazy" />
            </figure>
          ))}
        </div>
      )}

      {(onLike || onSave || actions) && (
        <footer className="diary-card__foot">
          {(onLike || onSave) && (
            <div className="reaction-row">
              {onLike && (
                <button
                  type="button"
                  className={`reaction-btn${liked ? ' is-on' : ''}`}
                  aria-pressed={Boolean(liked)}
                  aria-label={liked ? 'Unlike this page' : 'Like this page'}
                  onClick={onLike}
                >
                  <HeartIcon size={20} filled={Boolean(liked)} />
                  <span>{likeCount ?? 0}</span>
                </button>
              )}
              {onSave && (
                <button
                  type="button"
                  className={`reaction-btn${saved ? ' is-on' : ''}`}
                  aria-pressed={Boolean(saved)}
                  aria-label={saved ? 'Remove from saved' : 'Save this page'}
                  onClick={onSave}
                >
                  <BookmarkIcon size={20} filled={Boolean(saved)} />
                  <span>{saveCount ?? 0}</span>
                </button>
              )}
            </div>
          )}
          {actions && <div className="diary-card__actions">{actions}</div>}
        </footer>
      )}
    </article>
  );
}
