import type { ComponentDefinition } from "@/types/editor"

const API_BASE_URL = "/api"

interface APIResponse<T> {
  success: boolean
  data: T
  message?: string
  error?: string
  total?: number
}

// Component API functions
export const componentAPI = {
  async getAll(params?: { category?: string; search?: string }): Promise<APIResponse<ComponentDefinition[]>> {
    const searchParams = new URLSearchParams()
    if (params?.category) searchParams.append("category", params.category)
    if (params?.search) searchParams.append("search", params.search)

    const response = await fetch(`${API_BASE_URL}/components?${searchParams}`)
    return response.json()
  },

  async getById(type: string): Promise<APIResponse<ComponentDefinition>> {
    const response = await fetch(`${API_BASE_URL}/components/${type}`)
    return response.json()
  },

  async create(component: ComponentDefinition): Promise<APIResponse<ComponentDefinition>> {
    const response = await fetch(`${API_BASE_URL}/components`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(component),
    })
    return response.json()
  },

  async update(type: string, updates: Partial<ComponentDefinition>): Promise<APIResponse<ComponentDefinition>> {
    const response = await fetch(`${API_BASE_URL}/components/${type}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    })
    return response.json()
  },

  async delete(type: string): Promise<APIResponse<ComponentDefinition>> {
    const response = await fetch(`${API_BASE_URL}/components/${type}`, {
      method: "DELETE",
    })
    return response.json()
  },
}

// Project API functions
export const projectAPI = {
  async getAll(): Promise<APIResponse<any[]>> {
    const response = await fetch(`${API_BASE_URL}/projects`)
    return response.json()
  },

  async getById(id: string): Promise<APIResponse<any>> {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`)
    return response.json()
  },

  async create(project: any): Promise<APIResponse<any>> {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(project),
    })
    return response.json()
  },

  async update(id: string, updates: any): Promise<APIResponse<any>> {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    })
    return response.json()
  },

  async delete(id: string): Promise<APIResponse<any>> {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: "DELETE",
    })
    return response.json()
  },
}

// Error handling utility
export const handleAPIError = (error: any) => {
  console.error("API Error:", error)
  if (error.response) {
    console.error("Response data:", error.response.data)
    console.error("Response status:", error.response.status)
  }
}
