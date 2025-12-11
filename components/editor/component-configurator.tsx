// @ts-nocheck
"use client"

import { useEditor } from "./editor-provider"
import { componentAPI, handleAPIError } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { PropDefinition, ComponentDefinition } from "@/types/editor"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/use-toast"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import {
  X,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlignJustify,
  Copy,
  Trash2,
  RefreshCw,
  Clipboard,
  Eye,
  EyeOff,
  Lock,
  Unlock,
} from "lucide-react"
import { useState, useEffect, useCallback, useRef } from "react"

export function ComponentConfigurator() {
  const {
    components,
    currentPageId,
    selectedComponentId,
    updateComponent,
    selectComponent,
    showPropertiesPanel,
    setShowPropertiesPanel,
    reorderComponent,
    addComponent,
    removeComponent,
  } = useEditor()

  const [moveStatus, setMoveStatus] = useState<{
    direction: string | null
    success: boolean | null
  }>({ direction: null, success: null })

  const [componentDefinitions, setComponentDefinitions] = useState<ComponentDefinition[]>([])
  const [loading, setLoading] = useState(false)
  const [panelWidth, setPanelWidth] = useState<number>(() => {
    if (typeof window === "undefined") return 320
    const saved = Number.parseInt(localStorage.getItem("config-panel-width") || "", 10)
    if (Number.isFinite(saved)) return Math.min(500, Math.max(260, saved))
    return 320
  })
  const isResizingRef = useRef(false)
  const [outlineHeight, setOutlineHeight] = useState<number>(() => {
    if (typeof window === "undefined") return 220
    const saved = Number.parseInt(localStorage.getItem("outline-height") || "", 10)
    if (Number.isFinite(saved)) return Math.min(400, Math.max(120, saved))
    return 220
  })
  const isResizingOutlineRef = useRef(false)

  // Load component definitions from API
  useEffect(() => {
    const loadComponentDefinitions = async () => {
      setLoading(true)
      try {
        const response = await componentAPI.getAll()
        if (response.success) {
          setComponentDefinitions(response.data)
        }
      } catch (error) {
        handleAPIError(error)
        toast({
          title: "Error",
          description: "Failed to load component definitions",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    loadComponentDefinitions()
  }, [])

  const handlePropChange = (name: string, value: any) => {
    const nextProps = {
      ...selectedComponent.props,
      [name]: value,
    }

    // Special case: keep Grid columns in sync with Tailwind className token
    if (name === "columns" && selectedComponent.type === "Grid") {
      const currentClass = (selectedComponent.props.className as string) || ""
      const tokens = currentClass.split(/\s+/).filter(Boolean)
      const filtered = tokens.filter((t) => !t.startsWith("grid-cols-"))
      const token = value ? `grid-cols-${value}` : null
      nextProps.className = token ? [...filtered, token].join(" ") : filtered.join(" ")
    }

    updateComponent(selectedComponentId, {
      props: nextProps,
    })
  }

  const handleStyleChange = (property: string, value: string) => {
    updateComponent(selectedComponentId, {
      style: {
        ...selectedComponent.style,
        [property]: value,
      },
    })
  }

  const handleClose = () => {
    setShowPropertiesPanel(false)
    selectComponent(null)
  }

  // Helpers to keep Tailwind className as the single source of truth for sizing/spacing
  const applyClassToken = useCallback(
    (current: string, token: string | null, prefixes: string[]) => {
      const tokens = (current || "").split(/\s+/).filter(Boolean)
      const filtered = tokens.filter(
        (t) => !prefixes.some((prefix) => t === prefix || t.startsWith(prefix)),
      )
      if (token) {
        filtered.push(token)
      }
      return filtered.join(" ").trim()
    },
    [],
  )

  const setClassNameValue = useCallback(
    (next: string) => handlePropChange("className", next.trim()),
    [handlePropChange],
  )

  if (!showPropertiesPanel || !selectedComponentId) {
    return null
  }

  const selectedComponent = components.find((c) => c.id === selectedComponentId)

  if (!selectedComponent) {
    return null
  }

  // Find component definition from loaded definitions
  const componentDef = componentDefinitions.find((def) => def.type === selectedComponent.type)

  if (!componentDef) {
    return (
      <div className="w-80 border-l bg-background flex flex-col h-full">
        <div className="flex items-center justify-between p-3 border-b">
          <h3 className="font-medium text-sm">Component not found</h3>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowPropertiesPanel(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-4 text-center text-muted-foreground">
          <p>Component definition not found</p>
          <p className="text-xs mt-1">Type: {selectedComponent.type}</p>
        </div>
      </div>
    )
  }

  const classNameValue = selectedComponent.props.className || ""

  const handleDuplicate = () => {
    // Create a new component with the same properties
    const newComponentId = addComponent(selectedComponent.type, selectedComponent.parentId)
    const newProps = { ...selectedComponent.props }
    const newStyle = { ...selectedComponent.style }

    updateComponent(newComponentId, {
      props: newProps,
      style: newStyle,
    })

    toast({
      title: "Component duplicated",
      description: `${componentDef.label} has been duplicated`,
    })
  }

  const handleMove = (direction: "up" | "down" | "left" | "right") => {
    if (!selectedComponentId) return
    try {
      // Perform the reordering
      reorderComponent(selectedComponentId, direction)

      // Show success feedback
      setMoveStatus({ direction, success: true })

      // Clear feedback after 1 second
      setTimeout(() => {
        setMoveStatus({ direction: null, success: null })
      }, 1000)
    } catch (error) {
      console.error("Error moving component:", error)
      setMoveStatus({ direction, success: false })
      setTimeout(() => {
        setMoveStatus({ direction: null, success: null })
      }, 1000)
      toast({
        title: "Cannot move component",
        description: "Check the hierarchy; this item may already be at the edge.",
        variant: "destructive",
      })
    }
  }

  const getButtonVariant = (direction: "up" | "down" | "left" | "right") => {
    if (moveStatus.direction === direction) {
      return moveStatus.success ? "success" : "destructive"
    }
    return "outline"
  }

  return (
    <div
      className="border-l bg-background flex flex-col h-full relative"
      style={{ width: panelWidth }}
    >
      <div
        className="absolute left-0 top-0 h-full w-1 cursor-col-resize hover:bg-muted/80"
        onMouseDown={(e) => {
          isResizingRef.current = true
          const startX = e.clientX
          const startWidth = panelWidth
          const handleMove = (moveEvent: MouseEvent) => {
            if (!isResizingRef.current) return
            const delta = startX - moveEvent.clientX
            const next = Math.min(500, Math.max(260, startWidth + delta))
            setPanelWidth(next)
            localStorage.setItem("config-panel-width", String(next))
          }
          const handleUp = () => {
            isResizingRef.current = false
            document.removeEventListener("mousemove", handleMove)
            document.removeEventListener("mouseup", handleUp)
          }
          document.addEventListener("mousemove", handleMove)
          document.addEventListener("mouseup", handleUp)
        }}
      />
      <div className="flex items-center justify-between p-3 border-b">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary"></div>
          <h3 className="font-medium text-sm">{componentDef.label}</h3>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleDuplicate} title="Duplicate">
            <Copy className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleClose} title="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Tabs defaultValue="props" className="flex-1 flex flex-col min-h-0">
        <div className="px-3 pt-2 flex-shrink-0">
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="props" className="text-xs">
              Props
            </TabsTrigger>
            <TabsTrigger value="styles" className="text-xs">
              Styles
            </TabsTrigger>
            <TabsTrigger value="layout" className="text-xs">
              Layout
            </TabsTrigger>
            <TabsTrigger value="actions" className="text-xs">
              Actions
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 min-h-0">
          <ScrollArea className="h-full" type="always">
            <div className="p-3 pb-6">
              <TabsContent value="props" className="mt-0 space-y-4">
                <Card>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Tailwind classes</Label>
                    </div>
                    <Textarea
                      value={classNameValue}
                      onChange={(e) => handlePropChange("className", e.target.value)}
                      className="font-mono text-xs"
                      placeholder="e.g. w-full px-4 py-2 bg-white shadow"
                      rows={3}
                    />
                  </CardContent>
                </Card>
                {componentDef.propDefinitions.map((propDef) => (
                  <PropEditor
                    key={propDef.name}
                    propDef={propDef}
                    value={selectedComponent.props[propDef.name] || propDef.defaultValue}
                    onChange={(value) => handlePropChange(propDef.name, value)}
                  />
                ))}
                {componentDef.propDefinitions.length === 0 && (
                  <div className="text-center py-6 text-muted-foreground">
                    <p>No properties available for this component</p>
                  </div>
                )}
                <div className="h-4 flex-shrink-0" />
              </TabsContent>

              <TabsContent value="styles" className="mt-0 space-y-4">
                <Card>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Tailwind classes</Label>
                    </div>
                    <Textarea
                      value={classNameValue}
                      onChange={(e) => handlePropChange("className", e.target.value)}
                      className="font-mono text-xs"
                      placeholder="e.g. w-full px-4 py-2 bg-white shadow"
                      rows={3}
                    />
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Dimensions</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Width</Label>
                        <div className="flex gap-1">
                          <Select
                            value={
                              classNameValue.split(/\s+/).find((t) => t.startsWith("w-")) || "w-auto"
                            }
                            onValueChange={(value) => {
                              if (value === "custom") {
                                handleStyleChange("width", selectedComponent.style.customWidth || "")
                                return
                              }
                              setClassNameValue(applyClassToken(classNameValue, value, ["w-"]))
                              handleStyleChange("width", undefined)
                            }}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Width" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="w-auto">Auto</SelectItem>
                              <SelectItem value="w-full">Full (100%)</SelectItem>
                              <SelectItem value="w-3/4">75%</SelectItem>
                              <SelectItem value="w-1/2">Half (50%)</SelectItem>
                              <SelectItem value="w-1/4">25%</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          {selectedComponent.style.width && selectedComponent.style.width !== undefined && (
                            <Input
                              value={selectedComponent.style.customWidth || ""}
                              onChange={(e) => {
                                handleStyleChange("customWidth", e.target.value)
                                handleStyleChange("width", e.target.value)
                              }}
                              className="h-8 w-20"
                              placeholder="100px"
                            />
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Height</Label>
                        <div className="flex gap-1">
                          <Select
                            value={
                              classNameValue.split(/\s+/).find((t) => t.startsWith("h-")) || "h-auto"
                            }
                            onValueChange={(value) => {
                              if (value === "custom") {
                                handleStyleChange("height", selectedComponent.style.customHeight || "")
                                return
                              }
                              setClassNameValue(applyClassToken(classNameValue, value, ["h-"]))
                              handleStyleChange("height", undefined)
                            }}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Height" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="h-auto">Auto</SelectItem>
                              <SelectItem value="h-full">Full (100%)</SelectItem>
                              <SelectItem value="h-3/4">75%</SelectItem>
                              <SelectItem value="h-1/2">Half (50%)</SelectItem>
                              <SelectItem value="h-1/4">25%</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          {selectedComponent.style.height && selectedComponent.style.height !== undefined && (
                            <Input
                              value={selectedComponent.style.customHeight || ""}
                              onChange={(e) => {
                                handleStyleChange("customHeight", e.target.value)
                                handleStyleChange("height", e.target.value)
                              }}
                              className="h-8 w-20"
                              placeholder="100px"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Spacing</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Padding</Label>
                        <div className="flex gap-1">
                          <Select
                            value={
                              classNameValue.split(/\s+/).find((t) => t.startsWith("p-")) || "p-0"
                            }
                            onValueChange={(value) => {
                              if (value === "custom") {
                                handleStyleChange("padding", selectedComponent.style.customPadding || "")
                                return
                              }
                              setClassNameValue(applyClassToken(classNameValue, value, ["p-"]))
                              handleStyleChange("padding", undefined)
                            }}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Padding" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="p-0">None</SelectItem>
                              <SelectItem value="p-2">Small</SelectItem>
                              <SelectItem value="p-4">Medium</SelectItem>
                              <SelectItem value="p-8">Large</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          {selectedComponent.style.padding && selectedComponent.style.padding !== undefined && (
                            <Input
                              value={selectedComponent.style.customPadding || ""}
                              onChange={(e) => {
                                handleStyleChange("customPadding", e.target.value)
                                handleStyleChange("padding", e.target.value)
                              }}
                              className="h-8 w-20"
                              placeholder="10px"
                            />
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Margin</Label>
                        <div className="flex gap-1">
                          <Select
                            value={
                              classNameValue.split(/\s+/).find((t) => t.startsWith("m-")) || "m-0"
                            }
                            onValueChange={(value) => {
                              if (value === "custom") {
                                handleStyleChange("margin", selectedComponent.style.customMargin || "")
                                return
                              }
                              setClassNameValue(applyClassToken(classNameValue, value, ["m-"]))
                              handleStyleChange("margin", undefined)
                            }}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Margin" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="m-0">None</SelectItem>
                              <SelectItem value="m-2">Small</SelectItem>
                              <SelectItem value="m-4">Medium</SelectItem>
                              <SelectItem value="m-8">Large</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          {selectedComponent.style.margin && selectedComponent.style.margin !== undefined && (
                            <Input
                              value={selectedComponent.style.customMargin || ""}
                              onChange={(e) => {
                                handleStyleChange("customMargin", e.target.value)
                                handleStyleChange("margin", e.target.value)
                              }}
                              className="h-8 w-20"
                              placeholder="10px"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Padding Y</Label>
                        <Input
                          value={selectedComponent.style.paddingTop || ""}
                          onChange={(e) => handleStyleChange("paddingTop", e.target.value)}
                          className="h-8"
                          placeholder="Top"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">&nbsp;</Label>
                        <Input
                          value={selectedComponent.style.paddingBottom || ""}
                          onChange={(e) => handleStyleChange("paddingBottom", e.target.value)}
                          className="h-8"
                          placeholder="Bottom"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Padding X</Label>
                        <Input
                          value={selectedComponent.style.paddingLeft || ""}
                          onChange={(e) => handleStyleChange("paddingLeft", e.target.value)}
                          className="h-8"
                          placeholder="Left"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">&nbsp;</Label>
                        <Input
                          value={selectedComponent.style.paddingRight || ""}
                          onChange={(e) => handleStyleChange("paddingRight", e.target.value)}
                          className="h-8"
                          placeholder="Right"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Colors</h4>
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Background</Label>
                        <div className="flex gap-2">
                          <Input
                            type="color"
                            value={selectedComponent.style.backgroundColor || "#ffffff"}
                            onChange={(e) => handleStyleChange("backgroundColor", e.target.value)}
                            className="w-10 h-8 p-1"
                          />
                          <Input
                            type="text"
                            value={selectedComponent.style.backgroundColor || ""}
                            onChange={(e) => handleStyleChange("backgroundColor", e.target.value)}
                            placeholder="#ffffff"
                            className="flex-1 h-8"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Text Color</Label>
                        <div className="flex gap-2">
                          <Input
                            type="color"
                            value={selectedComponent.style.color || "#000000"}
                            onChange={(e) => handleStyleChange("color", e.target.value)}
                            className="w-10 h-8 p-1"
                          />
                          <Input
                            type="text"
                            value={selectedComponent.style.color || ""}
                            onChange={(e) => handleStyleChange("color", e.target.value)}
                            placeholder="#000000"
                            className="flex-1 h-8"
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Typography</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Font Size</Label>
                        <Select
                          value={selectedComponent.style.fontSize || "1rem"}
                          onValueChange={(value) => handleStyleChange("fontSize", value)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue placeholder="Font Size" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="0.75rem">XS</SelectItem>
                            <SelectItem value="0.875rem">Small</SelectItem>
                            <SelectItem value="1rem">Medium</SelectItem>
                            <SelectItem value="1.25rem">Large</SelectItem>
                            <SelectItem value="1.5rem">XL</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Font Weight</Label>
                        <Select
                          value={selectedComponent.style.fontWeight || "normal"}
                          onValueChange={(value) => handleStyleChange("fontWeight", value)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue placeholder="Weight" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="bold">Bold</SelectItem>
                            <SelectItem value="lighter">Light</SelectItem>
                            <SelectItem value="bolder">Bolder</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Border</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Width</Label>
                        <Select
                          value={selectedComponent.style.borderWidth || "0"}
                          onValueChange={(value) => handleStyleChange("borderWidth", value)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue placeholder="Width" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="0">None</SelectItem>
                            <SelectItem value="1px">1px</SelectItem>
                            <SelectItem value="2px">2px</SelectItem>
                            <SelectItem value="4px">4px</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Style</Label>
                        <Select
                          value={selectedComponent.style.borderStyle || "solid"}
                          onValueChange={(value) => handleStyleChange("borderStyle", value)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue placeholder="Style" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="solid">Solid</SelectItem>
                            <SelectItem value="dashed">Dashed</SelectItem>
                            <SelectItem value="dotted">Dotted</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Color</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={selectedComponent.style.borderColor || "#000000"}
                          onChange={(e) => handleStyleChange("borderColor", e.target.value)}
                          className="w-10 h-8 p-1"
                        />
                        <Input
                          type="text"
                          value={selectedComponent.style.borderColor || ""}
                          onChange={(e) => handleStyleChange("borderColor", e.target.value)}
                          placeholder="#000000"
                          className="flex-1 h-8"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Radius</Label>
                      <Select
                        value={selectedComponent.style.borderRadius || "0"}
                        onValueChange={(value) => handleStyleChange("borderRadius", value)}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Radius" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">None</SelectItem>
                          <SelectItem value="0.25rem">Small</SelectItem>
                          <SelectItem value="0.5rem">Medium</SelectItem>
                          <SelectItem value="1rem">Large</SelectItem>
                          <SelectItem value="9999px">Full</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
                <div className="h-4 flex-shrink-0" />
              </TabsContent>

              <TabsContent value="layout" className="mt-0 space-y-4">
                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Position</h4>
                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        variant={getButtonVariant("up")}
                        size="sm"
                        onClick={() => handleMove("up")}
                        className="h-8 col-start-2"
                      >
                        <ArrowUp className="h-4 w-4 mr-1" />
                        <span className="text-xs">Up</span>
                      </Button>
                      <Button
                        variant={getButtonVariant("left")}
                        size="sm"
                        onClick={() => handleMove("left")}
                        className="h-8"
                      >
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        <span className="text-xs">Left</span>
                      </Button>
                      <div className="flex items-center justify-center">
                        <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                          <span className="text-[10px]">Move</span>
                        </div>
                      </div>
                      <Button
                        variant={getButtonVariant("right")}
                        size="sm"
                        onClick={() => handleMove("right")}
                        className="h-8"
                      >
                        <ArrowRight className="h-4 w-4 mr-1" />
                        <span className="text-xs">Right</span>
                      </Button>
                      <Button
                        variant={getButtonVariant("down")}
                        size="sm"
                        onClick={() => handleMove("down")}
                        className="h-8 col-start-2"
                      >
                        <ArrowDown className="h-4 w-4 mr-1" />
                        <span className="text-xs">Down</span>
                      </Button>
                    </div>

                    {moveStatus.direction && (
                      <div
                        className={`mt-2 p-2 rounded text-center text-xs ${
                          moveStatus.success ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                        }`}
                      >
                        {moveStatus.success
                          ? `Moved ${moveStatus.direction}`
                          : `Could not move ${moveStatus.direction}`}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Display</h4>
                    <div className="space-y-1">
                      <Label className="text-xs">Display</Label>
                          <Select
                            value={
                              classNameValue.split(/\s+/).find((t) =>
                                ["block", "inline-block", "flex", "grid", "none", "inline-flex"].includes(t),
                              ) || selectedComponent.style.display || "block"
                            }
                            onValueChange={(value) => {
                              if (value === "none") {
                                setClassNameValue(applyClassToken(classNameValue, "hidden", ["block", "inline-block", "flex", "grid", "hidden", "inline-flex"]))
                                handleStyleChange("display", undefined)
                                return
                              }
                              setClassNameValue(
                                applyClassToken(classNameValue, value, ["block", "inline-block", "flex", "grid", "hidden", "inline-flex"]),
                              )
                              handleStyleChange("display", undefined)
                            }}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue placeholder="Display" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="block">Block</SelectItem>
                              <SelectItem value="inline-block">Inline Block</SelectItem>
                              <SelectItem value="flex">Flex</SelectItem>
                              <SelectItem value="inline-flex">Inline Flex</SelectItem>
                              <SelectItem value="grid">Grid</SelectItem>
                              <SelectItem value="none">Hidden</SelectItem>
                            </SelectContent>
                          </Select>
                    </div>
                    {selectedComponent.style.display === "flex" && (
                      <>
                        <div className="space-y-1">
                          <Label className="text-xs">Flex Direction</Label>
                          <Select
                            value={selectedComponent.style.flexDirection || "row"}
                            onValueChange={(value) => handleStyleChange("flexDirection", value)}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue placeholder="Direction" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="row">Row</SelectItem>
                              <SelectItem value="column">Column</SelectItem>
                              <SelectItem value="row-reverse">Row Reverse</SelectItem>
                              <SelectItem value="column-reverse">Column Reverse</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Justify Content</Label>
                          <Select
                            value={selectedComponent.style.justifyContent || "flex-start"}
                            onValueChange={(value) => handleStyleChange("justifyContent", value)}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue placeholder="Justify" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="flex-start">Start</SelectItem>
                              <SelectItem value="center">Center</SelectItem>
                              <SelectItem value="flex-end">End</SelectItem>
                              <SelectItem value="space-between">Space Between</SelectItem>
                              <SelectItem value="space-around">Space Around</SelectItem>
                              <SelectItem value="space-evenly">Space Evenly</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Align Items</Label>
                          <Select
                            value={selectedComponent.style.alignItems || "stretch"}
                            onValueChange={(value) => handleStyleChange("alignItems", value)}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue placeholder="Align Items" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="flex-start">Start</SelectItem>
                              <SelectItem value="center">Center</SelectItem>
                              <SelectItem value="flex-end">End</SelectItem>
                              <SelectItem value="stretch">Stretch</SelectItem>
                              <SelectItem value="baseline">Baseline</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Gap</Label>
                          <div className="flex gap-1">
                            <Select
                              value={selectedComponent.style.gap || "0"}
                            onValueChange={(value) => {
                              if (value === "custom") {
                                handleStyleChange("gap", selectedComponent.style.customGap || "")
                                return
                              }
                              setClassNameValue(applyClassToken(classNameValue, value, ["gap-"]))
                              handleStyleChange("gap", undefined)
                            }}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Gap" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="gap-0">None</SelectItem>
                              <SelectItem value="gap-2">Small</SelectItem>
                              <SelectItem value="gap-4">Medium</SelectItem>
                              <SelectItem value="gap-8">Large</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                            {selectedComponent.style.gap && selectedComponent.style.gap !== undefined && (
                              <Input
                                value={selectedComponent.style.customGap || ""}
                                onChange={(e) => {
                                  handleStyleChange("customGap", e.target.value)
                                  handleStyleChange("gap", e.target.value)
                                }}
                                className="h-8 w-20"
                                placeholder="10px"
                              />
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Flex Wrap</Label>
                          <Select
                            value={selectedComponent.style.flexWrap || "nowrap"}
                            onValueChange={(value) => handleStyleChange("flexWrap", value)}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue placeholder="Wrap" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="nowrap">No Wrap</SelectItem>
                              <SelectItem value="wrap">Wrap</SelectItem>
                              <SelectItem value="wrap-reverse">Wrap Reverse</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </>
                    )}
                    {selectedComponent.style.display === "grid" && (
                      <>
                        <div className="space-y-1">
                          <Label className="text-xs">Grid Template Columns</Label>
                          <div className="flex gap-1">
                            {(() => {
                              const classTokens = (selectedComponent.props.className || "")
                                .split(/\s+/)
                                .filter(Boolean)
                              const gridColsToken = classTokens.find((t) => t.startsWith("grid-cols-"))
                              const tokenValue = gridColsToken ? gridColsToken.replace("grid-cols-", "") : ""
                              const currentCols = (selectedComponent.props.columns as string) || tokenValue || ""

                              const handleColumnsChange = (val: string) => {
                                const numeric = val && val !== "custom" ? val : ""
                                const filtered = classTokens.filter((t) => !t.startsWith("grid-cols-"))
                                const nextClass = numeric ? [...filtered, `grid-cols-${numeric}`].join(" ") : filtered.join(" ")
                                handlePropChange("columns", numeric)
                                handlePropChange("className", nextClass.trim())
                              }

                              const options = Array.from({ length: 12 }, (_, i) => String(i + 1))

                              return (
                                <>
                                  <Select
                                    value={currentCols || "custom"}
                                    onValueChange={(value) => {
                                      if (value === "custom") {
                                        handleStyleChange("customGridColumns", selectedComponent.style.customGridColumns || "")
                                        return
                                      }
                                      handleStyleChange("customGridColumns", undefined)
                                      handleColumnsChange(value)
                                    }}
                                  >
                                    <SelectTrigger className="h-8 flex-1">
                                      <SelectValue placeholder="Columns" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {options.map((opt) => (
                                        <SelectItem key={opt} value={opt}>
                                          {opt} Column{opt === "1" ? "" : "s"}
                                        </SelectItem>
                                      ))}
                                      <SelectItem value="custom">Custom</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  {(currentCols === "custom" || selectedComponent.style.customGridColumns) && (
                                    <Input
                                      value={selectedComponent.style.customGridColumns || ""}
                                      onChange={(e) => {
                                        const raw = e.target.value
                                        handleStyleChange("customGridColumns", raw)
                                        const sanitized = raw.trim()
                                        if (sanitized) {
                                          handleColumnsChange(sanitized)
                                        }
                                      }}
                                      className="h-8 w-28"
                                      placeholder="e.g. 7"
                                    />
                                  )}
                                </>
                              )
                            })()}
                          </div>
                        </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Grid Gap</Label>
                        <div className="flex gap-1">
                          <Select
                            value={
                              classNameValue.split(/\s+/).find((t) => t.startsWith("gap-")) || "gap-0"
                            }
                            onValueChange={(value) => {
                              if (value === "custom") {
                                handleStyleChange("gap", selectedComponent.style.customGap || "")
                                return
                              }
                              setClassNameValue(applyClassToken(classNameValue, value, ["gap-"]))
                              handleStyleChange("gap", undefined)
                            }}
                          >
                              <SelectTrigger className="h-8 flex-1">
                                <SelectValue placeholder="Gap" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">None</SelectItem>
                                <SelectItem value="0.5rem">Small</SelectItem>
                                <SelectItem value="1rem">Medium</SelectItem>
                                <SelectItem value="2rem">Large</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                              </SelectContent>
                            </Select>
                            {selectedComponent.style.gap === "custom" && (
                              <Input
                                value={selectedComponent.style.customGap || ""}
                                onChange={(e) => {
                                  handleStyleChange("customGap", e.target.value)
                                  handleStyleChange("gap", e.target.value)
                                }}
                                className="h-8 w-20"
                                placeholder="10px"
                              />
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Alignment</h4>
                    <div className="space-y-1">
                      <Label className="text-xs">Items Alignment</Label>
                      <Select
                        value={selectedComponent.style.alignItems || ""}
                        onValueChange={(value) => handleStyleChange("alignItems", value)}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Align Items" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">Default</SelectItem>
                          <SelectItem value="flex-start">Start</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                          <SelectItem value="flex-end">End</SelectItem>
                          <SelectItem value="stretch">Stretch</SelectItem>
                          <SelectItem value="baseline">Baseline</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Self Alignment</Label>
                      <Select
                        value={selectedComponent.style.alignSelf || ""}
                        onValueChange={(value) => handleStyleChange("alignSelf", value)}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Align Self" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">Default</SelectItem>
                          <SelectItem value="flex-start">Start</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                          <SelectItem value="flex-end">End</SelectItem>
                          <SelectItem value="stretch">Stretch</SelectItem>
                          <SelectItem value="baseline">Baseline</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Text Alignment</Label>
                      <div className="grid grid-cols-4 gap-1">
                        <Button
                          variant={selectedComponent.style.textAlign === "left" ? "default" : "outline"}
                          size="sm"
                          className="h-8"
                          onClick={() => handleStyleChange("textAlign", "left")}
                        >
                          <AlignLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={selectedComponent.style.textAlign === "center" ? "default" : "outline"}
                          size="sm"
                          className="h-8"
                          onClick={() => handleStyleChange("textAlign", "center")}
                        >
                          <AlignCenter className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={selectedComponent.style.textAlign === "right" ? "default" : "outline"}
                          size="sm"
                          className="h-8"
                          onClick={() => handleStyleChange("textAlign", "right")}
                        >
                          <AlignRight className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={selectedComponent.style.textAlign === "justify" ? "default" : "outline"}
                          size="sm"
                          className="h-8"
                          onClick={() => handleStyleChange("textAlign", "justify")}
                        >
                          <AlignJustify className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <div className="h-4 flex-shrink-0" />
              </TabsContent>

              <TabsContent value="actions" className="mt-0 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" className="h-auto py-2 justify-start" onClick={handleDuplicate}>
                    <Copy className="h-4 w-4 mr-2" />
                    <span className="text-xs">Duplicate</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-auto py-2 justify-start"
                    onClick={() => removeComponent(selectedComponentId)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    <span className="text-xs">Delete</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-auto py-2 justify-start"
                    onClick={() => {
                      updateComponent(selectedComponentId, { style: {} })
                      toast({ title: "Styles reset" })
                    }}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    <span className="text-xs">Reset Styles</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-auto py-2 justify-start"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(selectedComponent.style))
                      toast({ title: "Styles copied" })
                    }}
                  >
                    <Clipboard className="h-4 w-4 mr-2" />
                    <span className="text-xs">Copy Styles</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-auto py-2 justify-start"
                    onClick={() => {
                      const isVisible = selectedComponent.style.display !== "none"
                      updateComponent(selectedComponentId, {
                        style: { ...selectedComponent.style, display: isVisible ? "none" : "block" },
                      })
                      toast({ title: isVisible ? "Component hidden" : "Component shown" })
                    }}
                  >
                    {selectedComponent.style.display === "none" ? (
                      <Eye className="h-4 w-4 mr-2" />
                    ) : (
                      <EyeOff className="h-4 w-4 mr-2" />
                    )}
                    <span className="text-xs">{selectedComponent.style.display === "none" ? "Show" : "Hide"}</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-auto py-2 justify-start"
                    onClick={() => {
                      const isLocked = selectedComponent.props.locked === true
                      updateComponent(selectedComponentId, {
                        props: { ...selectedComponent.props, locked: !isLocked },
                      })
                      toast({ title: isLocked ? "Component unlocked" : "Component locked" })
                    }}
                  >
                    {selectedComponent.props.locked ? (
                      <Unlock className="h-4 w-4 mr-2" />
                    ) : (
                      <Lock className="h-4 w-4 mr-2" />
                    )}
                    <span className="text-xs">{selectedComponent.props.locked ? "Unlock" : "Lock"}</span>
                  </Button>
                </div>

                <Separator />

                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Component Info</h4>
                  <div className="bg-muted p-2 rounded text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Type:</span>
                      <span>{componentDef.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">ID:</span>
                      <span className="font-mono text-[10px]">{selectedComponentId.substring(0, 8)}...</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Parent:</span>
                      <span>
                        {selectedComponent.parentId
                          ? selectedComponent.parentId.substring(0, 8) + "..."
                          : "None (Root)"}
                      </span>
                    </div>
                  </div>
                </div>

                <Button variant="default" size="sm" className="w-full" onClick={handleClose}>
                  <X className="h-4 w-4 mr-2" />
                  <span>Close Panel</span>
                </Button>
                <div className="h-4 flex-shrink-0" />
              </TabsContent>
            </div>
          </ScrollArea>
        </div>
      </Tabs>

      {/* Persistent outline at the bottom with adjustable height */}
      <div className="border-t bg-background/90 relative">
        <div
          className="absolute top-0 left-0 right-0 h-1 cursor-row-resize hover:bg-muted/80"
          onMouseDown={(e) => {
            isResizingOutlineRef.current = true
            const startY = e.clientY
            const startHeight = outlineHeight
            const handleMove = (moveEvent: MouseEvent) => {
              if (!isResizingOutlineRef.current) return
              const delta = startY - moveEvent.clientY
              const next = Math.min(400, Math.max(120, startHeight + delta))
              setOutlineHeight(next)
              localStorage.setItem("outline-height", String(next))
            }
            const handleUp = () => {
              isResizingOutlineRef.current = false
              document.removeEventListener("mousemove", handleMove)
              document.removeEventListener("mouseup", handleUp)
            }
            document.addEventListener("mousemove", handleMove)
            document.addEventListener("mouseup", handleUp)
          }}
        />
        <Card className="shadow-none border-0">
          <CardContent className="p-3 space-y-2" style={{ height: outlineHeight }}>
            <h4 className="text-sm font-medium">Component tree</h4>
            <div className="h-[calc(100%-1.5rem)] overflow-auto pr-1">
              <OutlineTree
                components={components}
                currentPageId={currentPageId}
                selectedId={selectedComponentId}
                onSelect={selectComponent}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function PropEditor({
  propDef,
  value,
  onChange,
}: {
  propDef: PropDefinition
  value: any
  onChange: (value: any) => void
}) {
  switch (propDef.type) {
    case "string":
      return (
        <div className="space-y-1">
          <Label htmlFor={propDef.name} className="text-xs">
            {propDef.label}
          </Label>
          <Input id={propDef.name} value={value || ""} onChange={(e) => onChange(e.target.value)} className="h-8" />
        </div>
      )
    case "number":
      return (
        <div className="space-y-1">
          <Label htmlFor={propDef.name} className="text-xs">
            {propDef.label}
          </Label>
          <Input
            id={propDef.name}
            type="number"
            value={value || 0}
            onChange={(e) => onChange(Number(e.target.value))}
            className="h-8"
          />
        </div>
      )
    case "boolean":
      return (
        <div className="flex items-center space-x-2">
          <Checkbox id={propDef.name} checked={value || false} onCheckedChange={onChange} />
          <Label htmlFor={propDef.name} className="text-xs">
            {propDef.label}
          </Label>
        </div>
      )
    case "select":
      return (
        <div className="space-y-1">
          <Label htmlFor={propDef.name} className="text-xs">
            {propDef.label}
          </Label>
          <Select value={value || propDef.defaultValue} onValueChange={onChange}>
            <SelectTrigger id={propDef.name} className="h-8">
              <SelectValue placeholder={propDef.label} />
            </SelectTrigger>
            <SelectContent>
              {propDef.options?.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )
    case "color":
      return (
        <div className="space-y-1">
          <Label htmlFor={propDef.name} className="text-xs">
            {propDef.label}
          </Label>
          <div className="flex gap-2">
            <Input
              type="color"
              value={value || "#000000"}
              onChange={(e) => onChange(e.target.value)}
              className="w-10 h-8 p-1"
            />
            <Input
              id={propDef.name}
              type="text"
              value={value || ""}
              onChange={(e) => onChange(e.target.value)}
              placeholder="#000000"
              className="flex-1 h-8"
            />
          </div>
        </div>
      )
    case "event":
      return (
        <div className="space-y-1">
          <Label htmlFor={propDef.name} className="text-xs">
            {propDef.label}
          </Label>
          <Button variant="outline" size="sm" className="w-full justify-start text-muted-foreground h-8">
            Configure Event
          </Button>
        </div>
      )
    default:
      return null
  }
}

function OutlineTree({
  components,
  currentPageId,
  selectedId,
  onSelect,
}: {
  components: ComponentData[]
  currentPageId: string
  selectedId: string | null
  onSelect: (id: string | null) => void
}) {
  const renderNode = (component: ComponentData, depth: number) => {
    const children = components.filter((c) => c.parentId === component.id && c.pageId === currentPageId)
    return (
      <div key={component.id} className="mb-1">
        <button
          onClick={() => onSelect(component.id)}
          className={cn(
            "w-full text-left text-xs px-2 py-1 rounded flex items-center gap-2",
            selectedId === component.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted",
          )}
          style={{ paddingLeft: `${depth * 10 + 8}px` }}
        >
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{component.type}</span>
          <span className="truncate text-muted-foreground">{component.props?.className || ""}</span>
        </button>
        {children.length > 0 && (
          <div className="ml-2">
            {children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  const roots = components.filter((c) => !c.parentId && c.pageId === currentPageId)

  if (roots.length === 0) {
    return <p className="text-xs text-muted-foreground">No components on this page</p>
  }

  return <div className="space-y-1">{roots.map((component) => renderNode(component, 0))}</div>
}
