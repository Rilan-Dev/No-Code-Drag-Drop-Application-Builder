"use client"

import { useEditor } from "./editor-provider"
import { componentAPI, handleAPIError } from "@/lib/api-client"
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
import { useState, useEffect } from "react"

export function ComponentConfigurator() {
  const {
    components,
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

  const handlePropChange = (name: string, value: any) => {
    updateComponent(selectedComponentId, {
      props: {
        ...selectedComponent.props,
        [name]: value,
      },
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
    }
  }

  const getButtonVariant = (direction: "up" | "down" | "left" | "right") => {
    if (moveStatus.direction === direction) {
      return moveStatus.success ? "success" : "destructive"
    }
    return "outline"
  }

  return (
    <div className="w-80 border-l bg-background flex flex-col h-full">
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
                  <CardContent className="p-3 space-y-3">
                    <h4 className="text-sm font-medium">Dimensions</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Width</Label>
                        <div className="flex gap-1">
                          <Select
                            value={selectedComponent.style.width || "auto"}
                            onValueChange={(value) => handleStyleChange("width", value)}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Width" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="auto">Auto</SelectItem>
                              <SelectItem value="100%">Full (100%)</SelectItem>
                              <SelectItem value="75%">75%</SelectItem>
                              <SelectItem value="50%">Half (50%)</SelectItem>
                              <SelectItem value="25%">25%</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          {selectedComponent.style.width === "custom" && (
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
                            value={selectedComponent.style.height || "auto"}
                            onValueChange={(value) => handleStyleChange("height", value)}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Height" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="auto">Auto</SelectItem>
                              <SelectItem value="100%">Full (100%)</SelectItem>
                              <SelectItem value="75%">75%</SelectItem>
                              <SelectItem value="50%">Half (50%)</SelectItem>
                              <SelectItem value="25%">25%</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          {selectedComponent.style.height === "custom" && (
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
                            value={selectedComponent.style.padding || "0"}
                            onValueChange={(value) => handleStyleChange("padding", value)}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Padding" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="0">None</SelectItem>
                              <SelectItem value="0.5rem">Small</SelectItem>
                              <SelectItem value="1rem">Medium</SelectItem>
                              <SelectItem value="2rem">Large</SelectItem>
                              <SelectItem value="customValue">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          {selectedComponent.style.padding === "custom" && (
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
                            value={selectedComponent.style.margin || "0"}
                            onValueChange={(value) => handleStyleChange("margin", value)}
                          >
                            <SelectTrigger className="h-8 flex-1">
                              <SelectValue placeholder="Margin" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="0">None</SelectItem>
                              <SelectItem value="0.5rem">Small</SelectItem>
                              <SelectItem value="1rem">Medium</SelectItem>
                              <SelectItem value="2rem">Large</SelectItem>
                              <SelectItem value="customValue">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          {selectedComponent.style.margin === "custom" && (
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
                        value={selectedComponent.style.display || "block"}
                        onValueChange={(value) => handleStyleChange("display", value)}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Display" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="block">Block</SelectItem>
                          <SelectItem value="inline-block">Inline Block</SelectItem>
                          <SelectItem value="flex">Flex</SelectItem>
                          <SelectItem value="grid">Grid</SelectItem>
                          <SelectItem value="none">None</SelectItem>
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
                              onValueChange={(value) => handleStyleChange("gap", value)}
                            >
                              <SelectTrigger className="h-8 flex-1">
                                <SelectValue placeholder="Gap" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">None</SelectItem>
                                <SelectItem value="0.5rem">Small</SelectItem>
                                <SelectItem value="1rem">Medium</SelectItem>
                                <SelectItem value="2rem">Large</SelectItem>
                                <SelectItem value="customValue">Custom</SelectItem>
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
                            <Select
                              value={selectedComponent.style.gridTemplateColumns || ""}
                              onValueChange={(value) => handleStyleChange("gridTemplateColumns", value)}
                            >
                              <SelectTrigger className="h-8 flex-1">
                                <SelectValue placeholder="Columns" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="">None</SelectItem>
                                <SelectItem value="repeat(2, 1fr)">2 Columns</SelectItem>
                                <SelectItem value="repeat(3, 1fr)">3 Columns</SelectItem>
                                <SelectItem value="repeat(4, 1fr)">4 Columns</SelectItem>
                                <SelectItem value="customValue">Custom</SelectItem>
                              </SelectContent>
                            </Select>
                            {selectedComponent.style.gridTemplateColumns === "custom" && (
                              <Input
                                value={selectedComponent.style.customGridColumns || ""}
                                onChange={(e) => {
                                  handleStyleChange("customGridColumns", e.target.value)
                                  handleStyleChange("gridTemplateColumns", e.target.value)
                                }}
                                className="h-8 w-20"
                                placeholder="1fr 2fr"
                              />
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Grid Gap</Label>
                          <div className="flex gap-1">
                            <Select
                              value={selectedComponent.style.gap || "0"}
                              onValueChange={(value) => handleStyleChange("gap", value)}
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
