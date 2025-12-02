"use client"

import { useEditor } from "./editor-provider"
import { useState, useRef } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Play, Copy, Save, Plus } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "@/components/ui/use-toast"
import Editor, { type Monaco } from "@monaco-editor/react"
import type { editor } from "monaco-editor"
import { parseJSX } from "@/lib/jsx-parser"
import { initialComponents } from "@/lib/initial-components"

export function CodeEditor() {
  const { components, pages, currentPageId, addCustomComponent, updateCanvasFromCode, customComponents } = useEditor()

  const [activeTab, setActiveTab] = useState("jsx")
  const [editorTheme, setEditorTheme] = useState("vs-dark")
  const [editorOptions, setEditorOptions] = useState({
    minimap: { enabled: true },
    lineNumbers: "on",
    wordWrap: "on",
    folding: true,
    fontSize: 14,
    tabSize: 2,
    automaticLayout: true,
    scrollBeyondLastLine: false,
  })

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const monacoRef = useRef<Monaco | null>(null)

  const [newComponentDialog, setNewComponentDialog] = useState(false)
  const [newComponentData, setNewComponentData] = useState({
    name: "",
    category: "UI",
    icon: "square",
    allowChildren: false,
  })
  const [extractedCode, setExtractedCode] = useState("")

  // Generate JSX code from components
  const generateJSX = () => {
    const currentPageComponents = components.filter((c) => c.pageId === currentPageId)
    const rootComponents = currentPageComponents.filter((c) => !c.parentId)

    if (rootComponents.length === 0) {
      return "// No components added yet\n// Drag components from the sidebar to get started"
    }

    let code = "import React from 'react'\n\n"
    code += "export default function Page() {\n"
    code += "  return (\n"
    code += '    <div className="container mx-auto">\n'

    // Simple recursive function to generate JSX
    const generateComponentJSX = (component: (typeof components)[0], indent: number): string => {
      const indentStr = "  ".repeat(indent)
      const childComponents = components.filter((c) => c.parentId === component.id)

      switch (component.type) {
        case "Container":
          return (
            `${indentStr}<div className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Flex":
          const flexDirection = component.props.direction ? ` flex-${component.props.direction}` : ""
          return (
            `${indentStr}<div className="${component.props.className || ""}${flexDirection}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Grid":
          const gridCols = component.props.columns ? ` grid-cols-${component.props.columns}` : " grid-cols-2"
          return (
            `${indentStr}<div className="${component.props.className || ""}${gridCols}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Card":
          return (
            `${indentStr}<div className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Hero":
          return (
            `${indentStr}<section className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</section>`
          )
        case "Footer":
          return (
            `${indentStr}<footer className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</footer>`
          )
        case "Button":
          return `${indentStr}<button className="${component.props.className || ""}" onClick={() => console.log('Button clicked')}>${component.props.text || "Button"}</button>`
        case "Text":
          return `${indentStr}<p className="${component.props.className || ""}">${component.props.text || "Text content"}</p>`
        case "Heading":
          const HeadingTag = component.props.level || "h2"
          return `${indentStr}<${HeadingTag} className="${component.props.className || ""}">${component.props.text || "Heading"}</${HeadingTag}>`
        case "Image":
          return `${indentStr}<img src="${component.props.src || "/placeholder-image.png"}" alt="${component.props.alt || ""}" className="${component.props.className || ""}" />`
        case "Input":
          if (component.props.type === "textarea") {
            return `${indentStr}<textarea placeholder="${component.props.placeholder || ""}" className="${component.props.className || ""}" rows="${component.props.rows || 4}"></textarea>`
          }
          return `${indentStr}<input type="${component.props.type || "text"}" placeholder="${component.props.placeholder || ""}" className="${component.props.className || ""}" />`
        case "Form":
          return (
            `${indentStr}<form className="${component.props.className || ""}" onSubmit={(e) => e.preventDefault()}>\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</form>`
          )
        case "Navbar":
          return (
            `${indentStr}<nav className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</nav>`
          )
        case "Divider":
          return `${indentStr}<hr className="${component.props.className || ""}" />`
        case "Icon":
          return `${indentStr}<span className="${component.props.className || ""}">${component.props.icon || "★"}</span>`
        case "Badge":
          return `${indentStr}<span className="${component.props.className || ""}">${component.props.text || "Badge"}</span>`
        case "Alert":
          return (
            `${indentStr}<div role="alert" className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Link":
          return `${indentStr}<a href="${component.props.href || "#"}" className="${component.props.className || ""}">${component.props.text || "Link"}</a>`
        case "Menu":
          return (
            `${indentStr}<div className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Breadcrumb":
          return (
            `${indentStr}<nav aria-label="Breadcrumb" className="${component.props.className || ""}">\n` +
            `${indentStr}  <ol>\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 2)).join("\n") +
            `\n${indentStr}  </ol>\n` +
            `${indentStr}</nav>`
          )
        case "Table":
          return (
            `${indentStr}<table className="${component.props.className || ""}">\n` +
            `${indentStr}  <thead>\n` +
            `${indentStr}    <tr>\n` +
            `${indentStr}      <th>Header 1</th>\n` +
            `${indentStr}      <th>Header 2</th>\n` +
            `${indentStr}      <th>Header 3</th>\n` +
            `${indentStr}    </tr>\n` +
            `${indentStr}  </thead>\n` +
            `${indentStr}  <tbody>\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 2)).join("\n") +
            `\n${indentStr}  </tbody>\n` +
            `${indentStr}</table>`
          )
        default:
          // Handle custom components
          const customComponent = customComponents.find((c) => c.type === component.type)
          if (customComponent) {
            if (customComponent.allowChildren) {
              return (
                `${indentStr}<${component.type} className="${component.props.className || ""}">\n` +
                childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
                `\n${indentStr}</${component.type}>`
              )
            } else {
              // Generate props string
              const propsString = Object.entries(component.props)
                .filter(([key]) => key !== "className")
                .map(([key, value]) => {
                  if (typeof value === "string") return `${key}="${value}"`
                  return `${key}={${JSON.stringify(value)}}`
                })
                .join(" ")

              return `${indentStr}<${component.type} className="${component.props.className || ""}" ${propsString} />`
            }
          }

          return `${indentStr}<div>Unknown component: ${component.type}</div>`
      }
    }

    code += rootComponents.map((component) => generateComponentJSX(component, 3)).join("\n")
    code += "\n    </div>\n  )\n}\n"

    return code
  }

  // Generate CSS from component styles
  const generateCSS = () => {
    const currentPageComponents = components.filter((c) => c.pageId === currentPageId)

    if (currentPageComponents.length === 0) {
      return "/* No styles defined yet */\n/* Configure component styles in the properties panel */"
    }

    let css = "/* Styles for page: " + (pages.find((p) => p.id === currentPageId)?.name || "Current Page") + " */\n\n"

    currentPageComponents.forEach((component) => {
      if (Object.keys(component.style).length > 0) {
        css += `/* ${component.type} - ${component.id} */\n`
        css += `.component-${component.id} {\n`

        Object.entries(component.style).forEach(([property, value]) => {
          css += `  ${property}: ${value};\n`
        })

        css += "}\n\n"
      }
    })

    // Add some default styles
    css += "/* Default styles */\n"
    css += ".container {\n  width: 100%;\n  max-width: 1200px;\n  margin: 0 auto;\n  padding: 0 1rem;\n}\n\n"

    return css || "/* No styles defined yet */\n/* Configure component styles in the properties panel */"
  }

  // Generate TypeScript definitions
  const generateTS = () => {
    const currentPageComponents = components.filter((c) => c.pageId === currentPageId)

    if (currentPageComponents.length === 0) {
      return "// No components added yet\n// Drag components from the sidebar to get started"
    }

    let ts = "import React from 'react'\n\n"

    // Generate interfaces for component props
    const uniqueComponentTypes = [...new Set(currentPageComponents.map((c) => c.type))]

    uniqueComponentTypes.forEach((type) => {
      ts += `interface ${type}Props {\n`

      // Find a component of this type to get its props
      const component = currentPageComponents.find((c) => c.type === type)

      if (component) {
        Object.entries(component.props).forEach(([prop, value]) => {
          const type = typeof value
          ts += `  ${prop}${type === "undefined" ? "?" : ""}: ${type === "string" ? "string" : type === "number" ? "number" : type === "boolean" ? "boolean" : "any"};\n`
        })
      }

      ts += "  className?: string;\n"
      ts += "  style?: React.CSSProperties;\n"
      ts += "  children?: React.ReactNode;\n"
      ts += "}\n\n"
    })

    // Generate page component with TypeScript
    ts += "export default function Page(): React.ReactElement {\n"
    ts += "  return (\n"
    ts += '    <div className="container mx-auto">\n'
    ts += "      {/* Components will be rendered here */}\n"
    ts += "    </div>\n"
    ts += "  )\n"
    ts += "}\n"

    return ts
  }

  // Generate Next.js App Router page
  const generateNextPage = () => {
    const currentPageComponents = components.filter((c) => c.pageId === currentPageId)
    const pageName = pages.find((p) => p.id === currentPageId)?.name || "Page"

    if (currentPageComponents.length === 0) {
      return "// No components added yet\n// Drag components from the sidebar to get started"
    }

    let code = "// app/pages/" + pageName.toLowerCase().replace(/\s+/g, "-") + "/page.tsx\n\n"
    code += "import React from 'react'\n\n"

    // Add imports for any components that might need them
    if (currentPageComponents.some((c) => ["Button", "Input", "Form"].includes(c.type))) {
      code += "// You might need to import your UI components\n"
      code += "// import { Button } from '@/components/ui/button'\n"
      code += "// import { Input } from '@/components/ui/input'\n\n"
    }

    // Add imports for custom components
    const customComponentTypes = currentPageComponents
      .map((c) => c.type)
      .filter(
        (type) => !Object.keys(initialComponents).includes(type) && customComponents.some((cc) => cc.type === type),
      )

    if (customComponentTypes.length > 0) {
      code += "// Import custom components\n"
      customComponentTypes.forEach((type) => {
        code += `import { ${type} } from '@/components/custom/${type.toLowerCase()}'\n`
      })
      code += "\n"
    }

    code += "export default function " + pageName.replace(/\s+/g, "") + "() {\n"
    code += "  return (\n"
    code += '    <div className="container mx-auto py-8">\n'

    // Simple recursive function to generate JSX
    const generateComponentJSX = (component: (typeof components)[0], indent: number): string => {
      const indentStr = "  ".repeat(indent)
      const childComponents = components.filter((c) => c.parentId === component.id)

      switch (component.type) {
        case "Container":
          return (
            `${indentStr}<div className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Flex":
          const flexDirection = component.props.direction ? ` flex-${component.props.direction}` : ""
          return (
            `${indentStr}<div className="${component.props.className || ""}${flexDirection}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Grid":
          const gridCols = component.props.columns ? ` grid-cols-${component.props.columns}` : " grid-cols-2"
          return (
            `${indentStr}<div className="${component.props.className || ""}${gridCols}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Card":
          return (
            `${indentStr}<div className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</div>`
          )
        case "Hero":
          return (
            `${indentStr}<section className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</section>`
          )
        case "Footer":
          return (
            `${indentStr}<footer className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</footer>`
          )
        case "Button":
          return `${indentStr}<button className="${component.props.className || ""}" onClick={() => console.log('Button clicked')}>${component.props.text || "Button"}</button>`
        case "Text":
          return `${indentStr}<p className="${component.props.className || ""}">${component.props.text || "Text content"}</p>`
        case "Heading":
          const HeadingTag = component.props.level || "h2"
          return `${indentStr}<${HeadingTag} className="${component.props.className || ""}">${component.props.text || "Heading"}</${HeadingTag}>`
        case "Image":
          return `${indentStr}<img src="${component.props.src || "/placeholder-image.png"}" alt="${component.props.alt || ""}" className="${component.props.className || ""}" />`
        case "Input":
          if (component.props.type === "textarea") {
            return `${indentStr}<textarea placeholder="${component.props.placeholder || ""}" className="${component.props.className || ""}" rows="${component.props.rows || 4}"></textarea>`
          }
          return `${indentStr}<input type="${component.props.type || "text"}" placeholder="${component.props.placeholder || ""}" className="${component.props.className || ""}" />`
        case "Form":
          return (
            `${indentStr}<form className="${component.props.className || ""}" onSubmit={(e) => e.preventDefault()}>\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</form>`
          )
        case "Navbar":
          return (
            `${indentStr}<nav className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</nav>`
          )
        default:
          // Handle custom components
          const customComponent = customComponents.find((c) => c.type === component.type)
          if (customComponent) {
            if (customComponent.allowChildren) {
              return (
                `${indentStr}<${component.type} className="${component.props.className || ""}">\n` +
                childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
                `\n${indentStr}</${component.type}>`
              )
            } else {
              // Generate props string
              const propsString = Object.entries(component.props)
                .filter(([key]) => key !== "className")
                .map(([key, value]) => {
                  if (typeof value === "string") return `${key}="${value}"`
                  return `${key}={${JSON.stringify(value)}}`
                })
                .join(" ")

              return `${indentStr}<${component.type} className="${component.props.className || ""}" ${propsString} />`
            }
          }

          return `${indentStr}<div className="${component.props.className || ""}">${component.type}</div>`
      }
    }

    const rootComponents = currentPageComponents.filter((c) => !c.parentId)
    code += rootComponents.map((component) => generateComponentJSX(component, 3)).join("\n")
    code += "\n    </div>\n  )\n"
    code += "}\n"

    return code
  }

  // Handle editor mount
  const handleEditorDidMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco

    // Set up JSX/TSX language features
    monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      jsx: monaco.languages.typescript.JsxEmit.React,
      jsxFactory: "React.createElement",
      reactNamespace: "React",
      allowNonTsExtensions: true,
      allowJs: true,
      target: monaco.languages.typescript.ScriptTarget.Latest,
    })

    // Add custom intellisense for components
    const componentNames = Object.keys(initialComponents)
    const customComponentNames = customComponents.map((c) => c.type)
    const allComponentNames = [...componentNames, ...customComponentNames]

    monaco.languages.registerCompletionItemProvider("typescript", {
      provideCompletionItems: (model, position) => {
        const word = model.getWordUntilPosition(position)
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        }

        return {
          suggestions: allComponentNames.map((name) => ({
            label: name,
            kind: monaco.languages.CompletionItemKind.Class,
            insertText: `<${name}></${name}>`,
            range,
          })),
        }
      },
    })
  }

  // Handle code changes
  const handleCodeChange = (value: string | undefined) => {
    if (!value) return

    // We'll use this value when applying changes to the canvas
    setExtractedCode(value)
  }

  // Apply code changes to canvas
  const applyCodeToCanvas = () => {
    try {
      if (!extractedCode) return

      // Parse the JSX code and update the canvas
      const components = parseJSX(extractedCode, currentPageId)

      if (components.length === 0) {
        toast({
          title: "No components found",
          description: "Could not find any components in your code. Make sure your JSX is valid.",
          variant: "destructive",
        })
        return
      }

      updateCanvasFromCode(components)

      toast({
        title: "Code applied to canvas",
        description: "Your code changes have been applied to the canvas",
      })
    } catch (error) {
      console.error("Error applying code to canvas:", error)
      toast({
        title: "Error applying code",
        description: "There was an error applying your code to the canvas. Check the console for details.",
        variant: "destructive",
      })
    }
  }

  // Extract component from code
  const extractComponent = () => {
    if (!editorRef.current) return

    const selection = editorRef.current.getSelection()
    if (!selection) return

    const selectedText = editorRef.current.getModel()?.getValueInRange(selection)
    if (!selectedText) return

    // Check if the selected text contains a valid component
    if (!selectedText.trim().startsWith("<") || !selectedText.trim().endsWith(">")) {
      toast({
        title: "Invalid selection",
        description: "Please select a valid JSX component",
        variant: "destructive",
      })
      return
    }

    setExtractedCode(selectedText)
    setNewComponentDialog(true)
  }

  // Add new custom component
  const addNewComponent = () => {
    try {
      if (!extractedCode || !newComponentData.name) {
        toast({
          title: "Missing information",
          description: "Component name and code are required",
          variant: "destructive",
        })
        return
      }

      // Create a new component definition
      const componentType = newComponentData.name.replace(/\s+/g, "")

      addCustomComponent({
        type: componentType,
        category: newComponentData.category,
        label: newComponentData.name,
        icon: newComponentData.icon,
        allowChildren: newComponentData.allowChildren,
        code: extractedCode,
        defaultProps: {},
        propDefinitions: [],
      })

      setNewComponentDialog(false)
      setNewComponentData({
        name: "",
        category: "UI",
        icon: "square",
        allowChildren: false,
      })
      setExtractedCode("")

      toast({
        title: "Component added",
        description: `${newComponentData.name} has been added to your components`,
      })
    } catch (error) {
      console.error("Error adding component:", error)
      toast({
        title: "Error adding component",
        description: "There was an error adding your component. Check the console for details.",
        variant: "destructive",
      })
    }
  }

  const jsxCode = generateJSX()
  const cssCode = generateCSS()
  const tsCode = generateTS()
  const nextCode = generateNextPage()

  const handleCopyCode = () => {
    let codeToCopy = ""

    switch (activeTab) {
      case "jsx":
        codeToCopy = jsxCode
        break
      case "css":
        codeToCopy = cssCode
        break
      case "ts":
        codeToCopy = tsCode
        break
      case "next":
        codeToCopy = nextCode
        break
      default:
        codeToCopy = jsxCode
    }

    navigator.clipboard
      .writeText(codeToCopy)
      .then(() => {
        toast({
          title: "Code copied",
          description: "Code has been copied to clipboard",
        })
      })
      .catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement("textarea")
        textArea.value = codeToCopy
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand("copy")
        document.body.removeChild(textArea)
        toast({
          title: "Code copied",
          description: "Code has been copied to clipboard",
        })
      })
  }

  const handleRunCode = () => {
    // Create a new window to display the generated code
    const newWindow = window.open("", "_blank")
    if (newWindow) {
      const htmlContent = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale.0">
          <title>Generated Code Preview</title>
          <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
          <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
          <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
          <style>
            ${cssCode}
            body { margin: 0; padding: 20px; font-family: system-ui, sans-serif; }
          </style>
        </head>
        <body>
          <div id="root"></div>
          <script type="text/babel">
            ${jsxCode}
            
            const root = ReactDOM.createRoot(document.getElementById('root'));
            root.render(React.createElement(Page));
          </script>
        </body>
        </html>
      `
      newWindow.document.write(htmlContent)
      newWindow.document.close()
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-2 border-b">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList>
            <TabsTrigger value="jsx">JSX</TabsTrigger>
            <TabsTrigger value="css">CSS</TabsTrigger>
            <TabsTrigger value="ts">TypeScript</TabsTrigger>
            <TabsTrigger value="next">Next.js</TabsTrigger>
          </TabsList>
          <div className="flex gap-2 ml-2">
            <Button size="sm" variant="outline" onClick={handleCopyCode}>
              <Copy className="h-4 w-4 mr-2" />
              Copy
            </Button>
            <Button size="sm" onClick={handleRunCode}>
              <Play className="h-4 w-4 mr-2" />
              Run
            </Button>
            <Button size="sm" variant="outline" onClick={extractComponent}>
              <Plus className="h-4 w-4 mr-2" />
              Extract
            </Button>
            <Button size="sm" variant="default" onClick={applyCodeToCanvas}>
              <Save className="h-4 w-4 mr-2" />
              Apply
            </Button>
          </div>
        </Tabs>
      </div>

      <div className="flex-1">
        <Tabs value={activeTab} className="h-full">
          <TabsContent value="jsx" className="h-full m-0 p-0 data-[state=active]:flex-1">
            <Editor
              height="100%"
              defaultLanguage="typescript"
              defaultValue={jsxCode}
              theme={editorTheme}
              options={editorOptions}
              onChange={handleCodeChange}
              onMount={handleEditorDidMount}
              path="file:///main.tsx"
            />
          </TabsContent>

          <TabsContent value="css" className="h-full m-0 p-0 data-[state=active]:flex-1">
            <Editor
              height="100%"
              defaultLanguage="css"
              defaultValue={cssCode}
              theme={editorTheme}
              options={editorOptions}
            />
          </TabsContent>

          <TabsContent value="ts" className="h-full m-0 p-0 data-[state=active]:flex-1">
            <Editor
              height="100%"
              defaultLanguage="typescript"
              defaultValue={tsCode}
              theme={editorTheme}
              options={editorOptions}
            />
          </TabsContent>

          <TabsContent value="next" className="h-full m-0 p-0 data-[state=active]:flex-1">
            <Editor
              height="100%"
              defaultLanguage="typescript"
              defaultValue={nextCode}
              theme={editorTheme}
              options={editorOptions}
            />
          </TabsContent>
        </Tabs>
      </div>

      <div className="flex items-center justify-between p-2 border-t">
        <div className="flex items-center gap-2">
          <Select value={editorTheme} onValueChange={setEditorTheme}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Theme" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="vs">Light</SelectItem>
              <SelectItem value="vs-dark">Dark</SelectItem>
              <SelectItem value="hc-black">High Contrast</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={editorOptions.fontSize.toString()}
            onValueChange={(value) => setEditorOptions({ ...editorOptions, fontSize: Number.parseInt(value) })}
          >
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder="Font Size" />
            </SelectTrigger>
            <SelectContent>
              {[12, 14, 16, 18, 20].map((size) => (
                <SelectItem key={size} value={size.toString()}>
                  {size}px
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Checkbox
              id="wordWrap"
              checked={editorOptions.wordWrap === "on"}
              onCheckedChange={(checked) => setEditorOptions({ ...editorOptions, wordWrap: checked ? "on" : "off" })}
            />
            <Label htmlFor="wordWrap">Word Wrap</Label>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="minimap"
              checked={editorOptions.minimap.enabled}
              onCheckedChange={(checked) =>
                setEditorOptions({
                  ...editorOptions,
                  minimap: { ...editorOptions.minimap, enabled: !!checked },
                })
              }
            />
            <Label htmlFor="minimap">Minimap</Label>
          </div>
        </div>
      </div>

      {/* New Component Dialog */}
      <Dialog open={newComponentDialog} onOpenChange={setNewComponentDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Component</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Name
              </Label>
              <Input
                id="name"
                value={newComponentData.name}
                onChange={(e) => setNewComponentData({ ...newComponentData, name: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="category" className="text-right">
                Category
              </Label>
              <Select
                value={newComponentData.category}
                onValueChange={(value) => setNewComponentData({ ...newComponentData, category: value })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UI">UI</SelectItem>
                  <SelectItem value="Layout">Layout</SelectItem>
                  <SelectItem value="Form">Form</SelectItem>
                  <SelectItem value="Navigation">Navigation</SelectItem>
                  <SelectItem value="Data">Data</SelectItem>
                  <SelectItem value="Custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="icon" className="text-right">
                Icon
              </Label>
              <Select
                value={newComponentData.icon}
                onValueChange={(value) => setNewComponentData({ ...newComponentData, icon: value })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Icon" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="square">Square</SelectItem>
                  <SelectItem value="layout">Layout</SelectItem>
                  <SelectItem value="type">Type</SelectItem>
                  <SelectItem value="image">Image</SelectItem>
                  <SelectItem value="input">Input</SelectItem>
                  <SelectItem value="navigation">Navigation</SelectItem>
                  <SelectItem value="star">Star</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="allowChildren" className="text-right">
                Allow Children
              </Label>
              <div className="col-span-3 flex items-center space-x-2">
                <Checkbox
                  id="allowChildren"
                  checked={newComponentData.allowChildren}
                  onCheckedChange={(checked) => setNewComponentData({ ...newComponentData, allowChildren: !!checked })}
                />
                <Label htmlFor="allowChildren">Component can contain other components</Label>
              </div>
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
              <Label htmlFor="code" className="text-right pt-2">
                Code
              </Label>
              <div className="col-span-3 border rounded-md overflow-hidden">
                <Editor
                  height="200px"
                  defaultLanguage="typescript"
                  value={extractedCode}
                  theme={editorTheme}
                  options={{
                    minimap: { enabled: false },
                    lineNumbers: "on",
                    wordWrap: "on",
                    folding: true,
                    fontSize: 14,
                    tabSize: 2,
                    readOnly: false,
                  }}
                  onChange={(value) => setExtractedCode(value || "")}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewComponentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={addNewComponent}>Create Component</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
