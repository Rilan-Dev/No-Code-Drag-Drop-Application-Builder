"use client"

import type React from "react"

import { useEditor } from "./editor-provider"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Smartphone, Tablet, Monitor, RefreshCw } from "lucide-react"
import type { JSX } from "react"

export function PreviewMode() {
  const { components, pages, currentPageId, switchPage } = useEditor()
  const [deviceType, setDeviceType] = useState("desktop")

  // Filter components for the current page
  const currentPageComponents = components.filter((c) => c.pageId === currentPageId)
  const rootComponents = currentPageComponents.filter((c) => !c.parentId)

  // Get current page
  const currentPage = pages.find((page) => page.id === currentPageId)

  // Render components recursively
  const renderComponent = (component: (typeof components)[0]): React.ReactNode => {
    const childComponents = components.filter((c) => c.parentId === component.id)

    const renderChildren = () => {
      return childComponents.map((child) => renderComponent(child))
    }

    const style = {
      ...component.style,
      // Ensure proper styling for preview
      boxSizing: "border-box" as const,
    }

    switch (component.type) {
      case "Container":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            {renderChildren()}
          </div>
        )
      case "Flex":
        return (
          <div
            key={component.id}
            className={`${component.props.className} ${
              component.props.direction === "column"
                ? "flex-col"
                : component.props.direction === "row-reverse"
                  ? "flex-row-reverse"
                  : component.props.direction === "column-reverse"
                    ? "flex-col-reverse"
                    : ""
            }`}
            style={style}
          >
            {renderChildren()}
          </div>
        )
      case "Grid":
        return (
          <div
            key={component.id}
            className={`${component.props.className} grid-cols-${component.props.columns || 2}`}
            style={style}
          >
            {renderChildren()}
          </div>
        )
      case "Button":
        return (
          <button key={component.id} className={component.props.className} style={style}>
            {component.props.text || "Button"}
          </button>
        )
      case "Text":
        return (
          <p key={component.id} className={component.props.className} style={style}>
            {component.props.text || "Text content"}
          </p>
        )
      case "Heading":
        const HeadingTag = (component.props.level || "h2") as keyof JSX.IntrinsicElements
        return (
          <HeadingTag key={component.id} className={component.props.className} style={style}>
            {component.props.text || "Heading"}
          </HeadingTag>
        )
      case "Image":
        return (
          <img
            key={component.id}
            src={component.props.src || "/placeholder-image.png"}
            alt={component.props.alt || "Image"}
            className={component.props.className}
            style={style}
          />
        )
      case "Input":
        return (
          <input
            key={component.id}
            type={component.props.type || "text"}
            placeholder={component.props.placeholder || "Enter text..."}
            className={component.props.className}
            style={style}
          />
        )
      case "Form":
        return (
          <form
            key={component.id}
            className={component.props.className}
            style={style}
            onSubmit={(e) => e.preventDefault()}
          >
            {renderChildren()}
          </form>
        )
      case "Navbar":
        return (
          <nav key={component.id} className={component.props.className} style={style}>
            {renderChildren()}
          </nav>
        )
      case "Card":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            {renderChildren()}
          </div>
        )
      case "Hero":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            {renderChildren()}
          </div>
        )
      case "Footer":
        return (
          <footer key={component.id} className={component.props.className} style={style}>
            {renderChildren()}
          </footer>
        )
      case "Divider":
        return <hr key={component.id} className={component.props.className} style={style} />
      case "Icon":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            {component.props.icon || "★"}
          </div>
        )
      default:
        return (
          <div key={component.id} className="p-4 border border-dashed border-gray-300 rounded-md" style={style}>
            Unknown component: {component.type}
            {renderChildren()}
          </div>
        )
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-2 border-b">
        <div className="flex items-center gap-2">
          <Button
            variant={deviceType === "mobile" ? "default" : "outline"}
            size="icon"
            onClick={() => setDeviceType("mobile")}
          >
            <Smartphone className="h-4 w-4" />
          </Button>
          <Button
            variant={deviceType === "tablet" ? "default" : "outline"}
            size="icon"
            onClick={() => setDeviceType("tablet")}
          >
            <Tablet className="h-4 w-4" />
          </Button>
          <Button
            variant={deviceType === "desktop" ? "default" : "outline"}
            size="icon"
            onClick={() => setDeviceType("desktop")}
          >
            <Monitor className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Select value={currentPageId} onValueChange={switchPage}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select page" />
            </SelectTrigger>
            <SelectContent>
              {pages.map((page) => (
                <SelectItem key={page.id} value={page.id}>
                  {page.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" size="icon" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 bg-gray-100 overflow-auto p-4 flex items-center justify-center">
        <div
          className={`bg-white shadow-sm overflow-auto transition-all border ${
            deviceType === "mobile"
              ? "w-[375px] h-[667px]"
              : deviceType === "tablet"
                ? "w-[768px] h-[1024px]"
                : "w-full max-w-5xl min-h-[800px]"
          }`}
          style={{
            maxHeight: deviceType === "desktop" ? "none" : undefined,
          }}
        >
          {rootComponents.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No components added to this page yet
            </div>
          ) : (
            <div className="w-full h-full">{rootComponents.map((component) => renderComponent(component))}</div>
          )}
        </div>
      </div>
    </div>
  )
}
