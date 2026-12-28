import { useState } from 'react';
import { Button } from './Button';

interface DeleteButtonProps {
  label: string;
  /** What will be lost, shown before the second tap */
  warning: string;
  onDelete: () => void;
}

/** Asks once more before deleting. */
export function DeleteButton({ label, warning, onDelete }: DeleteButtonProps) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <Button variant="dangerText" className="w-full" onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }
  return (
    <div role="alert" className="rounded-2xl bg-red-50 p-4">
      <p className="mb-3 text-sm text-red-900">{warning}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setAsking(false)}>
          Keep
        </Button>
        <Button variant="danger" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </div>
  );
}
