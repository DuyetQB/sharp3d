import { nanoid } from "nanoid";
import type { SceneDocument } from "../schema";
import { PROJECT_FORMAT_VERSION } from "../schema";

export function createEmptyDocument(): SceneDocument {
  return {
    formatVersion: PROJECT_FORMAT_VERSION,
    rootIds: [],
    nodesById: {},
  };
}

/** One empty root group — typical startup document. */
export function createInitialDocument(): SceneDocument {
  const id = nanoid(8);
  return {
    formatVersion: PROJECT_FORMAT_VERSION,
    rootIds: [id],
    nodesById: {
      [id]: {
        id,
        type: "group",
        name: "Scene",
        parentId: null,
        visible: true,
        locked: false,
        transform: {
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
        },
        childIds: [],
      },
    },
  };
}
