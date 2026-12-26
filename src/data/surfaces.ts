import type { SurfaceId } from '../sim/types.ts';
/** bounce: energy kept, grip: horizontal loss per hit, roll: rolling drag, stick: how readily things adhere */
export const SURFACES: Record<SurfaceId, { bounce: number; grip: number; roll: number; stick: number; label: string }> = {
  tile: { bounce: 1.0, grip: 0.12, roll: 1.3, stick: 0.9, label: 'Tile' },
  grass: { bounce: 0.55, grip: 0.32, roll: 4.2, stick: 0.75, label: 'Grass' },
  track: { bounce: 0.85, grip: 0.24, roll: 2.6, stick: 1.0, label: 'Track' },
  sand: { bounce: 0.16, grip: 0.62, roll: 9, stick: 1.3, label: 'Sand' },
  snow: { bounce: 0.24, grip: 0.45, roll: 5.5, stick: 1.2, label: 'Snow' },
  wood: { bounce: 0.95, grip: 0.16, roll: 1.8, stick: 0.95, label: 'Hardwood' },
  concrete: { bounce: 0.95, grip: 0.24, roll: 2.4, stick: 0.8, label: 'Concrete' },
  water: { bounce: 0.05, grip: 0.95, roll: 20, stick: 3, label: 'Water' },
  trampoline: { bounce: 2.4, grip: 0.04, roll: 2, stick: 0, label: 'Trampoline' },
  carpet: { bounce: 0.35, grip: 0.45, roll: 6, stick: 1.4, label: 'Carpet' },
  metal: { bounce: 1.1, grip: 0.08, roll: 1.2, stick: 0.7, label: 'Metal' },
  glue: { bounce: 0, grip: 1, roll: 30, stick: 99, label: 'Glue' },
  ice: { bounce: 0.9, grip: 0.03, roll: 0.35, stick: 0.3, label: 'Ice' },
};
