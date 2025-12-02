import { type NextRequest, NextResponse } from "next/server"
import { mockComponentDefinitions } from "@/lib/mock-data"
import type { ComponentDefinition } from "@/types/editor"

// In-memory storage (same as main route)
const componentDefinitions: ComponentDefinition[] = [...mockComponentDefinitions]

export async function GET(request: NextRequest, { params }: { params: { type: string } }) {
  try {
    const { type } = params

    const component = componentDefinitions.find((comp) => comp.type === type)

    if (!component) {
      return NextResponse.json({ success: false, error: "Component not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: component,
    })
  } catch (error) {
    console.error("Error fetching component:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch component" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { type: string } }) {
  try {
    const { type } = params
    const updates = await request.json()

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

export async function DELETE(request: NextRequest, { params }: { params: { type: string } }) {
  try {
    const { type } = params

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
