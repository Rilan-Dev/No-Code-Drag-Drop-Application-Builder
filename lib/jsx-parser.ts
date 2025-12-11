import type { ComponentData } from "@/types/editor"
import { v4 as uuidv4 } from "uuid"

// Simple JSX parser to extract components
export function parseJSX(code: string, currentPageId = "page-1"): ComponentData[] {
  // This is a simplified parser for demonstration
  // In a real implementation, you would use a proper JSX/TSX parser

  const components: ComponentData[] = []

  // Extract the return statement from the component
  // Match: return ( ... ) or return <...>
  const returnMatch =
    code.match(/return\s*\(\s*([\s\S]*?)\s*\)/) ||
    code.match(/return\s+(<[\s\S]*?>)/)

  // Fallback: if no return was found, try to find a template literal block (e.g., DEFAULT_SNIPPET)
  const snippetMatch = code.match(/`([\s\S]*?)`/)

  const jsxContent = returnMatch?.[1] || snippetMatch?.[1] || code

  // Simple regex to find components - this is a basic implementation
  // A real implementation would use a proper JSX parser
  const componentRegex =
    /<([A-Z][a-zA-Z0-9]*|[a-z][a-zA-Z0-9]*)\s*([^>]*)>([\s\S]*?)<\/\1>|<([A-Z][a-zA-Z0-9]*|[a-z][a-zA-Z0-9]*)\s*([^>]*?)\/>/g

  let match
  while ((match = componentRegex.exec(jsxContent)) !== null) {
    const isVoidTag = match[4] !== undefined
    const tagName = isVoidTag ? match[4] : match[1]
    const attributes = isVoidTag ? match[5] : match[2]
    const children = isVoidTag ? "" : match[3]

    // Extract className
    const classNameMatch = attributes.match(/className\s*=\s*["']([^"']*)["']/)
    const className = classNameMatch ? classNameMatch[1] : ""

    // Create component
    const componentId = uuidv4()

    // Map tag name to component type
    let componentType = tagName
    if (tagName === "div") componentType = "Container"
    else if (tagName === "p") componentType = "Text"
    else if (tagName === "button") componentType = "Button"
    else if (tagName === "img") componentType = "Image"
    else if (tagName === "input") componentType = "Input"
    else if (tagName === "form") componentType = "Form"
    else if (tagName === "nav") componentType = "Navbar"
    else if (tagName === "section") componentType = "Hero"
    else if (tagName === "footer") componentType = "Footer"
    else if (tagName === "hr") componentType = "Divider"
    else if (tagName === "span") componentType = "Badge"
    else if (tagName === "label") componentType = "Label"
    else if (tagName === "textarea") componentType = "Textarea"
    else if (tagName === "a") componentType = "Link"
    else if (
      tagName === "h1" ||
      tagName === "h2" ||
      tagName === "h3" ||
      tagName === "h4" ||
      tagName === "h5" ||
      tagName === "h6"
    ) {
      componentType = "Heading"
    }

    // Extract props
    const props: Record<string, any> = { className }

    // Extract text content for text-based components
    if (
      componentType === "Text" ||
      componentType === "Button" ||
      componentType === "Heading" ||
      componentType === "Badge" ||
      componentType === "Link"
    ) {
      props.text = children.trim()
    }

    // Extract heading level
    if (componentType === "Heading") {
      props.level = tagName // h1, h2, etc.
    }

    // Extract src and alt for Image
    if (componentType === "Image") {
      const srcMatch = attributes.match(/src\s*=\s*["']([^"']*)["']/)
      const altMatch = attributes.match(/alt\s*=\s*["']([^"']*)["']/)
      if (srcMatch) props.src = srcMatch[1]
      if (altMatch) props.alt = altMatch[1]
    }

    // Extract placeholder for Input
    if (componentType === "Input") {
      const placeholderMatch = attributes.match(/placeholder\s*=\s*["']([^"']*)["']/)
      const typeMatch = attributes.match(/type\s*=\s*["']([^"']*)["']/)
      if (placeholderMatch) props.placeholder = placeholderMatch[1]
      if (typeMatch) props.type = typeMatch[1]
    }

    // Extract flex direction for Flex containers
    if (componentType === "Container" && className.includes("flex")) {
      componentType = "Flex"
      if (className.includes("flex-col")) props.direction = "column"
      else if (className.includes("flex-row-reverse")) props.direction = "row-reverse"
      else if (className.includes("flex-col-reverse")) props.direction = "column-reverse"
      else props.direction = "row"
    }

    // Extract grid columns for Grid containers
    if (componentType === "Container" && className.includes("grid")) {
      componentType = "Grid"
      const gridColsMatch = className.match(/grid-cols-(\d+)/)
      if (gridColsMatch) props.columns = gridColsMatch[1]
      else props.columns = "2" // Default to 2 columns
    }

    // Create component data
    const component: ComponentData = {
      id: componentId,
      type: componentType,
      props,
      children: [],
      style: {},
      parentId: null,
      pageId: currentPageId,
    }

    components.push(component)

    // Recursively parse children
    if (children && !isVoidTag) {
      const childComponents = parseJSX(`function Component() { return (${children}) }`, currentPageId)

      // If no JSX child components were found but there is text content, capture it as a Text node
      const rawText = children.trim()
      const textOnlyComponents = ["Text", "Button", "Heading", "Badge", "Link", "Label"]
      if (childComponents.length === 0 && rawText && !textOnlyComponents.includes(componentType)) {
        const textId = uuidv4()
        const textComponent: ComponentData = {
          id: textId,
          type: "Text",
          props: { text: rawText },
          children: [],
          style: {},
          parentId: componentId,
          pageId: currentPageId,
        }
        components.push(textComponent)
        component.children.push(textId)
      }

      // Update parent-child relationships
      childComponents.forEach((child) => {
        child.parentId = componentId
        components.push(child)
        component.children.push(child.id)
      })
    }
  }

  return components
}
