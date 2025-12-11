// @ts-nocheck
"use client"

import React, { useEffect, useState, useRef } from "react"
import { useEditor } from "./editor-provider"
import { useDrop, useDrag } from "react-dnd"
import type { ComponentData } from "@/types/editor"
import { initialComponents } from "@/lib/initial-components"
import { cn } from "@/lib/utils"
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from "@/components/ui/context-menu"
import {
  Trash2,
  Copy,
  Settings,
  Move,
  Save,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react"
import { toast } from "@/components/ui/use-toast"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Pagination as PaginationRoot,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  ChartContainer,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"

const parseRatio = (value: any, fallback = 16 / 9) => {
  if (typeof value === "number" && value > 0) return value
  if (typeof value === "string") {
    const [a, b] = value.split("/").map(Number)
    if (a && b) return a / b
    const numeric = Number(value)
    if (!Number.isNaN(numeric) && numeric > 0) return numeric
  }
  return fallback
}

const defaultChartData = [
  { name: "Jan", value: 12 },
  { name: "Feb", value: 18 },
  { name: "Mar", value: 9 },
  { name: "Apr", value: 14 },
]

export function Canvas() {
  const {
    components,
    currentPageId,
    addComponent,
    selectComponent,
    selectedComponentId,
    canvasRef,
    zoom,
    setZoom,
    isDragging,
    setIsDragging,
    moveComponent,
    showPropertiesPanel,
    setShowPropertiesPanel,
    history,
    removeComponent,
    reorderComponent,
    updateComponent,
  } = useEditor()
  const [canvasSize, setCanvasSize] = useState({ width: 1200, height: 800 })

  // Simplify the drop implementation
  const [{ isOver, canDrop }, drop] = useDrop({
    accept: ["COMPONENT", "CANVAS_COMPONENT"],
    drop: (item: any, monitor) => {
      // Don't handle the drop if it was dropped on a child component
      if (monitor.didDrop()) {
        return
      }

      // Handle components from sidebar
      if ("component" in item) {
        console.log("Dropping component from sidebar:", item.type)
        addComponent(item.type)
        return { dropped: true }
      }

      // Handle components from canvas
      if ("id" in item && item.source === "canvas") {
        // Move component to root level (no parent)
        const dragged = components.find((c) => c.id === item.id)
        if (dragged?.pageId === currentPageId) {
          console.log("Moving component to root level:", item.id)
          moveComponent(item.id, null)
          return { dropped: true }
        }
      }
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver({ shallow: true }),
      canDrop: !!monitor.canDrop(),
    }),
  })

  // Set up the ref for the canvas
  useEffect(() => {
    if (canvasRef.current) {
      drop(canvasRef.current)

      // Update canvas size based on the actual element
      const updateCanvasSize = () => {
        if (canvasRef.current) {
          const rect = canvasRef.current.getBoundingClientRect()
          setCanvasSize({ width: rect.width, height: rect.height })
        }
      }

      updateCanvasSize()
      window.addEventListener("resize", updateCanvasSize)

      return () => {
        window.removeEventListener("resize", updateCanvasSize)
      }
    }
  }, [drop, canvasRef])

  // Filter components for the current page
  const rootComponents = components.filter((component) => !component.parentId && component.pageId === currentPageId)

  // IDE-like shortcuts for canvas
  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false
      const tag = target.tagName.toLowerCase()
      return ["input", "textarea", "select", "option"].includes(tag) || target.isContentEditable
    }

    const handleKey = (e: KeyboardEvent) => {
      // Avoid hijacking when typing in inputs/textareas etc.
      if (isEditableTarget(e.target)) return

      const meta = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()

      // Undo / Redo
      if (meta && key === "z" && !e.shiftKey) {
        e.preventDefault()
        history.undo()
        return
      }
      if (meta && key === "z" && e.shiftKey) {
        e.preventDefault()
        history.redo()
        return
      }

      // Toggle properties panel: Cmd/Ctrl + Shift + P
      if (meta && e.shiftKey && key === "p") {
        e.preventDefault()
        setShowPropertiesPanel(!showPropertiesPanel)
        return
      }

      const selected = components.find((c) => c.id === selectedComponentId)
      if (!selected) return

      // Delete / Backspace => remove selected component
      if (key === "delete" || key === "backspace") {
        e.preventDefault()
        removeComponent(selected.id)
        return
      }

      // Duplicate: Cmd/Ctrl + D
      if (meta && key === "d") {
        e.preventDefault()
        const newId = addComponent(selected.type, selected.parentId)
        updateComponent(newId, {
          props: { ...selected.props },
          style: { ...selected.style },
        })
        return
      }

      const tryReorder = (dir: "up" | "down" | "left" | "right") => {
        reorderComponent(selected.id, dir)
      }

      // Reorder with Cmd/Ctrl + Shift + Arrow keys
      if (meta && e.shiftKey && key === "arrowup") {
        e.preventDefault()
        tryReorder("up")
        return
      }
      if (meta && e.shiftKey && key === "arrowdown") {
        e.preventDefault()
        tryReorder("down")
        return
      }
      if (meta && e.shiftKey && key === "arrowleft") {
        e.preventDefault()
        tryReorder("left")
        return
      }
      if (meta && e.shiftKey && key === "arrowright") {
        e.preventDefault()
        tryReorder("right")
        return
      }

      // Also allow Shift+Arrow (without meta) for quick ordering
      if (!meta && e.shiftKey && key === "arrowup") {
        e.preventDefault()
        tryReorder("up")
        return
      }
      if (!meta && e.shiftKey && key === "arrowdown") {
        e.preventDefault()
        tryReorder("down")
        return
      }
      if (!meta && e.shiftKey && key === "arrowleft") {
        e.preventDefault()
        tryReorder("left")
        return
      }
      if (!meta && e.shiftKey && key === "arrowright") {
        e.preventDefault()
        tryReorder("right")
        return
      }
    }

    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [
    history,
    setShowPropertiesPanel,
    showPropertiesPanel,
    components,
    selectedComponentId,
    removeComponent,
    addComponent,
    updateComponent,
    reorderComponent,
  ])

  return (
    <div className="flex-1 bg-gray-100 overflow-hidden min-w-0 relative min-h-[calc(100vh-4rem)] h-[calc(100vh-4rem)]">
      <div className="absolute inset-0">
        <TransformWrapper
          initialScale={zoom}
          minScale={0.5}
          maxScale={2}
          onZoom={({ state }) => setZoom(state.scale)}
          wheel={{ step: 0.1 }}
          centerOnInit={true}
          limitToBounds={true}
          alignmentAnimation={{ disabled: true }}
          velocityAnimation={{ disabled: true }}
          // Disable panning when dragging components
          panning={{ disabled: isDragging }}
          className="h-full w-full"
        >
          {({ zoomIn, zoomOut, resetTransform }) => (
            <>
              {/* Reposition zoom controls to avoid overlap with properties panel */}
              <div
                className={cn(
                  "absolute bottom-4  right-4 z-10 flex gap-2 bg-white/80 backdrop-blur-sm p-1 rounded-md shadow-sm",
                  showPropertiesPanel && "right-[340px]", // Move controls when properties panel is open
                )}
              >
                <button
                  onClick={() => zoomIn(0.1)}
                  className="h-8 w-8 flex items-center justify-center bg-white rounded-md shadow-sm hover:bg-gray-100"
                  title="Zoom In"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  onClick={() => zoomOut(0.1)}
                  className="h-8 w-8 flex items-center justify-center bg-white rounded-md shadow-sm hover:bg-gray-100"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  onClick={() => resetTransform()}
                  className="h-8 w-8 flex items-center justify-center bg-white rounded-md shadow-sm hover:bg-gray-100"
                  title="Reset Zoom"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              <TransformComponent
                wrapperClass="w-full h-full"
                wrapperStyle={{ width: "100%", height: "100%" }}
                contentClass="w-full h-full flex items-stretch justify-start"
                contentStyle={{ width: "100%", height: "100%" }}
              >
                <div
                  ref={canvasRef}
                  className={cn(
                    "flex-1 w-full h-full max-w-none min-w-0 min-h-[calc(100vh-6rem)] bg-white rounded-lg shadow-sm transition-all overflow-auto border border-gray-200",
                    isOver && canDrop && "ring-2 ring-primary ring-offset-2",
                    isOver && !canDrop && "ring-2 ring-red-500 ring-offset-2",
                  )}
                >
                  {rootComponents.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-muted-foreground ">
                      Drag components here to start building
                    </div>
                  ) : (
                    rootComponents.map((component) => (
                      <ComponentRenderer
                        key={component.id}
                        component={component}
                        allComponents={components}
                        parentType={null}
                      />
                    ))
                  )}
                </div>
              </TransformComponent>
            </>
          )}
        </TransformWrapper>
      </div>
    </div>
  )
}

function ComponentRenderer({
  component,
  allComponents,
  parentType,
}: {
  component: ComponentData
  allComponents: ComponentData[]
  parentType: string | null
}) {
  const {
    selectComponent,
    selectedComponentId,
    updateComponent,
    addComponent,
    removeComponent,
    moveComponent,
    reorderComponent,
    setIsDragging,
    saveComponentFromInstance,
    unsavedComponentTypes,
  } = useEditor()

  const componentDef = initialComponents[component.type]
  const canHaveChildren = componentDef?.allowChildren ?? true
  const isUnsaved = unsavedComponentTypes.includes(component.type)
  const componentRef = useRef<HTMLElement>(null)
  const [isDraggingHandle, setIsDraggingHandle] = useState(false)
  const [isKeyboardMoving, setIsKeyboardMoving] = useState(false)
  const [moveStatus, setMoveStatus] = useState<string | null>(null)

  // Find child components scoped to the same page
  const childComponents = allComponents.filter((c) => c.parentId === component.id && c.pageId === component.pageId)

  // Set up drop target for container components
  const [{ isOver: isOverDrop, canDrop }, drop] = useDrop({
    accept: ["COMPONENT", "CANVAS_COMPONENT"],
    canDrop: (item, monitor) => {
      // Don't allow dropping onto itself
      if ("id" in item && item.id === component.id) {
        return false
      }

      // Don't allow dropping a parent into its child (prevents circular references)
      if ("id" in item) {
        let currentParent = component.parentId
        while (currentParent) {
          if (currentParent === item.id) {
            return false
          }
          const parent = allComponents.find((c) => c.id === currentParent)
          currentParent = parent?.parentId || null
        }
      }

      // Only allow dropping into components that can have children
      return canHaveChildren
    },
    drop: (item, monitor) => {
      if (monitor.didDrop()) {
        return
      }

      if ("component" in item) {
        // This is a new component from the sidebar
        addComponent(item.type, component.id)
      } else if ("id" in item && item.source === "canvas") {
        // This is an existing component being moved
        moveComponent(item.id, component.id)
      }

      return { allowedDrop: true }
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver({ shallow: true }),
      canDrop: !!monitor.canDrop(),
    }),
  })

  // Fix the useDrag implementation by removing the begin method
  const [{ isDragging }, drag, dragPreview] = useDrag({
    type: "CANVAS_COMPONENT",
    item: () => {
      setIsDragging(true)
      return {
        type: component.type,
        id: component.id,
        source: "canvas",
      }
    },
    end: () => {
      setIsDragging(false)
    },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  })

  // Handle click to select component
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    selectComponent(component.id)
  }

  // Add this function to handle context menu right-click selection
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    selectComponent(component.id)
  }

  const handleDelete = () => {
    removeComponent(component.id)
  }

  const handleDuplicate = () => {
    // Create a new component with the same properties
    const newComponentId = addComponent(component.type, component.parentId)
    const newProps = { ...component.props }
    const newStyle = { ...component.style }

    updateComponent(newComponentId, {
      props: newProps,
      style: newStyle,
    })
  }

  const handleSaveComponent = async () => {
    try {
      await saveComponentFromInstance(component)
      toast({
        title: "Component saved",
        description: `${component.type} is now reusable across the project.`,
      })
    } catch (error) {
      console.error("Failed to save component", error)
      toast({
        title: "Save failed",
        description: "Could not save this component. See console for details.",
        variant: "destructive",
      })
    }
  }

  const handleMove = (direction: "up" | "down" | "left" | "right") => {
    try {
      setMoveStatus(`Moving ${direction}...`)
      reorderComponent(component.id, direction)

      // Show success message briefly
      setTimeout(() => {
        setMoveStatus(null)
      }, 1000)
    } catch (error) {
      console.error(`Error moving component ${direction}:`, error)
      setMoveStatus(`Failed to move ${direction}`)

      setTimeout(() => {
        setMoveStatus(null)
      }, 1000)
    }
  }

  // Add keyboard shortcuts for moving components
  const handleKeyDown = (e: KeyboardEvent) => {
    // Only handle keyboard shortcuts if this component is selected
    if (selectedComponentId !== component.id) return

    // Prevent default browser behavior for these keys
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault()
      setIsKeyboardMoving(true)
    }

    // Handle arrow keys with Ctrl/Cmd key pressed
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case "ArrowUp":
          handleMove("up")
          break
        case "ArrowDown":
          handleMove("down")
          break
        case "ArrowLeft":
          handleMove("left")
          break
        case "ArrowRight":
          handleMove("right")
          break
      }
    }
  }

  const handleKeyUp = (e: KeyboardEvent) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      setIsKeyboardMoving(false)
    }
  }

  const isSelected = selectedComponentId === component.id
  // Add keyboard shortcuts for moving components
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isSelected) return

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault()
      }

      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case "ArrowUp":
            handleMove("up")
            break
          case "ArrowDown":
            handleMove("down")
            break
          case "ArrowLeft":
            handleMove("left")
            break
          case "ArrowRight":
            handleMove("right")
            break
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [isSelected, handleMove])

  useEffect(() => {
    const handleKeyUp = (e: KeyboardEvent) => {
      if (!isSelected) return
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        setIsKeyboardMoving(false)
      }
    }

    window.addEventListener("keyup", handleKeyUp)
    return () => {
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [isSelected, setIsKeyboardMoving])

  // Render the component based on its type
  const renderComponent = () => {
    const showDropIndicator = isOverDrop && canDrop && canHaveChildren

    const applyAbsoluteDefaults = (
      className?: string,
      style?: React.CSSProperties,
    ): React.CSSProperties | undefined => {
      const hasAbsolute = className?.includes("absolute")
      const classHasPos = className ? /(top-|bottom-|left-|right-)/.test(className) : false
      const styleHasPos =
        style && ("top" in style || "bottom" in style || "left" in style || "right" in style)

      if (hasAbsolute && !classHasPos && !styleHasPos) {
        return { ...(style || {}), top: 0, left: 0 }
      }
      return style
    }

    const resolvedStyle = applyAbsoluteDefaults(component.props.className as string, component.style)

    const commonProps = {
      onClick: handleClick,
      className: cn(
        isSelected && "ring-2 ring-primary",
        showDropIndicator && "ring-2 ring-green-500 bg-green-50",
        isDragging && "opacity-50",
        isKeyboardMoving && "opacity-50",
      ),
      style: resolvedStyle,
    }

    const mergeStyleIfPresent = (base: React.CSSProperties, overrides?: Partial<React.CSSProperties>) => {
      const next: React.CSSProperties = { ...base }
      if (!overrides) return next
      Object.entries(overrides).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          // @ts-expect-error dynamic assign
          next[key] = value
        }
      })
      return next
    }

    const renderChildren = () => {
      return childComponents.map((child, idx) => (
        <ComponentRenderer key={`${child.id}-${idx}`} component={child} allComponents={allComponents} parentType={component.type} />
      ))
    }

    const componentElement = (() => {
      switch (component.type) {
        case "Container":
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={mergeStyleIfPresent(commonProps.style, {
                minHeight: component.style.minHeight,
                width: component.style.width,
              })}
            >
              {renderChildren()}
            </div>
          )
        case "Flex":
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn(
                "flex",
                component.props.className,
                component.props.direction === "column" && "flex-col",
                component.props.direction === "row-reverse" && "flex-row-reverse",
                component.props.direction === "column-reverse" && "flex-col-reverse",
                commonProps.className,
              )}
              style={mergeStyleIfPresent(commonProps.style, {
                minHeight: component.style.minHeight,
                width: component.style.width,
              })}
            >
              {renderChildren()}
            </div>
          )
        case "Grid":
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn(
                "grid",
                component.props.className,
                `grid-cols-${component.props.columns || 2}`,
                commonProps.className,
              )}
              style={mergeStyleIfPresent(commonProps.style, {
                minHeight: component.style.minHeight,
                width: component.style.width,
              })}
            >
              {renderChildren()}
            </div>
          )
        case "AspectRatio":
          return (
            <AspectRatio
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              ratio={parseRatio(component.props.ratio)}
              className={cn(component.props.className, commonProps.className)}
            >
              {childComponents.length > 0 ? (
                renderChildren()
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                  Aspect ratio content
                </div>
              )}
            </AspectRatio>
          )
        case "Button":
          return (
            <button
              ref={componentRef as React.RefObject<HTMLButtonElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
            >
              {component.props.text || "Button"}
            </button>
          )
        case "Text":
          return (
            <p
              ref={componentRef as React.RefObject<HTMLParagraphElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
            >
              {component.props.text || "Text content"}
            </p>
          )
        case "Heading":
          const HeadingTag = (component.props.level || "h2") as keyof React.JSX.IntrinsicElements
          return (
            <HeadingTag
              ref={componentRef as React.RefObject<any>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
            >
              {component.props.text || "Heading"}
            </HeadingTag>
          )
        case "Label":
          return (
            <Label
              ref={componentRef as React.RefObject<HTMLLabelElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              htmlFor={component.props.htmlFor || undefined}
            >
              {component.props.text || "Label"}
            </Label>
          )
        case "Alert":
          return (
            <Alert
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              variant={component.props.variant || "default"}
              className={cn(component.props.className, commonProps.className)}
            >
              <AlertTitle>{component.props.title || "Alert Title"}</AlertTitle>
              <AlertDescription>{component.props.description || "Alert description goes here"}</AlertDescription>
              {renderChildren()}
            </Alert>
          )
        case "Badge":
          return (
            <Badge
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              variant={component.props.variant || "default"}
              className={cn(component.props.className, commonProps.className)}
            >
              {component.props.text || "Badge"}
            </Badge>
          )
        case "Separator":
          return (
            <Separator
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              orientation={component.props.orientation || "horizontal"}
              className={cn(component.props.className, commonProps.className)}
            />
          )
        case "Select":
          return (
            <div
              ref={componentRef}
              {...commonProps}
              className={cn("w-full max-w-sm", component.props.className, commonProps.className)}
            >
              <Select defaultValue={component.props.value}>
                <SelectTrigger>
                  <SelectValue placeholder={component.props.placeholder || "Select an option"} />
                </SelectTrigger>
                <SelectContent>
                  {(component.props.options || ["Option 1", "Option 2", "Option 3"]).map((option: string) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )
        case "Textarea":
          return (
            <Textarea
              ref={componentRef as React.RefObject<HTMLTextAreaElement>}
              {...commonProps}
              placeholder={component.props.placeholder || "Enter text..."}
              rows={component.props.rows || 4}
              disabled={component.props.disabled}
              className={cn(component.props.className, commonProps.className)}
            />
          )
        case "Image":
          return (
            <img
              {...commonProps}
              src={component.props.src || "/placeholder.svg?height=200&width=400&query=placeholder+image"}
              alt={component.props.alt || "Image"}
              className={cn(component.props.className, commonProps.className)}
            />
          )
        case "Input":
          return (
            <input
              ref={componentRef as React.RefObject<HTMLInputElement>}
              {...commonProps}
              type={component.props.type || "text"}
              placeholder={component.props.placeholder || "Enter text..."}
              className={cn(component.props.className, commonProps.className)}
            />
          )
        case "Checkbox":
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn("flex items-center gap-2", component.props.className, commonProps.className)}
            >
              <Checkbox checked={component.props.checked} disabled={component.props.disabled} />
              <span>{component.props.label || "Checkbox"}</span>
            </div>
          )
        case "Form":
          // Use a div instead of form if this form is nested inside another form
          const FormComponent = parentType === "Form" ? "div" : "form"
          return (
            <FormComponent
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={mergeStyleIfPresent(commonProps.style, {
                minHeight: component.style.minHeight,
                width: component.style.width,
              })}
            >
              {renderChildren()}
            </FormComponent>
          )
        case "Pagination": {
          const totalPages = Math.max(1, Number(component.props.totalPages) || 1)
          const currentPage = Math.min(Math.max(1, Number(component.props.currentPage) || 1), totalPages)
          const pageList =
            totalPages > 5
              ? [1, 2, currentPage, totalPages - 1, totalPages].filter(
                (v, i, arr) => arr.indexOf(v) === i && v >= 1 && v <= totalPages,
              )
              : Array.from({ length: totalPages }, (_, i) => i + 1)

          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn("w-full", component.props.className, commonProps.className)}
            >
              <PaginationRoot>
                <PaginationContent>
                  {component.props.showPrevNext !== false && (
                    <PaginationItem>
                      <PaginationPrevious href="#" />
                    </PaginationItem>
                  )}
                  {pageList.map((page, index) => (
                    <PaginationItem key={`${page}-${index}`}>
                      <PaginationLink href="#" isActive={page === currentPage}>
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  {component.props.showEllipsis && totalPages > pageList.length && (
                    <PaginationItem>
                      <PaginationEllipsis />
                    </PaginationItem>
                  )}
                  {component.props.showPrevNext !== false && (
                    <PaginationItem>
                      <PaginationNext href="#" />
                    </PaginationItem>
                  )}
                </PaginationContent>
              </PaginationRoot>
            </div>
          )
        }
        case "Accordion": {
          const items =
            component.props.items && Array.isArray(component.props.items) && component.props.items.length > 0
              ? component.props.items
              : [
                { value: "item-1", title: "Accordion Item 1", content: "Content for item 1" },
                { value: "item-2", title: "Accordion Item 2", content: "Content for item 2" },
              ]
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
            >
              <Accordion type={component.props.type || "single"} collapsible={component.props.collapsible ?? true}>
                {items.map((item: any) => (
                  <AccordionItem key={item.value} value={item.value}>
                    <AccordionTrigger>{item.title}</AccordionTrigger>
                    <AccordionContent>{item.content}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )
        }
        case "Carousel": {
          const slides =
            component.props.slides && Array.isArray(component.props.slides) && component.props.slides.length > 0
              ? component.props.slides
              : ["Slide 1", "Slide 2", "Slide 3"]

          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn("w-full", component.props.className, commonProps.className)}
            >
              <Carousel
                orientation={component.props.orientation || "horizontal"}
                opts={{ loop: component.props.loop ?? true }}
              >
                <CarouselContent>
                  {slides.map((slide: string, idx: number) => (
                    <CarouselItem key={idx} className="p-2">
                      <div className="flex h-32 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        {slide}
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                {component.props.showControls !== false && (
                  <div className="mt-2 flex items-center justify-between">
                    <CarouselPrevious />
                    <CarouselNext />
                  </div>
                )}
              </Carousel>
            </div>
          )
        }
        case "Chart": {
          const chartType = component.props.type || "bar"
          const data =
            Array.isArray(component.props.data) && component.props.data.length > 0
              ? component.props.data
              : defaultChartData
          const chartHeight = component.props.height || 300
          const chartConfig = { value: { label: "Value", color: "hsl(var(--primary))" } }

          const renderChartBody = () => {
            switch (chartType) {
              case "line":
                return (
                  <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Line type="monotone" dataKey="value" stroke="var(--color-value, hsl(var(--primary)))" />
                  </LineChart>
                )
              case "area":
                return (
                  <AreaChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="var(--color-value, hsl(var(--primary)))"
                      fill="var(--color-value, hsl(var(--primary)))"
                    />
                  </AreaChart>
                )
              case "pie":
              case "donut": {
                const colors = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--muted))"]
                return (
                  <PieChart>
                    <Tooltip content={<ChartTooltipContent />} />
                    <Pie
                      data={data}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={chartType === "donut" ? 50 : 0}
                      outerRadius={80}
                      fill="hsl(var(--primary))"
                      label
                    >
                      {data.map((_, idx) => (
                        <Cell key={idx} fill={colors[idx % colors.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                )
              }
              case "bar":
              default:
                return (
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="value" fill="var(--color-value, hsl(var(--primary)))" radius={4} />
                  </BarChart>
                )
            }
          }

          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn("w-full", component.props.className, commonProps.className)}
            >
              <ChartContainer config={chartConfig}>
                <ResponsiveContainer width="100%" height={chartHeight}>
                  {renderChartBody()}
                </ResponsiveContainer>
              </ChartContainer>
            </div>
          )
        }
        case "AlertDialog":
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn("w-full", component.props.className, commonProps.className)}
            >
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline">{component.props.triggerText || "Open Dialog"}</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{component.props.title || "Alert Dialog"}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {component.props.description || "This is an alert dialog description"}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{component.props.cancelText || "Cancel"}</AlertDialogCancel>
                    <AlertDialogAction>{component.props.confirmText || "Continue"}</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )
        case "Navbar":
          return (
            <nav
              ref={componentRef as React.RefObject<HTMLElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={mergeStyleIfPresent(commonProps.style, {
                width: component.style.width,
              })}
            >
              <div className="font-semibold">{component.props.brand || "Brand"}</div>
              <div className="flex gap-4 items-center">{renderChildren()}</div>
            </nav>
          )
        case "Card":
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={mergeStyleIfPresent(commonProps.style, {
                minHeight: component.style.minHeight,
                width: component.style.width,
              })}
            >
              {component.props.title && <h3 className="text-lg font-semibold mb-2">{component.props.title}</h3>}
              {component.props.description && (
                <p className="text-sm text-muted-foreground mb-4">{component.props.description}</p>
              )}
              {renderChildren()}
            </div>
          )
        case "Hero":
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={mergeStyleIfPresent(commonProps.style, {
                minHeight: component.style.minHeight,
                width: component.style.width,
              })}
            >
              {renderChildren()}
            </div>
          )
        case "Footer":
          return (
            <footer
              ref={componentRef as React.RefObject<HTMLElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={mergeStyleIfPresent(commonProps.style, {
                width: component.style.width,
              })}
            >
              {renderChildren()}
            </footer>
          )
        case "Divider":
          return <hr {...commonProps} className={cn(component.props.className, commonProps.className)} />
        case "Icon":
          return (
            <div ref={componentRef} {...commonProps} className={cn(component.props.className, commonProps.className)}>
              {component.props.icon || "★"}
            </div>
          )
        case "Table": {
          const headers =
            Array.isArray(component.props.headers) && component.props.headers.length > 0
              ? component.props.headers
              : ["Header 1", "Header 2", "Header 3"]
          const rows =
            Array.isArray(component.props.rows) && component.props.rows.length > 0
              ? component.props.rows
              : [
                ["Cell 1", "Cell 2", "Cell 3"],
                ["Cell 4", "Cell 5", "Cell 6"],
              ]
          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn("overflow-auto", component.props.className, commonProps.className)}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    {headers.map((header: string, idx: number) => (
                      <TableHead key={idx}>{header}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row: any[], rowIdx: number) => (
                    <TableRow key={rowIdx}>
                      {row.map((cell, cellIdx) => (
                        <TableCell key={cellIdx}>{cell}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        }
        case "List": {
          const items =
            Array.isArray(component.props.items) && component.props.items.length > 0
              ? component.props.items
              : ["List item 1", "List item 2", "List item 3"]
          const ListTag = component.props.ordered ? "ol" : "ul"

          return (
            <div
              ref={componentRef as React.RefObject<HTMLDivElement>}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
            >
              <ListTag className="list-inside list-disc space-y-2">
                {items.map((item: string, idx: number) => (
                  <li key={idx}>{item}</li>
                ))}
              </ListTag>
            </div>
          )
        }
        default: {
          const { className: rawClassName, ...restProps } = component.props || {}
          const mergedStyle = mergeStyleIfPresent(commonProps.style, component.style)
          const intrinsicFallbacks = new Set(["div","span","section","article","nav","header","footer","main","aside","ul","li","ol","p"])
          const lowerTag = typeof component.type === "string" ? component.type.toLowerCase() : ""
          const elementType = intrinsicFallbacks.has(lowerTag) ? lowerTag : (component.type as any)
          // Render arbitrary tags as real elements so all HTML tags are supported
          return React.createElement(
            elementType,
            {
              ...restProps,
              ref: componentRef as any,
              onClick: handleClick,
              className: cn(rawClassName, commonProps.className),
              style: mergedStyle,
            },
            childComponents.length > 0 ? renderChildren() : null,
          )
        }
      }
    })()

    // Wrap the component with a drop target if it allows children
    const wrappedComponent = canHaveChildren ? (
      <div ref={drop} className={cn(isOverDrop && canDrop && "ring-2 ring-green-500 ring-inset")} style={{ width: "100%" }}>
        {componentElement}
      </div>
    ) : (
      componentElement
    )

    // Add drag preview and drag handle
    return (
      <div ref={dragPreview} className={cn("group", isDragging && "opacity-50")} style={{ width: "100%" }}>
        {wrappedComponent}

        {/* Drag handle */}
        <div
          ref={drag}
          className="absolute -top-3 -left-3 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-move z-10"
          onMouseDown={(e) => {
            e.stopPropagation()
            setIsDraggingHandle(true)
          }}
          onMouseUp={() => setIsDraggingHandle(false)}
        >
          <Move className="h-3 w-3" />
        </div>

        {/* Move status indicator */}
        {moveStatus && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-black bg-opacity-75 text-white px-3 py-1 rounded z-50">
            {moveStatus}
          </div>
        )}
      </div>
    )
  }

  // Wrap with context menu for additional options
  return (
    <ContextMenu>
      <ContextMenuTrigger onContextMenu={handleContextMenu}>{renderComponent()}</ContextMenuTrigger>
      <ContextMenuContent className="w-64">
        <ContextMenuItem onClick={handleClick}>
          <Settings className="mr-2 h-4 w-4" />
          Edit Properties
        </ContextMenuItem>
        <ContextMenuItem onClick={handleDuplicate}>
          <Copy className="mr-2 h-4 w-4" />
          Duplicate
        </ContextMenuItem>
        {isUnsaved && (
          <ContextMenuItem onClick={handleSaveComponent}>
            <Save className="mr-2 h-4 w-4" />
            Save as reusable component
          </ContextMenuItem>
        )}
        <ContextMenuItem onClick={handleDelete}>
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem onClick={() => handleMove("up")} className="bg-blue-50 hover:bg-blue-100">
          <ArrowUp className="mr-2 h-4 w-4" />
          <span className="font-medium">Move Up</span>
        </ContextMenuItem>
        <ContextMenuItem onClick={() => handleMove("down")} className="bg-blue-50 hover:bg-blue-100">
          <ArrowDown className="mr-2 h-4 w-4" />
          <span className="font-medium">Move Down</span>
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem onClick={() => handleMove("left")} className="bg-blue-50 hover:bg-blue-100">
          <ArrowLeft className="mr-2 h-4 w-4" />
          <span className="font-medium">Move Left</span>
        </ContextMenuItem>
        <ContextMenuItem onClick={() => handleMove("right")} className="bg-blue-50 hover:bg-blue-100">
          <ArrowRight className="mr-2 h-4 w-4" />
          <span className="font-medium">Move Right</span>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
