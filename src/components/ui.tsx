import type { CSSProperties, ReactNode } from 'react';
import type { MarkStatus } from '../types';
import { initials, tiltFor } from '../lib/format';
import { ClockIcon, CrossIcon } from './Icons';

export function Badge({ status }: { status: MarkStatus }) {
  return (
    <span className={`badge badge--${status}`}>
      {status === 'visited' ? 'Visited' : 'Planned'}
    </span>
  );
}

export function MarkGlyph({ status, size = 22 }: { status: MarkStatus; size?: number }) {
  return status === 'visited' ? <CrossIcon size={size} /> : <ClockIcon size={size} />;
}

export function StatusStamp({ status, large = false }: { status: MarkStatus; large?: boolean }) {
  return (
    <span
      className={`stamp stamp--${status}${large ? ' stamp--large' : ''}`}
      style={{ '--rot': `${tiltFor(status, 4)}deg` } as CSSProperties}
    >
      {status === 'visited' ? <CrossIcon size={large ? 30 : 18} /> : <ClockIcon size={large ? 30 : 18} />}
      {status === 'visited' ? 'Visited' : 'Planned'}
    </span>
  );
}

export function Stars({
  value,
  onChange,
  size = 22,
}: {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
}) {
  const stars = [1, 2, 3, 4, 5];
  const label = `${value} out of 5 stars`;
  if (!onChange) {
    return (
      <span className="stars" role="img" aria-label={label}>
        {stars.map((n) => (
          <Star key={n} filled={n <= value} size={size} />
        ))}
        <span className="stars__num">{value}/5</span>
      </span>
    );
  }
  return (
    <span className="stars stars--input" role="group" aria-label="Your rating">
      {stars.map((n) => (
        <button
          key={n}
          type="button"
          className="stars__btn"
          aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
          aria-pressed={n <= value}
          onClick={() => onChange(n)}
        >
          <Star filled={n <= value} size={size} />
        </button>
      ))}
      <span className="stars__num">{value ? `${value}/5` : 'Not rated'}</span>
    </span>
  );
}

function Star({ filled, size }: { filled: boolean; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="star">
      <path
        d="M12 3.2 L14.7 8.9 L20.8 9.7 L16.4 14 L17.5 20.2 L12 17.2 L6.5 20.2 L7.6 14 L3.2 9.7 L9.3 8.9 Z"
        fill={filled ? 'var(--highlight)' : 'none'}
        stroke="var(--text)"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.38, '--rot': `${tiltFor(name, 3)}deg` } as CSSProperties}
      aria-hidden="true"
    >
      {initials(name) || '?'}
    </span>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <p className="empty__title">{title}</p>
      {children && <p className="empty__text">{children}</p>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}

export function MetaRow({ children }: { children: ReactNode }) {
  return <p className="meta-row">{children}</p>;
}
