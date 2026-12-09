import { providerColor, providerLabel } from "@/lib/providers";

export function ProviderChip({ name, large }: { name: string; large?: boolean }) {
  const label = providerLabel(name);
  return (
    <span className={large ? "chip chip-lg" : "chip"} style={{ "--c": providerColor(label) } as React.CSSProperties}>
      <i />
      {label}
    </span>
  );
}
