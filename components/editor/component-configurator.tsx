"use client"

import { useEditor } from "./editor-provider"
import { initialComponents } from "@/lib/initial-components"
import type { PropDefinition } from "@/types/editor"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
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
} from "lucide-react"

export function ComponentConfigurator() {
  const {
    components,
    selectedComponentId,
    updateComponent,
    selectComponent,
    showPropertiesPanel,
    setShowPropertiesPanel,
    reorderComponent,
  } = useEditor()

  if (!showPropertiesPanel || !selectedComponentId) {
    return null
  }

  const selectedComponent = components.find((c) => c.id === selectedComponentId)

  if (!selectedComponent) {
    return null
  }

  const componentDef = initialComponents[selectedComponent.type]

  if (!componentDef) {
    return null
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

  const handleMoveUp = () => {
    reorderComponent(selectedComponentId, "up")
  }

  const handleMoveDown = () => {
    reorderComponent(selectedComponentId, "down")
  }

  const handleMoveLeft = () => {
    reorderComponent(selectedComponentId, "left")
  }

  const handleMoveRight = () => {
    reorderComponent(selectedComponentId, "right")
  }

  return (
    <div className="w-80 border-l bg-background flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-medium">{componentDef.label} Properties</h3>
        <Button variant="ghost" size="icon" onClick={handleClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <Tabs defaultValue="props">
        <TabsList className="grid grid-cols-3 mx-4 mt-2">
          <TabsTrigger value="props">Properties</TabsTrigger>
          <TabsTrigger value="styles">Styles</TabsTrigger>
          <TabsTrigger value="position">Position</TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1">
          <TabsContent value="props" className="p-4 space-y-4">
            {componentDef.propDefinitions.map((propDef) => (
              <PropEditor
                key={propDef.name}
                propDef={propDef}
                value={selectedComponent.props[propDef.name] || propDef.defaultValue}
                onChange={(value) => handlePropChange(propDef.name, value)}
              />
            ))}
          </TabsContent>

          <TabsContent value="styles" className="p-4 space-y-4">
            <div className="space-y-4">
              <div>
                <Label>Width</Label>
                <Select
                  value={selectedComponent.style.width || "auto"}
                  onValueChange={(value) => handleStyleChange("width", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Width" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto</SelectItem>
                    <SelectItem value="100%">Full (100%)</SelectItem>
                    <SelectItem value="50%">Half (50%)</SelectItem>
                    <SelectItem value="25%">Quarter (25%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Height</Label>
                <Select
                  value={selectedComponent.style.height || "auto"}
                  onValueChange={(value) => handleStyleChange("height", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Height" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto</SelectItem>
                    <SelectItem value="100%">Full (100%)</SelectItem>
                    <SelectItem value="50%">Half (50%)</SelectItem>
                    <SelectItem value="25%">Quarter (25%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Padding</Label>
                <Select
                  value={selectedComponent.style.padding || "0"}
                  onValueChange={(value) => handleStyleChange("padding", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Padding" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">None</SelectItem>
                    <SelectItem value="0.5rem">Small (0.5rem)</SelectItem>
                    <SelectItem value="1rem">Medium (1rem)</SelectItem>
                    <SelectItem value="2rem">Large (2rem)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Margin</Label>
                <Select
                  value={selectedComponent.style.margin || "0"}
                  onValueChange={(value) => handleStyleChange("margin", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Margin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">None</SelectItem>
                    <SelectItem value="0.5rem">Small (0.5rem)</SelectItem>
                    <SelectItem value="1rem">Medium (1rem)</SelectItem>
                    <SelectItem value="2rem">Large (2rem)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Background Color</Label>
                <div className="flex gap-2">
                  <Input
                    type="color"
                    value={selectedComponent.style.backgroundColor || "#ffffff"}
                    onChange={(e) => handleStyleChange("backgroundColor", e.target.value)}
                    className="w-12 h-10 p-1"
                  />
                  <Input
                    type="text"
                    value={selectedComponent.style.backgroundColor || ""}
                    onChange={(e) => handleStyleChange("backgroundColor", e.target.value)}
                    placeholder="#ffffff"
                    className="flex-1"
                  />
                </div>
              </div>

              <div>
                <Label>Text Color</Label>
                <div className="flex gap-2">
                  <Input
                    type="color"
                    value={selectedComponent.style.color || "#000000"}
                    onChange={(e) => handleStyleChange("color", e.target.value)}
                    className="w-12 h-10 p-1"
                  />
                  <Input
                    type="text"
                    value={selectedComponent.style.color || ""}
                    onChange={(e) => handleStyleChange("color", e.target.value)}
                    placeholder="#000000"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="position" className="p-4 space-y-4">
            <div className="space-y-4">
              <div className="pt-4">
                <Label className="mb-2 block font-bold">Move Component</Label>
                <div className="grid grid-cols-3 gap-2">
                  <div></div>
                  <Button variant="default" size="sm" onClick={handleMoveUp}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <div></div>
                  <Button variant="default" size="sm" onClick={handleMoveLeft}>
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                      <span className="text-xs font-medium">Move</span>
                    </div>
                  </div>
                  <Button variant="default" size="sm" onClick={handleMoveRight}>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <div></div>
                  <Button variant="default" size="sm" onClick={handleMoveDown}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <div></div>
                </div>
              </div>

              <div className="pt-4">
                <Label className="mb-2 block">Text Alignment</Label>
                <div className="grid grid-cols-4 gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleStyleChange("textAlign", "left")}>
                    <AlignLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleStyleChange("textAlign", "center")}>
                    <AlignCenter className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleStyleChange("textAlign", "right")}>
                    <AlignRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleStyleChange("textAlign", "justify")}>
                    <AlignJustify className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </ScrollArea>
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
        <div className="space-y-2">
          <Label htmlFor={propDef.name}>{propDef.label}</Label>
          <Input id={propDef.name} value={value || ""} onChange={(e) => onChange(e.target.value)} />
        </div>
      )
    case "number":
      return (
        <div className="space-y-2">
          <Label htmlFor={propDef.name}>{propDef.label}</Label>
          <Input
            id={propDef.name}
            type="number"
            value={value || 0}
            onChange={(e) => onChange(Number(e.target.value))}
          />
        </div>
      )
    case "boolean":
      return (
        <div className="flex items-center space-x-2">
          <Checkbox id={propDef.name} checked={value || false} onCheckedChange={onChange} />
          <Label htmlFor={propDef.name}>{propDef.label}</Label>
        </div>
      )
    case "select":
      return (
        <div className="space-y-2">
          <Label htmlFor={propDef.name}>{propDef.label}</Label>
          <Select value={value || propDef.defaultValue} onValueChange={onChange}>
            <SelectTrigger id={propDef.name}>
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
        <div className="space-y-2">
          <Label htmlFor={propDef.name}>{propDef.label}</Label>
          <div className="flex gap-2">
            <Input
              type="color"
              value={value || "#000000"}
              onChange={(e) => onChange(e.target.value)}
              className="w-12 h-10 p-1"
            />
            <Input
              id={propDef.name}
              type="text"
              value={value || ""}
              onChange={(e) => onChange(e.target.value)}
              placeholder="#000000"
              className="flex-1"
            />
          </div>
        </div>
      )
    case "event":
      return (
        <div className="space-y-2">
          <Label htmlFor={propDef.name}>{propDef.label}</Label>
          <Button variant="outline" className="w-full justify-start text-muted-foreground">
            Configure Event Handler
          </Button>
        </div>
      )
    default:
      return null
  }
}
