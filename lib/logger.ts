/**
 * Professional logging system to replace console.log statements
 * Provides structured logging with different levels and environment-based filtering
 */

import type { LogLevel, LogEntry } from '@/types'

// Environment detection
const isDevelopment = process.env.NODE_ENV === 'development'
const isProduction = process.env.NODE_ENV === 'production'
const isTest = process.env.NODE_ENV === 'test'

// Log level priorities (higher number = higher priority)
const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

// Current log level based on environment
const CURRENT_LOG_LEVEL: LogLevel = isTest ? 'error' : isDevelopment ? 'debug' : 'info'

class Logger {
  private context: Record<string, unknown> = {}
  private component?: string

  constructor(component?: string, defaultContext: Record<string, unknown> = {}) {
    this.component = component
    this.context = defaultContext
  }

  /**
   * Create a child logger with additional context
   */
  child(additionalContext: Record<string, unknown>): Logger {
    const newLogger = new Logger(this.component, {
      ...this.context,
      ...additionalContext,
    })
    return newLogger
  }

  /**
   * Add context to this logger instance
   */
  setContext(context: Record<string, unknown>): void {
    this.context = { ...this.context, ...context }
  }

  /**
   * Create a structured log entry
   */
  private createLogEntry(
    level: LogLevel,
    message: string,
    error?: Error,
    additionalContext?: Record<string, unknown>,
  ): LogEntry {
    return {
      level,
      message,
      timestamp: Date.now(),
      context: {
        ...this.context,
        ...additionalContext,
      },
      error,
      component: this.component,
    }
  }

  /**
   * Check if a log level should be logged based on current configuration
   */
  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[CURRENT_LOG_LEVEL]
  }

  /**
   * Format log entry for console output
   */
  private formatForConsole(entry: LogEntry): string[] {
    const timestamp = new Date(entry.timestamp).toISOString()
    const component = entry.component ? `[${entry.component}]` : ''
    const prefix = `${timestamp} ${component} ${entry.level.toUpperCase()}:`

    const args: string[] = [prefix, entry.message]

    // Add context if present
    if (entry.context && Object.keys(entry.context).length > 0) {
      args.push('\nContext:', JSON.stringify(entry.context, null, 2))
    }

    // Add error if present
    if (entry.error) {
      args.push('\nError:', entry.error.message)
      if (entry.error.stack) {
        args.push('\nStack:', entry.error.stack)
      }
    }

    return args
  }

  /**
   * Log to console with appropriate method based on level
   */
  private log(entry: LogEntry): void {
    if (!this.shouldLog(entry.level)) {
      return
    }

    const args = this.formatForConsole(entry)

    switch (entry.level) {
      case 'debug':
        // eslint-disable-next-line no-console
        console.debug(...args)
        break
      case 'info':
        // eslint-disable-next-line no-console
        console.info(...args)
        break
      case 'warn':
        // eslint-disable-next-line no-console
        console.warn(...args)
        break
      case 'error':
        // eslint-disable-next-line no-console
        console.error(...args)
        break
    }

    // In production, you might want to send errors to a logging service
    if (isProduction && entry.level === 'error') {
      this.sendToLoggingService(entry).catch((err) => {
        // Fallback logging if logging service fails
        // eslint-disable-next-line no-console
        console.error('Failed to send log to logging service:', err)
      })
    }
  }

  /**
   * Send log entries to external logging service in production
   */
  private async sendToLoggingService(entry: LogEntry): Promise<void> {
    // Implementation would depend on your logging service (Sentry, LogRocket, etc.)
    // This is a placeholder for demonstration
    if (process.env.NEXT_PUBLIC_LOG_ENDPOINT) {
      try {
        await fetch(process.env.NEXT_PUBLIC_LOG_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(entry),
        })
      } catch (error) {
        // Silently fail to avoid infinite loops
        // eslint-disable-next-line no-console
        console.debug('Logging service unavailable')
      }
    }
  }

  /**
   * Debug level logging
   */
  debug(message: string, additionalContext?: Record<string, unknown>): void {
    const entry = this.createLogEntry('debug', message, undefined, additionalContext)
    this.log(entry)
  }

  /**
   * Info level logging
   */
  info(message: string, additionalContext?: Record<string, unknown>): void {
    const entry = this.createLogEntry('info', message, undefined, additionalContext)
    this.log(entry)
  }

  /**
   * Warning level logging
   */
  warn(message: string, additionalContext?: Record<string, unknown>): void {
    const entry = this.createLogEntry('warn', message, undefined, additionalContext)
    this.log(entry)
  }

  /**
   * Error level logging
   */
  error(message: string, error?: Error, additionalContext?: Record<string, unknown>): void {
    const entry = this.createLogEntry('error', message, error, additionalContext)
    this.log(entry)
  }

  /**
   * Performance logging
   */
  performance(
    operation: string,
    duration: number,
    additionalContext?: Record<string, unknown>,
  ): void {
    const entry = this.createLogEntry(
      'debug',
      `Performance: ${operation} took ${duration}ms`,
      undefined,
      { operation, duration, ...additionalContext },
    )
    this.log(entry)
  }

  /**
   * User action logging
   */
  userAction(action: string, additionalContext?: Record<string, unknown>): void {
    const entry = this.createLogEntry(
      'info',
      `User action: ${action}`,
      undefined,
      { action, ...additionalContext },
    )
    this.log(entry)
  }

  /**
   * API call logging
   */
  apiCall(
    method: string,
    url: string,
    status?: number,
    duration?: number,
    additionalContext?: Record<string, unknown>,
  ): void {
    const message = `API ${method} ${url}${status ? ` - ${status}` : ''}${
      duration ? ` (${duration}ms)` : ''
    }`
    const entry = this.createLogEntry(
      'info',
      message,
      undefined,
      { method, url, status, duration, ...additionalContext },
    )
    this.log(entry)
  }

  /**
   * Component lifecycle logging
   */
  componentLifecycle(
    lifecycle: 'mount' | 'unmount' | 'update' | 'error',
    componentName: string,
    additionalContext?: Record<string, unknown>,
  ): void {
    const entry = this.createLogEntry(
      'debug',
      `Component ${lifecycle}: ${componentName}`,
      undefined,
      { lifecycle, componentName, ...additionalContext },
    )
    this.log(entry)
  }
}

// Create a default logger instance
const defaultLogger = new Logger()

// Create component-specific loggers
export const createLogger = (component: string, defaultContext?: Record<string, unknown>) => {
  return new Logger(component, defaultContext)
}

// Export the default instance and its methods for convenience
export const logger = {
  debug: (message: string, context?: Record<string, unknown>) =>
    defaultLogger.debug(message, context),
  info: (message: string, context?: Record<string, unknown>) =>
    defaultLogger.info(message, context),
  warn: (message: string, context?: Record<string, unknown>) =>
    defaultLogger.warn(message, context),
  error: (message: string, error?: Error, context?: Record<string, unknown>) =>
    defaultLogger.error(message, error, context),
  performance: (operation: string, duration: number, context?: Record<string, unknown>) =>
    defaultLogger.performance(operation, duration, context),
  userAction: (action: string, context?: Record<string, unknown>) =>
    defaultLogger.userAction(action, context),
  apiCall: (
    method: string,
    url: string,
    status?: number,
    duration?: number,
    context?: Record<string, unknown>,
  ) => defaultLogger.apiCall(method, url, status, duration, context),
  componentLifecycle: (
    lifecycle: 'mount' | 'unmount' | 'update' | 'error',
    componentName: string,
    context?: Record<string, unknown>,
  ) => defaultLogger.componentLifecycle(lifecycle, componentName, context),
  child: (context: Record<string, unknown>) => defaultLogger.child(context),
  setContext: (context: Record<string, unknown>) => defaultLogger.setContext(context),
}

// Export the Logger class for advanced usage
export { Logger }

// Utility for timing operations
export const createTimer = (logger: Logger | typeof defaultLogger = defaultLogger) => {
  const start = Date.now()
  return {
    end: (operation: string, additionalContext?: Record<string, unknown>) => {
      const duration = Date.now() - start
      logger.performance(operation, duration, additionalContext)
      return duration
    },
  }
}

// React hook for performance timing
export const usePerformanceTimer = (operation: string) => {
  const logger = new Logger()
  const timer = createTimer(logger)

  return {
    end: (additionalContext?: Record<string, unknown>) => {
      return timer.end(operation, additionalContext)
    },
  }
}

// Export types for external use
export type { LogLevel, LogEntry } from '@/types'

// Log level configuration
export const configureLogLevel = (level: LogLevel) => {
  // This would require making CURRENT_LOG_LEVEL mutable
  // For now, this is a placeholder for future implementation
  ;(globalThis as any).__LOGGER_LEVEL = level
}

// Enable/disable specific log categories
export const configureLogCategories = (
  enabled: boolean,
  categories: ('performance' | 'userAction' | 'apiCall' | 'componentLifecycle')[],
) => {
  // This would require implementing category filtering
  // For now, this is a placeholder for future implementation
  ;(globalThis as any).__LOGGER_CATEGORIES = {
    enabled,
    categories,
  }
}