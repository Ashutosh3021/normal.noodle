import type { SVGProps } from 'react';
import type { Transport } from '../types';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function CrossIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 5.5 C9 8.5 15 14.5 18.5 18.5" />
      <path d="M18 5.5 C15 8.5 9 14.5 5.5 18.5" />
    </Svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4.2 C16.5 4 19.8 7.4 19.8 11.9 C19.9 16.4 16.4 19.8 12 19.8 C7.6 19.8 4.2 16.4 4.2 12 C4.2 7.5 7.5 4.1 12 4.2 Z" />
      <path d="M12 7.6 L12 12 L15.4 14.2" />
    </Svg>
  );
}

export function MapIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 6.5 L9 4.5 L15 6.8 L20.5 4.6 L20.5 17.5 L15 19.5 L9 17.2 L3.5 19.4 Z" />
      <path d="M9 4.5 L9 17.2 M15 6.8 L15 19.5" />
    </Svg>
  );
}

export function DiaryIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 4.5 L17.5 4.2 C18.5 4.2 19 4.9 19 5.8 L19 19.3 C19 19.9 18.5 20 17.8 20 L5.5 20 C5 20 4.6 19.6 4.6 19 Z" />
      <path d="M5 4.5 L5 19 M8.5 8.5 L15.5 8.3 M8.5 12 L15.5 11.8 M8.5 15.5 L13 15.4" />
    </Svg>
  );
}

export function RouteIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <path d="M8 17 C12.5 16.5 12 12 15.5 11.5 C17.5 11.2 16.4 8 16 8" strokeDasharray="2 3" />
    </Svg>
  );
}

export function FeedIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 5.5 L19 5.2 L19 18.8 L5 19 Z" />
      <path d="M8 9.2 L16 9 M8 12.4 L16 12.2 M8 15.6 L13 15.4" />
    </Svg>
  );
}

export function FriendsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8.5" cy="8" r="3" />
      <circle cx="16.5" cy="9" r="2.4" />
      <path d="M3.2 19 C3.6 15 5.8 13.2 8.6 13.2 C11.4 13.2 13.5 15 13.9 19" />
      <path d="M15 14 C17.8 14 20.2 15.6 20.8 18.6" />
    </Svg>
  );
}

export function MeetupIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.8 C9.2 3.8 7 6 7 8.8 C7 12.6 12 18 12 18 C12 18 17 12.6 17 8.8 C17 6 14.8 3.8 12 3.8 Z" />
      <circle cx="12" cy="8.8" r="1.8" />
      <path d="M3.5 20.2 C4.2 18 5.6 16.8 7.4 16.6 M20.5 20.2 C19.8 18 18.4 16.8 16.6 16.6" />
    </Svg>
  );
}

export function ProfileIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 20 C5.4 15.8 8.2 13.8 12 13.8 C15.8 13.8 18.6 15.8 19 20" />
    </Svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10.6" cy="10.6" r="6.2" />
      <path d="M15.4 15.4 L20 20" />
    </Svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5 L12 19 M5 12 L19 12" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6 L18 18 M18 6 L6 18" />
    </Svg>
  );
}

export function EditIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 19 L5.8 15.4 L15.8 5.4 C16.4 4.8 17.4 4.8 18 5.4 L18.6 6 C19.2 6.6 19.2 7.6 18.6 8.2 L8.6 18.2 Z" />
      <path d="M14.2 7 L17 9.8" />
    </Svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 7 L19 7 M9.5 7 L9.8 4.8 L14.2 4.8 L14.5 7" />
      <path d="M6.8 7 L7.6 19.5 L16.4 19.5 L17.2 7" />
      <path d="M10.2 10.5 L10.4 16.2 M13.8 10.5 L13.6 16.2" />
    </Svg>
  );
}

export function HeartIcon({ filled, ...props }: IconProps & { filled?: boolean }) {
  return (
    <Svg {...props} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 19.5 C12 19.5 4.5 15 4.5 9.6 C4.5 7 6.4 5.2 8.7 5.2 C10.3 5.2 11.4 6.1 12 7.2 C12.6 6.1 13.7 5.2 15.3 5.2 C17.6 5.2 19.5 7 19.5 9.6 C19.5 15 12 19.5 12 19.5 Z" />
    </Svg>
  );
}

export function BookmarkIcon({ filled, ...props }: IconProps & { filled?: boolean }) {
  return (
    <Svg {...props} fill={filled ? 'currentColor' : 'none'}>
      <path d="M6.5 4.8 L17.5 4.6 L17.5 19.8 L12 15.8 L6.5 19.8 Z" />
    </Svg>
  );
}

export function FlagIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 20 L6 4.5 M6 5 L17.5 7.2 L6 10.2" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12.5 L10 17.5 L19.5 6.5" />
    </Svg>
  );
}

export function TransportIcon({ transport, ...props }: IconProps & { transport: Transport }) {
  switch (transport) {
    case 'train':
      return (
        <Svg {...props}>
          <rect x="5" y="4" width="14" height="13" rx="2.5" />
          <path d="M5 11 L19 11 M9.5 7.2 L9.6 7.3 M14.4 7.2 L14.5 7.3" />
          <circle cx="9" cy="14" r="0.9" fill="currentColor" />
          <circle cx="15" cy="14" r="0.9" fill="currentColor" />
          <path d="M8 20 L9.5 17.2 M16 20 L14.5 17.2" />
        </Svg>
      );
    case 'bus':
      return (
        <Svg {...props}>
          <rect x="4" y="5" width="16" height="12" rx="2.5" />
          <path d="M4 12 L20 12 M7 5 L7 12 M17 5 L17 12" />
          <circle cx="7.5" cy="18.5" r="1.6" />
          <circle cx="16.5" cy="18.5" r="1.6" />
        </Svg>
      );
    case 'flight':
      return (
        <Svg {...props}>
          <path d="M3.5 14 L20.5 6.5 L15.5 18 L11.5 13 L8 15.5 L8.4 11.8 Z" />
          <path d="M8.4 11.8 L14 10.6" />
        </Svg>
      );
    case 'car':
      return (
        <Svg {...props}>
          <path d="M4 15 L5.2 10 C5.5 8.8 6.3 8.2 7.3 8.2 L16.7 8.2 C17.7 8.2 18.5 8.8 18.8 10 L20 15" />
          <path d="M3.8 15 L20.2 15 L20.2 18 L17.6 18 M6.4 18 L3.8 18 L3.8 15" />
          <circle cx="7.2" cy="18" r="1.8" />
          <circle cx="16.8" cy="18" r="1.8" />
        </Svg>
      );
    case 'bike':
      return (
        <Svg {...props}>
          <circle cx="6" cy="16" r="3.4" />
          <circle cx="18" cy="16" r="3.4" />
          <path d="M6 16 L10 8.5 L15 16 M10 8.5 L13.5 8.5 M15 16 L14 8.5 L17 8.5" />
        </Svg>
      );
    case 'walk':
      return (
        <Svg {...props}>
          <circle cx="12.6" cy="4.8" r="1.9" />
          <path d="M12.2 8.5 L10 13.5 L7.6 20 M12.8 9 L15.2 12 L18 12.6 M11 13 L13.8 16.5 L14 20" />
        </Svg>
      );
    default:
      return (
        <Svg {...props}>
          <circle cx="12" cy="12" r="7.8" />
          <path d="M8.5 12 L15.5 12 M12 8.5 L12 15.5" />
        </Svg>
      );
  }
}
