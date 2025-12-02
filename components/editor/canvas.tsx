"use client"

import { useEffect, useState, useRef } from "react"
import { useEditor } from "./editor-provider"
import { useDrop, useDrag } from "react-dnd"
import type { ComponentData } from "@/types/editor"
import { initialComponents } from "@/lib/initial-components"
import { cn } from "@/lib/utils"
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch"
import type React from "react"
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
  ZoomIn,
  ZoomOut,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react"

export function Canvas() {
  const {
    components,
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
        console.log("Moving component to root level:", item.id)
        moveComponent(item.id, null)
        return { dropped: true }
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
  const rootComponents = components.filter((component) => !component.parentId)

  return (
    <div className="flex-1 bg-gray-100 overflow-hidden">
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
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <>
            {/* Reposition zoom controls to avoid overlap with properties panel */}
            <div
              className={cn(
                "absolute bottom-4 right-4 z-10 flex gap-2 bg-white/80 backdrop-blur-sm p-1 rounded-md shadow-sm",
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
              contentClass="flex items-center justify-center min-h-full p-8"
            >
              <div
                ref={canvasRef}
                className={cn(
                  "w-full max-w-5xl min-h-[600px] bg-white rounded-lg shadow-sm transition-all mx-auto",
                  isOver && canDrop && "ring-2 ring-primary ring-offset-2",
                  isOver && !canDrop && "ring-2 ring-red-500 ring-offset-2",
                )}
                style={{
                  minWidth: "1000px",
                  minHeight: "800px",
                  margin: "0 auto",
                }}
              >
                {rootComponents.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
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
  } = useEditor()

  const componentDef = initialComponents[component.type]
  const componentRef = useRef<HTMLDivElement>(null)
  const [isDraggingHandle, setIsDraggingHandle] = useState(false)
  const [isKeyboardMoving, setIsKeyboardMoving] = useState(false)
  const [moveStatus, setMoveStatus] = useState<string | null>(null)

  // Find child components
  const childComponents = allComponents.filter((c) => c.parentId === component.id)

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
      return componentDef.allowChildren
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

  if (!componentDef) {
    return null
  }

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
    const showDropIndicator = isOverDrop && canDrop && componentDef.allowChildren

    const commonProps = {
      onClick: handleClick,
      className: cn(
        isSelected && "ring-2 ring-primary",
        showDropIndicator && "ring-2 ring-green-500 bg-green-50",
        isDragging && "opacity-50",
        isKeyboardMoving && "opacity-50",
      ),
      style: component.style,
    }

    const renderChildren = () => {
      return childComponents.map((child) => (
        <ComponentRenderer key={child.id} component={child} allComponents={allComponents} parentType={component.type} />
      ))
    }

    const componentElement = (() => {
      switch (component.type) {
        case "Container":
          return (
            <div
              ref={componentRef}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={{
                ...commonProps.style,
                minHeight: component.style.minHeight || "100px",
                width: component.style.width || "100%",
              }}
            >
              {renderChildren()}
            </div>
          )
        case "Flex":
          return (
            <div
              ref={componentRef}
              {...commonProps}
              className={cn(
                "flex",
                component.props.className,
                component.props.direction === "column" && "flex-col",
                component.props.direction === "row-reverse" && "flex-row-reverse",
                component.props.direction === "column-reverse" && "flex-col-reverse",
                commonProps.className,
              )}
              style={{
                ...commonProps.style,
                minHeight: component.style.minHeight || "100px",
                width: component.style.width || "100%",
              }}
            >
              {renderChildren()}
            </div>
          )
        case "Grid":
          return (
            <div
              ref={componentRef}
              {...commonProps}
              className={cn(
                "grid",
                component.props.className,
                `grid-cols-${component.props.columns || 2}`,
                commonProps.className,
              )}
              style={{
                ...commonProps.style,
                minHeight: component.style.minHeight || "100px",
                width: component.style.width || "100%",
              }}
            >
              {renderChildren()}
            </div>
          )
        case "Button":
          return (
            <button
              ref={componentRef}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
            >
              {component.props.text || "Button"}
            </button>
          )
        case "Text":
          return (
            <p ref={componentRef} {...commonProps} className={cn(component.props.className, commonProps.className)}>
              {component.props.text || "Text content"}
            </p>
          )
        case "Heading":
          const HeadingTag = (component.props.level || "h2") as keyof React.JSX.IntrinsicElements
          return (
            <HeadingTag
              ref={componentRef}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
            >
              {component.props.text || "Heading"}
            </HeadingTag>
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
              ref={componentRef}
              {...commonProps}
              type={component.props.type || "text"}
              placeholder={component.props.placeholder || "Enter text..."}
              className={cn(component.props.className, commonProps.className)}
            />
          )
        case "Form":
          // Use a div instead of form if this form is nested inside another form
          const FormComponent = parentType === "Form" ? "div" : "form"
          return (
            <FormComponent
              ref={componentRef}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={{
                ...commonProps.style,
                minHeight: component.style.minHeight || "100px",
                width: component.style.width || "100%",
              }}
            >
              {renderChildren()}
            </FormComponent>
          )
        case "Navbar":
          return (
            <nav
              ref={componentRef}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={{
                ...commonProps.style,
                width: component.style.width || "100%",
              }}
            >
              {renderChildren()}
            </nav>
          )
        case "Card":
          return (
            <div
              ref={componentRef}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={{
                ...commonProps.style,
                minHeight: component.style.minHeight || "100px",
                width: component.style.width || "300px",
              }}
            >
              {renderChildren()}
            </div>
          )
        case "Hero":
          return (
            <div
              ref={componentRef}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={{
                ...commonProps.style,
                minHeight: component.style.minHeight || "400px",
                width: component.style.width || "100%",
              }}
            >
              {renderChildren()}
            </div>
          )
        case "Footer":
          return (
            <footer
              ref={componentRef}
              {...commonProps}
              className={cn(component.props.className, commonProps.className)}
              style={{
                ...commonProps.style,
                width: component.style.width || "100%",
              }}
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
        default:
          return (
            <div
              ref={componentRef}
              {...commonProps}
              className={cn("p-4 border border-dashed border-gray-300 rounded-md", commonProps.className)}
            >
              Unknown component: {component.type}
            </div>
          )
      }
    })()

    // Wrap the component with a drop target if it allows children
    const wrappedComponent = componentDef.allowChildren ? (
      <div
        ref={drop}
        className={cn("relative", isOverDrop && canDrop && "ring-2 ring-green-500 ring-inset")}
        style={{ width: "100%" }}
      >
        {componentElement}
      </div>
    ) : (
      componentElement
    )

    // Add drag preview and drag handle
    return (
      <div ref={dragPreview} className={cn("group relative", isDragging && "opacity-50")} style={{ width: "100%" }}>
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
