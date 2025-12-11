// @ts-nocheck
"use client"

import { useEditor } from "./editor-provider"
import { useState, useRef, useEffect } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Play, Copy, Save, Plus, RefreshCw } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "@/components/ui/use-toast"
import Editor, { type Monaco } from "@monaco-editor/react"
import type { editor } from "monaco-editor"
import { parseJSX } from "@/lib/jsx-parser"
import { parseJSXWithValidation } from "@/lib/jsx-parser-v2"
import { initialComponents } from "@/lib/initial-components"

export function CodeEditor() {
  const {
    components,
    pages,
    currentPageId,
    addCustomComponent,
    updateCanvasFromCode,
    customComponents,
    markUnsavedComponentTypes,
  } = useEditor()

  const [activeTab, setActiveTab] = useState("jsx")
  const [editorTheme, setEditorTheme] = useState("vs-dark")
  const [editorOptions, setEditorOptions] = useState<editor.IStandaloneEditorConstructionOptions>({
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
  const CODE_STORAGE_KEY = "code-editor-snippet"
  const initialSaved = typeof window !== "undefined" ? localStorage.getItem(CODE_STORAGE_KEY) : null

  const [extractedCode, setExtractedCode] = useState(initialSaved || "")
  const [jsxCodeValue, setJsxCodeValue] = useState(initialSaved || generateJSX())
  const [pendingPasteRender, setPendingPasteRender] = useState(false)
  const [isUserEdited, setIsUserEdited] = useState(false)

  // Generate JSX code from components
  function generateJSX() {
    const currentPageComponents = components.filter((c) => c.pageId === currentPageId)
    const rootComponents = currentPageComponents.filter((c) => !c.parentId)

    if (rootComponents.length === 0) {
      return "// No components added yet\n// Drag components from the sidebar to get started"
    }

    const importMap: Record<string, Set<string>> = {}
    const addImport = (source: string, ...names: string[]) => {
      if (!importMap[source]) {
        importMap[source] = new Set()
      }
      names.forEach((name) => importMap[source].add(name))
    }

    // Simple recursive function to generate JSX
    const generateComponentJSX = (component: (typeof components)[0], indent: number): string => {
      const indentStr = "  ".repeat(indent)
      const childComponents = components.filter((c) => c.parentId === component.id)
      const childJSX = childComponents.map((child) => generateComponentJSX(child, indent + 1)).join("\n")

      switch (component.type) {
        case "Container":
          return `${indentStr}<div className="${component.props.className || ""}">\n${childJSX}\n${indentStr}</div>`
        case "Flex":
          const flexDirection = component.props.direction ? ` flex-${component.props.direction}` : ""
          return `${indentStr}<div className="${component.props.className || ""}${flexDirection}">\n${childJSX}\n${indentStr}</div>`
        case "Grid":
          const gridCols = component.props.columns ? ` grid-cols-${component.props.columns}` : " grid-cols-2"
          return `${indentStr}<div className="${component.props.className || ""}${gridCols}">\n${childJSX}\n${indentStr}</div>`
        case "AspectRatio": {
          addImport("@/components/ui/aspect-ratio", "AspectRatio")
          const ratioValue = (() => {
            const value = component.props.ratio
            if (typeof value === "number") return value
            if (typeof value === "string" && value.includes("/")) {
              const [a, b] = value.split("/").map(Number)
              if (a && b) return a / b
            }
            const numeric = Number(value)
            return !Number.isNaN(numeric) && numeric > 0 ? numeric : 16 / 9
          })()
          return `${indentStr}<AspectRatio ratio={${ratioValue}} className="${component.props.className || ""}">\n${childJSX || `${indentStr}  <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">Aspect ratio content</div>`}\n${indentStr}</AspectRatio>`
        }
        case "Card":
          return `${indentStr}<div className="${component.props.className || ""}">\n${childJSX}\n${indentStr}</div>`
        case "Hero":
          return `${indentStr}<section className="${component.props.className || ""}">\n${childJSX}\n${indentStr}</section>`
        case "Footer":
          return `${indentStr}<footer className="${component.props.className || ""}">\n${childJSX}\n${indentStr}</footer>`
        case "Button":
          addImport("@/components/ui/button", "Button")
          return `${indentStr}<Button${component.props.variant ? ` variant="${component.props.variant}"` : ""}${
            component.props.size ? ` size="${component.props.size}"` : ""
          } className="${component.props.className || ""}">${component.props.text || "Button"}</Button>`
        case "Text":
          return `${indentStr}<p className="${component.props.className || ""}">${component.props.text || "Text content"}</p>`
        case "Heading":
          const HeadingTag = component.props.level || "h2"
          return `${indentStr}<${HeadingTag} className="${component.props.className || ""}">${component.props.text || "Heading"}</${HeadingTag}>`
        case "Label":
          addImport("@/components/ui/label", "Label")
          return `${indentStr}<Label className="${component.props.className || ""}">${component.props.text || "Label"}</Label>`
        case "Alert":
          addImport("@/components/ui/alert", "Alert", "AlertTitle", "AlertDescription")
          return (
            `${indentStr}<Alert variant="${component.props.variant || "default"}" className="${component.props.className || ""}">\n` +
            `${indentStr}  <AlertTitle>${component.props.title || "Alert Title"}</AlertTitle>\n` +
            `${indentStr}  <AlertDescription>${component.props.description || "Alert description goes here"}</AlertDescription>\n` +
            (childJSX ? `${childJSX}\n` : "") +
            `${indentStr}</Alert>`
          )
        case "Badge":
          addImport("@/components/ui/badge", "Badge")
          return `${indentStr}<Badge variant="${component.props.variant || "default"}" className="${component.props.className || ""}">${component.props.text || "Badge"}</Badge>`
        case "Separator":
          addImport("@/components/ui/separator", "Separator")
          return `${indentStr}<Separator orientation="${component.props.orientation || "horizontal"}" className="${component.props.className || ""}" />`
        case "Select": {
          addImport("@/components/ui/select", "Select", "SelectContent", "SelectItem", "SelectTrigger", "SelectValue")
          const options = component.props.options || ["Option 1", "Option 2", "Option 3"]
          const optionsJSX = options
            .map((option: string) => `${indentStr}    <SelectItem value="${option}">${option}</SelectItem>`)
            .join("\n")
          return (
            `${indentStr}<Select${component.props.value ? ` defaultValue="${component.props.value}"` : ""}>\n` +
            `${indentStr}  <SelectTrigger className="${component.props.className || ""}">\n` +
            `${indentStr}    <SelectValue placeholder="${component.props.placeholder || "Select an option..."}" />\n` +
            `${indentStr}  </SelectTrigger>\n` +
            `${indentStr}  <SelectContent>\n${optionsJSX}\n${indentStr}  </SelectContent>\n` +
            `${indentStr}</Select>`
          )
        }
        case "Textarea":
          addImport("@/components/ui/textarea", "Textarea")
          return `${indentStr}<Textarea placeholder="${component.props.placeholder || ""}" rows="${component.props.rows || 4}" className="${component.props.className || ""}" />`
        case "Image":
          return `${indentStr}<img src="${component.props.src || "/placeholder-image.png"}" alt="${component.props.alt || ""}" className="${component.props.className || ""}" />`
        case "Input":
          addImport("@/components/ui/input", "Input")
          return `${indentStr}<Input type="${component.props.type || "text"}" placeholder="${component.props.placeholder || ""}" className="${component.props.className || ""}" />`
        case "Checkbox":
          addImport("@/components/ui/checkbox", "Checkbox")
          return `${indentStr}<div className="flex items-center gap-2 ${component.props.className || ""}">\n${indentStr}  <Checkbox${component.props.checked ? " defaultChecked" : ""} />\n${indentStr}  <span>${component.props.label || "Checkbox"}</span>\n${indentStr}</div>`
        case "Form":
          return `${indentStr}<form className="${component.props.className || ""}" onSubmit={(e) => e.preventDefault()}>\n${childJSX}\n${indentStr}</form>`
        case "Pagination": {
          addImport(
            "@/components/ui/pagination",
            "Pagination",
            "PaginationContent",
            "PaginationItem",
            "PaginationLink",
            "PaginationPrevious",
            "PaginationNext",
            "PaginationEllipsis",
          )
          const totalPages = Math.max(1, Number(component.props.totalPages) || 1)
          const currentPage = Math.min(Math.max(1, Number(component.props.currentPage) || 1), totalPages)
          const pageList =
            totalPages > 5
              ? [1, 2, currentPage, totalPages - 1, totalPages].filter(
                  (v, i, arr) => arr.indexOf(v) === i && v >= 1 && v <= totalPages,
                )
              : Array.from({ length: totalPages }, (_, i) => i + 1)
          const pagesJSX = pageList
            .map(
              (page, index) =>
                `${indentStr}    <PaginationItem key="${page}-${index}">\n${indentStr}      <PaginationLink href="#"${
                  page === currentPage ? " isActive" : ""
                }>${page}</PaginationLink>\n${indentStr}    </PaginationItem>`,
            )
            .join("\n")
          return (
            `${indentStr}<Pagination>\n` +
            `${indentStr}  <PaginationContent>\n` +
            (component.props.showPrevNext !== false
              ? `${indentStr}    <PaginationItem>\n${indentStr}      <PaginationPrevious href="#" />\n${indentStr}    </PaginationItem>\n`
              : "") +
            pagesJSX +
            (component.props.showEllipsis && totalPages > pageList.length
              ? `\n${indentStr}    <PaginationItem>\n${indentStr}      <PaginationEllipsis />\n${indentStr}    </PaginationItem>`
              : "") +
            (component.props.showPrevNext !== false
              ? `\n${indentStr}    <PaginationItem>\n${indentStr}      <PaginationNext href="#" />\n${indentStr}    </PaginationItem>`
              : "") +
            `\n${indentStr}  </PaginationContent>\n${indentStr}</Pagination>`
          )
        }
        case "Accordion": {
          addImport("@/components/ui/accordion", "Accordion", "AccordionContent", "AccordionItem", "AccordionTrigger")
          const items =
            component.props.items && Array.isArray(component.props.items) && component.props.items.length > 0
              ? component.props.items
              : [
                  { value: "item-1", title: "Accordion Item 1", content: "Content for item 1" },
                  { value: "item-2", title: "Accordion Item 2", content: "Content for item 2" },
                ]
          const itemsJSX = items
            .map(
              (item: any) =>
                `${indentStr}  <AccordionItem value="${item.value}">\n${indentStr}    <AccordionTrigger>${item.title}</AccordionTrigger>\n${indentStr}    <AccordionContent>${item.content}</AccordionContent>\n${indentStr}  </AccordionItem>`,
            )
            .join("\n")
          return `${indentStr}<Accordion type="${component.props.type || "single"}" collapsible={${component.props.collapsible ?? true}} className="${component.props.className || ""}">\n${itemsJSX}\n${indentStr}</Accordion>`
        }
        case "Carousel": {
          addImport(
            "@/components/ui/carousel",
            "Carousel",
            "CarouselContent",
            "CarouselItem",
            "CarouselNext",
            "CarouselPrevious",
          )
          const slides =
            component.props.slides && Array.isArray(component.props.slides) && component.props.slides.length > 0
              ? component.props.slides
              : ["Slide 1", "Slide 2", "Slide 3"]
          const slidesJSX = slides
            .map(
              (slide: string, idx: number) =>
                `${indentStr}    <CarouselItem key={${idx}} className="p-2">\n${indentStr}      <div className="flex h-32 items-center justify-center rounded-md bg-muted text-muted-foreground">${slide}</div>\n${indentStr}    </CarouselItem>`,
            )
            .join("\n")
          return (
            `${indentStr}<Carousel orientation="${component.props.orientation || "horizontal"}" opts={{ loop: ${component.props.loop ?? true} }} className="${component.props.className || ""}">\n` +
            `${indentStr}  <CarouselContent>\n${slidesJSX}\n${indentStr}  </CarouselContent>\n` +
            (component.props.showControls !== false
              ? `${indentStr}  <div className="mt-2 flex items-center justify-between">\n${indentStr}    <CarouselPrevious />\n${indentStr}    <CarouselNext />\n${indentStr}  </div>\n`
              : "") +
            `${indentStr}</Carousel>`
          )
        }
        case "Chart": {
          addImport("@/components/ui/chart", "ChartContainer", "ChartTooltipContent")
          addImport(
            "recharts",
            "BarChart",
            "Bar",
            "CartesianGrid",
            "XAxis",
            "YAxis",
            "Tooltip",
            "ResponsiveContainer",
            "LineChart",
            "Line",
            "AreaChart",
            "Area",
            "PieChart",
            "Pie",
            "Cell",
          )
          const chartType = component.props.type || "bar"
          const data =
            Array.isArray(component.props.data) && component.props.data.length > 0
              ? component.props.data
              : [
                  { name: "Jan", value: 12 },
                  { name: "Feb", value: 18 },
                  { name: "Mar", value: 9 },
                  { name: "Apr", value: 14 },
                ]
          const chartHeight = component.props.height || 300
          const dataString = JSON.stringify(data)
          const pieCommon =
            chartType === "pie" || chartType === "donut"
              ? `\n${indentStr}      <Pie data={${dataString}} dataKey="value" nameKey="name" ${
                  chartType === "donut" ? 'innerRadius={50} outerRadius={80}' : 'outerRadius={80}'
                } fill="hsl(var(--primary))" label>\n${indentStr}        {${dataString}.map((_, idx) => (\n${indentStr}          <Cell key={idx} fill={["hsl(var(--primary))","hsl(var(--secondary))","hsl(var(--muted))"][idx % 3]} />\n${indentStr}        ))}\n${indentStr}      </Pie>`
              : ""

          const chartBody = (() => {
            switch (chartType) {
              case "line":
                return `${indentStr}    <LineChart data={${dataString}}>\n${indentStr}      <CartesianGrid strokeDasharray="3 3" />\n${indentStr}      <XAxis dataKey="name" />\n${indentStr}      <YAxis />\n${indentStr}      <Tooltip content={<ChartTooltipContent />} />\n${indentStr}      <Line type="monotone" dataKey="value" stroke="var(--color-value, hsl(var(--primary)))" />\n${indentStr}    </LineChart>`
              case "area":
                return `${indentStr}    <AreaChart data={${dataString}}>\n${indentStr}      <CartesianGrid strokeDasharray="3 3" />\n${indentStr}      <XAxis dataKey="name" />\n${indentStr}      <YAxis />\n${indentStr}      <Tooltip content={<ChartTooltipContent />} />\n${indentStr}      <Area type="monotone" dataKey="value" stroke="var(--color-value, hsl(var(--primary)))" fill="var(--color-value, hsl(var(--primary)))" />\n${indentStr}    </AreaChart>`
              case "pie":
              case "donut":
                return `${indentStr}    <PieChart>\n${indentStr}      <Tooltip content={<ChartTooltipContent />} />${pieCommon}\n${indentStr}    </PieChart>`
              case "bar":
              default:
                return `${indentStr}    <BarChart data={${dataString}}>\n${indentStr}      <CartesianGrid strokeDasharray="3 3" />\n${indentStr}      <XAxis dataKey="name" />\n${indentStr}      <YAxis />\n${indentStr}      <Tooltip content={<ChartTooltipContent />} />\n${indentStr}      <Bar dataKey="value" fill="var(--color-value, hsl(var(--primary)))" radius={4} />\n${indentStr}    </BarChart>`
            }
          })()

          return `${indentStr}<ChartContainer config={{ value: { label: "Value", color: "hsl(var(--primary))" } }} className="${component.props.className || ""}">\n${indentStr}  <ResponsiveContainer width="100%" height={${chartHeight}}>\n${chartBody}\n${indentStr}  </ResponsiveContainer>\n${indentStr}</ChartContainer>`
        }
        case "AlertDialog": {
          addImport(
            "@/components/ui/alert-dialog",
            "AlertDialog",
            "AlertDialogAction",
            "AlertDialogCancel",
            "AlertDialogContent",
            "AlertDialogDescription",
            "AlertDialogFooter",
            "AlertDialogHeader",
            "AlertDialogTitle",
            "AlertDialogTrigger",
          )
          addImport("@/components/ui/button", "Button")
          return (
            `${indentStr}<AlertDialog>\n` +
            `${indentStr}  <AlertDialogTrigger asChild>\n${indentStr}    <Button variant="outline">${component.props.triggerText || "Open Dialog"}</Button>\n${indentStr}  </AlertDialogTrigger>\n` +
            `${indentStr}  <AlertDialogContent className="${component.props.className || ""}">\n` +
            `${indentStr}    <AlertDialogHeader>\n${indentStr}      <AlertDialogTitle>${component.props.title || "Alert Dialog"}</AlertDialogTitle>\n${indentStr}      <AlertDialogDescription>${component.props.description || "This is an alert dialog description"}</AlertDialogDescription>\n${indentStr}    </AlertDialogHeader>\n` +
            `${indentStr}    <AlertDialogFooter>\n${indentStr}      <AlertDialogCancel>${component.props.cancelText || "Cancel"}</AlertDialogCancel>\n${indentStr}      <AlertDialogAction>${component.props.confirmText || "Continue"}</AlertDialogAction>\n${indentStr}    </AlertDialogFooter>\n` +
            `${indentStr}  </AlertDialogContent>\n` +
            `${indentStr}</AlertDialog>`
          )
        }
        case "Navbar":
          return `${indentStr}<nav className="${component.props.className || ""}">\n${indentStr}  <div className="font-semibold">${component.props.brand || "Brand"}</div>\n${indentStr}  <div className="flex gap-4 items-center">\n${childJSX}\n${indentStr}  </div>\n${indentStr}</nav>`
        case "Divider":
          return `${indentStr}<hr className="${component.props.className || ""}" />`
        case "Icon":
          return `${indentStr}<span className="${component.props.className || ""}">${component.props.icon || "★"}</span>`
        case "Link":
          return `${indentStr}<a href="${component.props.href || "#"}" className="${component.props.className || ""}">${component.props.text || "Link"}</a>`
        case "Menu":
          return `${indentStr}<div className="${component.props.className || ""}">\n${childJSX}\n${indentStr}</div>`
        case "Breadcrumb":
          return `${indentStr}<nav aria-label="Breadcrumb" className="${component.props.className || ""}">\n${indentStr}  <ol>\n${childJSX}\n${indentStr}  </ol>\n${indentStr}</nav>`
        case "Table":
          addImport("@/components/ui/table", "Table", "TableBody", "TableCell", "TableHead", "TableHeader", "TableRow")
          const headers =
            Array.isArray(component.props.headers) && component.props.headers.length > 0
              ? component.props.headers
              : ["Header 1", "Header 2", "Header 3"]
          const rows =
            Array.isArray(component.props.rows) && component.props.rows.length > 0
              ? component.props.rows
              : [
                  ["Cell 1", "Cell 2", "Cell 3"],
                  ["Cell 4", "Cell 5", "Cell 6"],
                ]
          const headerJSX = headers.map((header: string, idx: number) => `${indentStr}        <TableHead key={${idx}}>${header}</TableHead>`).join("\n")
          const rowsJSX = rows
            .map(
              (row: any[], rowIdx: number) =>
                `${indentStr}      <TableRow key={${rowIdx}}>\n${row
                  .map((cell, cellIdx) => `${indentStr}        <TableCell key={${cellIdx}}>${cell}</TableCell>`)
                  .join("\n")}\n${indentStr}      </TableRow>`,
            )
            .join("\n")
          return `${indentStr}<Table className="${component.props.className || ""}">\n${indentStr}  <TableHeader>\n${indentStr}    <TableRow>\n${headerJSX}\n${indentStr}    </TableRow>\n${indentStr}  </TableHeader>\n${indentStr}  <TableBody>\n${rowsJSX}\n${indentStr}  </TableBody>\n${indentStr}</Table>`
        case "List": {
          const items =
            Array.isArray(component.props.items) && component.props.items.length > 0
              ? component.props.items
              : ["List item 1", "List item 2", "List item 3"]
          const listTag = component.props.ordered ? "ol" : "ul"
          const itemsJSX = items.map((item: string, idx: number) => `${indentStr}  <li key={${idx}}>${item}</li>`).join("\n")
          return `${indentStr}<${listTag} className="list-inside list-disc space-y-2 ${component.props.className || ""}">\n${itemsJSX}\n${indentStr}</${listTag}>`
        }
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

    const imports =
      `import React from 'react'\n` +
      Object.entries(importMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([source, names]) => `import { ${Array.from(names).sort().join(", ")} } from '${source}'`)
        .join("\n")

    const body = rootComponents.map((component) => generateComponentJSX(component, 2)).join("\n")

    const code = `${imports}\n\nexport default function Page() {\n  return (\n${body}\n  )\n}\n`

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
      provideCompletionItems: (model: editor.ITextModel, position: monaco.Position) => {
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

    // On paste, just mark as edited; apply is manual via button
    ;(editor as any).onDidPaste?.(() => {
      setPendingPasteRender(true)
    })
  }

  // Handle code changes
  const handleCodeChange = (value: string | undefined) => {
    if (!value) return

    // Keep the editor controlled and store edits for applying to canvas
    setJsxCodeValue(value)
    setExtractedCode(value)
    setIsUserEdited(true)

    // Persist immediately so navigating away keeps the latest text
    if (typeof window !== "undefined") {
      localStorage.setItem(CODE_STORAGE_KEY, value)
    }
  }

  const applyCodeString = (code: string, source: string) => {
    if (!code) return

    const parsed = parseJSXWithValidation(code, currentPageId)

    if (parsed.errors.length) {
      toast({
        title: "Parse error",
        description: parsed.errors[0]?.message || "Could not parse JSX. Check your syntax.",
        variant: "destructive",
      })
      return
    }

    const parsedComponents = parsed.components

    if (parsedComponents.length === 0) {
      toast({
        title: "No components found",
        description: "Could not find any components in your code. Make sure your JSX is valid.",
        variant: "destructive",
      })
      return
    }

    const unknownTypes = Array.from(
      new Set(
        parsedComponents
          .map((c) => c.type)
          .filter((type) => !initialComponents[type] && !customComponents.some((cc) => cc.type === type)),
      ),
    )

    if (unknownTypes.length) {
      markUnsavedComponentTypes(unknownTypes)
      toast({
        title: "New component types detected",
        description: "Right-click a new component on the canvas to save it for reuse.",
      })
    }

    // Regenerate stable IDs to avoid collisions and maintain parent relationships
    const idMap = new Map<string, string>()
    const getId = (oldId: string) => {
      if (!idMap.has(oldId)) idMap.set(oldId, crypto.randomUUID())
      return idMap.get(oldId) as string
    }

    const normalized = parsedComponents.map((c) => ({
      id: getId(c.id),
      type: c.type,
      props: c.props || {},
      children: (c.children || []).map(getId),
      style: c.style || {},
      parentId: c.parentId ? getId(c.parentId) : null,
      pageId: currentPageId,
    }))

    // Treat this as user-authored code to prevent auto-regeneration from overwriting it
    setIsUserEdited(true)
    updateCanvasFromCode(normalized as any)

    toast({
      title: "Canvas updated",
      description: `Applied code from ${source}.`,
    })
  }

  // Apply code changes to canvas
  const applyCodeToCanvas = () => {
    try {
      applyCodeString(extractedCode || jsxCodeValue, "editor")
      // Keep user-authored text as source of truth unless user explicitly syncs from canvas
      setIsUserEdited(true)
    } catch (error) {
      console.error("Error applying code to canvas:", error)
      toast({
        title: "Error applying code",
        description: "There was an error applying your code to the canvas. Check the console for details.",
        variant: "destructive",
      })
    }
  }

  const syncFromCanvas = () => {
    const code = generateJSX()
    setJsxCodeValue(code)
    setExtractedCode(code)
    setIsUserEdited(false)
    if (typeof window !== "undefined") {
      localStorage.setItem(CODE_STORAGE_KEY, code)
    }
    toast({
      title: "Code synced",
      description: "Updated code from the current canvas layout.",
    })
  }

  // Do not auto-apply; user must click Apply/Synchronize
  useEffect(() => {
    if (!pendingPasteRender) return
    setPendingPasteRender(false)
  }, [pendingPasteRender])

  // Global editor shortcuts (IDE-like)
  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false
      const tag = target.tagName.toLowerCase()
      return ["input", "textarea", "select", "option"].includes(tag) || target.isContentEditable
    }

    const handleKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey
      if (!meta) return
      const key = e.key.toLowerCase()

      // Cmd/Ctrl + S => Apply to canvas
      if (key === "s" && !e.shiftKey) {
        e.preventDefault()
        applyCodeToCanvas()
        return
      }

      // Cmd/Ctrl + Shift + S => Sync from canvas
      if (key === "s" && e.shiftKey) {
        e.preventDefault()
        syncFromCanvas()
        return
      }

      // Skip other shortcuts when focused in standard inputs (but allow monaco)
      if (isEditableTarget(e.target) && !(e.target as HTMLElement).closest(".monaco-editor")) {
        return
      }
    }

    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [applyCodeToCanvas, syncFromCanvas])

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

  // Persist user-authored code
  useEffect(() => {
    if (!isUserEdited) return
    if (typeof window !== "undefined") {
      localStorage.setItem(CODE_STORAGE_KEY, jsxCodeValue)
    }
  }, [jsxCodeValue, isUserEdited])

  const cssCode = generateCSS()
  const tsCode = generateTS()
  const nextCode = generateNextPage()

  const handleCopyCode = () => {
    let codeToCopy = ""

    switch (activeTab) {
      case "jsx":
        codeToCopy = jsxCodeValue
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
        codeToCopy = jsxCodeValue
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
            ${jsxCodeValue}
            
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
            <Button size="sm" variant="outline" onClick={syncFromCanvas}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Sync from canvas
            </Button>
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
              value={jsxCodeValue}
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
              value={cssCode}
              theme={editorTheme}
              options={editorOptions}
            />
          </TabsContent>

          <TabsContent value="ts" className="h-full m-0 p-0 data-[state=active]:flex-1">
            <Editor
              height="100%"
              defaultLanguage="typescript"
              value={tsCode}
              theme={editorTheme}
              options={editorOptions}
            />
          </TabsContent>

          <TabsContent value="next" className="h-full m-0 p-0 data-[state=active]:flex-1">
            <Editor
              height="100%"
              defaultLanguage="typescript"
              value={nextCode}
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
