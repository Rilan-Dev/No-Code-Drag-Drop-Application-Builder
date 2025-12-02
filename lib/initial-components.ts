import type { ComponentDefinition } from "@/types/editor"
import { mockComponentDefinitions } from "./mock-data"

// Convert array to object for backward compatibility
export const initialComponents: Record<string, ComponentDefinition> = mockComponentDefinitions.reduce(
  (acc, component) => {
    acc[component.type] = component
    return acc
  },
  {} as Record<string, ComponentDefinition>,
)

// Export the array version for API usage
export { mockComponentDefinitions as componentDefinitionsArray }
