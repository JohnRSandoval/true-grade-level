export function ProgressBar({ value, label }: { value: number; label: string }) {
  return <progress className="oc-progress" aria-label={label} max={100} value={value} />;
}
