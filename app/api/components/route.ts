import { type NextRequest, NextResponse } from "next/server"
import { mockComponentDefinitions } from "@/lib/mock-data"
import type { ComponentDefinition } from "@/types/editor"

// In-memory storage for component definitions (in production, use a database)
const componentDefinitions: ComponentDefinition[] = [...mockComponentDefinitions]

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const search = searchParams.get("search")

    let filteredComponents = componentDefinitions

    // Filter by category
    if (category && category !== "all") {
      filteredComponents = filteredComponents.filter((comp) => comp.category.toLowerCase() === category.toLowerCase())
    }

    // Filter by search term
    if (search) {
      filteredComponents = filteredComponents.filter(
        (comp) =>
          comp.label.toLowerCase().includes(search.toLowerCase()) ||
          comp.type.toLowerCase().includes(search.toLowerCase()),
      )
    }

    return NextResponse.json({
      success: true,
      data: filteredComponents,
      total: filteredComponents.length,
    })
  } catch (error) {
    console.error("Error fetching components:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch components" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, category, label, icon, defaultProps, propDefinitions, allowChildren, code } = body

    // Validate required fields
    if (!type || !category || !label) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: type, category, label" },
        { status: 400 },
      )
    }

    // Check if component type already exists
    const existingComponent = componentDefinitions.find((comp) => comp.type === type)
    if (existingComponent) {
      return NextResponse.json({ success: false, error: "Component type already exists" }, { status: 409 })
    }

    const newComponent: ComponentDefinition = {
      type,
      category,
      label,
      icon: icon || "square",
      defaultProps: defaultProps || {},
      propDefinitions: propDefinitions || [],
      allowChildren: allowChildren || false,
      code: code || undefined,
    }

    componentDefinitions.push(newComponent)

    return NextResponse.json({
      success: true,
      data: newComponent,
      message: "Component created successfully",
    })
  } catch (error) {
    console.error("Error creating component:", error)
    return NextResponse.json({ success: false, error: "Failed to create component" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, updates } = body

    if (!type) {
      return NextResponse.json({ success: false, error: "Component type is required" }, { status: 400 })
    }

    const componentIndex = componentDefinitions.findIndex((comp) => comp.type === type)
    if (componentIndex === -1) {
      return NextResponse.json({ success: false, error: "Component not found" }, { status: 404 })
    }

    // Update the component
    componentDefinitions[componentIndex] = {
      ...componentDefinitions[componentIndex],
      ...updates,
    }

    return NextResponse.json({
      success: true,
      data: componentDefinitions[componentIndex],
      message: "Component updated successfully",
    })
  } catch (error) {
    console.error("Error updating component:", error)
    return NextResponse.json({ success: false, error: "Failed to update component" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type")

    if (!type) {
      return NextResponse.json({ success: false, error: "Component type is required" }, { status: 400 })
    }

    const componentIndex = componentDefinitions.findIndex((comp) => comp.type === type)
    if (componentIndex === -1) {
      return NextResponse.json({ success: false, error: "Component not found" }, { status: 404 })
    }

    const deletedComponent = componentDefinitions.splice(componentIndex, 1)[0]

    return NextResponse.json({
      success: true,
      data: deletedComponent,
      message: "Component deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting component:", error)
    return NextResponse.json({ success: false, error: "Failed to delete component" }, { status: 500 })
  }
}
