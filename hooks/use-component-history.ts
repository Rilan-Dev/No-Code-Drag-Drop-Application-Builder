/**
 * Hook for managing undo/redo history of component operations
 * Extracted from editor-provider for better separation of concerns
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import type { ComponentData, HistoryState } from '@/types'
import { createLogger, createTimer } from '@/lib/logger'

const logger = createLogger('ComponentHistory')

interface UseComponentHistoryProps {
  maxHistorySize?: number
  debounceMs?: number
  onHistoryChange?: (history: HistoryState[], index: number) => void
  onUndo?: (state: HistoryState) => void
  onRedo?: (state: HistoryState) => void
}

interface UseComponentHistoryReturn {
  history: HistoryState[]
  historyIndex: number
  canUndo: boolean
  canRedo: boolean
  addToHistory: (components: ComponentData[], description?: string) => void
  undo: () => void
  redo: () => void
  clearHistory: () => void
  getHistoryEntry: (index: number) => HistoryState | null
  getCurrentState: () => HistoryState | null
  setHistoryState: (index: number) => void
  historyStats: {
    totalEntries: number
    currentIndex: number
    undoCount: number
    redoCount: number
  }
}

export const useComponentHistory = ({
  maxHistorySize = 50,
  debounceMs = 100,
  onHistoryChange,
  onUndo,
  onRedo,
}: UseComponentHistoryProps = {}): UseComponentHistoryReturn => {
  const [history, setHistory] = useState<HistoryState[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const debounceTimerRef = useRef<NodeJS.Timeout>()
  const lastComponentsRef = useRef<ComponentData[]>([])
  const undoCountRef = useRef(0)
  const redoCountRef = useRef(0)

  /**
   * Check if components have actually changed
   */
  const hasComponentsChanged = useCallback((newComponents: ComponentData[]): boolean => {
    const oldComponents = lastComponentsRef.current

    if (oldComponents.length !== newComponents.length) {
      return true
    }

    // Deep comparison of component arrays
    for (let i = 0; i < newComponents.length; i++) {
      const oldComp = oldComponents[i]
      const newComp = newComponents[i]

      if (!oldComp || !newComp) {
        return true
      }

      if (
        oldComp.id !== newComp.id ||
        oldComp.type !== newComp.type ||
        JSON.stringify(oldComp.props) !== JSON.stringify(newComp.props) ||
        JSON.stringify(oldComp.style) !== JSON.stringify(newComp.style) ||
        oldComp.parentId !== newComp.parentId ||
        JSON.stringify(oldComp.children) !== JSON.stringify(newComp.children)
      ) {
        return true
      }
    }

    return false
  }, [])

  /**
   * Add a new state to history
   */
  const addToHistory = useCallback(
    (components: ComponentData[], description?: string) => {
      // Only add if components have actually changed
      if (!hasComponentsChanged(components)) {
        logger.debug('Skipping history entry - no changes detected')
        return
      }

      const timer = createTimer(logger)

      // Clear any pending debounced addition
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }

      const addEntry = () => {
        const newState: HistoryState = {
          components: JSON.parse(JSON.stringify(components)), // Deep clone
          timestamp: Date.now(),
          description: description || generateDescription(components),
        }

        setHistory((prevHistory) => {
          // Remove any states after current index (branch cutting)
          const newHistory = prevHistory.slice(0, historyIndex + 1)

          // Add new state
          newHistory.push(newState)

          // Limit history size
          if (newHistory.length > maxHistorySize) {
            newHistory.shift()
            return newHistory
          }

          return newHistory
        })

        setHistoryIndex((prev) => {
          const newIndex = Math.min(prev + 1, maxHistorySize - 1)
          logger.debug('Added history entry', {
            description: newState.description,
            index: newIndex,
            totalEntries: history.length + 1,
          })
          return newIndex
        })

        lastComponentsRef.current = JSON.parse(JSON.stringify(components))

        timer.end('addToHistory', {
          componentCount: components.length,
          description: newState.description,
        })
      }

      // Debounce the addition to prevent too many entries
      if (debounceMs > 0) {
        debounceTimerRef.current = setTimeout(addEntry, debounceMs)
      } else {
        addEntry()
      }
    },
    [historyIndex, hasComponentsChanged, maxHistorySize, debounceMs],
  )

  /**
   * Generate description for history entry based on component changes
   */
  const generateDescription = useCallback((components: ComponentData[]): string => {
    const prevCount = lastComponentsRef.current.length
    const currCount = components.length

    if (currCount > prevCount) {
      return `Added ${currCount - prevCount} component(s)`
    } else if (currCount < prevCount) {
      return `Removed ${prevCount - currCount} component(s)`
    } else {
      // Check for property updates
      const updatedComponents = components.filter((comp) => {
        const prevComp = lastComponentsRef.current.find((c) => c.id === comp.id)
        return (
          prevComp &&
          (JSON.stringify(prevComp.props) !== JSON.stringify(comp.props) ||
            JSON.stringify(prevComp.style) !== JSON.stringify(comp.style))
        )
      })

      if (updatedComponents.length > 0) {
        return `Updated ${updatedComponents.length} component(s)`
      }

      return 'Modified component arrangement'
    }
  }, [])

  /**
   * Undo to previous state
   */
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      const targetState = history[newIndex]

      setHistoryIndex(newIndex)
      undoCountRef.current += 1

      logger.userAction('Undo performed', {
        fromIndex: historyIndex,
        toIndex: newIndex,
        description: targetState?.description,
        undoCount: undoCountRef.current,
      })

      if (targetState && onUndo) {
        onUndo(targetState)
      }

      if (onHistoryChange) {
        onHistoryChange(history, newIndex)
      }
    } else {
      logger.debug('Undo not available - at history start', {
        historyIndex,
        historyLength: history.length,
      })
    }
  }, [history, historyIndex, onUndo, onHistoryChange])

  /**
   * Redo to next state
   */
  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1
      const targetState = history[newIndex]

      setHistoryIndex(newIndex)
      redoCountRef.current += 1

      logger.userAction('Redo performed', {
        fromIndex: historyIndex,
        toIndex: newIndex,
        description: targetState?.description,
        redoCount: redoCountRef.current,
      })

      if (targetState && onRedo) {
        onRedo(targetState)
      }

      if (onHistoryChange) {
        onHistoryChange(history, newIndex)
      }
    } else {
      logger.debug('Redo not available - at history end', {
        historyIndex,
        historyLength: history.length,
      })
    }
  }, [history, historyIndex, onRedo, onHistoryChange])

  /**
   * Clear all history
   */
  const clearHistory = useCallback(() => {
    setHistory([])
    setHistoryIndex(-1)
    undoCountRef.current = 0
    redoCountRef.current = 0

    logger.userAction('History cleared', {
      previousEntries: history.length,
    })

    if (onHistoryChange) {
      onHistoryChange([], -1)
    }
  }, [history, onHistoryChange])

  /**
   * Get a specific history entry
   */
  const getHistoryEntry = useCallback(
    (index: number): HistoryState | null => {
      if (index >= 0 && index < history.length) {
        return history[index]
      }
      return null
    },
    [history],
  )

  /**
   * Get current history state
   */
  const getCurrentState = useCallback((): HistoryState | null => {
    if (historyIndex >= 0 && historyIndex < history.length) {
      return history[historyIndex]
    }
    return null
  }, [history, historyIndex])

  /**
   * Set history to a specific index
   */
  const setHistoryState = useCallback(
    (index: number) => {
      if (index >= 0 && index < history.length && index !== historyIndex) {
        setHistoryIndex(index)

        logger.userAction('History index changed', {
          fromIndex: historyIndex,
          toIndex: index,
          description: history[index]?.description,
        })

        if (onHistoryChange) {
          onHistoryChange(history, index)
        }
      }
    },
    [history, historyIndex, onHistoryChange],
  )

  /**
   * Calculate history statistics
   */
  const historyStats = {
    totalEntries: history.length,
    currentIndex: historyIndex,
    undoCount: undoCountRef.current,
    redoCount: redoCountRef.current,
  }

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  // Log history stats periodically
  useEffect(() => {
    if (history.length > 0 && history.length % 10 === 0) {
      logger.info('History statistics', {
        ...historyStats,
        memoryUsage: JSON.stringify(history).length,
      })
    }
  }, [history.length, historyStats])

  return {
    history,
    historyIndex,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
    addToHistory,
    undo,
    redo,
    clearHistory,
    getHistoryEntry,
    getCurrentState,
    setHistoryState,
    historyStats,
  }
}

/**
 * Hook for batch operations that should create a single history entry
 */
export const useBatchedHistory = () => {
  const { addToHistory, ...history } = useComponentHistory()
  const [isBatching, setIsBatching] = useState(false)
  const [batchedOperations, setBatchedOperations] = useState<Array<{ type: string; data: unknown }>>([])

  const startBatch = useCallback(() => {
    setIsBatching(true)
    setBatchedOperations([])
    logger.debug('Started history batch')
  }, [])

  const addBatchOperation = useCallback((type: string, data: unknown) => {
    if (isBatching) {
      setBatchedOperations((prev) => [...prev, { type, data }])
    }
  }, [isBatching])

  const endBatch = useCallback(
    (components: ComponentData[], description?: string) => {
      if (isBatching) {
        const batchDescription =
          description ||
          (batchedOperations.length > 0
            ? `Batch: ${batchedOperations.map((op) => op.type).join(', ')}`
            : 'Batch operation')

        addToHistory(components, batchDescription)

        logger.info('Ended history batch', {
          operationsCount: batchedOperations.length,
          description: batchDescription,
        })

        setIsBatching(false)
        setBatchedOperations([])
      }
    },
    [isBatching, batchedOperations, addToHistory],
  )

  return {
    ...history,
    isBatching,
    startBatch,
    addBatchOperation,
    endBatch,
  }
}

export default useComponentHistory