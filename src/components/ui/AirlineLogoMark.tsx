import { AIRLINES, type AirlineId } from '../../config/airlines';

interface AirlineLogoMarkProps {
  airlineId: AirlineId;
  size?: number;
  variant?: 'icon' | 'wordmark';
  className?: string;
}

export function AirlineLogoMark({
  airlineId,
  size = 28,
  variant = 'icon',
  className = '',
}: AirlineLogoMarkProps) {
  const airline = AIRLINES[airlineId];

  if (variant === 'wordmark') {
    const isMax = airlineId === 'max';
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-white px-2.5 py-1 shadow-sm shrink-0 overflow-hidden ${className}`}
        style={{ height: size, minWidth: Math.round(size * 2.9) }}
      >
        <img
          src={airline.logos.wordmark}
          alt={`${airline.name} official logo`}
          className={`h-full w-auto object-contain ${isMax ? 'scale-[1.45]' : ''}`}
          draggable={false}
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-white p-0.5 shadow-sm ring-1 ring-black/10 shrink-0 overflow-hidden ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={airline.logos.icon}
        alt={`${airline.name} emblem`}
        className="w-full h-full object-contain rounded-full"
        draggable={false}
      />
    </span>
  );
}
