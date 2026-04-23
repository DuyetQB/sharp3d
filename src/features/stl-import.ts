/**
 * Minimal ASCII STL parser → triangle soup for `buffer` mesh nodes.
 */

export function parseAsciiStl(text: string): {
  positions: number[];
  indices: number[];
} | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  if (!lines.some((l) => l.toLowerCase().startsWith("facet"))) {
    return null;
  }

  const positions: number[] = [];
  const indices: number[] = [];
  let i = 0;

  const pushVert = (x: number, y: number, z: number) => {
    positions.push(x, y, z);
    indices.push(i);
    i += 1;
  };

  let j = 0;
  while (j < lines.length) {
    const line = lines[j]!;
    if (!line.toLowerCase().startsWith("facet")) {
      j += 1;
      continue;
    }
    const verts: [number, number, number][] = [];
    j += 1;
    while (j < lines.length && verts.length < 3) {
      const vline = lines[j]!;
      if (vline.toLowerCase().startsWith("vertex")) {
        const parts = vline.split(/\s+/).slice(1).map(parseFloat);
        if (parts.length >= 3 && parts.every((n) => !Number.isNaN(n))) {
          verts.push([parts[0]!, parts[1]!, parts[2]!]);
        }
      }
      j += 1;
    }
    if (verts.length === 3) {
      for (const v of verts) pushVert(v[0], v[1], v[2]);
    }
  }

  return positions.length ? { positions, indices } : null;
}
