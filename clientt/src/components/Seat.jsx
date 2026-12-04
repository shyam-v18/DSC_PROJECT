// clientt/src/components/Seat.jsx
const stateClass = {
  AVAILABLE:
    'bg-seat-available hover:bg-neutral-600 text-neutral-200 cursor-pointer',
  BOOKED: 'bg-seat-booked text-neutral-500 cursor-not-allowed',
  BLOCKED: 'bg-seat-blocked text-neutral-600 cursor-not-allowed',
  RESERVED: 'bg-yellow-900/60 text-yellow-300 cursor-not-allowed',
  SELECTED: 'bg-seat-selected text-black font-bold cursor-pointer',
};

export default function Seat({
  seat,
  selected = false,
  onClick,
  disabled = false,
  size = 'md',
}) {
  const effective = selected ? 'SELECTED' : seat.state;
  const isDisabled =
    disabled || (seat.state !== 'AVAILABLE' && !selected);

  const sizes = {
    sm: 'w-6 h-6 text-[9px]',
    md: 'w-8 h-8 text-[10px]',
    lg: 'w-10 h-10 text-xs',
  };

  return (
    <button
      type="button"
      onClick={() => !isDisabled && onClick?.(seat)}
      disabled={isDisabled}
      title={`${seat.seatNumber} · ${seat.state}`}
      className={`${sizes[size]} rounded-sm flex items-center justify-center font-medium select-none transition ${stateClass[effective]}`}
    >
      {seat.seatNumber}
    </button>
  );
}