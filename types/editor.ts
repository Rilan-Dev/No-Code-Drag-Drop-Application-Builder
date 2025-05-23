export type EditorMode = "design" | "code" | "logic" | "preview"

export interface PageData {
  id: string
  name: string
  path: string
}

export interface ComponentData {
  id: string
  type: string
  props: Record<string, any>
  children: string[]
  style: Record<string, any>
  parentId: string | null
  pageId: string
}

export interface ComponentDefinition {
  type: string
  category: string
  label: string
  icon: string
  defaultProps: Record<string, any>
  propDefinitions: PropDefinition[]
  allowChildren: boolean
  code?: string // For custom components
}

export interface PropDefinition {
  name: string
  type: "string" | "number" | "boolean" | "select" | "color" | "event"
  label: string
  defaultValue?: any
  options?: string[]
}

export interface DraggableItem {
  type: string
  component: ComponentDefinition
}
