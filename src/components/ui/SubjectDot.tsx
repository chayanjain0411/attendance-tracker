export function SubjectDot({ color }: { color: string }) {
  return (
    <span
      className="block size-3 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
      aria-hidden
    />
  );
}
