import type {ReactNode} from 'react';

type Props = {
  target: string;
  step: number;
  disabled?: boolean;
  onRotate: (degrees: number) => void;
  children?: ReactNode;
};

export default function RotationArrows({target, step, disabled, onRotate, children}: Props) {
  function arrow(direction: -1 | 1) {
    const name = 'Rotate ' + target + (direction === 1 ? ' clockwise' : ' counterclockwise');
    return (
      <button type="button" disabled={disabled} aria-label={name}
        title={name + ' ' + step + '°'} onClick={() => onRotate(direction * step)}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g transform={direction === -1 ? 'translate(24 0) scale(-1 1)' : undefined}>
            <path d="M20 9a8.5 8.5 0 1 0 0 6M20 3v6h-6"/>
          </g>
        </svg>
      </button>
    );
  }
  return <div className="rotation-arrows" role="group" aria-label={'Rotate ' + target}>
    {arrow(-1)}{children}{arrow(1)}
  </div>;
}
