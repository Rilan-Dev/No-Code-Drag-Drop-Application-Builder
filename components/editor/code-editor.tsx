"use client"

import { useEditor } from "./editor-provider"
import { useState } from "react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Play, Copy } from "lucide-react"

export function CodeEditor() {
  const { components, pages, currentPageId } = useEditor()
  const [activeTab, setActiveTab] = useState("jsx")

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
        case "List":
          return (
            `${indentStr}<ul className="${component.props.className || ""}">\n` +
            childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n") +
            `\n${indentStr}</ul>`
          )
        case "ProgressBar":
          return (
            `${indentStr}<div className="${component.props.className || ""}">\n` +
            `${indentStr}  <div className="h-full bg-primary" style={{ width: '${component.props.value || 50}%' }}></div>\n` +
            `${indentStr}</div>`
          )
        case "Checkbox":
          return `${indentStr}<input type="checkbox" className="${component.props.className || ""}" ${component.props.checked ? "checked" : ""} />`
        case "Select":
          return (
            `${indentStr}<select className="${component.props.className || ""}">\n` +
            `${indentStr}  <option value="">Select an option</option>\n` +
            `${indentStr}  <option value="option1">Option 1</option>\n` +
            `${indentStr}  <option value="option2">Option 2</option>\n` +
            `${indentStr}  <option value="option3">Option 3</option>\n` +
            `${indentStr}</select>`
          )
        default:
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
          return `${indentStr}<div className="${component.props.className || ""}">${component.type}</div>`
      }
    }

    const rootComponents = currentPageComponents.filter((c) => !c.parentId)
    code += rootComponents.map((component) => generateComponentJSX(component, 3)).join("\n")
    code += "\n    </div>\n  )\n}\n"

    return code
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
        // Simple notification instead of toast
        alert("Code copied to clipboard!")
      })
      .catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement("textarea")
        textArea.value = codeToCopy
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand("copy")
        document.body.removeChild(textArea)
        alert("Code copied to clipboard!")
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
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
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
          <TabsContent value="jsx" className="m-0 p-0 h-full">
            <pre className="p-4 text-sm font-mono bg-background h-full overflow-auto">
              <code>{jsxCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="css" className="m-0 p-0 h-full">
            <pre className="p-4 text-sm font-mono bg-background h-full overflow-auto">
              <code>{cssCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="ts" className="m-0 p-0 h-full">
            <pre className="p-4 text-sm font-mono bg-background h-full overflow-auto">
              <code>{tsCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="next" className="m-0 p-0 h-full">
            <pre className="p-4 text-sm font-mono bg-background h-full overflow-auto">
              <code>{nextCode}</code>
            </pre>
          </TabsContent>
        </Tabs>
        <div className="flex gap-2 ml-2">
          <Button size="sm" variant="outline" onClick={handleCopyCode}>
            <Copy className="h-4 w-4 mr-2" />
            Copy
          </Button>
          <Button size="sm" onClick={handleRunCode}>
            <Play className="h-4 w-4 mr-2" />
            Run
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">{/* The content is now inside the TabsContent components above */}</ScrollArea>
    </div>
  )
}
