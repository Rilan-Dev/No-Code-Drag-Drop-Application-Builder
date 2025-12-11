"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { useEditor } from "./editor-provider"
import { componentAPI, handleAPIError } from "@/lib/api-client"
import type { ComponentDefinition } from "@/types/editor"
import { useDrag } from "react-dnd"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { toast } from "@/components/ui/use-toast"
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
  FileCode,
  RefreshCw,
  Loader2,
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
  code: <FileCode className="h-4 w-4" />,
}

export function Sidebar() {
  const { addComponent } = useEditor()
  const [searchTerm, setSearchTerm] = useState("")
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [components, setComponents] = useState<ComponentDefinition[]>([])
  const [loading, setLoading] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    if (typeof window === "undefined") return 260
    const saved = Number.parseInt(localStorage.getItem("sidebar-width") || "", 10)
    if (Number.isFinite(saved)) return Math.min(420, Math.max(180, saved))
    return 260
  })
  const isResizingRef = useRef(false)

  // Load components from API
  const loadComponents = async () => {
    setLoading(true)
    try {
      const response = await componentAPI.getAll()
      if (response.success) {
        setComponents(response.data)
      }
    } catch (error) {
      handleAPIError(error)
      toast({
        title: "Error",
        description: "Failed to load components",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Load components on mount
  useEffect(() => {
    loadComponents()
  }, [])

  // Group components by category
  const componentsByCategory = components.reduce(
    (acc, component) => {
      if (!acc[component.category]) {
        acc[component.category] = []
      }
      acc[component.category].push(component)
      return acc
    },
    {} as Record<string, ComponentDefinition[]>,
  )

  // Filter components by search term
  const filterComponents = (components: ComponentDefinition[]) => {
    if (!searchTerm) return components
    return components.filter((component) => component.label.toLowerCase().includes(searchTerm.toLowerCase()))
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b flex items-center justify-between">
        {!isCollapsed && (
          <>
            <h2 className="text-lg font-semibold">Components</h2>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={loadComponents} disabled={loading} title="Refresh">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(true)} className="hidden md:flex">
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>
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
            <TabsList className="grid grid-cols-6 mx-4 mt-2 shrink-0">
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
              <TabsTrigger value="custom" className="text-xs">
                Custom
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-hidden">
              <TabsContent value="all" className="m-0 h-full">
                <ScrollArea className="h-full">
                  <div className="p-1">
                    {loading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin" />
                      </div>
                    ) : (
                      Object.entries(componentsByCategory).map(([category, components]) => (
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
                      ))
                    )}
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

              <TabsContent value="custom" className="m-0 h-full">
                <ScrollArea className="h-full">
                  <div className="space-y-1 px-1 p-1">
                    {filterComponents(componentsByCategory["Custom"] || []).map((component) => (
                      <DraggableComponent key={component.type} component={component} />
                    ))}
                  </div>
                  {(componentsByCategory["Custom"] || []).length === 0 && (
                    <div className="p-4 text-center text-muted-foreground">
                      <FileCode className="h-12 w-12 mx-auto mb-2 opacity-20" />
                      <p>No custom components yet</p>
                      <p className="text-xs mt-1">Use the API to add custom components</p>
                    </div>
                  )}
                </ScrollArea>
              </TabsContent>
            </div>
          </Tabs>
        </>
      )}

      {isCollapsed && (
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-2">
            {components.slice(0, 10).map((component) => (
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
        className="hidden md:flex border-r bg-background transition-[width] duration-200 h-full flex-col relative"
        style={{ width: isCollapsed ? 64 : sidebarWidth }}
      >
        <SidebarContent />
        {!isCollapsed && (
          <div
            className="absolute top-0 right-0 h-full w-1 cursor-col-resize hover:bg-muted"
            onMouseDown={(e) => {
              isResizingRef.current = true
              const startX = e.clientX
              const startWidth = sidebarWidth
              const handleMove = (moveEvent: MouseEvent) => {
                if (!isResizingRef.current) return
                const delta = moveEvent.clientX - startX
                const next = Math.min(420, Math.max(180, startWidth + delta))
                setSidebarWidth(next)
                localStorage.setItem("sidebar-width", String(next))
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
        )}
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
  component: ComponentDefinition
  collapsed?: boolean
}) {
  const { addComponent, setIsDragging } = useEditor()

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
