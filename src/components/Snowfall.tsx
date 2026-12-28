import type { CSSProperties } from 'react';

interface FlakeSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  color: string;
  kind: 'dot' | 'star' | 'flake';
}

const FLAKES: FlakeSpec[] = [
  { left: '4%', size: 12, duration: '18s', delay: '-2s', drift: '26px', opacity: 0.55, color: '#cfe6f7', kind: 'flake' },
  { left: '12%', size: 7, duration: '14s', delay: '-7s', drift: '-18px', opacity: 0.6, color: '#f5d2df', kind: 'dot' },
  { left: '21%', size: 11, duration: '21s', delay: '-11s', drift: '30px', opacity: 0.5, color: '#e6c989', kind: 'star' },
  { left: '31%', size: 14, duration: '19s', delay: '-4s', drift: '-24px', opacity: 0.45, color: '#d8cef3', kind: 'flake' },
  { left: '41%', size: 6, duration: '15s', delay: '-9s', drift: '20px', opacity: 0.55, color: '#c8eadb', kind: 'dot' },
  { left: '52%', size: 13, duration: '22s', delay: '-1s', drift: '-22px', opacity: 0.48, color: '#cfe6f7', kind: 'flake' },
  { left: '61%', size: 10, duration: '17s', delay: '-13s', drift: '28px', opacity: 0.45, color: '#e6c989', kind: 'star' },
  { left: '70%', size: 7, duration: '16s', delay: '-5s', drift: '-20px', opacity: 0.55, color: '#f5d2df', kind: 'dot' },
  { left: '79%', size: 14, duration: '20s', delay: '-14s', drift: '22px', opacity: 0.46, color: '#d8cef3', kind: 'flake' },
  { left: '88%', size: 10, duration: '18s', delay: '-6s', drift: '-26px', opacity: 0.5, color: '#e6c989', kind: 'star' },
  { left: '95%', size: 12, duration: '23s', delay: '-10s', drift: '-16px', opacity: 0.48, color: '#c8eadb', kind: 'flake' },
  { left: '16%', size: 11, duration: '24s', delay: '-16s', drift: '18px', opacity: 0.42, color: '#cfe6f7', kind: 'flake' },
  { left: '47%', size: 8, duration: '19s', delay: '-12s', drift: '-14px', opacity: 0.45, color: '#f5d2df', kind: 'dot' },
  { left: '84%', size: 6, duration: '15s', delay: '-3s', drift: '16px', opacity: 0.52, color: '#c8eadb', kind: 'dot' },
];

export function Snowfall({ intensity = 'subtle' }: { intensity?: 'subtle' | 'festive' }) {
  const items = intensity === 'festive' ? FLAKES : FLAKES.slice(0, 10);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {items.map((flake, idx) => {
        const style = {
          '--flake-left': flake.left,
          '--flake-duration': flake.duration,
          '--flake-delay': flake.delay,
          '--flake-drift': flake.drift,
          '--flake-opacity': String(intensity === 'festive' ? Math.min(flake.opacity + 0.15, 0.8) : flake.opacity),
          color: flake.color,
        } as CSSProperties;

        return (
          <span key={idx} className="snowflake-item" style={style}>
            {flake.kind === 'dot' && (
              <svg width={flake.size} height={flake.size} viewBox="0 0 10 10" fill="currentColor">
                <circle cx="5" cy="5" r="4" />
              </svg>
            )}
            {flake.kind === 'star' && (
              <svg width={flake.size} height={flake.size} viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1l1.8 4.9L15 8l-5.2 2.1L8 15l-1.8-4.9L1 8l5.2-2.1L8 1z" />
              </svg>
            )}
            {flake.kind === 'flake' && (
              <svg
                width={flake.size}
                height={flake.size}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
              </svg>
            )}
          </span>
        );
      })}
    </div>
  );
}
