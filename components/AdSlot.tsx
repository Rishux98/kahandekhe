/**
 * Placeholder ad slot at the sizes from the design.
 * When AdSense is approved, swap the inside for the ad unit; keep the fixed
 * size so the page doesn't jump when the ad loads (good for Core Web Vitals).
 */
export function AdSlot({ w, h, label, className }: { w: number; h: number; label: string; className?: string }) {
  return (
    <aside className={`ad ${className ?? ""}`} style={{ width: w, height: h, alignSelf: "center" }} aria-label="Advertisement">
      Advertisement
      <small>{label}</small>
    </aside>
  );
}
