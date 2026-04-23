import { create } from "zustand";

/** Mock monetization / plan limits (client-side only). */
const FREE_MAX_MESH_OBJECTS = 100;
const FREE_MAX_CLOUD_PROJECTS = 5;

interface ProductState {
  /** Mock logged-in user (no real auth). */
  user: { id: string; email: string } | null;
  loginMock: () => void;
  logoutMock: () => void;

  /** In-memory “cloud” project slots. */
  cloudProjectCount: number;
  incrementCloudProjects: () => boolean;
}

export const useProductStore = create<ProductState>((set, get) => ({
  user: null,
  loginMock: () =>
    set({ user: { id: "user_demo", email: "designer@sharp3d.local" } }),
  logoutMock: () => set({ user: null }),

  cloudProjectCount: 0,
  incrementCloudProjects: () => {
    const n = get().cloudProjectCount;
    if (n >= FREE_MAX_CLOUD_PROJECTS) return false;
    set({ cloudProjectCount: n + 1 });
    return true;
  },
}));

export function canAddMeshNode(meshCount: number): boolean {
  return meshCount < FREE_MAX_MESH_OBJECTS;
}

export function canSaveCloudProject(): boolean {
  return useProductStore.getState().cloudProjectCount < FREE_MAX_CLOUD_PROJECTS;
}
