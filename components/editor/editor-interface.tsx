"use client"

import { useEditor } from "./editor-provider"
import { Sidebar } from "./sidebar"
import { Canvas } from "./canvas"
import { Toolbar } from "./toolbar"
import { ComponentConfigurator } from "./component-configurator"
import { CodeEditor } from "./code-editor"
import { WorkflowEditor } from "./workflow-editor"
import { PreviewMode } from "./preview-mode"

export function EditorInterface() {
  const { mode, isDragging, showPropertiesPanel } = useEditor()

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Toolbar />
        <div className="flex flex-1 overflow-hidden relative">
          <div className={`flex-1 overflow-hidden ${showPropertiesPanel ? "flex-shrink" : ""}`}>
            {mode === "design" && <Canvas />}
            {mode === "code" && <CodeEditor />}
            {mode === "logic" && <WorkflowEditor />}
            {mode === "preview" && <PreviewMode />}

            {/* Visual indicator when dragging */}
            {isDragging && (
              <div className="absolute inset-0 pointer-events-none z-50 flex items-center justify-center">
                <div className="bg-primary/10 text-primary px-4 py-2 rounded-md shadow-lg">
                  Drop component on canvas
                </div>
              </div>
            )}
          </div>

          {mode === "design" && showPropertiesPanel && <ComponentConfigurator />}
        </div>
      </div>
    </div>
  )
}
