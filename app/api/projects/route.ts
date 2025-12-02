import { type NextRequest, NextResponse } from "next/server"
import { mockProjects } from "@/lib/mock-data"

// In-memory storage for projects (in production, use a database)
const projects = [...mockProjects]

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const limit = Number.parseInt(searchParams.get("limit") || "10")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    let filteredProjects = projects

    // Filter by search term
    if (search) {
      filteredProjects = filteredProjects.filter(
        (project) =>
          project.name.toLowerCase().includes(search.toLowerCase()) ||
          project.description.toLowerCase().includes(search.toLowerCase()),
      )
    }

    // Pagination
    const paginatedProjects = filteredProjects.slice(offset, offset + limit)

    return NextResponse.json({
      success: true,
      data: paginatedProjects,
      total: filteredProjects.length,
      limit,
      offset,
    })
  } catch (error) {
    console.error("Error fetching projects:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch projects" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, components = [], pages = [] } = body

    if (!name) {
      return NextResponse.json({ success: false, error: "Project name is required" }, { status: 400 })
    }

    const newProject = {
      id: `project-${Date.now()}`,
      name,
      description: description || "",
      createdAt: new Date(),
      updatedAt: new Date(),
      components,
      pages,
    }

    projects.push(newProject)

    return NextResponse.json({
      success: true,
      data: newProject,
      message: "Project created successfully",
    })
  } catch (error) {
    console.error("Error creating project:", error)
    return NextResponse.json({ success: false, error: "Failed to create project" }, { status: 500 })
  }
}
