"use client"

import { useEditor } from "./editor-provider"
import { Button } from "@/components/ui/button"
import {
  Paintbrush,
  Code,
  FileLineChartIcon as FlowChart,
  Eye,
  Plus,
  Undo2,
  Redo2,
  Save,
  Download,
  Trash2,
  Settings,
} from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Input } from "@/components/ui/input"
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { APIComponentManager } from "./api-component-manager"

export function Toolbar() {
  const { mode, setMode, pages, currentPageId, addPage, switchPage, selectedComponentId, removeComponent, history } =
    useEditor()

  const [newPageDialogOpen, setNewPageDialogOpen] = useState(false)
  const [newPageName, setNewPageName] = useState("")
  const [componentManagerOpen, setComponentManagerOpen] = useState(false)

  const handleAddPage = () => {
    if (newPageName.trim()) {
      addPage(newPageName)
      setNewPageName("")
      setNewPageDialogOpen(false)
    }
  }

  const currentPage = pages.find((page) => page.id === currentPageId)

  return (
    <div className="border-b bg-background p-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant={mode === "design" ? "default" : "outline"} size="icon" onClick={() => setMode("design")}>
                <Paintbrush className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Design Mode</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant={mode === "code" ? "default" : "outline"} size="icon" onClick={() => setMode("code")}>
                <Code className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Code Mode</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant={mode === "logic" ? "default" : "outline"} size="icon" onClick={() => setMode("logic")}>
                <FlowChart className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Logic Mode</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={mode === "preview" ? "default" : "outline"}
                size="icon"
                onClick={() => setMode("preview")}
              >
                <Eye className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Preview Mode</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <div className="h-6 w-px bg-border mx-2" />

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" onClick={() => history.undo()} disabled={!history.canUndo}>
                <Undo2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Undo</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" onClick={() => history.redo()} disabled={!history.canRedo}>
                <Redo2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Redo</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {selectedComponentId && (
          <>
            <div className="h-6 w-px bg-border mx-2" />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={() => removeComponent(selectedComponentId)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete Component</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              {currentPage?.name || "Page"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {pages.map((page) => (
              <DropdownMenuItem key={page.id} onClick={() => switchPage(page.id)}>
                {page.name}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem onClick={() => setNewPageDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add New Page
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" onClick={() => setComponentManagerOpen(true)}>
                <Settings className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Component Manager</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon">
                <Save className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Save Project</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon">
                <Download className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Export Project</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <Dialog open={newPageDialogOpen} onOpenChange={setNewPageDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Page</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input placeholder="Page Name" value={newPageName} onChange={(e) => setNewPageName(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewPageDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddPage}>Add Page</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={componentManagerOpen} onOpenChange={setComponentManagerOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Component Manager</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-hidden">
            <APIComponentManager />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
