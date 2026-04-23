/**
 * Sharp3D core engine — pure TypeScript.
 * No React / Three imports. Safe to reuse from native shells (iOS, desktop).
 */

export * from "./schema";
export * from "./document/empty-document";
export * from "./document/queries";
export * from "./document/mutations";
export * from "./migration/v1-to-v2";
export * from "./sketch/from-primitives";
export * from "./sketch/constraints";
export * from "./generators/helix";
export * from "./generators/gear";
export * from "./operations/hole";
