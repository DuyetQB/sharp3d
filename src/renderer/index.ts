/**
 * Renderer facade layer.
 * Keeps rendering-specific implementation imports scoped under /renderer.
 */
export { buildLocalGeometry, isBooleanGeometry } from "@/rendering/build-mesh-geometry";
export { evaluateBooleanGeometry } from "@/rendering/evaluate-boolean";
export { computeWorldMatrix4 } from "@/rendering/world-matrix";
