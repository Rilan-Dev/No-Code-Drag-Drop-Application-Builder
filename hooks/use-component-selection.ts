/**
 * Hook for managing component selection in the editor
 * Extracted from editor-provider for better separation of concerns
 */

import { useState, useCallback } from 'react'
import type { ComponentData } from '@/types'
import { createLogger } from '@/lib/logger'

const logger = createLogger('ComponentSelection')

interface UseComponentSelectionProps {
  onSelectionChange?: (componentId: string | null) => void
  showPropertiesPanel?: boolean
  onPropertiesPanelToggle?: (show: boolean) => void
}

interface UseComponentSelectionReturn {
  selectedComponentId: string | null
  selectedComponent: ComponentData | null
  selectComponent: (id: string | null) => void
  deselectComponent: () => void
  isSelected: (id: string) => boolean
  clearSelection: () => void
}

export const useComponentSelection = ({
  onSelectionChange,
  showPropertiesPanel = true,
  onPropertiesPanelToggle,
}: UseComponentSelectionProps = {}): UseComponentSelectionReturn => {
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null)
  const [selectedComponent, setSelectedComponent] = useState<ComponentData | null>(null)

  const selectComponent = useCallback(
    (id: string | null) => {
      logger.debug('Selecting component', { componentId: id, previousId: selectedComponentId })

      setSelectedComponentId(id)
      setSelectedComponent(null) // Will be updated by the calling component

      // Trigger external callbacks
      if (onSelectionChange) {
        onSelectionChange(id)
      }

      if (showPropertiesPanel && onPropertiesPanelToggle) {
        onPropertiesPanelToggle(!!id)
      }

      // Log user action
      if (id) {
        logger.userAction('Selected component', { componentId: id })
      } else {
        logger.userAction('Deselected component')
      }
    },
    [selectedComponentId, onSelectionChange, showPropertiesPanel, onPropertiesPanelToggle],
  )

  const deselectComponent = useCallback(() => {
    logger.debug('Deselecting component', { componentId: selectedComponentId })
    selectComponent(null)
  }, [selectComponent, selectedComponentId])

  const isSelected = useCallback(
    (id: string) => {
      return selectedComponentId === id
    },
    [selectedComponentId],
  )

  const clearSelection = useCallback(() => {
    logger.debug('Clearing selection', { componentId: selectedComponentId })
    setSelectedComponentId(null)
    setSelectedComponent(null)

    if (onSelectionChange) {
      onSelectionChange(null)
    }

    if (onPropertiesPanelToggle) {
      onPropertiesPanelToggle(false)
    }
  }, [selectComponentId, onSelectionChange, onPropertiesPanelToggle])

  return {
    selectedComponentId,
    selectedComponent,
    selectComponent,
    deselectComponent,
    isSelected,
    clearSelection,
  }
}

/**
 * Hook for managing component selection with component data integration
 * Connects selection with the actual component data from components array
 */
export const useComponentSelectionWithData = (
  components: ComponentData[],
  options?: UseComponentSelectionProps,
): UseComponentSelectionReturn & { selectComponentWithData: (id: string | null) => void } => {
  const selection = useComponentSelection(options)

  const selectComponentWithData = useCallback(
    (id: string | null) => {
      const component = id ? components.find((c) => c.id === id) : null
      selection.selectComponent(id)

      // Update the selected component data
      if (component !== selection.selectedComponent) {
        logger.debug('Updated selected component data', {
          componentId: id,
          componentType: component?.type,
          hasChildren: component?.children.length > 0
        })
      }
    },
    [components, selection],
  )

  // Update selected component when components change
  // biome-ignore lint/correctness/useExhaustiveDependencies: We want to react to components changes
  React.useEffect(() => {
    if (selection.selectedComponentId) {
      const component = components.find((c) => c.id === selection.selectedComponentId)
      if (component && component !== selection.selectedComponent) {
        logger.debug('Selected component data updated from components array', {
          componentId: selection.selectedComponentId,
          componentType: component.type,
        })
      }
    }
  }, [components, selection.selectedComponentId, selection.selectedComponent])

  return {
    ...selection,
    selectComponentWithData,
  }
}

/**
 * Hook for multi-selection functionality
 * Allows selecting multiple components for bulk operations
 */
export const useMultiComponentSelection = () => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null)

  const addToSelection = useCallback((id: string, multiSelect = false) => {
    setSelectedIds((prev) => {
      const newSelection = new Set(prev)

      if (multiSelect && prev.has(id)) {
        // Remove from selection if already selected (toggle)
        newSelection.delete(id)
        logger.userAction('Removed component from multi-selection', { componentId: id })
      } else if (multiSelect) {
        // Add to selection
        newSelection.add(id)
        logger.userAction('Added component to multi-selection', { componentId: id })
      } else {
        // Clear selection and select single component
        newSelection.clear()
        newSelection.add(id)
        logger.userAction('Single component selected', { componentId: id })
      }

      return newSelection
    })

    setLastSelectedId(id)
  }, [])

  const removeFromSelection = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const newSelection = new Set(prev)
      newSelection.delete(id)
      return newSelection
    })
    logger.userAction('Removed component from selection', { componentId: id })
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set())
    setLastSelectedId(null)
    logger.userAction('Cleared multi-selection')
  }, [])

  const selectRange = useCallback((fromId: string, toId: string, components: ComponentData[]) => {
    // Find components in the hierarchy range (simplified implementation)
    const fromIndex = components.findIndex((c) => c.id === fromId)
    const toIndex = components.findIndex((c) => c.id === toId)

    if (fromIndex !== -1 && toIndex !== -1) {
      const start = Math.min(fromIndex, toIndex)
      const end = Math.max(fromIndex, toIndex)
      const rangeIds = components.slice(start, end + 1).map((c) => c.id)

      setSelectedIds(new Set(rangeIds))
      logger.userAction('Selected component range', {
        fromId,
        toId,
        count: rangeIds.length
      })
    }
  }, [])

  const isSelected = useCallback((id: string) => {
    return selectedIds.has(id)
  }, [selectedIds])

  const getSelectedCount = useCallback(() => {
    return selectedIds.size
  }, [selectedIds])

  const getSelectedIds = useCallback(() => {
    return Array.from(selectedIds)
  }, [selectedIds])

  return {
    selectedIds,
    lastSelectedId,
    addToSelection,
    removeFromSelection,
    clearSelection,
    selectRange,
    isSelected,
    getSelectedCount,
    getSelectedIds,
  }
}