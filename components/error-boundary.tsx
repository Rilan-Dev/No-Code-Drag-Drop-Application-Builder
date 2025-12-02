/**
 * Error Boundary component to catch and handle React component errors gracefully
 * Provides fallback UI and error reporting functionality
 */

import React, { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, RefreshCw, Bug } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { createLogger } from '@/lib/logger'
import type { ErrorBoundaryState, ErrorReport } from '@/types'

const logger = createLogger('ErrorBoundary')

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo, errorReport: ErrorReport) => void
  showDetails?: boolean
  enableReload?: boolean
  customFallbackMessage?: string
  component?: string
  isolate?: boolean
}

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
  errorInfo?: ErrorInfo
  errorId?: string
  retryCount: number
}

// Default error message based on environment
const getDefaultErrorMessage = () => {
  if (process.env.NODE_ENV === 'production') {
    return 'Something went wrong. Our team has been notified and is working on a fix.'
  }
  return 'An unexpected error occurred. Please try refreshing the page or contact support if the problem persists.'
}

// Generate unique error ID
const generateErrorId = (): string => {
  return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// Report error to logging service
const reportError = async (error: Error, errorInfo: ErrorInfo, errorId: string, component?: string): Promise<void> => {
  const errorReport: ErrorReport = {
    id: errorId,
    timestamp: Date.now(),
    error,
    errorInfo,
    userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'Unknown',
    url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
    componentStack: errorInfo.componentStack,
    context: {
      component,
      environment: process.env.NODE_ENV,
      version: process.env.NEXT_PUBLIC_APP_VERSION || 'unknown',
    },
  }

  try {
    logger.error('React boundary error caught', error, {
      errorId,
      component,
      stack: errorInfo.componentStack,
      userAgent: errorReport.userAgent,
      url: errorReport.url,
    })

    // Send to error reporting service in production
    if (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_ERROR_ENDPOINT) {
      await fetch(process.env.NEXT_PUBLIC_ERROR_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(errorReport),
      })
    }
  } catch (reportingError) {
    // Fallback to console if error reporting fails
    logger.error('Failed to report error to service', reportingError as Error, {
      originalError: error.message,
      errorId,
    })
  }
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private maxRetries = 3

  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      retryCount: 0,
    }
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const errorId = generateErrorId()

    this.setState({
      error,
      errorInfo,
      errorId,
    })

    // Report the error
    reportError(error, errorInfo, errorId, this.props.component).catch((reportingError) => {
      logger.error('Failed to report error', reportingError as Error, { errorId })
    })

    // Call custom error handler if provided
    if (this.props.onError) {
      const errorReport: ErrorReport = {
        id: errorId,
        timestamp: Date.now(),
        error,
        errorInfo,
        userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'Unknown',
        url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
        componentStack: errorInfo.componentStack,
      }
      this.props.onError(error, errorInfo, errorReport)
    }
  }

  handleRetry = () => {
    const { retryCount } = this.state
    if (retryCount < this.maxRetries) {
      this.setState((prevState) => ({
        hasError: false,
        error: undefined,
        errorInfo: undefined,
        errorId: undefined,
        retryCount: prevState.retryCount + 1,
      }))

      logger.info('Error boundary retry attempt', {
        retryCount: retryCount + 1,
        maxRetries: this.maxRetries,
        component: this.props.component,
      })
    }
  }

  handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload()
    }
  }

  render() {
    const { hasError, error, errorInfo, errorId, retryCount } = this.state
    const {
      children,
      fallback,
      showDetails = process.env.NODE_ENV === 'development',
      enableReload = true,
      customFallbackMessage,
    } = this.props

    if (!hasError) {
      return children
    }

    // Use custom fallback if provided
    if (fallback) {
      return fallback
    }

    const canRetry = retryCount < this.maxRetries
    const errorMessage = customFallbackMessage || getDefaultErrorMessage()

    return (
      <div className="min-h-[200px] flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl border-red-200 bg-red-50/50">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-6 w-6 text-red-500" />
              <CardTitle className="text-red-700">Something went wrong</CardTitle>
            </div>
            <CardDescription className="text-red-600">
              {errorMessage}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Error ID and actions */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  ID: {errorId?.substring(0, 12)}...
                </Badge>
                {retryCount > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    Attempt {retryCount}/{this.maxRetries}
                  </Badge>
                )}
              </div>
              <div className="flex gap-2">
                {canRetry && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={this.handleRetry}
                    className="gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Try Again
                  </Button>
                )}
                {enableReload && (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={this.handleReload}
                  >
                    Reload Page
                  </Button>
                )}
              </div>
            </div>

            {error && (
              <>
                <Separator />

                {/* Error summary */}
                <Alert>
                  <Bug className="h-4 w-4" />
                  <AlertTitle>Error Details</AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 space-y-2">
                      <div>
                        <strong>Message:</strong> {error.message}
                      </div>
                      {error.name && (
                        <div>
                          <strong>Type:</strong> {error.name}
                        </div>
                      )}
                      {this.props.component && (
                        <div>
                          <strong>Component:</strong> {this.props.component}
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>

                {/* Detailed error information (development only) */}
                {showDetails && errorInfo && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                      Technical Details
                    </summary>
                    <div className="mt-2 space-y-3 text-xs">
                      <div>
                        <strong>Component Stack:</strong>
                        <pre className="mt-1 overflow-auto bg-gray-100 p-2 rounded text-gray-800 max-h-40">
                          {errorInfo.componentStack}
                        </pre>
                      </div>
                      {error.stack && (
                        <div>
                          <strong>Error Stack:</strong>
                          <pre className="mt-1 overflow-auto bg-gray-100 p-2 rounded text-gray-800 max-h-40">
                            {error.stack}
                          </pre>
                        </div>
                      )}
                      <div>
                        <strong>Environment:</strong> {process.env.NODE_ENV}
                      </div>
                      <div>
                        <strong>User Agent:</strong>{' '}
                        {typeof window !== 'undefined' ? window.navigator.userAgent : 'Unknown'}
                      </div>
                      <div>
                        <strong>URL:</strong>{' '}
                        {typeof window !== 'undefined' ? window.location.href : 'Unknown'}
                      </div>
                    </div>
                  </details>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }
}

// Functional wrapper for easier usage
export const withErrorBoundary = <P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>,
) => {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  )

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`

  return WrappedComponent
}

// Specialized error boundaries for different parts of the application
export const EditorErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary
    component="Editor"
    showDetails={process.env.NODE_ENV === 'development'}
    enableReload={false}
    customFallbackMessage="The editor encountered an error. You can try again or reload the page."
  >
    {children}
  </ErrorBoundary>
)

export const CanvasErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary
    component="Canvas"
    isolate={true}
    showDetails={process.env.NODE_ENV === 'development'}
    enableReload={false}
    customFallbackMessage="The canvas encountered an error. Try refreshing your components."
  >
    {children}
  </ErrorBoundary>
)

export const CodeEditorErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary
    component="CodeEditor"
    isolate={true}
    showDetails={process.env.NODE_ENV === 'development'}
    enableReload={false}
    customFallbackMessage="The code editor encountered an error. Check your syntax and try again."
  >
    {children}
  </ErrorBoundary>
)

export const SidebarErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary
    component="Sidebar"
    isolate={true}
    showDetails={process.env.NODE_ENV === 'development'}
    enableReload={false}
    customFallbackMessage="The sidebar encountered an error. You can still use the main editor."
  >
    {children}
  </ErrorBoundary>
)

export default ErrorBoundary