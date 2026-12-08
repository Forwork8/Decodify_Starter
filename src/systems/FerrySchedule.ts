export const BOARDING_MS = 1700;
export const WARNING_MS = 800;
export const DOCK_MS = BOARDING_MS + WARNING_MS;

export function ferryPosition(elapsed: number, travel: number) {
  const time = elapsed % (2 * (DOCK_MS + travel));
  const returning = time >= DOCK_MS + travel;
  const leg = time - (returning ? DOCK_MS + travel : 0);
  const docked = leg < DOCK_MS;
  const remaining = docked ? DOCK_MS - leg : 0;
  const progress = Math.max(0, (leg - DOCK_MS) / travel);
  return { returning, docked, remaining, position: returning ? 1 - progress : progress };
}
