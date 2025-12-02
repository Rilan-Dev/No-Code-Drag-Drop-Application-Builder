/**
 * Hook for managing CRUD operations on components
 * Extracted from editor-provider for better separation of concerns
 */

import { useState, useCallback, useRef } from 'react'
import { v4 as uuidv4 } from 'uuid'
import type { ComponentData, ComponentDefinition } from '@/types'
import { createLogger, createTimer } from '@/lib/logger'

const logger = createLogger('ComponentOperations')

interface UseComponentOperationsProps {
  currentPageId: string
  customComponents: ComponentDefinition[]
  onComponentsChange?: (components: ComponentData[], operation: string) => void
  onError?: (error: string, operation: string) => void
}

interface UseComponentOperationsReturn {
  components: ComponentData[]
  setComponents: React.Dispatch<React.SetStateAction<ComponentData[]>>
  addComponent: (type: string, parentId?: string | null) => string | null
  updateComponent: (id: string, updates: Partial<ComponentData>) => boolean
  removeComponent: (id: string) => boolean
  moveComponent: (id: string, newParentId: string | null) => boolean
  reorderComponent: (id: string, direction: 'up' | 'down' | 'left' | 'right') => boolean
  duplicateComponent: (id: string, newParentId?: string | null) => string | null
  getComponent: (id: string) => ComponentData | null
  getComponentChildren: (id: string) => ComponentData[]
  getComponentTree: (id: string) => ComponentData[]
  findComponentsByType: (type: string) => ComponentData[]
  findRootComponents: (pageId?: string) => ComponentData[]
  validateComponent: (component: ComponentData) => { isValid: boolean; errors: string[] }
}

export const useComponentOperations = ({
  currentPageId,
  customComponents,
  onComponentsChange,
  onError,
}: UseComponentOperationsProps): UseComponentOperationsReturn => {
  const [components, setComponents] = useState<ComponentData[]>([])
  const operationTimerRef = useRef<NodeJS.Timeout>()

  /**
   * Log operation performance
   */
  const logOperation = useCallback((operation: string, timer: ReturnType<typeof createTimer>, additional?: Record<string, unknown>) => {
    const duration = timer.end(operation, {
      componentCount: components.length,
      currentPageId,
      ...additional,
    })
    return duration
  }, [components.length, currentPageId])

  /**
   * Trigger error callback if provided
   */
  const handleError = useCallback(
    (error: string, operation: string) => {
      logger.error(error, undefined, { operation, componentCount: components.length })
      if (onError) {
        onError(error, operation)
      }
    },
    [components.length, onError],
  )

  /**
   * Get a component by ID
   */
  const getComponent = useCallback(
    (id: string): ComponentData | null => {
      return components.find((c) => c.id === id) || null
    },
    [components],
  )

  /**
   * Get all children of a component
   */
  const getComponentChildren = useCallback(
    (id: string): ComponentData[] => {
      return components.filter((c) => c.parentId === id)
    },
    [components],
  )

  /**
   * Get entire component tree (recursive)
   */
  const getComponentTree = useCallback(
    (id: string): ComponentData[] => {
      const tree: ComponentData[] = []
      const visited = new Set<string>()

      const collectTree = (componentId: string) => {
        if (visited.has(componentId)) {
          return // Prevent infinite loops
        }

        visited.add(componentId)
        const component = getComponent(componentId)

        if (component) {
          tree.push(component)
          component.children.forEach(collectTree)
        }
      }

      collectTree(id)
      return tree
    },
    [getComponent],
  )

  /**
   * Find components by type
   */
  const findComponentsByType = useCallback(
    (type: string): ComponentData[] => {
      return components.filter((c) => c.type === type)
    },
    [components],
  )

  /**
   * Find root components (no parent) for a specific page
   */
  const findRootComponents = useCallback(
    (pageId = currentPageId): ComponentData[] => {
      return components.filter((c) => !c.parentId && c.pageId === pageId)
    },
    [components, currentPageId],
  )

  /**
   * Validate component structure
   */
  const validateComponent = useCallback(
    (component: ComponentData): { isValid: boolean; errors: string[] } => {
      const errors: string[] = []

      if (!component.id) {
        errors.push('Component ID is required')
      }

      if (!component.type) {
        errors.push('Component type is required')
      }

      if (!component.pageId) {
        errors.push('Component page ID is required')
      }

      // Validate parent reference
      if (component.parentId) {
        const parent = getComponent(component.parentId)
        if (!parent) {
          errors.push(`Parent component ${component.parentId} not found`)
        } else if (!parent.children.includes(component.id)) {
          errors.push(`Component not found in parent's children array`)
        }
      }

      // Validate children references
      component.children.forEach((childId) => {
        const child = getComponent(childId)
        if (!child) {
          errors.push(`Child component ${childId} not found`)
        } else if (child.parentId !== component.id) {
          errors.push(`Child ${childId} does not reference this component as parent`)
        }
      })

      return {
        isValid: errors.length === 0,
        errors,
      }
    },
    [getComponent],
  )

  /**
   * Add a new component
   */
  const addComponent = useCallback(
    (type: string, parentId: string | null = null): string | null => {
      const timer = createTimer(logger)

      try {
        // Find component definition from custom components
        const componentDef = customComponents.find((c) => c.type === type)
        if (!componentDef) {
          const error = `Component type "${type}" not found in available components`
          handleError(error, 'addComponent')
          return null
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

        const validation = validateComponent(newComponent)
        if (!validation.isValid) {
          const error = `Component validation failed: ${validation.errors.join(', ')}`
          handleError(error, 'addComponent')
          return null
        }

        setComponents((prev) => {
          let newComponents = [...prev, newComponent]

          // If this component has a parent, update the parent's children array
          if (parentId) {
            newComponents = newComponents.map((comp) =>
              comp.id === parentId
                ? { ...comp, children: [...comp.children, newComponentId] }
                : comp,
            )
          }

          logOperation('addComponent', timer, {
            componentId: newComponentId,
            componentType: type,
            parentId,
          })

          if (onComponentsChange) {
            onComponentsChange(newComponents, 'addComponent')
          }

          return newComponents
        })

        logger.userAction('Added component', {
          componentId: newComponentId,
          componentType: type,
          parentId,
          currentPageId,
        })

        return newComponentId
      } catch (error) {
        const errorMsg = `Failed to add component: ${error instanceof Error ? error.message : 'Unknown error'}`
        handleError(errorMsg, 'addComponent')
        return null
      }
    },
    [customComponents, currentPageId, validateComponent, handleError, logOperation, onComponentsChange],
  )

  /**
   * Update a component
   */
  const updateComponent = useCallback(
    (id: string, updates: Partial<ComponentData>): boolean => {
      const timer = createTimer(logger)

      try {
        const existingComponent = getComponent(id)
        if (!existingComponent) {
          const error = `Component with ID "${id}" not found for update`
          handleError(error, 'updateComponent')
          return false
        }

        const updatedComponent: ComponentData = {
          ...existingComponent,
          ...updates,
          // Merge nested properties
          props: updates.props ? { ...existingComponent.props, ...updates.props } : existingComponent.props,
          style: updates.style ? { ...existingComponent.style, ...updates.style } : existingComponent.style,
          children: updates.children !== undefined ? updates.children : existingComponent.children,
        }

        const validation = validateComponent(updatedComponent)
        if (!validation.isValid) {
          const error = `Component update validation failed: ${validation.errors.join(', ')}`
          handleError(error, 'updateComponent')
          return false
        }

        setComponents((prev) => {
          const newComponents = prev.map((component) =>
            component.id === id ? updatedComponent : component,
          )

          logOperation('updateComponent', timer, {
            componentId: id,
            updates: Object.keys(updates),
          })

          if (onComponentsChange) {
            onComponentsChange(newComponents, 'updateComponent')
          }

          return newComponents
        })

        logger.userAction('Updated component', {
          componentId: id,
          updatedFields: Object.keys(updates),
          currentPageId,
        })

        return true
      } catch (error) {
        const errorMsg = `Failed to update component: ${error instanceof Error ? error.message : 'Unknown error'}`
        handleError(errorMsg, 'updateComponent')
        return false
      }
    },
    [getComponent, validateComponent, handleError, logOperation, onComponentsChange],
  )

  /**
   * Remove a component and all its children
   */
  const removeComponent = useCallback(
    (id: string): boolean => {
      const timer = createTimer(logger)

      try {
        const componentToRemove = getComponent(id)
        if (!componentToRemove) {
          const error = `Component with ID "${id}" not found for removal`
          handleError(error, 'removeComponent')
          return false
        }

        setComponents((prev) => {
          let newComponents = [...prev]

          // If this component has a parent, update the parent's children array
          if (componentToRemove.parentId) {
            const parent = getComponent(componentToRemove.parentId)
            if (parent) {
              newComponents = newComponents.map((c) =>
                c.id === componentToRemove.parentId
                  ? { ...c, children: c.children.filter((childId) => childId !== id) }
                  : c,
              )
            }
          }

          // Collect all IDs to remove (component + all descendants)
          const idsToRemove = new Set<string>()

          const collectIdsToRemove = (componentId: string) => {
            idsToRemove.add(componentId)
            const component = getComponent(componentId)
            if (component) {
              component.children.forEach(collectIdsToRemove)
            }
          }

          collectIdsToRemove(id)

          // Remove all components in the removal set
          newComponents = newComponents.filter((component) => !idsToRemove.has(component.id))

          logOperation('removeComponent', timer, {
            componentId: id,
            removedCount: idsToRemove.size,
          })

          if (onComponentsChange) {
            onComponentsChange(newComponents, 'removeComponent')
          }

          return newComponents
        })

        logger.userAction('Removed component', {
          componentId: id,
          componentType: componentToRemove.type,
          currentPageId,
        })

        return true
      } catch (error) {
        const errorMsg = `Failed to remove component: ${error instanceof Error ? error.message : 'Unknown error'}`
        handleError(errorMsg, 'removeComponent')
        return false
      }
    },
    [getComponent, handleError, logOperation, onComponentsChange],
  )

  /**
   * Move a component to a new parent
   */
  const moveComponent = useCallback(
    (id: string, newParentId: string | null): boolean => {
      const timer = createTimer(logger)

      try {
        const componentToMove = getComponent(id)
        if (!componentToMove) {
          const error = `Component with ID "${id}" not found for moving`
          handleError(error, 'moveComponent')
          return false
        }

        // Prevent moving a component to be its own descendant
        if (newParentId) {
          const descendantIds = getComponentTree(newParentId).map((c) => c.id)
          if (descendantIds.includes(id)) {
            const error = 'Cannot move a component to be its own descendant'
            handleError(error, 'moveComponent')
            return false
          }
        }

        setComponents((prev) => {
          let newComponents = [...prev]

          // If this component already has a parent, update the old parent's children
          if (componentToMove.parentId) {
            const oldParent = getComponent(componentToMove.parentId)
            if (oldParent) {
              newComponents = newComponents.map((c) =>
                c.id === componentToMove.parentId
                  ? { ...c, children: c.children.filter((childId) => childId !== id) }
                  : c,
              )
            }
          }

          // Update the component's parent ID
          newComponents = newComponents.map((c) =>
            c.id === id ? { ...c, parentId: newParentId } : c,
          )

          // If there's a new parent, update its children array
          if (newParentId) {
            newComponents = newComponents.map((c) =>
              c.id === newParentId ? { ...c, children: [...c.children, id] } : c,
            )
          }

          // Validate the moved component
          const movedComponent = newComponents.find((c) => c.id === id)
          if (movedComponent) {
            const validation = validateComponent(movedComponent)
            if (!validation.isValid) {
              handleError(`Move validation failed: ${validation.errors.join(', ')}`, 'moveComponent')
              return prev // Return previous state on validation error
            }
          }

          logOperation('moveComponent', timer, {
            componentId: id,
            oldParentId: componentToMove.parentId,
            newParentId,
          })

          if (onComponentsChange) {
            onComponentsChange(newComponents, 'moveComponent')
          }

          return newComponents
        })

        logger.userAction('Moved component', {
          componentId: id,
          oldParentId: componentToMove.parentId,
          newParentId,
          currentPageId,
        })

        return true
      } catch (error) {
        const errorMsg = `Failed to move component: ${error instanceof Error ? error.message : 'Unknown error'}`
        handleError(errorMsg, 'moveComponent')
        return false
      }
    },
    [getComponent, getComponentTree, validateComponent, handleError, logOperation, onComponentsChange],
  )

  /**
   * Reorder a component within its parent or among root components
   */
  const reorderComponent = useCallback(
    (id: string, direction: 'up' | 'down' | 'left' | 'right'): boolean => {
      const timer = createTimer(logger)

      try {
        const component = getComponent(id)
        if (!component) {
          const error = `Component with ID "${id}" not found for reordering`
          handleError(error, 'reorderComponent')
          return false
        }

        setComponents((prev) => {
          let updatedComponents = [...prev]

          // If component has a parent, reorder within the parent's children array
          if (component.parentId) {
            const parent = getComponent(component.parentId)
            if (!parent) {
              handleError(`Parent component with ID "${component.parentId}" not found`, 'reorderComponent')
              return prev
            }

            const childrenArray = [...parent.children]
            const index = childrenArray.indexOf(id)

            if (index === -1) {
              handleError(`Component ID "${id}" not found in parent's children`, 'reorderComponent')
              return prev
            }

            // Perform the reordering based on direction
            if ((direction === 'up' || direction === 'left') && index > 0) {
              // Move up/left: swap with previous component
              ;[childrenArray[index], childrenArray[index - 1]] = [
                childrenArray[index - 1],
                childrenArray[index],
              ]
            } else if (
              (direction === 'down' || direction === 'right') &&
              index < childrenArray.length - 1
            ) {
              // Move down/right: swap with next component
              ;[childrenArray[index], childrenArray[index + 1]] = [
                childrenArray[index + 1],
                childrenArray[index],
              ]
            } else {
              // No change possible
              return prev
            }

            // Update the parent's children array
            updatedComponents = updatedComponents.map((c) =>
              c.id === component.parentId ? { ...c, children: childrenArray } : c,
            )
          }
          // If component is at root level, reorder among root components for current page
          else {
            const rootComponents = prev.filter((c) => !c.parentId && c.pageId === currentPageId)
            const index = rootComponents.findIndex((c) => c.id === id)

            if (index === -1) {
              handleError(`Root component with ID "${id}" not found`, 'reorderComponent')
              return prev
            }

            // Perform the reordering
            if ((direction === 'up' || direction === 'left') && index > 0) {
              ;[rootComponents[index], rootComponents[index - 1]] = [
                rootComponents[index - 1],
                rootComponents[index],
              ]
            } else if (
              (direction === 'down' || direction === 'right') &&
              index < rootComponents.length - 1
            ) {
              ;[rootComponents[index], rootComponents[index + 1]] = [
                rootComponents[index + 1],
                rootComponents[index],
              ]
            } else {
              // No change possible
              return prev
            }

            // Replace the root components in the updated components array
            updatedComponents = [
              ...prev.filter((c) => c.parentId || c.pageId !== currentPageId),
              ...rootComponents,
            ]
          }

          logOperation('reorderComponent', timer, {
            componentId: id,
            direction,
            currentPageId,
          })

          if (onComponentsChange) {
            onComponentsChange(updatedComponents, 'reorderComponent')
          }

          return updatedComponents
        })

        logger.userAction('Reordered component', {
          componentId: id,
          direction,
          currentPageId,
        })

        return true
      } catch (error) {
        const errorMsg = `Failed to reorder component: ${error instanceof Error ? error.message : 'Unknown error'}`
        handleError(errorMsg, 'reorderComponent')
        return false
      }
    },
    [getComponent, currentPageId, handleError, logOperation, onComponentsChange],
  )

  /**
   * Duplicate a component
   */
  const duplicateComponent = useCallback(
    (id: string, newParentId?: string | null): string | null => {
      const timer = createTimer(logger)

      try {
        const originalComponent = getComponent(id)
        if (!originalComponent) {
          const error = `Component with ID "${id}" not found for duplication`
          handleError(error, 'duplicateComponent')
          return null
        }

        const newComponentId = uuidv4()
        const parentForDuplicate = newParentId !== undefined ? newParentId : originalComponent.parentId

        // Create a deep copy of the component with new ID
        const duplicatedComponent: ComponentData = {
          ...originalComponent,
          id: newComponentId,
          parentId: parentForDuplicate,
          children: [], // Children will be duplicated separately
        }

        setComponents((prev) => {
          let newComponents = [...prev, duplicatedComponent]

          // Add to parent's children array if it has a parent
          if (parentForDuplicate) {
            newComponents = newComponents.map((comp) =>
              comp.id === parentForDuplicate
                ? { ...comp, children: [...comp.children, newComponentId] }
                : comp,
            )
          }

          // Duplicate all children recursively
          const duplicateChildren = (parentId: string, originalParentId: string) => {
            const originalChildren = prev.filter((c) => c.parentId === originalParentId)

            originalChildren.forEach((originalChild) => {
              const newChildId = uuidv4()
              const duplicatedChild: ComponentData = {
                ...originalChild,
                id: newChildId,
                parentId: parentId,
              }

              newComponents.push(duplicatedChild)

              // Add to parent's children
              newComponents = newComponents.map((comp) =>
                comp.id === parentId
                  ? { ...comp, children: [...comp.children, newChildId] }
                  : comp,
              )

              // Recursively duplicate children of this child
              duplicateChildren(newChildId, originalChild.id)
            })
          }

          duplicateChildren(newComponentId, id)

          logOperation('duplicateComponent', timer, {
            originalComponentId: id,
            newComponentId,
            parentId: parentForDuplicate,
          })

          if (onComponentsChange) {
            onComponentsChange(newComponents, 'duplicateComponent')
          }

          return newComponents
        })

        logger.userAction('Duplicated component', {
          originalComponentId: id,
          newComponentId,
          componentType: originalComponent.type,
          parentId: parentForDuplicate,
          currentPageId,
        })

        return newComponentId
      } catch (error) {
        const errorMsg = `Failed to duplicate component: ${error instanceof Error ? error.message : 'Unknown error'}`
        handleError(errorMsg, 'duplicateComponent')
        return null
      }
    },
    [getComponent, handleError, logOperation, onComponentsChange],
  )

  return {
    components,
    setComponents,
    addComponent,
    updateComponent,
    removeComponent,
    moveComponent,
    reorderComponent,
    duplicateComponent,
    getComponent,
    getComponentChildren,
    getComponentTree,
    findComponentsByType,
    findRootComponents,
    validateComponent,
  }
}

export default useComponentOperations