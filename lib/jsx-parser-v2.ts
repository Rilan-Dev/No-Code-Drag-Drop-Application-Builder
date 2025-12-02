/**
 * Advanced JSX/TSX parser using Babel AST
 * Replaces the brittle regex-based parser with proper AST parsing
 */

import { parse } from '@babel/parser'
import traverse from '@babel/traverse'
import * as t from '@babel/types'
import { v4 as uuidv4 } from 'uuid'
import type { ComponentData, ParseResult, JsxParseError, ParsedComponent } from '@/types'
import { createLogger } from './logger'

const logger = createLogger('JSXParser')

// Component type mappings from HTML/standard elements to component types
const COMPONENT_TYPE_MAPPINGS: Record<string, string> = {
  // HTML elements to component types
  div: 'Container',
  p: 'Text',
  button: 'Button',
  img: 'Image',
  input: 'Input',
  form: 'Form',
  nav: 'Navbar',
  section: 'Hero',
  footer: 'Footer',
  hr: 'Divider',
  span: 'Badge',
  a: 'Link',

  // Headings
  h1: 'Heading',
  h2: 'Heading',
  h3: 'Heading',
  h4: 'Heading',
  h5: 'Heading',
  h6: 'Heading',

  // Lists
  ul: 'List',
  ol: 'List',
  li: 'ListItem',

  // Tables
  table: 'Table',
  thead: 'TableHeader',
  tbody: 'TableBody',
  tr: 'TableRow',
  th: 'TableCell',
  td: 'TableCell',

  // Media
  video: 'Video',
  audio: 'Audio',

  // Forms
  label: 'Label',
  textarea: 'Textarea',
  select: 'Select',
  option: 'Option',
  checkbox: 'Checkbox',
  radio: 'Radio',

  // Layout
  main: 'Container',
  header: 'Header',
  article: 'Container',
  aside: 'Sidebar',
}

// Known component props to extract
const KNOWN_PROPS = [
  'className', 'id', 'style', 'children', 'key', 'ref',
  'onClick', 'onChange', 'onSubmit', 'onFocus', 'onBlur',
  'placeholder', 'type', 'name', 'value', 'defaultValue',
  'src', 'alt', 'href', 'target', 'disabled', 'required',
  'min', 'max', 'step', 'rows', 'cols', 'readOnly',
  'autoFocus', 'autoComplete', 'pattern', 'title'
]

// React-specific props to handle
const REACT_PROPS = ['children', 'key', 'ref', 'dangerouslySetInnerHTML']

/**
 * Parse JSX/TSX code into component data using Babel AST
 */
export function parseJSX(code: string, currentPageId = 'page-1'): ParseResult {
  const timer = logger.createTimer()
  const errors: JsxParseError[] = []
  const warnings: string[] = []
  const components: ParsedComponent[] = []

  try {
    logger.info('Starting JSX parse', { codeLength: code.length, currentPageId })

    // Parse the code with Babel
    const ast = parse(code, {
      sourceType: 'module',
      allowImportExportEverywhere: true,
      allowReturnOutsideFunction: true,
      plugins: [
        'jsx',
        'typescript',
        'decorators-legacy',
        'classProperties',
        'objectRestSpread',
        'asyncGenerators',
        'functionBind',
        'exportDefaultFrom',
        'exportNamespaceFrom',
        'dynamicImport',
        'nullishCoalescingOperator',
        'optionalChaining',
      ]
    })

    // Find the function/arrow function that returns JSX
    let targetJSX: t.JSXElement | t.JSXFragment | null = null

    traverse(ast, {
      ReturnStatement(path) {
        const argument = path.node.argument
        if (
          argument &&
          (t.isJSXElement(argument) || t.isJSXFragment(argument))
        ) {
          targetJSX = argument
          path.stop() // Stop after finding the first return
        }
      }
    })

    if (!targetJSX) {
      errors.push({
        message: 'No JSX return statement found in the component',
        type: 'syntax'
      })
      return { components, errors, warnings }
    }

    // Parse the JSX tree
    const parseJSXElement = (
      node: t.JSXElement | t.JSXFragment,
      parentId: string | null = null,
      depth = 0
    ): ParsedComponent | null => {
      try {
        // Handle JSX Fragment
        if (t.isJSXFragment(node)) {
          const fragmentId = uuidv4()
          const fragment: ParsedComponent = {
            id: fragmentId,
            type: 'Fragment',
            props: {},
            children: [],
            parentId,
            pageId: currentPageId,
          }

          // Process fragment children
          node.children.forEach((child) => {
            if (t.isJSXElement(child)) {
              const childComponent = parseJSXElement(child, fragmentId, depth + 1)
              if (childComponent) {
                fragment.children.push(childComponent.id)
                components.push(childComponent)
              }
            } else if (t.isJSXElement(child)) {
              // Handle nested JSX elements
              const childComponent = parseJSXElement(child, fragmentId, depth + 1)
              if (childComponent) {
                fragment.children.push(childComponent.id)
                components.push(childComponent)
              }
            }
          })

          return fragment
        }

        // Handle JSX Element
        if (!t.isJSXElement(node)) {
          return null
        }

        const openingElement = node.openingElement
        const tagName = getTagName(openingElement.name)
        const componentType = COMPONENT_TYPE_MAPPINGS[tagName] || tagName

        // Extract props
        const props = extractJSXProps(openingElement.attributes)
        const componentId = props.id || uuidv4()

        const component: ParsedComponent = {
          id: componentId,
          type: componentType,
          props: processProps(props, componentType, tagName),
          children: [],
          parentId,
          pageId: currentPageId,
        }

        // Process children
        node.children.forEach((child) => {
          if (t.isJSXElement(child)) {
            const childComponent = parseJSXElement(child, componentId, depth + 1)
            if (childComponent) {
              component.children.push(childComponent.id)
              components.push(childComponent)
            }
          } else if (t.isJSXText(child)) {
            // Handle text content
            const textContent = child.value.trim()
            if (textContent) {
              // Add text as prop if component supports text
              if (componentSupportsText(componentType)) {
                component.props.text = textContent
              } else if (componentType === 'Container' && textContent) {
                // If it's a container with text, convert to Text component
                component.type = 'Text'
                component.props.text = textContent
                component.props.className = component.props.className
                delete component.props.className
              }
            }
          } else if (t.isJSXExpressionContainer(child)) {
            // Handle expressions like {variable}
            if (t.isStringLiteral(child.expression)) {
              const textContent = child.expression.value
              if (textContent && componentSupportsText(componentType)) {
                component.props.text = textContent
              }
            }
          }
        })

        // Handle special component types
        handleSpecialComponentTypes(component, tagName, props)

        // Validate component structure
        const validation = validateComponent(component)
        if (!validation.isValid) {
          errors.push(...validation.errors)
        } else {
          components.push(component)
        }

        return component
      } catch (error) {
        const parseError: JsxParseError = {
          message: `Failed to parse JSX element: ${error instanceof Error ? error.message : 'Unknown error'}`,
          type: 'syntax',
          // biome-ignore lint/suspicious/noExplicitAny: Error object may have location info
          line: (error as any).loc?.line,
          column: (error as any).loc?.column
        }
        errors.push(parseError)
        return null
      }
    }

    // Start parsing from the target JSX
    const rootComponent = parseJSXElement(targetJSX, null, 0)
    if (!rootComponent) {
      errors.push({
        message: 'Failed to parse root JSX element',
        type: 'syntax'
      })
    }

    const duration = timer.end('parseJSX', {
      componentCount: components.length,
      errorCount: errors.length,
      warningCount: warnings.length,
    })

    logger.info('JSX parsing completed', {
      componentCount: components.length,
      errorCount: errors.length,
      warningCount: warnings.length,
      duration,
    })

    return { components, errors, warnings }
  } catch (error) {
    const parseError: JsxParseError = {
      message: `JSX parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      type: 'syntax',
      // biome-ignore lint/suspicious/noExplicitAny: Error object may have location info
      line: (error as any).loc?.line,
      column: (error as any).loc?.column
    }
    errors.push(parseError)

    logger.error('JSX parsing failed', error instanceof Error ? error : new Error(String(error)), {
      codeLength: code.length,
      currentPageId,
    })

    timer.end('parseJSX', {
      errorCount: errors.length,
    })

    return { components, errors, warnings }
  }
}

/**
 * Extract tag name from JSX element name
 */
function getTagName(name: t.JSXIdentifier | t.JSXMemberExpression): string {
  if (t.isJSXIdentifier(name)) {
    return name.name
  } else if (t.isJSXMemberExpression(name)) {
    return getTagName(name.object)
  }
  return 'unknown'
}

/**
 * Extract props from JSX attributes
 */
function extractJSXProps(
  attributes: (t.JSXAttribute | t.JSXSpreadAttribute)[]
): Record<string, unknown> {
  const props: Record<string, unknown> = {}

  attributes.forEach((attr) => {
    if (t.isJSXAttribute(attr)) {
      const name = t.isJSXIdentifier(attr.name) ? attr.name.name : 'unknown'

      // Skip React-specific props that aren't needed for component definition
      if (REACT_PROPS.includes(name)) {
        return
      }

      if (attr.value) {
        if (t.isStringLiteral(attr.value)) {
          props[name] = attr.value.value
        } else if (t.isJSXExpressionContainer(attr.value)) {
          if (t.isStringLiteral(attr.value.expression)) {
            props[name] = attr.value.expression.value
          } else if (t.isNumericLiteral(attr.value.expression)) {
            props[name] = attr.value.expression.value
          } else if (t.isBooleanLiteral(attr.value.expression)) {
            props[name] = attr.value.expression.value
          } else if (t.isNullLiteral(attr.value.expression)) {
            props[name] = null
          } else if (t.isObjectExpression(attr.value.expression)) {
            // Handle object expressions
            props[name] = extractObjectLiteral(attr.value.expression)
          } else if (t.isArrayExpression(attr.value.expression)) {
            // Handle array expressions
            props[name] = extractArrayExpression(attr.value.expression)
          } else {
            // For complex expressions, store as string representation
            props[name] = attr.value.expression.toString()
          }
        } else if (t.isJSXElement(attr.value)) {
          // Handle nested JSX as prop (rare, but possible)
          props[name] = attr.value.toString()
        }
      } else {
        // Boolean attribute (present but no value)
        props[name] = true
      }
    } else if (t.isJSXSpreadAttribute(attr)) {
      // Handle spread attributes
      const spreadProps = extractSpreadAttribute(attr.argument)
      Object.assign(props, spreadProps)
    }
  })

  return props
}

/**
 * Extract object literal from AST node
 */
function extractObjectLiteral(node: t.ObjectExpression): Record<string, unknown> {
  const obj: Record<string, unknown> = {}

  node.properties.forEach((prop) => {
    if (t.isObjectProperty(prop)) {
      const key = t.isIdentifier(prop.key) ? prop.key.name : String(prop.key.value)
      if (t.isStringLiteral(prop.value)) {
        obj[key] = prop.value.value
      } else if (t.isNumericLiteral(prop.value)) {
        obj[key] = prop.value.value
      } else if (t.isBooleanLiteral(prop.value)) {
        obj[key] = prop.value.value
      } else {
        obj[key] = prop.value.toString()
      }
    }
  })

  return obj
}

/**
 * Extract array expression from AST node
 */
function extractArrayExpression(node: t.ArrayExpression): unknown[] {
  return node.elements
    .filter((element): element is t.Expression => element !== null)
    .map((element) => {
      if (t.isStringLiteral(element)) {
        return element.value
      } else if (t.isNumericLiteral(element)) {
        return element.value
      } else if (t.isBooleanLiteral(element)) {
        return element.value
      }
      return element.toString()
    })
}

/**
 * Extract spread attribute value
 */
function extractSpreadAttribute(arg: t.Expression): Record<string, unknown> {
  if (t.isIdentifier(arg) && arg.name === 'props') {
    // If it's just 'props', we can't determine the shape statically
    return {}
  } else if (t.isObjectExpression(arg)) {
    return extractObjectLiteral(arg)
  }
  return {}
}

/**
 * Process props based on component type
 */
function processProps(
  props: Record<string, unknown>,
  componentType: string,
  tagName: string
): Record<string, unknown> {
  const processed: Record<string, unknown> = { ...props }

  // Handle specific component types
  switch (componentType) {
    case 'Heading':
      if (tagName) {
        processed.level = tagName.replace('h', '') // Extract number from h1, h2, etc.
      }
      break

    case 'Image':
      if (props.src) processed.src = props.src
      if (props.alt) processed.alt = props.alt
      break

    case 'Input':
      if (props.placeholder) processed.placeholder = props.placeholder
      if (props.type) processed.type = props.type
      if (props.value !== undefined) processed.value = props.value
      break

    case 'Link':
      if (props.href) processed.href = props.href
      if (props.target) processed.target = props.target
      break

    case 'Flex':
      if (props.className) {
        const className = String(props.className)
        if (className.includes('flex-col')) {
          processed.direction = 'column'
        } else if (className.includes('flex-row-reverse')) {
          processed.direction = 'row-reverse'
        } else if (className.includes('flex-col-reverse')) {
          processed.direction = 'column-reverse'
        } else {
          processed.direction = 'row'
        }
      }
      break

    case 'Grid':
      if (props.className) {
        const className = String(props.className)
        const gridColsMatch = className.match(/grid-cols-(\d+)/)
        processed.columns = gridColsMatch ? gridColsMatch[1] : '2'
      }
      break
  }

  return processed
}

/**
 * Handle special component type cases
 */
function handleSpecialComponentTypes(
  component: ParsedComponent,
  tagName: string,
  props: Record<string, unknown>
): void {
  // Convert Container to Flex or Grid based on className
  if (component.type === 'Container' && props.className) {
    const className = String(props.className)
    if (className.includes('flex')) {
      component.type = 'Flex'
    } else if (className.includes('grid')) {
      component.type = 'Grid'
    }
  }

  // Handle semantic HTML elements
  if (['nav', 'header', 'footer', 'main', 'aside'].includes(tagName)) {
    component.type = tagName.charAt(0).toUpperCase() + tagName.slice(1)
  }
}

/**
 * Check if component type supports text content
 */
function componentSupportsText(componentType: string): boolean {
  const textSupportingTypes = [
    'Text', 'Button', 'Heading', 'Badge', 'Link', 'Label',
    'ListItem', 'Option', 'TableCell', 'Paragraph'
  ]
  return textSupportingTypes.includes(componentType)
}

/**
 * Validate component structure
 */
function validateComponent(component: ParsedComponent): { isValid: boolean; errors: JsxParseError[] } {
  const errors: JsxParseError[] = []

  if (!component.id) {
    errors.push({
      message: 'Component ID is required',
      type: 'validation'
    })
  }

  if (!component.type) {
    errors.push({
      message: 'Component type is required',
      type: 'validation'
    })
  }

  if (!component.pageId) {
    errors.push({
      message: 'Component page ID is required',
      type: 'validation'
    })
  }

  // Validate props based on component type
  if (component.type === 'Image' && !component.props.src) {
    errors.push({
      message: 'Image component requires src prop',
      type: 'validation'
    })
  }

  if (component.type === 'Input' && !component.props.type) {
    warnings.push('Input component should have a type prop')
  }

  if (component.type === 'Link' && !component.props.href) {
    errors.push({
      message: 'Link component requires href prop',
      type: 'validation'
    })
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Validate complete component tree
 */
function validateComponentTree(components: ParsedComponent[]): JsxParseError[] {
  const errors: JsxParseError[] = []
  const componentMap = new Map(components.map((c) => [c.id, c]))

  components.forEach((component) => {
    // Check parent references
    if (component.parentId) {
      const parent = componentMap.get(component.parentId)
      if (!parent) {
        errors.push({
          message: `Component ${component.id} references non-existent parent ${component.parentId}`,
          type: 'validation'
        })
      } else if (!parent.children.includes(component.id)) {
        errors.push({
          message: `Parent ${component.parentId} does not list ${component.id} in children`,
          type: 'validation'
        })
      }
    }

    // Check child references
    component.children.forEach((childId) => {
      const child = componentMap.get(childId)
      if (!child) {
        errors.push({
          message: `Component ${component.id} references non-existent child ${childId}`,
          type: 'validation'
        })
      } else if (child.parentId !== component.id) {
        errors.push({
          message: `Child ${childId} does not reference ${component.id} as parent`,
          type: 'validation'
        })
      }
    })
  })

  return errors
}

/**
 * Parse and validate JSX with comprehensive error reporting
 */
export function parseJSXWithValidation(
  code: string,
  currentPageId = 'page-1'
): ParseResult {
  const result = parseJSX(code, currentPageId)

  // Validate component tree relationships
  const treeValidationErrors = validateComponentTree(result.components)
  result.errors.push(...treeValidationErrors)

  return result
}

/**
 * Get supported component types
 */
export function getSupportedComponentTypes(): string[] {
  return Object.values(COMPONENT_TYPE_MAPPINGS).filter((value, index, self) =>
    self.indexOf(value) === index
  )
}

/**
 * Get component type mapping for HTML element
 */
export function getComponentTypeForHTMLElement(tagName: string): string {
  return COMPONENT_TYPE_MAPPINGS[tagName.toLowerCase()] || tagName
}

/**
 * Check if a tag name is supported
 */
export function isSupportedHTMLElement(tagName: string): boolean {
  return tagName.toLowerCase() in COMPONENT_TYPE_MAPPINGS
}

// Export the original function for backward compatibility
export { parseJSX as default }

// Export types for external use
export type { ParsedComponent, ParseResult, JsxParseError } from '@/types'