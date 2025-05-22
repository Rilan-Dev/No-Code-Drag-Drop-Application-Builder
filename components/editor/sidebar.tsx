"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useEditor } from "./editor-provider"
import { initialComponents } from "@/lib/initial-components"
import { useDrag } from "react-dnd"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  Search,
  Layout,
  Type,
  Square,
  Grid,
  ImageIcon,
  FormInput,
  Navigation,
  Plus,
  Table,
  List,
  Star,
  AlertTriangle,
  CheckSquare,
  ChevronDown,
  Link,
  Menu,
  ChevronsRight,
  BarChart2,
  Minus,
  PanelLeft,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

const iconMap: Record<string, React.ReactNode> = {
  square: <Square className="h-4 w-4" />,
  layout: <Layout className="h-4 w-4" />,
  grid: <Grid className="h-4 w-4" />,
  type: <Type className="h-4 w-4" />,
  heading: <Type className="h-4 w-4 font-bold" />,
  image: <ImageIcon className="h-4 w-4" />,
  input: <FormInput className="h-4 w-4" />,
  form: <FormInput className="h-4 w-4" />,
  navigation: <Navigation className="h-4 w-4" />,
  star: <Star className="h-4 w-4" />,
  "alert-triangle": <AlertTriangle className="h-4 w-4" />,
  "check-square": <CheckSquare className="h-4 w-4" />,
  "chevron-down": <ChevronDown className="h-4 w-4" />,
  link: <Link className="h-4 w-4" />,
  menu: <Menu className="h-4 w-4" />,
  "chevrons-right": <ChevronsRight className="h-4 w-4" />,
  table: <Table className="h-4 w-4" />,
  list: <List className="h-4 w-4" />,
  "bar-chart-2": <BarChart2 className="h-4 w-4" />,
  minus: <Minus className="h-4 w-4" />,
  badge: <Square className="h-4 w-4" />,
}

export function Sidebar() {
  const { addComponent } = useEditor()
  const [searchTerm, setSearchTerm] = useState("")
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  // Group components by category
  const componentsByCategory = Object.values(initialComponents).reduce(
    (acc, component) => {
      if (!acc[component.category]) {
        acc[component.category] = []
      }
      acc[component.category].push(component)
      return acc
    },
    {} as Record<string, (typeof initialComponents)[keyof typeof initialComponents][]>,
  )

  // Filter components by search term
  const filterComponents = (components: (typeof initialComponents)[keyof typeof initialComponents][]) => {
    if (!searchTerm) return components
    return components.filter((component) => component.label.toLowerCase().includes(searchTerm.toLowerCase()))
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b flex items-center justify-between">
        {!isCollapsed && (
          <>
            <h2 className="text-lg font-semibold">Components</h2>
            <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(true)} className="hidden md:flex">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </>
        )}
        {isCollapsed && (
          <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(false)} className="mx-auto">
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>

      {!isCollapsed && (
        <>
          <div className="p-4 border-b">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search components..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <Tabs defaultValue="all" className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="grid grid-cols-5 mx-4 mt-2 shrink-0">
              <TabsTrigger value="all" className="text-xs">
                All
              </TabsTrigger>
              <TabsTrigger value="layout" className="text-xs">
                Layout
              </TabsTrigger>
              <TabsTrigger value="ui" className="text-xs">
                UI
              </TabsTrigger>
              <TabsTrigger value="form" className="text-xs">
                Form
              </TabsTrigger>
              <TabsTrigger value="nav" className="text-xs">
                Nav
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-hidden">
              <TabsContent value="all" className="m-0 h-full">
                <ScrollArea className="h-full">
                  <div className="p-1">
                    {Object.entries(componentsByCategory).map(([category, components]) => (
                      <div key={category} className="mb-4">
                        <h3 className="text-sm font-medium text-muted-foreground px-4 py-2 sticky top-0 bg-background">
                          {category}
                        </h3>
                        <div className="space-y-1 px-1">
                          {filterComponents(components).map((component) => (
                            <DraggableComponent key={component.type} component={component} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="layout" className="m-0 h-full">
                <ScrollArea className="h-full">
                  <div className="space-y-1 px-1 p-1">
                    {filterComponents(componentsByCategory["Layout"] || []).map((component) => (
                      <DraggableComponent key={component.type} component={component} />
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="ui" className="m-0 h-full">
                <ScrollArea className="h-full">
                  <div className="space-y-1 px-1 p-1">
                    {filterComponents(componentsByCategory["UI"] || []).map((component) => (
                      <DraggableComponent key={component.type} component={component} />
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="form" className="m-0 h-full">
                <ScrollArea className="h-full">
                  <div className="space-y-1 px-1 p-1">
                    {filterComponents(componentsByCategory["Form"] || []).map((component) => (
                      <DraggableComponent key={component.type} component={component} />
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="nav" className="m-0 h-full">
                <ScrollArea className="h-full">
                  <div className="space-y-1 px-1 p-1">
                    {filterComponents(componentsByCategory["Navigation"] || []).map((component) => (
                      <DraggableComponent key={component.type} component={component} />
                    ))}
                    {filterComponents(componentsByCategory["Data"] || []).map((component) => (
                      <DraggableComponent key={component.type} component={component} />
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>
            </div>
          </Tabs>
        </>
      )}

      {isCollapsed && (
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-2">
            {Object.values(initialComponents)
              .slice(0, 10)
              .map((component) => (
                <DraggableComponent key={component.type} component={component} collapsed />
              ))}
          </div>
        </ScrollArea>
      )}
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <div
        className={`hidden md:flex border-r bg-background transition-all duration-300 ${
          isCollapsed ? "w-16" : "w-64"
        } h-full flex-col`}
      >
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="md:hidden fixed top-4 left-4 z-50">
            <PanelLeft className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-80 p-0">
          <SidebarContent />
        </SheetContent>
      </Sheet>
    </>
  )
}

function DraggableComponent({
  component,
  collapsed = false,
}: {
  component: (typeof initialComponents)[keyof typeof initialComponents]
  collapsed?: boolean
}) {
  const { addComponent, setIsDragging } = useEditor()

  // Fix the syntax error in the useDrag implementation
  const [{ isDragging }, drag] = useDrag({
    type: "COMPONENT",
    item: {
      type: component.type,
      component,
    },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
    end: () => {
      setIsDragging(false)
    },
  })

  // Handle click to add component directly
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    addComponent(component.type)
  }

  // Set isDragging when drag starts
  useEffect(() => {
    if (isDragging) {
      setIsDragging(true)
    }
  }, [isDragging, setIsDragging])

  if (collapsed) {
    return (
      <div
        ref={drag}
        className={`flex items-center justify-center w-12 h-12 rounded-md cursor-grab hover:bg-accent ${
          isDragging ? "opacity-50" : ""
        }`}
        onClick={handleClick}
        title={component.label}
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary/10 text-primary">
          {iconMap[component.icon] || <Plus className="h-4 w-4" />}
        </div>
      </div>
    )
  }

  return (
    <div
      ref={drag}
      className={`flex items-center gap-2 px-3 py-2 rounded-md cursor-grab hover:bg-accent transition-colors ${
        isDragging ? "opacity-50" : ""
      }`}
      onClick={handleClick}
    >
      <div className="flex items-center justify-center w-6 h-6 rounded-md bg-primary/10 text-primary shrink-0">
        {iconMap[component.icon] || <Plus className="h-4 w-4" />}
      </div>
      <span className="text-sm truncate">{component.label}</span>
    </div>
  )
}
