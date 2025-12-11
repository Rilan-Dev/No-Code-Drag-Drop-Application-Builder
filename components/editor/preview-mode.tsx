"use client"

import React from "react"

import { useEditor } from "./editor-provider"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Pagination as PaginationRoot,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  ChartContainer,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Smartphone, Tablet, Monitor, RefreshCw } from "lucide-react"
import type { JSX } from "react"

const parseRatio = (value: any, fallback = 16 / 9) => {
  if (typeof value === "number" && value > 0) return value
  if (typeof value === "string") {
    const [a, b] = value.split("/").map(Number)
    if (a && b) return a / b
    const numeric = Number(value)
    if (!Number.isNaN(numeric) && numeric > 0) return numeric
  }
  return fallback
}

const defaultChartData = [
  { name: "Jan", value: 12 },
  { name: "Feb", value: 18 },
  { name: "Mar", value: 9 },
  { name: "Apr", value: 14 },
]

export function PreviewMode() {
  const { components, pages, currentPageId, switchPage } = useEditor()
  const [deviceType, setDeviceType] = useState("desktop")

  // Filter components for the current page
  const currentPageComponents = components.filter((c) => c.pageId === currentPageId)
  const rootComponents = currentPageComponents.filter((c) => !c.parentId)

  // Get current page
  const currentPage = pages.find((page) => page.id === currentPageId)

  // Render components recursively
  const renderComponent = (component: (typeof components)[0]): React.ReactNode => {
    const childComponents = components.filter((c) => c.parentId === component.id)

    const renderChildren = () => {
      return childComponents.map((child, idx) => (
        <React.Fragment key={`${child.id}-${idx}`}>{renderComponent(child)}</React.Fragment>
      ))
    }

    const applyAbsoluteDefaults = (
      className?: string,
      style?: React.CSSProperties,
    ): React.CSSProperties | undefined => {
      const hasAbsolute = className?.includes("absolute")
      const classHasPos = className ? /(top-|bottom-|left-|right-)/.test(className) : false
      const styleHasPos =
        style && ("top" in style || "bottom" in style || "left" in style || "right" in style)

      if (hasAbsolute && !classHasPos && !styleHasPos) {
        return { ...(style || {}), top: 0, left: 0 }
      }
      return style
    }

    const style = {
      ...(applyAbsoluteDefaults(component.props.className as string, component.style) || {}),
      // Ensure proper styling for preview
      boxSizing: "border-box" as const,
    }

    switch (component.type) {
      case "Container":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            {renderChildren()}
          </div>
        )
      case "Flex":
        return (
          <div
            key={component.id}
            className={`${component.props.className} ${
              component.props.direction === "column"
                ? "flex-col"
                : component.props.direction === "row-reverse"
                  ? "flex-row-reverse"
                  : component.props.direction === "column-reverse"
                    ? "flex-col-reverse"
                    : ""
            }`}
            style={style}
          >
            {renderChildren()}
          </div>
        )
      case "Grid":
        return (
          <div
            key={component.id}
            className={`${component.props.className} grid-cols-${component.props.columns || 2}`}
            style={style}
          >
            {renderChildren()}
          </div>
        )
      case "AspectRatio":
        return (
          <AspectRatio
            key={component.id}
            ratio={parseRatio(component.props.ratio)}
            className={component.props.className}
            style={style}
          >
            {childComponents.length > 0 ? (
              renderChildren()
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                Aspect ratio content
              </div>
            )}
          </AspectRatio>
        )
      case "Button":
        return (
          <button key={component.id} className={component.props.className} style={style}>
            {component.props.text || "Button"}
          </button>
        )
      case "Text":
        return (
          <p key={component.id} className={component.props.className} style={style}>
            {component.props.text || "Text content"}
          </p>
        )
      case "Heading":
        const HeadingTag = (component.props.level || "h2") as keyof JSX.IntrinsicElements
        return (
          <HeadingTag key={component.id} className={component.props.className} style={style}>
            {component.props.text || "Heading"}
          </HeadingTag>
        )
      case "Label":
        return (
          <Label key={component.id} className={component.props.className} style={style}>
            {component.props.text || "Label"}
          </Label>
        )
      case "Alert":
        return (
          <Alert
            key={component.id}
            variant={component.props.variant || "default"}
            className={component.props.className}
            style={style}
          >
            <AlertTitle>{component.props.title || "Alert Title"}</AlertTitle>
            <AlertDescription>{component.props.description || "Alert description goes here"}</AlertDescription>
            {renderChildren()}
          </Alert>
        )
      case "Badge":
        return (
          <Badge key={component.id} variant={component.props.variant || "default"} className={component.props.className}>
            {component.props.text || "Badge"}
          </Badge>
        )
      case "Separator":
        return (
          <Separator
            key={component.id}
            orientation={component.props.orientation || "horizontal"}
            className={component.props.className}
            style={style}
          />
        )
      case "Select":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            <Select defaultValue={component.props.value}>
              <SelectTrigger>
                <SelectValue placeholder={component.props.placeholder || "Select an option"} />
              </SelectTrigger>
              <SelectContent>
                {(component.props.options || ["Option 1", "Option 2", "Option 3"]).map((option: string) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )
      case "Textarea":
        return (
          <Textarea
            key={component.id}
            placeholder={component.props.placeholder || "Enter text..."}
            rows={component.props.rows || 4}
            disabled={component.props.disabled}
            className={component.props.className}
            style={style}
          />
        )
      case "Image":
        return (
          <img
            key={component.id}
            src={component.props.src || "/placeholder-image.png"}
            alt={component.props.alt || "Image"}
            className={component.props.className}
            style={style}
          />
        )
      case "Input":
        return (
          <input
            key={component.id}
            type={component.props.type || "text"}
            placeholder={component.props.placeholder || "Enter text..."}
            className={component.props.className}
            style={style}
          />
        )
      case "Checkbox":
        return (
          <div key={component.id} className={`flex items-center gap-2 ${component.props.className}`} style={style}>
            <Checkbox checked={component.props.checked} disabled={component.props.disabled} />
            <span>{component.props.label || "Checkbox"}</span>
          </div>
        )
      case "Form":
        return (
          <form
            key={component.id}
            className={component.props.className}
            style={style}
            onSubmit={(e) => e.preventDefault()}
          >
            {renderChildren()}
          </form>
        )
      case "Pagination": {
        const totalPages = Math.max(1, Number(component.props.totalPages) || 1)
        const currentPage = Math.min(Math.max(1, Number(component.props.currentPage) || 1), totalPages)
        const pageList =
          totalPages > 5
            ? [1, 2, currentPage, totalPages - 1, totalPages].filter(
                (v, i, arr) => arr.indexOf(v) === i && v >= 1 && v <= totalPages,
              )
            : Array.from({ length: totalPages }, (_, i) => i + 1)

        return (
          <PaginationRoot key={component.id} className={component.props.className} style={style}>
            <PaginationContent>
              {component.props.showPrevNext !== false && (
                <PaginationItem>
                  <PaginationPrevious href="#" />
                </PaginationItem>
              )}
              {pageList.map((page, index) => (
                <PaginationItem key={`${page}-${index}`}>
                  <PaginationLink href="#" isActive={page === currentPage}>
                    {page}
                  </PaginationLink>
                </PaginationItem>
              ))}
              {component.props.showEllipsis && totalPages > pageList.length && (
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
              )}
              {component.props.showPrevNext !== false && (
                <PaginationItem>
                  <PaginationNext href="#" />
                </PaginationItem>
              )}
            </PaginationContent>
          </PaginationRoot>
        )
      }
      case "Accordion": {
        const items =
          component.props.items && Array.isArray(component.props.items) && component.props.items.length > 0
            ? component.props.items
            : [
                { value: "item-1", title: "Accordion Item 1", content: "Content for item 1" },
                { value: "item-2", title: "Accordion Item 2", content: "Content for item 2" },
              ]
        return (
          <Accordion
            key={component.id}
            type={component.props.type || "single"}
            collapsible={component.props.collapsible ?? true}
            className={component.props.className}
            style={style}
          >
            {items.map((item: any) => (
              <AccordionItem key={item.value} value={item.value}>
                <AccordionTrigger>{item.title}</AccordionTrigger>
                <AccordionContent>{item.content}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )
      }
      case "Carousel": {
        const slides =
          component.props.slides && Array.isArray(component.props.slides) && component.props.slides.length > 0
            ? component.props.slides
            : ["Slide 1", "Slide 2", "Slide 3"]

        return (
          <Carousel
            key={component.id}
            orientation={component.props.orientation || "horizontal"}
            opts={{ loop: component.props.loop ?? true }}
            className={component.props.className}
            style={style}
          >
            <CarouselContent>
              {slides.map((slide: string, idx: number) => (
                <CarouselItem key={idx} className="p-2">
                  <div className="flex h-32 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    {slide}
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            {component.props.showControls !== false && (
              <div className="mt-2 flex items-center justify-between">
                <CarouselPrevious />
                <CarouselNext />
              </div>
            )}
          </Carousel>
        )
      }
      case "Chart": {
        const chartType = component.props.type || "bar"
        const data =
          Array.isArray(component.props.data) && component.props.data.length > 0
            ? component.props.data
            : defaultChartData
        const chartHeight = component.props.height || 300
        const chartConfig = { value: { label: "Value", color: "hsl(var(--primary))" } }

        const renderChartBody = () => {
          switch (chartType) {
            case "line":
              return (
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <RechartsTooltip content={<ChartTooltipContent />} />
                  <Line type="monotone" dataKey="value" stroke="var(--color-value, hsl(var(--primary)))" />
                </LineChart>
              )
            case "area":
              return (
                <AreaChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <RechartsTooltip content={<ChartTooltipContent />} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="var(--color-value, hsl(var(--primary)))"
                    fill="var(--color-value, hsl(var(--primary)))"
                  />
                </AreaChart>
              )
            case "pie":
            case "donut": {
              const colors = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--muted))"]
              return (
                <PieChart>
                  <RechartsTooltip content={<ChartTooltipContent />} />
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={chartType === "donut" ? 50 : 0}
                    outerRadius={80}
                    fill="hsl(var(--primary))"
                    label
                  >
                    {data.map((_, idx) => (
                      <Cell key={idx} fill={colors[idx % colors.length]} />
                    ))}
                  </Pie>
                </PieChart>
              )
            }
            case "bar":
            default:
              return (
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <RechartsTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" fill="var(--color-value, hsl(var(--primary)))" radius={4} />
                </BarChart>
              )
          }
        }

        return (
          <ChartContainer
            key={component.id}
            config={chartConfig}
            className={component.props.className}
            style={style}
          >
            <ResponsiveContainer width="100%" height={chartHeight}>
              {renderChartBody()}
            </ResponsiveContainer>
          </ChartContainer>
        )
      }
      case "AlertDialog":
        return (
          <AlertDialog key={component.id}>
            <AlertDialogTrigger asChild>
              <Button variant="outline">{component.props.triggerText || "Open Dialog"}</Button>
            </AlertDialogTrigger>
            <AlertDialogContent className={component.props.className} style={style}>
              <AlertDialogHeader>
                <AlertDialogTitle>{component.props.title || "Alert Dialog"}</AlertDialogTitle>
                <AlertDialogDescription>
                  {component.props.description || "This is an alert dialog description"}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{component.props.cancelText || "Cancel"}</AlertDialogCancel>
                <AlertDialogAction>{component.props.confirmText || "Continue"}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )
      case "Navbar":
        return (
          <nav key={component.id} className={component.props.className} style={style}>
            <div className="font-semibold">{component.props.brand || "Brand"}</div>
            <div className="flex items-center gap-4">{renderChildren()}</div>
          </nav>
        )
      case "Card":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            {component.props.title && <h3 className="text-lg font-semibold mb-2">{component.props.title}</h3>}
            {component.props.description && (
              <p className="text-sm text-muted-foreground mb-4">{component.props.description}</p>
            )}
            {renderChildren()}
          </div>
        )
      case "Hero":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            {renderChildren()}
          </div>
        )
      case "Footer":
        return (
          <footer key={component.id} className={component.props.className} style={style}>
            {renderChildren()}
          </footer>
        )
      case "Divider":
        return <hr key={component.id} className={component.props.className} style={style} />
      case "Icon":
        return (
          <div key={component.id} className={component.props.className} style={style}>
            {component.props.icon || "★"}
          </div>
        )
      case "Table": {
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
        return (
          <div key={component.id} className={`overflow-auto ${component.props.className}`} style={style}>
            <Table>
              <TableHeader>
                <TableRow>
                  {headers.map((header: string, idx: number) => (
                    <TableHead key={idx}>{header}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row: any[], rowIdx: number) => (
                  <TableRow key={rowIdx}>
                    {row.map((cell, cellIdx) => (
                      <TableCell key={cellIdx}>{cell}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )
      }
      case "List": {
        const items =
          Array.isArray(component.props.items) && component.props.items.length > 0
            ? component.props.items
            : ["List item 1", "List item 2", "List item 3"]
        const ListTag = (component.props.ordered ? "ol" : "ul") as keyof JSX.IntrinsicElements

        return (
          <ListTag key={component.id} className={`list-inside list-disc space-y-2 ${component.props.className}`} style={style}>
            {items.map((item: string, idx: number) => (
              <li key={idx}>{item}</li>
            ))}
          </ListTag>
        )
      }
      default:
        return (
          <div key={component.id} className="p-4 border border-dashed border-gray-300 rounded-md" style={style}>
            Unknown component: {component.type}
            {renderChildren()}
          </div>
        )
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-2 border-b">
        <div className="flex items-center gap-2">
          <Button
            variant={deviceType === "mobile" ? "default" : "outline"}
            size="icon"
            onClick={() => setDeviceType("mobile")}
          >
            <Smartphone className="h-4 w-4" />
          </Button>
          <Button
            variant={deviceType === "tablet" ? "default" : "outline"}
            size="icon"
            onClick={() => setDeviceType("tablet")}
          >
            <Tablet className="h-4 w-4" />
          </Button>
          <Button
            variant={deviceType === "desktop" ? "default" : "outline"}
            size="icon"
            onClick={() => setDeviceType("desktop")}
          >
            <Monitor className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Select value={currentPageId} onValueChange={switchPage}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select page" />
            </SelectTrigger>
            <SelectContent>
              {pages.map((page) => (
                <SelectItem key={page.id} value={page.id}>
                  {page.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" size="icon" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 bg-gray-100 overflow-auto p-4 flex items-center justify-center">
        <div
          className={`bg-white shadow-sm overflow-auto transition-all border ${
            deviceType === "mobile"
              ? "w-[375px] h-[667px]"
              : deviceType === "tablet"
                ? "w-[768px] h-[1024px]"
                : "w-full max-w-5xl min-h-[800px]"
          }`}
          style={{
            maxHeight: deviceType === "desktop" ? "none" : undefined,
          }}
        >
          {rootComponents.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No components added to this page yet
            </div>
          ) : (
            <div className="w-full h-full">{rootComponents.map((component) => renderComponent(component))}</div>
          )}
        </div>
      </div>
    </div>
  )
}
