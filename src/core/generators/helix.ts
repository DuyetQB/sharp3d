export interface HelixParams {
  radius: number;
  height: number;
  turns: number;
  tube: number;
  radialSegments: number;
  tubularSegments: number;
}

export interface HelixPoint {
  x: number;
  y: number;
  z: number;
}

export function buildHelixPoints(params: HelixParams): HelixPoint[] {
  const turns = Math.max(0.1, params.turns);
  const samples = Math.max(16, Math.floor(params.tubularSegments));
  const height = Math.max(0.01, params.height);
  const radius = Math.max(0.01, params.radius);
  const totalAngle = turns * Math.PI * 2;
  const pitch = height / totalAngle;
  const out: HelixPoint[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * totalAngle;
    out.push({
      x: radius * Math.cos(t),
      y: radius * Math.sin(t),
      z: pitch * t - height / 2,
    });
  }
  return out;
}
