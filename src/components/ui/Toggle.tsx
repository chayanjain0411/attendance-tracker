interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="grid h-11 w-14 shrink-0 place-items-center"
    >
      <span
        className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${checked ? 'bg-emerald-600' : 'bg-zinc-300'}`}
      >
        <span
          className={`size-6 rounded-full bg-white shadow-sm transition-transform ${checked ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  );
}
