// @ts-nocheck
"use client"

import type React from "react"

import { createContext, useContext, useState, useCallback, useRef, type ReactNode, useEffect } from "react"
import { v4 as uuidv4 } from "uuid"
import type { ComponentData, EditorMode, PageData, ComponentDefinition } from "@/types/editor"
import { componentAPI } from "@/lib/api-client"
import { initialComponents } from "@/lib/initial-components"

interface EditorContextType {
  mode: EditorMode
  setMode: (mode: EditorMode) => void
  pages: PageData[]
  currentPageId: string
  components: ComponentData[]
  selectedComponentId: string | null
  addComponent: (type: string, parentId?: string | null) => string
  updateComponent: (id: string, updates: Partial<ComponentData>) => void
  removeComponent: (id: string) => void
  selectComponent: (id: string | null) => void
  addPage: (name: string) => void
  switchPage: (id: string) => void
  canvasRef: React.RefObject<HTMLDivElement>
  isDragging: boolean
  setIsDragging: (isDragging: boolean) => void
  zoom: number
  setZoom: (zoom: number) => void
  moveComponent: (id: string, newParentId: string | null) => void
  reorderComponent: (id: string, direction: "up" | "down" | "left" | "right") => void
  history: {
    undo: () => void
    redo: () => void
    canUndo: boolean
    canRedo: boolean
  }
  showPropertiesPanel: boolean
  setShowPropertiesPanel: (show: boolean) => void
  customComponents: ComponentDefinition[]
  setCustomComponents: (components: ComponentDefinition[]) => void
  addCustomComponent: (component: ComponentDefinition) => void
  updateCanvasFromCode: (components: ComponentData[]) => void
  unsavedComponentTypes: string[]
  markUnsavedComponentTypes: (types: string[]) => void
  saveComponentFromInstance: (component: ComponentData) => Promise<void>
}

const EditorContext = createContext<EditorContextType | undefined>(undefined)

export function EditorProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<EditorMode>("design")
  const [isDragging, setIsDragging] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [showPropertiesPanel, setShowPropertiesPanel] = useState(false)

  // Initialize with a default page
  const [pages, setPages] = useState<PageData[]>([{ id: "page-1", name: "Home", path: "/" }])
  const [currentPageId, setCurrentPageId] = useState("page-1")

  // Component state
  const [components, setComponents] = useState<ComponentData[]>([])
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null)

  // Custom components from API
  const [customComponents, setCustomComponents] = useState<ComponentDefinition[]>([])
  const [unsavedComponentTypes, setUnsavedComponentTypes] = useState<string[]>([])

  // History management (tracked per page to avoid cross-page undo side-effects)
  type HistoryEntry = { components: ComponentData[]; pageId: string; timestamp: number }
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const historyIndexRef = useRef(-1)

  const canvasRef = useRef<HTMLDivElement>(null)

  // Load components from API on mount
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const response = await componentAPI.getAll()
        if (response.success) {
          setCustomComponents(response.data)
        }
      } catch (error) {
        console.error("Failed to load components:", error)
      }
    }
    loadComponents()
  }, [])

  // Add custom component
  const addCustomComponent = useCallback((component: ComponentDefinition) => {
    setCustomComponents((prev) => [...prev, component])
  }, [])

  // Keep history index ref in sync
  useEffect(() => {
    historyIndexRef.current = historyIndex
  }, [historyIndex])

  const recordHistory = useCallback(
    (snapshot: ComponentData[]) => {
      setHistory((prev) => {
        const trimmed = prev.slice(0, historyIndexRef.current + 1)
        const entry: HistoryEntry = { components: snapshot, pageId: currentPageId, timestamp: Date.now() }
        const next = [...trimmed, entry]
        const nextIndex = next.length - 1
        historyIndexRef.current = nextIndex
        setHistoryIndex(nextIndex)
        return next
      })
    },
    [currentPageId],
  )

  // Seed initial empty history for the default page
  useEffect(() => {
    if (history.length === 0) {
      recordHistory([])
    }
  }, [history.length, recordHistory])

  // Ensure each page has a baseline history entry
  useEffect(() => {
    const hasHistoryForPage = history.some((entry) => entry.pageId === currentPageId)
    if (!hasHistoryForPage) {
      const pageComponents = components.filter((c) => c.pageId === currentPageId)
      recordHistory(pageComponents)
    }
  }, [components, currentPageId, history, recordHistory])

  const markUnsavedComponentTypes = useCallback((types: string[]) => {
    setUnsavedComponentTypes((prev) => {
      const merged = new Set([...prev, ...types])
      return Array.from(merged)
    })
  }, [])

  const saveComponentFromInstance = useCallback(
    async (component: ComponentData) => {
      if (initialComponents[component.type] || customComponents.some((c) => c.type === component.type)) {
        setUnsavedComponentTypes((prev) => prev.filter((t) => t !== component.type))
        return
      }

      const newDefinition: ComponentDefinition = {
        type: component.type,
        category: "Custom",
        label: component.type,
        icon: "square",
        defaultProps: component.props || {},
        propDefinitions: [],
        allowChildren: component.children.length > 0,
      }

      try {
        const response = await componentAPI.create(newDefinition)
        if (response.success) {
          setCustomComponents((prev) => [...prev, response.data])
          setUnsavedComponentTypes((prev) => prev.filter((t) => t !== component.type))
        }
      } catch (error) {
        console.error("Failed to save component definition:", error)
      }
    },
    [customComponents],
  )

  const applyHistoryEntryToCurrentPage = useCallback(
    (entryIndex: number) => {
      const entry = history[entryIndex]
      if (!entry) return

      setComponents((prev) => {
        const otherPages = prev.filter((c) => c.pageId !== currentPageId)
        const restoredPage = entry.components.filter((c) => c.pageId === currentPageId)
        return [...otherPages, ...restoredPage]
      })

      historyIndexRef.current = entryIndex
      setHistoryIndex(entryIndex)
    },
    [currentPageId, history],
  )

  // Update canvas from code
  const updateCanvasFromCode = useCallback(
    (newComponents: ComponentData[]) => {
      setComponents((prev) => {
        // Keep components from other pages
        const otherPageComponents = prev.filter((c) => c.pageId !== currentPageId)

        // Make sure all new components have the current page ID
        const updatedNewComponents = newComponents.map((c) => ({
          ...c,
          pageId: currentPageId,
        }))

        // Combine with new components
        const updatedComponents = [...otherPageComponents, ...updatedNewComponents]

        recordHistory(updatedComponents)
        return updatedComponents
      })
    },
    [currentPageId, recordHistory],
  )

  // Add component to the canvas
  const addComponent = useCallback(
    (type: string, parentId: string | null = null) => {
      // Find component definition from API-loaded components
      const componentDef = customComponents.find((c) => c.type === type) || initialComponents[type]

      if (!componentDef) {
        console.error(`Component type ${type} not found`)
        return ""
      }

      const newComponentId = uuidv4()
      const newComponent: ComponentData = {
        id: newComponentId,
        type,
        props: { ...componentDef.defaultProps },
        children: [],
        style: {},
        parentId: parentId,
        pageId: currentPageId,
      }

      setComponents((prev) => {
        let newComponents = [...prev, newComponent]

        // If this component has a parent, update the parent's children array
        if (parentId) {
          newComponents = newComponents.map((comp) =>
            comp.id === parentId ? { ...comp, children: [...comp.children, newComponentId] } : comp,
          )
        }

        recordHistory(newComponents)
        return newComponents
      })

      return newComponentId
    },
    [currentPageId, customComponents, recordHistory],
  )

  // Move component to a new parent
  const moveComponent = useCallback(
    (id: string, newParentId: string | null) => {
      setComponents((prev) => {
        // Find the component to move
        const componentToMove = prev.find((c) => c.id === id)
        if (!componentToMove) return prev

        // If this component already has a parent, update the old parent's children
        if (componentToMove.parentId) {
          const oldParent = prev.find((c) => c.id === componentToMove.parentId)
          if (oldParent) {
            prev = prev.map((c) =>
              c.id === oldParent.id ? { ...c, children: c.children.filter((childId) => childId !== id) } : c,
            )
          }
        }

        // Update the component's parentId
        let updatedComponents = prev.map((c) => (c.id === id ? { ...c, parentId: newParentId } : c))

        // If there's a new parent, update its children array
        if (newParentId) {
          updatedComponents = updatedComponents.map((c) =>
            c.id === newParentId ? { ...c, children: [...c.children, id] } : c,
          )
        }

        recordHistory(updatedComponents)
        return updatedComponents
      })
    },
    [recordHistory],
  )

  // Reorder component within its parent
  const reorderComponent = useCallback(
    (id: string, direction: "up" | "down" | "left" | "right") => {
      setComponents((prev) => {
        // Find the component to reorder
        const component = prev.find((c) => c.id === id)
        if (!component) {
          console.error(`Component with id ${id} not found for reordering`)
          return prev
        }

        // Create a new array to hold the updated components
        let updatedComponents = [...prev]

        // If component has a parent, reorder within the parent's children
        if (component.parentId) {
          const parent = prev.find((c) => c.id === component.parentId)
          if (!parent) {
            console.error(`Parent component with id ${component.parentId} not found`)
            return prev
          }

          // Get the index of the component in the parent's children array
          const index = parent.children.indexOf(id)
          if (index === -1) {
            console.error(`Component id ${id} not found in parent's children`)
            return prev
          }

          console.log(
            `Reordering component ${id} in parent ${parent.id}, current index: ${index}, direction: ${direction}`,
          )

          // Create a new children array for the parent
          const newChildren = [...parent.children]

          // Reorder based on direction
          if ((direction === "up" || direction === "left") && index > 0) {
            // Move up/left: swap with the previous component
            console.log(`Moving component ${id} up/left from index ${index} to ${index - 1}`)
            ;[newChildren[index], newChildren[index - 1]] = [newChildren[index - 1], newChildren[index]]
          } else if ((direction === "down" || direction === "right") && index < newChildren.length - 1) {
            // Move down/right: swap with the next component
            console.log(`Moving component ${id} down/right from index ${index} to ${index + 1}`)
            ;[newChildren[index], newChildren[index + 1]] = [newChildren[index + 1], newChildren[index]]
          } else {
            // No change needed
            console.log(
              `Cannot move component ${id} ${direction}, already at the ${direction === "up" || direction === "left" ? "top/left" : "bottom/right"}`,
            )
            return prev
          }

          // Update the parent's children array
          updatedComponents = updatedComponents.map((c) => (c.id === parent.id ? { ...c, children: newChildren } : c))

          console.log(`Updated parent's children:`, newChildren)
        }
        // If component is at the root level, reorder among root components for the current page
        else {
          // Get all root components for the current page
          const rootComponents = prev.filter((c) => !c.parentId && c.pageId === currentPageId)

          // Find the index of the component in the root components
          const index = rootComponents.findIndex((c) => c.id === id)
          if (index === -1) {
            console.error(`Component id ${id} not found in root components`)
            return prev
          }

          console.log(`Reordering root component ${id}, current index: ${index}, direction: ${direction}`)

          // Create a new array of root components
          const newRootComponents = [...rootComponents]

          // Reorder based on direction
          if ((direction === "up" || direction === "left") && index > 0) {
            // Move up/left: swap with the previous component
            console.log(`Moving root component ${id} up/left from index ${index} to ${index - 1}`)
            ;[newRootComponents[index], newRootComponents[index - 1]] = [
              newRootComponents[index - 1],
              newRootComponents[index],
            ]
          } else if ((direction === "down" || direction === "right") && index < newRootComponents.length - 1) {
            // Move down/right: swap with the next component
            console.log(`Moving root component ${id} down/right from index ${index} to ${index + 1}`)
            ;[newRootComponents[index], newRootComponents[index + 1]] = [
              newRootComponents[index + 1],
              newRootComponents[index],
            ]
          } else {
            // No change needed
            console.log(
              `Cannot move root component ${id} ${direction}, already at the ${direction === "up" || direction === "left" ? "top/left" : "bottom/right"}`,
            )
            return prev
          }

          // Replace the root components in the updated components array
          updatedComponents = [
            ...prev.filter((c) => c.parentId || c.pageId !== currentPageId), // Keep all non-root components and components from other pages
            ...newRootComponents, // Add the reordered root components
          ]

          console.log(
            `Updated root components:`,
            newRootComponents.map((c) => c.id),
          )
        }

        recordHistory(updatedComponents)
        // Force a re-render by creating a new array
        return [...updatedComponents]
      })
    },
    [recordHistory, currentPageId],
  )

  // Update component properties
  const updateComponent = useCallback(
    (id: string, updates: Partial<ComponentData>) => {
      setComponents((prev) => {
        const newComponents = prev.map((component) =>
          component.id === id
            ? {
                ...component,
                ...updates,
                props: updates.props ? { ...component.props, ...updates.props } : component.props,
                style: updates.style ? { ...component.style, ...updates.style } : component.style,
                children: updates.children !== undefined ? updates.children : component.children,
              }
            : component,
        )

        recordHistory(newComponents)
        return newComponents
      })
    },
    [recordHistory],
  )

  // Remove component
  const removeComponent = useCallback(
    (id: string) => {
      setComponents((prev) => {
        // Find the component to remove
        const componentToRemove = prev.find((c) => c.id === id)
        if (!componentToRemove) return prev

        // If this component has a parent, update the parent's children
        if (componentToRemove.parentId) {
          const parent = prev.find((c) => c.id === componentToRemove.parentId)
          if (parent) {
            const updatedParent = {
              ...parent,
              children: parent.children.filter((childId) => childId !== id),
            }
            prev = prev.map((c) => (c.id === parent.id ? updatedParent : c))
          }
        }

        // Remove this component and all its children recursively
        const idsToRemove = new Set<string>()

        const collectIdsToRemove = (componentId: string) => {
          idsToRemove.add(componentId)
          const component = prev.find((c) => c.id === componentId)
          if (component) {
            component.children.forEach((childId) => {
              collectIdsToRemove(childId)
            })
          }
        }

        collectIdsToRemove(id)

        const newComponents = prev.filter((component) => !idsToRemove.has(component.id))

        recordHistory(newComponents)
        return newComponents
      })

      if (selectedComponentId === id) {
        setSelectedComponentId(null)
        setShowPropertiesPanel(false)
      }
    },
    [selectedComponentId, recordHistory],
  )

  // Select component
  const selectComponent = useCallback((id: string | null) => {
    setSelectedComponentId(id)
    if (id) {
      setShowPropertiesPanel(true)
    }
  }, [])

  // Add a new page
  const addPage = useCallback((name: string) => {
    const id = uuidv4()
    const path = `/${name.toLowerCase().replace(/\s+/g, "-")}`

    setPages((prev) => [...prev, { id, name, path }])
    setCurrentPageId(id)
  }, [])

  // Switch to a different page
  const switchPage = useCallback((id: string) => {
    setCurrentPageId(id)
    setSelectedComponentId(null)
    setShowPropertiesPanel(false)
  }, [])

  // History operations
  const findHistoryIndexForPage = useCallback(
    (direction: -1 | 1) => {
      let idx = historyIndexRef.current + direction
      while (idx >= 0 && idx < history.length) {
        if (history[idx]?.pageId === currentPageId) {
          return idx
        }
        idx += direction
      }
      return null
    },
    [currentPageId, history],
  )

  const undo = useCallback(() => {
    const targetIndex = findHistoryIndexForPage(-1)
    if (targetIndex !== null) {
      applyHistoryEntryToCurrentPage(targetIndex)
    }
  }, [applyHistoryEntryToCurrentPage, findHistoryIndexForPage])

  const redo = useCallback(() => {
    const targetIndex = findHistoryIndexForPage(1)
    if (targetIndex !== null) {
      applyHistoryEntryToCurrentPage(targetIndex)
    }
  }, [applyHistoryEntryToCurrentPage, findHistoryIndexForPage])

  const canUndo = findHistoryIndexForPage(-1) !== null
  const canRedo = findHistoryIndexForPage(1) !== null

  // Update isDragging state
  const handleSetIsDragging = useCallback((dragging: boolean) => {
    setIsDragging(dragging)
  }, [])

  const value = {
    mode,
    setMode,
    pages,
    currentPageId,
    components,
    selectedComponentId,
    addComponent,
    updateComponent,
    removeComponent,
    selectComponent,
    addPage,
    switchPage,
    canvasRef,
    isDragging,
    setIsDragging: handleSetIsDragging,
    zoom,
    setZoom,
    moveComponent,
    reorderComponent,
    history: {
      undo,
      redo,
      canUndo,
      canRedo,
    },
    showPropertiesPanel,
    setShowPropertiesPanel,
    customComponents,
    setCustomComponents,
    addCustomComponent,
    updateCanvasFromCode,
    unsavedComponentTypes,
    markUnsavedComponentTypes,
    saveComponentFromInstance,
  }

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
}

export const useEditor = () => {
  const context = useContext(EditorContext)
  if (context === undefined) {
    throw new Error("useEditor must be used within an EditorProvider")
  }
  return context
}
