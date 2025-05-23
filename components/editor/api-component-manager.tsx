"use client"

import { useState, useEffect } from "react"
import { useEditor } from "./editor-provider"
import { componentAPI, handleAPIError } from "@/lib/api-client"
import type { ComponentDefinition } from "@/types/editor"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { Plus, Edit, Trash2, Search, RefreshCw, Save, Code, Settings, Package, Loader2 } from "lucide-react"

export function APIComponentManager() {
  const { setCustomComponents, customComponents } = useEditor()
  const [components, setComponents] = useState<ComponentDefinition[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingComponent, setEditingComponent] = useState<ComponentDefinition | null>(null)
  const [newComponent, setNewComponent] = useState<Partial<ComponentDefinition>>({
    type: "",
    category: "UI",
    label: "",
    icon: "square",
    defaultProps: {},
    propDefinitions: [],
    allowChildren: false,
  })

  // Load components from API
  const loadComponents = async () => {
    setLoading(true)
    try {
      const response = await componentAPI.getAll({
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        search: searchTerm || undefined,
      })

      if (response.success) {
        setComponents(response.data)
        setCustomComponents(response.data)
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

  // Create new component
  const createComponent = async () => {
    try {
      if (!newComponent.type || !newComponent.label) {
        toast({
          title: "Validation Error",
          description: "Type and label are required",
          variant: "destructive",
        })
        return
      }

      const response = await componentAPI.create(newComponent as ComponentDefinition)

      if (response.success) {
        toast({
          title: "Success",
          description: "Component created successfully",
        })
        setIsCreateDialogOpen(false)
        setNewComponent({
          type: "",
          category: "UI",
          label: "",
          icon: "square",
          defaultProps: {},
          propDefinitions: [],
          allowChildren: false,
        })
        loadComponents()
      }
    } catch (error) {
      handleAPIError(error)
      toast({
        title: "Error",
        description: "Failed to create component",
        variant: "destructive",
      })
    }
  }

  // Update component
  const updateComponent = async () => {
    try {
      if (!editingComponent) return

      const response = await componentAPI.update(editingComponent.type, editingComponent)

      if (response.success) {
        toast({
          title: "Success",
          description: "Component updated successfully",
        })
        setIsEditDialogOpen(false)
        setEditingComponent(null)
        loadComponents()
      }
    } catch (error) {
      handleAPIError(error)
      toast({
        title: "Error",
        description: "Failed to update component",
        variant: "destructive",
      })
    }
  }

  // Delete component
  const deleteComponent = async (type: string) => {
    try {
      const response = await componentAPI.delete(type)

      if (response.success) {
        toast({
          title: "Success",
          description: "Component deleted successfully",
        })
        loadComponents()
      }
    } catch (error) {
      handleAPIError(error)
      toast({
        title: "Error",
        description: "Failed to delete component",
        variant: "destructive",
      })
    }
  }

  // Load components on mount and when filters change
  useEffect(() => {
    loadComponents()
  }, [selectedCategory, searchTerm])

  const categories = ["all", "Layout", "UI", "Form", "Navigation", "Data", "Custom"]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Component Manager</h2>
          <p className="text-muted-foreground">Manage your dynamic components via API</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadComponents} variant="outline" size="icon" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Component
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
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
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category === "all" ? "All Categories" : category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Components Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {components.map((component) => (
          <Card key={component.type} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{component.label}</CardTitle>
                <Badge variant="secondary">{component.category}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Type: {component.type}</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Package className="h-4 w-4" />
                  <span>{component.propDefinitions.length} properties</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Settings className="h-4 w-4" />
                  <span>{component.allowChildren ? "Container" : "Element"}</span>
                </div>
                {component.code && (
                  <div className="flex items-center gap-2 text-sm">
                    <Code className="h-4 w-4" />
                    <span>Custom code</span>
                  </div>
                )}
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingComponent(component)
                    setIsEditDialogOpen(true)
                  }}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => deleteComponent(component.type)}>
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {components.length === 0 && !loading && (
        <div className="text-center py-12">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No components found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm || selectedCategory !== "all"
              ? "Try adjusting your filters"
              : "Create your first component to get started"}
          </p>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Component
          </Button>
        </div>
      )}

      {/* Create Component Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Component</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Type</Label>
                <Input
                  value={newComponent.type || ""}
                  onChange={(e) => setNewComponent({ ...newComponent, type: e.target.value })}
                  placeholder="e.g., CustomButton"
                />
              </div>
              <div>
                <Label>Label</Label>
                <Input
                  value={newComponent.label || ""}
                  onChange={(e) => setNewComponent({ ...newComponent, label: e.target.value })}
                  placeholder="e.g., Custom Button"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Category</Label>
                <Select
                  value={newComponent.category || "UI"}
                  onValueChange={(value) => setNewComponent({ ...newComponent, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories
                      .filter((c) => c !== "all")
                      .map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Icon</Label>
                <Input
                  value={newComponent.icon || ""}
                  onChange={(e) => setNewComponent({ ...newComponent, icon: e.target.value })}
                  placeholder="e.g., square"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="allowChildren"
                checked={newComponent.allowChildren || false}
                onCheckedChange={(checked) => setNewComponent({ ...newComponent, allowChildren: !!checked })}
              />
              <Label htmlFor="allowChildren">Allow children components</Label>
            </div>
            <div>
              <Label>Default Props (JSON)</Label>
              <Textarea
                value={JSON.stringify(newComponent.defaultProps || {}, null, 2)}
                onChange={(e) => {
                  try {
                    const props = JSON.parse(e.target.value)
                    setNewComponent({ ...newComponent, defaultProps: props })
                  } catch {
                    // Invalid JSON, ignore
                  }
                }}
                placeholder='{"className": "px-4 py-2"}'
                rows={4}
              />
            </div>
            <div>
              <Label>Custom Code (Optional)</Label>
              <Textarea
                value={newComponent.code || ""}
                onChange={(e) => setNewComponent({ ...newComponent, code: e.target.value })}
                placeholder="Custom React component code..."
                rows={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createComponent}>
              <Save className="h-4 w-4 mr-2" />
              Create Component
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Component Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Component</DialogTitle>
          </DialogHeader>
          {editingComponent && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Type</Label>
                  <Input
                    value={editingComponent.type}
                    onChange={(e) => setEditingComponent({ ...editingComponent, type: e.target.value })}
                    disabled
                  />
                </div>
                <div>
                  <Label>Label</Label>
                  <Input
                    value={editingComponent.label}
                    onChange={(e) => setEditingComponent({ ...editingComponent, label: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category</Label>
                  <Select
                    value={editingComponent.category}
                    onValueChange={(value) => setEditingComponent({ ...editingComponent, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories
                        .filter((c) => c !== "all")
                        .map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Icon</Label>
                  <Input
                    value={editingComponent.icon}
                    onChange={(e) => setEditingComponent({ ...editingComponent, icon: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="editAllowChildren"
                  checked={editingComponent.allowChildren}
                  onCheckedChange={(checked) => setEditingComponent({ ...editingComponent, allowChildren: !!checked })}
                />
                <Label htmlFor="editAllowChildren">Allow children components</Label>
              </div>
              <div>
                <Label>Default Props (JSON)</Label>
                <Textarea
                  value={JSON.stringify(editingComponent.defaultProps, null, 2)}
                  onChange={(e) => {
                    try {
                      const props = JSON.parse(e.target.value)
                      setEditingComponent({ ...editingComponent, defaultProps: props })
                    } catch {
                      // Invalid JSON, ignore
                    }
                  }}
                  rows={4}
                />
              </div>
              <div>
                <Label>Custom Code (Optional)</Label>
                <Textarea
                  value={editingComponent.code || ""}
                  onChange={(e) => setEditingComponent({ ...editingComponent, code: e.target.value })}
                  rows={6}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={updateComponent}>
              <Save className="h-4 w-4 mr-2" />
              Update Component
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
