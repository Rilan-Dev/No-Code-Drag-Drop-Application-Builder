import { mockComponentDefinitions, mockProjects } from "./mock-data"
import type { ComponentDefinition } from "@/types/editor"

type ProjectRecord = (typeof mockProjects)[number]

// Keep a single shared in-memory store across all API routes
const globalStore = globalThis as unknown as {
  __componentStore?: ComponentDefinition[]
  __projectStore?: ProjectRecord[]
}

if (!globalStore.__componentStore) {
  globalStore.__componentStore = [...mockComponentDefinitions]
}

if (!globalStore.__projectStore) {
  globalStore.__projectStore = [...mockProjects]
}

export const componentStore = globalStore.__componentStore
export const projectStore = globalStore.__projectStore
