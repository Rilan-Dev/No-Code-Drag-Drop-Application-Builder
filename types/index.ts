// Central TypeScript interface definitions for the entire application
// Replaces and extends the existing types/editor.ts file

// ============ CORE EDITOR TYPES ============

export type EditorMode = "design" | "code" | "logic" | "preview"

export interface PageData {
  id: string
  name: string
  path: string
}

export interface ComponentData {
  id: string
  type: string
  props: Record<string, unknown> // Replaced 'any' with 'unknown'
  children: string[]
  style: Record<string, unknown> // Replaced 'any' with 'unknown'
  parentId: string | null
  pageId: string
}

export interface ComponentDefinition {
  type: string
  category: string
  label: string
  icon: string
  defaultProps: Record<string, unknown> // Replaced 'any' with 'unknown'
  propDefinitions: PropDefinition[]
  allowChildren: boolean
  code?: string // For custom components
}

export interface PropDefinition {
  name: string
  type: "string" | "number" | "boolean" | "select" | "color" | "event"
  label: string
  defaultValue?: unknown // Replaced 'any' with 'unknown'
  options?: string[]
}

export interface DraggableItem {
  type: string
  component: ComponentDefinition
}

// ============ EDITOR STATE TYPES ============

export interface EditorState {
  components: ComponentData[]
  selectedComponent: string | null
  currentPageId: string
  pages: PageData[]
  mode: EditorMode
  isDragging: boolean
  zoom: number
  showPropertiesPanel: boolean
  customComponents: ComponentDefinition[]
}

export interface HistoryState {
  components: ComponentData[]
  timestamp: number
  description?: string
}

export interface EditorContextType {
  // State
  mode: EditorMode
  pages: PageData[]
  currentPageId: string
  components: ComponentData[]
  selectedComponentId: string | null
  isDragging: boolean
  zoom: number
  showPropertiesPanel: boolean
  customComponents: ComponentDefinition[]

  // Actions
  setMode: (mode: EditorMode) => void
  selectComponent: (id: string | null) => void
  addComponent: (type: string, parentId?: string | null) => string
  updateComponent: (id: string, updates: Partial<ComponentData>) => void
  removeComponent: (id: string) => void
  moveComponent: (id: string, newParentId: string | null) => void
  reorderComponent: (id: string, direction: "up" | "down" | "left" | "right") => void
  addPage: (name: string) => void
  switchPage: (id: string) => void
  setIsDragging: (isDragging: boolean) => void
  setZoom: (zoom: number) => void
  setShowPropertiesPanel: (show: boolean) => void
  setCustomComponents: (components: ComponentDefinition[]) => void
  addCustomComponent: (component: ComponentDefinition) => void
  updateCanvasFromCode: (components: ComponentData[]) => void

  // History
  history: {
    undo: () => void
    redo: () => void
    canUndo: boolean
    canRedo: boolean
  }

  // Refs
  canvasRef: React.RefObject<HTMLDivElement>
}

// ============ API TYPES ============

export interface ApiResponse<T = unknown> {
  data: T
  success: boolean
  message?: string
  error?: string
  errors?: string[]
  total?: number
}

export interface ApiError {
  code: string
  message: string
  details?: Record<string, unknown>
  statusCode?: number
}

export interface PaginationParams {
  page?: number
  limit?: number
  offset?: number
}

export interface ComponentSearchParams extends PaginationParams {
  category?: string
  search?: string
}

export interface Project {
  id: string
  name: string
  description?: string
  created_at: string
  updated_at: string
}

export interface CreateProjectRequest {
  name: string
  description?: string
}

export interface UpdateProjectRequest {
  name?: string
  description?: string
}

// ============ JSX PARSING TYPES ============

export interface ParsedComponent {
  id: string
  type: string
  props: Record<string, unknown>
  children: ParsedComponent[]
  parentId: string | null
  pageId: string
}

export interface JsxParseError {
  message: string
  line?: number
  column?: number
  type: 'syntax' | 'semantic' | 'validation'
}

export interface ParseResult {
  components: ParsedComponent[]
  errors: JsxParseError[]
  warnings: string[]
}

// ============ ERROR HANDLING TYPES ============

export interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
  errorInfo?: React.ErrorInfo
  errorId?: string
}

export interface ErrorReport {
  id: string
  timestamp: number
  error: Error
  errorInfo?: React.ErrorInfo
  userAgent: string
  url: string
  componentStack?: string
  context?: Record<string, unknown>
}

// ============ LOGGING TYPES ============

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogEntry {
  level: LogLevel
  message: string
  timestamp: number
  context?: Record<string, unknown>
  error?: Error
  component?: string
  action?: string
}

export interface Logger {
  debug: (message: string, context?: Record<string, unknown>) => void
  info: (message: string, context?: Record<string, unknown>) => void
  warn: (message: string, context?: Record<string, unknown>) => void
  error: (message: string, error?: Error, context?: Record<string, unknown>) => void
}

// ============ CONFIGURATION TYPES ============

export interface ApplicationConfig {
  environment: 'development' | 'production' | 'test'
  apiBaseUrl: string
  enableDebugMode: boolean
  enableErrorReporting: boolean
  logLevel: LogLevel
  features: {
    enableAnalytics: boolean
    enableCollaboration: boolean
    enableAdvancedComponents: boolean
  }
}

// ============ COMPONENT CONFIGURATOR TYPES ============

export interface PropertyEditorProps {
  propDefinition: PropDefinition
  value: unknown
  onChange: (value: unknown) => void
  disabled?: boolean
  error?: string
}

export interface PropertyType {
  name: string
  component: React.ComponentType<PropertyEditorProps>
  validator: (value: unknown) => ValidationResult
  defaultValue: unknown
}

export interface ValidationResult {
  isValid: boolean
  error?: string
}

export interface ConfiguratorState {
  componentId: string | null
  isDirty: boolean
  errors: Record<string, string>
  touchedProps: Set<string>
}

// ============ CANVAS TYPES ============

export interface CanvasDropTarget {
  componentId: string | null
  index: number
  rect: DOMRect
}

export interface DragState {
  isDragging: boolean
  draggedComponentId?: string
  draggedComponentType?: string
  dropTarget?: CanvasDropTarget
  previewPosition?: { x: number; y: number }
}

export interface CanvasInteraction {
  type: 'select' | 'drag' | 'resize' | 'move'
  componentId?: string
  startPosition?: { x: number; y: number }
  currentPosition?: { x: number; y: number }
}

// ============ CODE EDITOR TYPES ============

export interface CodeEditorState {
  code: string
  language: string
  isValid: boolean
  parseErrors: JsxParseError[]
  isDirty: boolean
  isGeneratingPreview: boolean
}

export interface EditorTheme {
  name: string
  backgroundColor: string
  foregroundColor: string
  keywords: string
  strings: string
  numbers: string
  comments: string
}

// ============ VALIDATION TYPES ============

export interface ValidationRule {
  name: string
  validator: (value: unknown) => ValidationResult
  required?: boolean
}

export interface ComponentValidationSchema {
  type: string
  rules: ValidationRule[]
  children?: {
    maxCount?: number
    allowedTypes?: string[]
  }
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

// ============ PERFORMANCE TYPES ============

export interface PerformanceMetrics {
  componentRenderTime: number
  dragOperationTime: number
  parseTime: number
  memoryUsage: number
  componentCount: number
}

export interface PerformanceConfig {
  enableVirtualization: boolean
  maxComponentsBeforeVirtualization: number
  debounceDelay: number
  throttleDelay: number
}

// ============ UTILITY TYPES ============

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>
export type RequiredBy<T, K extends keyof T> = T & Required<Pick<T, K>>
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

export type ComponentEvent = 'add' | 'update' | 'remove' | 'move' | 'select' | 'deselect'
export type DragEvent = 'start' | 'move' | 'end' | 'cancel' | 'drop'

// Legacy exports for backward compatibility
// These will be deprecated and removed in a future release
export type { PageData as LegacyPageData } from './editor'
export type { ComponentData as LegacyComponentData } from './editor'
export type { ComponentDefinition as LegacyComponentDefinition } from './editor'
export type { PropDefinition as LegacyPropDefinition } from './editor'
export type { DraggableItem as LegacyDraggableItem } from './editor'