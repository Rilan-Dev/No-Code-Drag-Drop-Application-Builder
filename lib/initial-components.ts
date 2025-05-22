import type { ComponentDefinition } from "@/types/editor"

export const initialComponents: Record<string, ComponentDefinition> = {
  // Layout Components
  Container: {
    type: "Container",
    category: "Layout",
    label: "Container",
    icon: "square",
    defaultProps: {
      className: "p-4 border border-dashed border-gray-300 rounded-md min-h-[100px] w-full",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "p-4 border border-dashed border-gray-300 rounded-md min-h-[100px] w-full",
      },
    ],
    allowChildren: true,
  },
  Flex: {
    type: "Flex",
    category: "Layout",
    label: "Flex Container",
    icon: "layout",
    defaultProps: {
      className: "flex gap-4 p-4 border border-dashed border-gray-300 rounded-md min-h-[100px] w-full",
      direction: "row",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "flex gap-4 p-4 border border-dashed border-gray-300 rounded-md min-h-[100px] w-full",
      },
      {
        name: "direction",
        type: "select",
        label: "Direction",
        defaultValue: "row",
        options: ["row", "column", "row-reverse", "column-reverse"],
      },
    ],
    allowChildren: true,
  },
  Grid: {
    type: "Grid",
    category: "Layout",
    label: "Grid Container",
    icon: "grid",
    defaultProps: {
      className: "grid grid-cols-2 gap-4 p-4 border border-dashed border-gray-300 rounded-md min-h-[100px] w-full",
      columns: "2",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "grid grid-cols-2 gap-4 p-4 border border-dashed border-gray-300 rounded-md min-h-[100px] w-full",
      },
      {
        name: "columns",
        type: "select",
        label: "Columns",
        defaultValue: "2",
        options: ["1", "2", "3", "4", "5", "6"],
      },
    ],
    allowChildren: true,
  },
  Card: {
    type: "Card",
    category: "Layout",
    label: "Card",
    icon: "square",
    defaultProps: {
      className: "p-6 bg-white rounded-lg shadow-md border border-gray-200",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "p-6 bg-white rounded-lg shadow-md border border-gray-200",
      },
    ],
    allowChildren: true,
  },
  Hero: {
    type: "Hero",
    category: "Layout",
    label: "Hero Section",
    icon: "layout",
    defaultProps: {
      className: "flex flex-col items-center justify-center p-12 bg-gray-100 text-center",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "flex flex-col items-center justify-center p-12 bg-gray-100 text-center",
      },
    ],
    allowChildren: true,
  },
  Footer: {
    type: "Footer",
    category: "Layout",
    label: "Footer",
    icon: "layout",
    defaultProps: {
      className: "p-6 bg-gray-800 text-white",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "p-6 bg-gray-800 text-white",
      },
    ],
    allowChildren: true,
  },
  Divider: {
    type: "Divider",
    category: "Layout",
    label: "Divider",
    icon: "minus",
    defaultProps: {
      className: "my-4 border-t border-gray-300",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "my-4 border-t border-gray-300",
      },
    ],
    allowChildren: false,
  },

  // UI Components
  Button: {
    type: "Button",
    category: "UI",
    label: "Button",
    icon: "square",
    defaultProps: {
      className: "px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600",
      text: "Button",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600",
      },
      {
        name: "text",
        type: "string",
        label: "Text",
        defaultValue: "Button",
      },
      {
        name: "onClick",
        type: "event",
        label: "On Click",
      },
    ],
    allowChildren: false,
  },
  Text: {
    type: "Text",
    category: "UI",
    label: "Text",
    icon: "type",
    defaultProps: {
      className: "text-base",
      text: "Text content",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "text-base",
      },
      {
        name: "text",
        type: "string",
        label: "Text",
        defaultValue: "Text content",
      },
    ],
    allowChildren: false,
  },
  Heading: {
    type: "Heading",
    category: "UI",
    label: "Heading",
    icon: "heading",
    defaultProps: {
      className: "text-2xl font-bold",
      text: "Heading",
      level: "h2",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "text-2xl font-bold",
      },
      {
        name: "text",
        type: "string",
        label: "Text",
        defaultValue: "Heading",
      },
      {
        name: "level",
        type: "select",
        label: "Level",
        defaultValue: "h2",
        options: ["h1", "h2", "h3", "h4", "h5", "h6"],
      },
    ],
    allowChildren: false,
  },
  Image: {
    type: "Image",
    category: "UI",
    label: "Image",
    icon: "image",
    defaultProps: {
      className: "w-full h-auto rounded",
      src: "/placeholder-image.png",
      alt: "Image",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "w-full h-auto rounded",
      },
      {
        name: "src",
        type: "string",
        label: "Source URL",
        defaultValue: "/placeholder-image.png",
      },
      {
        name: "alt",
        type: "string",
        label: "Alt Text",
        defaultValue: "Image",
      },
    ],
    allowChildren: false,
  },
  Icon: {
    type: "Icon",
    category: "UI",
    label: "Icon",
    icon: "star",
    defaultProps: {
      className: "text-2xl",
      icon: "★",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "text-2xl",
      },
      {
        name: "icon",
        type: "string",
        label: "Icon",
        defaultValue: "★",
      },
    ],
    allowChildren: false,
  },
  Badge: {
    type: "Text",
    category: "UI",
    label: "Badge",
    icon: "badge",
    defaultProps: {
      className: "inline-block px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800",
      text: "Badge",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "inline-block px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800",
      },
      {
        name: "text",
        type: "string",
        label: "Text",
        defaultValue: "Badge",
      },
    ],
    allowChildren: false,
  },
  Alert: {
    type: "Container",
    category: "UI",
    label: "Alert",
    icon: "alert-triangle",
    defaultProps: {
      className: "p-4 mb-4 text-sm rounded-lg bg-blue-100 text-blue-700",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "p-4 mb-4 text-sm rounded-lg bg-blue-100 text-blue-700",
      },
    ],
    allowChildren: true,
  },

  // Form Components
  Input: {
    type: "Input",
    category: "Form",
    label: "Input",
    icon: "input",
    defaultProps: {
      className: "w-full px-4 py-2 border rounded",
      placeholder: "Enter text...",
      type: "text",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "w-full px-4 py-2 border rounded",
      },
      {
        name: "placeholder",
        type: "string",
        label: "Placeholder",
        defaultValue: "Enter text...",
      },
      {
        name: "type",
        type: "select",
        label: "Type",
        defaultValue: "text",
        options: ["text", "email", "password", "number", "tel", "url"],
      },
      {
        name: "onChange",
        type: "event",
        label: "On Change",
      },
    ],
    allowChildren: false,
  },
  Form: {
    type: "Form",
    category: "Form",
    label: "Form",
    icon: "form",
    defaultProps: {
      className: "p-4 border border-dashed border-gray-300 rounded-md",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "p-4 border border-dashed border-gray-300 rounded-md",
      },
      {
        name: "onSubmit",
        type: "event",
        label: "On Submit",
      },
    ],
    allowChildren: true,
  },
  Textarea: {
    type: "Input",
    category: "Form",
    label: "Textarea",
    icon: "input",
    defaultProps: {
      className: "w-full px-4 py-2 border rounded",
      placeholder: "Enter text...",
      type: "textarea",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "w-full px-4 py-2 border rounded",
      },
      {
        name: "placeholder",
        type: "string",
        label: "Placeholder",
        defaultValue: "Enter text...",
      },
      {
        name: "rows",
        type: "number",
        label: "Rows",
        defaultValue: 4,
      },
      {
        name: "onChange",
        type: "event",
        label: "On Change",
      },
    ],
    allowChildren: false,
  },
  Checkbox: {
    type: "Input",
    category: "Form",
    label: "Checkbox",
    icon: "check-square",
    defaultProps: {
      className: "h-4 w-4 text-blue-600 rounded",
      type: "checkbox",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "h-4 w-4 text-blue-600 rounded",
      },
      {
        name: "checked",
        type: "boolean",
        label: "Checked",
        defaultValue: false,
      },
      {
        name: "onChange",
        type: "event",
        label: "On Change",
      },
    ],
    allowChildren: false,
  },
  Select: {
    type: "Container",
    category: "Form",
    label: "Select",
    icon: "chevron-down",
    defaultProps: {
      className: "w-full px-4 py-2 border rounded",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "w-full px-4 py-2 border rounded",
      },
      {
        name: "onChange",
        type: "event",
        label: "On Change",
      },
    ],
    allowChildren: true,
  },

  // Navigation Components
  Navbar: {
    type: "Navbar",
    category: "Navigation",
    label: "Navigation Bar",
    icon: "navigation",
    defaultProps: {
      className: "flex items-center justify-between p-4 bg-white shadow",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "flex items-center justify-between p-4 bg-white shadow",
      },
    ],
    allowChildren: true,
  },
  Link: {
    type: "Text",
    category: "Navigation",
    label: "Link",
    icon: "link",
    defaultProps: {
      className: "text-blue-600 hover:underline",
      text: "Link",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "text-blue-600 hover:underline",
      },
      {
        name: "text",
        type: "string",
        label: "Text",
        defaultValue: "Link",
      },
      {
        name: "href",
        type: "string",
        label: "URL",
        defaultValue: "#",
      },
    ],
    allowChildren: false,
  },
  Menu: {
    type: "Container",
    category: "Navigation",
    label: "Menu",
    icon: "menu",
    defaultProps: {
      className: "flex gap-4",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "flex gap-4",
      },
    ],
    allowChildren: true,
  },
  Breadcrumb: {
    type: "Container",
    category: "Navigation",
    label: "Breadcrumb",
    icon: "chevrons-right",
    defaultProps: {
      className: "flex items-center gap-2 text-sm",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "flex items-center gap-2 text-sm",
      },
    ],
    allowChildren: true,
  },

  // Data Display Components
  Table: {
    type: "Container",
    category: "Data",
    label: "Table",
    icon: "table",
    defaultProps: {
      className: "min-w-full divide-y divide-gray-200",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "min-w-full divide-y divide-gray-200",
      },
    ],
    allowChildren: true,
  },
  List: {
    type: "Container",
    category: "Data",
    label: "List",
    icon: "list",
    defaultProps: {
      className: "list-disc pl-5",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "list-disc pl-5",
      },
    ],
    allowChildren: true,
  },
  ProgressBar: {
    type: "Container",
    category: "Data",
    label: "Progress Bar",
    icon: "bar-chart-2",
    defaultProps: {
      className: "w-full bg-gray-200 rounded-full h-2.5",
    },
    propDefinitions: [
      {
        name: "className",
        type: "string",
        label: "CSS Class",
        defaultValue: "w-full bg-gray-200 rounded-full h-2.5",
      },
      {
        name: "value",
        type: "number",
        label: "Value",
        defaultValue: 50,
      },
    ],
    allowChildren: true,
  },
}
