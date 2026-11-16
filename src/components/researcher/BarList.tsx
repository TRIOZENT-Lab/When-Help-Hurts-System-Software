import { ProgressBar } from "@/components/shared/primitives";

export function BarList({ items }: { items: { label: string; value: number }[] }) {
  return (
    <ul className="space-y-4">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1.5 flex justify-between text-sm"><span>{i.label}</span><span className="tabular-nums text-fg-muted">{i.value}%</span></div>
          <ProgressBar value={i.value} label={i.label} />
        </li>
      ))}
    </ul>
  );
}
