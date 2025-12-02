import type {
  ComponentDefinition,
  ApiResponse,
  Project,
  CreateProjectRequest,
  UpdateProjectRequest,
  ComponentSearchParams,
  ApiError,
  PaginationParams,
} from "@/types"

const API_BASE_URL = "/api"

/**
 * Type-safe API client for components and projects
 * Replaces all 'any' types with proper TypeScript interfaces
 */

import { createLogger } from './logger'

const logger = createLogger('APIClient')

// Type-safe request helper
const makeRequest = async <T>(
  url: string,
  options: RequestInit = {},
): Promise<T> => {
  const startTime = Date.now()

  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    })

    const duration = Date.now() - startTime
    logger.apiCall(
      options.method || 'GET',
      url,
      response.status,
      duration,
      { url, method: options.method },
    )

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    return await response.json()
  } catch (error) {
    const duration = Date.now() - startTime
    logger.error('API request failed', error instanceof Error ? error : new Error(String(error)), {
      url,
      method: options.method,
      duration,
    })
    throw error
  }
}

// Component API functions
export const componentAPI = {
  /**
   * Get all components with optional filtering
   */
  async getAll(params?: ComponentSearchParams): Promise<ApiResponse<ComponentDefinition[]>> {
    const searchParams = new URLSearchParams()

    if (params?.category) searchParams.append("category", params.category)
    if (params?.search) searchParams.append("search", params.search)
    if (params?.page) searchParams.append("page", params.page.toString())
    if (params?.limit) searchParams.append("limit", params.limit.toString())
    if (params?.offset) searchParams.append("offset", params.offset.toString())

    const url = `${API_BASE_URL}/components?${searchParams}`
    return makeRequest<ApiResponse<ComponentDefinition[]>>(url)
  },

  /**
   * Get a component by type/ID
   */
  async getById(type: string): Promise<ApiResponse<ComponentDefinition>> {
    const url = `${API_BASE_URL}/components/${encodeURIComponent(type)}`
    return makeRequest<ApiResponse<ComponentDefinition>>(url)
  },

  /**
   * Create a new component
   */
  async create(component: ComponentDefinition): Promise<ApiResponse<ComponentDefinition>> {
    return makeRequest<ApiResponse<ComponentDefinition>>(`${API_BASE_URL}/components`, {
      method: "POST",
      body: JSON.stringify(component),
    })
  },

  /**
   * Update an existing component
   */
  async update(type: string, updates: Partial<ComponentDefinition>): Promise<ApiResponse<ComponentDefinition>> {
    const url = `${API_BASE_URL}/components/${encodeURIComponent(type)}`
    return makeRequest<ApiResponse<ComponentDefinition>>(url, {
      method: "PUT",
      body: JSON.stringify(updates),
    })
  },

  /**
   * Delete a component
   */
  async delete(type: string): Promise<ApiResponse<ComponentDefinition>> {
    const url = `${API_BASE_URL}/components/${encodeURIComponent(type)}`
    return makeRequest<ApiResponse<ComponentDefinition>>(url, {
      method: "DELETE",
    })
  },

  /**
   * Validate component definition
   */
  async validate(component: ComponentDefinition): Promise<ApiResponse<{ isValid: boolean; errors: string[] }>> {
    return makeRequest<ApiResponse<{ isValid: boolean; errors: string[] }>>(
      `${API_BASE_URL}/components/validate`,
      {
        method: "POST",
        body: JSON.stringify(component),
      },
    )
  },

  /**
   * Search components by text query
   */
  async search(query: string, params?: PaginationParams): Promise<ApiResponse<ComponentDefinition[]>> {
    const searchParams = new URLSearchParams()
    searchParams.append("q", query)

    if (params?.page) searchParams.append("page", params.page.toString())
    if (params?.limit) searchParams.append("limit", params.limit.toString())
    if (params?.offset) searchParams.append("offset", params.offset.toString())

    const url = `${API_BASE_URL}/components/search?${searchParams}`
    return makeRequest<ApiResponse<ComponentDefinition[]>>(url)
  },
}

// Project API functions with proper typing
export const projectAPI = {
  /**
   * Get all projects for the current user
   */
  async getAll(params?: PaginationParams): Promise<ApiResponse<Project[]>> {
    const searchParams = new URLSearchParams()

    if (params?.page) searchParams.append("page", params.page.toString())
    if (params?.limit) searchParams.append("limit", params.limit.toString())
    if (params?.offset) searchParams.append("offset", params.offset.toString())

    const url = `${API_BASE_URL}/projects${searchParams.toString() ? `?${searchParams.toString()}` : ''}`
    return makeRequest<ApiResponse<Project[]>>(url)
  },

  /**
   * Get a project by ID
   */
  async getById(id: string): Promise<ApiResponse<Project>> {
    const url = `${API_BASE_URL}/projects/${encodeURIComponent(id)}`
    return makeRequest<ApiResponse<Project>>(url)
  },

  /**
   * Create a new project
   */
  async create(project: CreateProjectRequest): Promise<ApiResponse<Project>> {
    return makeRequest<ApiResponse<Project>>(`${API_BASE_URL}/projects`, {
      method: "POST",
      body: JSON.stringify(project),
    })
  },

  /**
   * Update an existing project
   */
  async update(id: string, updates: UpdateProjectRequest): Promise<ApiResponse<Project>> {
    const url = `${API_BASE_URL}/projects/${encodeURIComponent(id)}`
    return makeRequest<ApiResponse<Project>>(url, {
      method: "PUT",
      body: JSON.stringify(updates),
    })
  },

  /**
   * Delete a project
   */
  async delete(id: string): Promise<ApiResponse<Project>> {
    const url = `${API_BASE_URL}/projects/${encodeURIComponent(id)}`
    return makeRequest<ApiResponse<Project>>(url, {
      method: "DELETE",
    })
  },

  /**
   * Get project components
   */
  async getComponents(
    id: string,
    params?: PaginationParams,
  ): Promise<ApiResponse<ComponentData[]>> {
    const searchParams = new URLSearchParams()

    if (params?.page) searchParams.append("page", params.page.toString())
    if (params?.limit) searchParams.append("limit", params.limit.toString())
    if (params?.offset) searchParams.append("offset", params.offset.toString())

    const url = `${API_BASE_URL}/projects/${encodeURIComponent(id)}/components${searchParams.toString() ? `?${searchParams.toString()}` : ''}`
    return makeRequest<ApiResponse<ComponentData[]>>(url)
  },

  /**
   * Add component to project
   */
  async addComponent(
    id: string,
    component: ComponentData,
  ): Promise<ApiResponse<ComponentData>> {
    const url = `${API_BASE_URL}/projects/${encodeURIComponent(id)}/components`
    return makeRequest<ApiResponse<ComponentData>>(url, {
      method: "POST",
      body: JSON.stringify(component),
    })
  },

  /**
   * Update project component
   */
  async updateComponent(
    projectId: string,
    componentId: string,
    updates: Partial<ComponentData>,
  ): Promise<ApiResponse<ComponentData>> {
    const url = `${API_BASE_URL}/projects/${encodeURIComponent(projectId)}/components/${encodeURIComponent(componentId)}`
    return makeRequest<ApiResponse<ComponentData>>(url, {
      method: "PUT",
      body: JSON.stringify(updates),
    })
  },

  /**
   * Remove component from project
   */
  async removeComponent(projectId: string, componentId: string): Promise<ApiResponse<ComponentData>> {
    const url = `${API_BASE_URL}/projects/${encodeURIComponent(projectId)}/components/${encodeURIComponent(componentId)}`
    return makeRequest<ApiResponse<ComponentData>>(url, {
      method: "DELETE",
    })
  },

  /**
   * Duplicate a project
   */
  async duplicate(id: string, name?: string): Promise<ApiResponse<Project>> {
    const url = `${API_BASE_URL}/projects/${encodeURIComponent(id)}/duplicate`
    return makeRequest<ApiResponse<Project>>(url, {
      method: "POST",
      body: JSON.stringify(name ? { name } : {}),
    })
  },

  /**
   * Export project
   */
  async export(id: string, format: 'json' | 'jsx' | 'zip' = 'json'): Promise<ApiResponse<{ url: string; filename: string }>> {
    const url = `${API_BASE_URL}/projects/${encodeURIComponent(id)}/export?format=${format}`
    return makeRequest<ApiResponse<{ url: string; filename: string }>>(url)
  },

  /**
   * Import project
   */
  async import(file: File, name?: string): Promise<ApiResponse<Project>> {
    const formData = new FormData()
    formData.append('file', file)

    if (name) {
      formData.append('name', name)
    }

    const url = `${API_BASE_URL}/projects/import`
    return makeRequest<ApiResponse<Project>>(url, {
      method: "POST",
      body: formData, // Don't set Content-Type for FormData
    })
  },
}

// Type-safe error handling utility
export const handleAPIError = (error: unknown): ApiError => {
  if (error instanceof Error) {
    // Try to extract structured error information
    let statusCode = 500
    let code = 'UNKNOWN_ERROR'
    let details: Record<string, unknown> = {}

    if ('response' in error) {
      const response = (error as any).response
      statusCode = response?.status || 500
      details.responseData = response?.data
    }

    if ('status' in error) {
      statusCode = (error as any).status || 500
    }

    // Try to parse error message from API response
    let message = error.message
    if (error instanceof Response) {
      try {
        const errorData = error.json()
        if (errorData?.error) {
          message = errorData.error
        } else if (errorData?.message) {
          message = errorData.message
        }
      } catch {
        // Use default message if parsing fails
      }
    }

    const apiError: ApiError = {
      code,
      message,
      statusCode,
      details,
    }

    logger.error('API Error handled', error, {
      apiError,
      statusCode,
      code,
    })

    return apiError
  }

  // Handle unknown errors
  const apiError: ApiError = {
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred',
    statusCode: 500,
  }

  logger.error('Unknown API error', new Error(String(error)), { apiError })

  return apiError
}

/**
 * Type-safe wrapper for API calls with error handling
 */
export const safeAPICall = async <T>(
  apiCall: () => Promise<T>,
  errorMessage?: string,
): Promise<{ data?: T; error?: ApiError }> => {
  try {
    const data = await apiCall()
    return { data }
  } catch (error) {
    const apiError = handleAPIError(error)
    return { error: apiError }
  }
}

/**
 * Create a typed API client instance with custom configuration
 */
export const createAPIClient = (config?: {
  baseURL?: string
  defaultHeaders?: Record<string, string>
  timeout?: number
}) => {
  const baseURL = config?.baseURL || API_BASE_URL
  const timeout = config?.timeout || 10000

  const clientRequest = async <T>(
    url: string,
    options: RequestInit = {},
  ): Promise<T> => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(`${baseURL}${url}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...config?.defaultHeaders,
          ...options.headers,
        },
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      clearTimeout(timeoutId)
      throw error
    }
  }

  return {
    componentAPI: {
      ...componentAPI,
      // Override methods to use clientRequest
      getAll: async (params?: ComponentSearchParams) => {
        const searchParams = new URLSearchParams()
        if (params?.category) searchParams.append("category", params.category)
        if (params?.search) searchParams.append("search", params.search)
        if (params?.page) searchParams.append("page", params.page.toString())
        if (params?.limit) searchParams.append("limit", params.limit.toString())
        if (params?.offset) searchParams.append("offset", params.offset.toString())

        const url = `/components${searchParams.toString() ? `?${searchParams.toString()}` : ''}`
        return clientRequest<ApiResponse<ComponentDefinition[]>>(url)
      },
      getById: async (type: string) => {
        return clientRequest<ApiResponse<ComponentDefinition>>(`/components/${encodeURIComponent(type)}`)
      },
      create: async (component: ComponentDefinition) => {
        return clientRequest<ApiResponse<ComponentDefinition>>('/components', {
          method: "POST",
          body: JSON.stringify(component),
        })
      },
      update: async (type: string, updates: Partial<ComponentDefinition>) => {
        return clientRequest<ApiResponse<ComponentDefinition>>(`/components/${encodeURIComponent(type)}`, {
          method: "PUT",
          body: JSON.stringify(updates),
        })
      },
      delete: async (type: string) => {
        return clientRequest<ApiResponse<ComponentDefinition>>(`/components/${encodeURIComponent(type)}`, {
          method: "DELETE",
        })
      },
    },
    projectAPI: {
      ...projectAPI,
      // Override methods to use clientRequest
      getAll: async (params?: PaginationParams) => {
        const searchParams = new URLSearchParams()
        if (params?.page) searchParams.append("page", params.page.toString())
        if (params?.limit) searchParams.append("limit", params.limit.toString())
        if (params?.offset) searchParams.append("offset", params.offset.toString())

        const url = `/projects${searchParams.toString() ? `?${searchParams.toString()}` : ''}`
        return clientRequest<ApiResponse<Project[]>>(url)
      },
      getById: async (id: string) => {
        return clientRequest<ApiResponse<Project>>(`/projects/${encodeURIComponent(id)}`)
      },
      create: async (project: CreateProjectRequest) => {
        return clientRequest<ApiResponse<Project>>('/projects', {
          method: "POST",
          body: JSON.stringify(project),
        })
      },
      update: async (id: string, updates: UpdateProjectRequest) => {
        return clientRequest<ApiResponse<Project>>(`/projects/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(updates),
        })
      },
      delete: async (id: string) => {
        return clientRequest<ApiResponse<Project>>(`/projects/${encodeURIComponent(id)}`, {
          method: "DELETE",
        })
      },
    },
  }
}
