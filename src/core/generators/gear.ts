export interface GearParams {
  teeth: number;
  innerRadius: number;
  outerRadius: number;
  toothDepth: number;
}

export interface GearPoint {
  x: number;
  y: number;
}

/**
 * Returns a closed 2D profile in CCW order.
 * The profile alternates between base and tip points for each tooth.
 */
export function buildGearProfile(params: GearParams): GearPoint[] {
  const teeth = Math.max(3, Math.floor(params.teeth));
  const inner = Math.max(0.05, params.innerRadius);
  const outer = Math.max(inner + 0.01, params.outerRadius);
  const tip = Math.max(inner + 0.01, outer + Math.max(0, params.toothDepth));

  const points: GearPoint[] = [];
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.35;
    const a2 = a0 + step * 0.65;
    const a3 = a0 + step;

    points.push(polar(inner, a0));
    points.push(polar(outer, a1));
    points.push(polar(tip, a2));
    points.push(polar(inner, a3));
  }

  return points;
}

function polar(r: number, a: number): GearPoint {
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}
