/**
 * Educational context-aware error fallback UI component providing user-friendly error display with
 * role-based recovery actions, comprehensive accessibility compliance (WCAG 2.1 AA), and offline-first
 * error management for the School Management System PWA. Implements FERPA-compliant error reporting,
 * educational workflow preservation, and inclusive design for diverse school environments.
 *
 * Features:
 * - Role-based error messaging and recovery actions for Principal/Teacher/Supply Officer/District Admin
 * - FERPA-compliant error sanitization and reporting
 * - Offline-first error handling with network-aware recovery options
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Educational design system integration with trust-building UI
 * - Comprehensive analytics tracking for error patterns and recovery success
 * - Context-aware error classification and intelligent recovery strategies
 * - PWA offline capability with background sync integration
 *
 * @fileoverview Error Fallback UI component for educational PWA error boundaries
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import { ErrorInfo } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal component imports following established patterns
import { Button } from '../Buttons/Button';
import { Alert } from '../Notifications/Alert';

// Core utility and service imports
import {
  handleError,
  classifyError,
  getRecoveryStrategy,
  generateErrorReport
} from '../../../utils/errorHandling';

// Authentication and authorization hooks
import { useAuth } from '../../../hooks/useAuth';

// Offline status management
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';

// Theme integration for educational design system
import { useTheme } from '../../../contexts/ThemeContext';

// Analytics service for error tracking
import { AnalyticsService } from '../../../services/analytics/analyticsService';

// Date formatting utility
import { formatDateTime } from '../../../utils/dateTime';

// Type definitions
import { UserRole, EducationalContext } from '../../../types';

// Global error configuration constants for educational environments
const EDUCATIONAL_ERROR_MESSAGES = {
  network: 'School network connection lost. Your work is saved and will sync when connection is restored.',
  sync: 'Data synchronization paused. School information is available offline.',
  auth: 'Please sign in again to access school resources.',
  data: 'Invalid information entered. Please check and try again.',
  system: 'School system temporarily unavailable. Please try again shortly.',
  pwa: 'App update required. Please refresh to continue using school features.'
} as const;

const ROLE_BASED_ERROR_RECOVERY = {
  [UserRole.DISTRICT_ADMIN]: ['retry', 'report', 'refresh', 'contact'] as const,
  [UserRole.PRINCIPAL]: ['retry', 'report', 'refresh'] as const,
  [UserRole.TEACHER]: ['retry', 'refresh'] as const,
  [UserRole.SUPPLY_OFFICER]: ['retry', 'refresh'] as const
} as const;

const ERROR_FALLBACK_CONFIG = {
  showTechnicalDetails: false,
  enableReporting: true,
  enableRetry: true,
  maxRetryAttempts: 3,
  autoHideAfterRecovery: true
} as const;

const ACCESSIBILITY_ERROR_CONFIG = {
  announceError: true,
  focusManagement: true,
  keyboardNavigation: true,
  screenReaderSupport: true
} as const;

const FERPA_ERROR_SANITIZATION = [
  'studentId',
  'guardianInfo',
  'medicalInfo',
  'personalData'
] as const;

/**
 * Props interface for ErrorFallback component with educational context and recovery options
 */
export interface ErrorFallbackProps {
  /** The error that triggered the error boundary */
  error: Error;
  /** React error info with component stack trace */
  errorInfo: ErrorInfo;
  /** Function to reset the error boundary and retry rendering */
  resetErrorBoundary: () => void;
  /** Educational context for role-based error handling */
  educationalContext: EducationalContext;
  /** Whether to show technical error details (admin only) */
  showTechnicalDetails?: boolean;
  /** Whether error reporting is enabled */
  enableReporting?: boolean;
  /** Current retry attempt count */
  retryAttempts?: number;
  /** Maximum allowed retry attempts */
  maxRetries?: number;
  /** Custom retry handler */
  onRetry?: () => void;
  /** Custom error report handler */
  onReport?: (error: Error, description: string) => void;
  /** Additional CSS classes */
  className?: string;
  /** Support email for contact */
  supportEmail?: string;
  /** Support phone for contact */
  supportPhone?: string;
}

/**
 * Educational error message structure with role-appropriate content and recovery guidance
 */
export interface EducationalErrorMessage {
  /** Error title for display */
  title: string;
  /** Detailed error description */
  description: string;
  /** Recovery suggestions array */
  suggestions: string[];
  /** Error severity level */
  severity: 'low' | 'medium' | 'high' | 'critical';
  /** Error category for classification */
  category: string;
  /** Whether error can be handled offline */
  isOfflineCapable: boolean;
}

/**
 * Recovery action definition with permissions and educational context
 */
export interface RecoveryAction {
  /** Unique action identifier */
  id: string;
  /** Display label for action */
  label: string;
  /** Action type */
  type: 'retry' | 'refresh' | 'report' | 'contact' | 'navigate';
  /** Whether this is the primary action */
  isPrimary: boolean;
  /** Required permission for action */
  requiresPermission: string | null;
  /** Whether action is available offline */
  isOfflineAvailable: boolean;
  /** Action handler function */
  handler: () => void | Promise<void>;
}

/**
 * Generate role-appropriate error message with educational context and FERPA compliance
 */
const getEducationalErrorMessage = (
  error: Error,
  errorInfo: ErrorInfo,
  userRole: UserRole,
  context: EducationalContext
): EducationalErrorMessage => {
  const classification = classifyError(error, { educationalContext: context });
  const strategy = getRecoveryStrategy(classification, userRole);

  // Determine message complexity based on user role
  const isTechnicalRole = userRole === UserRole.DISTRICT_ADMIN || userRole === UserRole.PRINCIPAL;
  
  // Generate FERPA-compliant description
  let description = EDUCATIONAL_ERROR_MESSAGES.system;
  let suggestions: string[] = [];
  
  switch (classification.type) {
    case 'NETWORK_ERROR':
      description = EDUCATIONAL_ERROR_MESSAGES.network;
      suggestions = [
        'Check your internet connection',
        'Try again in a moment',
        'Work continues offline - data will sync when connected'
      ];
      break;
    
    case 'SYNC_ERROR':
      description = EDUCATIONAL_ERROR_MESSAGES.sync;
      suggestions = [
        'Continue working offline',
        'Data will sync automatically when connection is restored',
        'Contact IT support if problem persists'
      ];
      break;
    
    case 'AUTH_ERROR':
      description = EDUCATIONAL_ERROR_MESSAGES.auth;
      suggestions = [
        'Sign in again with your school credentials',
        'Check with your administrator if you need access'
      ];
      break;
    
    case 'DATA_ERROR':
      description = EDUCATIONAL_ERROR_MESSAGES.data;
      suggestions = [
        'Review the information you entered',
        'Check for required fields',
        'Contact support if the error continues'
      ];
      break;
    
    case 'PWA_ERROR':
      description = EDUCATIONAL_ERROR_MESSAGES.pwa;
      suggestions = [
        'Refresh the page to get the latest version',
        'Clear browser cache if needed',
        'Contact IT support for assistance'
      ];
      break;
  }

  // Add role-specific suggestions
  if (isTechnicalRole && strategy.technicalGuidance) {
    suggestions.push(...strategy.technicalGuidance);
  }

  return {
    title: isTechnicalRole 
      ? `System Error: ${classification.category}` 
      : 'System Temporarily Unavailable',
    description,
    suggestions,
    severity: classification.severity,
    category: classification.category,
    isOfflineCapable: strategy.supportsOffline
  };
};

/**
 * Determine available recovery actions based on error type, user role, and system state
 */
const getAvailableRecoveryActions = (
  error: Error,
  userRole: UserRole,
  isOffline: boolean,
  context: EducationalContext,
  handlers: {
    onRetry: () => void;
    onReport: (description: string) => void;
    onRefresh: () => void;
    onContact: () => void;
  }
): RecoveryAction[] => {
  const availableActions = ROLE_BASED_ERROR_RECOVERY[userRole] || [];
  const actions: RecoveryAction[] = [];

  if (availableActions.includes('retry')) {
    actions.push({
      id: 'retry',
      label: isOffline ? 'Try Again Offline' : 'Try Again',
      type: 'retry',
      isPrimary: true,
      requiresPermission: null,
      isOfflineAvailable: true,
      handler: handlers.onRetry
    });
  }

  if (availableActions.includes('refresh')) {
    actions.push({
      id: 'refresh',
      label: 'Refresh Page',
      type: 'refresh',
      isPrimary: false,
      requiresPermission: null,
      isOfflineAvailable: !isOffline,
      handler: handlers.onRefresh
    });
  }

  if (availableActions.includes('report') && !isOffline) {
    actions.push({
      id: 'report',
      label: 'Report Issue',
      type: 'report',
      isPrimary: false,
      requiresPermission: null,
      isOfflineAvailable: false,
      handler: () => handlers.onReport('')
    });
  }

  if (availableActions.includes('contact')) {
    actions.push({
      id: 'contact',
      label: 'Contact Support',
      type: 'contact',
      isPrimary: false,
      requiresPermission: null,
      isOfflineAvailable: true,
      handler: handlers.onContact
    });
  }

  return actions.filter(action => !isOffline || action.isOfflineAvailable);
};

/**
 * Handle error retry with educational context preservation and analytics tracking
 */
const handleErrorRetry = async (
  resetErrorBoundary: () => void,
  educationalContext: EducationalContext
): Promise<void> => {
  try {
    // Track retry attempt in educational analytics
    await AnalyticsService.trackErrorFallback('retry_attempt', {
      schoolId: educationalContext.schoolId,
      userRole: educationalContext.userRole,
      timestamp: Date.now()
    });

    // Clear any cached error state
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter(name => name.includes('error'))
          .map(name => caches.delete(name))
      );
    }

    // Reset error boundary
    resetErrorBoundary();
  } catch (retryError) {
    console.error('Error during retry attempt:', retryError);
    await AnalyticsService.trackErrorFallback('retry_failed', {
      error: retryError,
      educationalContext
    });
  }
};

/**
 * Handle error reporting with FERPA-compliant data sanitization
 */
const handleErrorReport = async (
  error: Error,
  errorInfo: ErrorInfo,
  educationalContext: EducationalContext,
  userDescription: string = ''
): Promise<void> => {
  try {
    // Generate FERPA-compliant error report
    const sanitizedReport = await generateErrorReport(error, errorInfo, {
      educationalContext,
      userDescription,
      sanitizeFields: FERPA_ERROR_SANITIZATION
    });

    // Submit report through secure channel
    await AnalyticsService.trackErrorFallback('error_reported', {
      reportId: sanitizedReport.id,
      schoolId: educationalContext.schoolId,
      userRole: educationalContext.userRole,
      severity: sanitizedReport.severity
    });

  } catch (reportError) {
    console.error('Error during report submission:', reportError);
  }
};

/**
 * Announce error to screen readers with educational context and accessibility compliance
 */
const announceErrorToScreenReader = (
  errorMessage: string,
  errorSeverity: string,
  educationalContext: EducationalContext
): void => {
  if (!ACCESSIBILITY_ERROR_CONFIG.announceError) return;

  const announcement = `Error in school system: ${errorMessage}. Please use the available options to continue.`;
  
  // Create ARIA live region for screen reader announcement
  const liveRegion = document.createElement('div');
  liveRegion.setAttribute('aria-live', errorSeverity === 'critical' ? 'assertive' : 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');
  liveRegion.className = 'sr-only';
  liveRegion.textContent = announcement;
  
  document.body.appendChild(liveRegion);
  
  // Remove after announcement
  setTimeout(() => {
    document.body.removeChild(liveRegion);
  }, 1000);
};

/**
 * Educational context-aware Error Fallback component with comprehensive accessibility and recovery options
 */
export const ErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  errorInfo,
  resetErrorBoundary,
  educationalContext,
  showTechnicalDetails = ERROR_FALLBACK_CONFIG.showTechnicalDetails,
  enableReporting = ERROR_FALLBACK_CONFIG.enableReporting,
  retryAttempts = 0,
  maxRetries = ERROR_FALLBACK_CONFIG.maxRetryAttempts,
  onRetry,
  onReport,
  className,
  supportEmail = 'support@schoolmanagement.edu',
  supportPhone = '1-800-EDU-HELP'
}) => {
  // Hooks for educational context and system state
  const { user, userRole } = useAuth();
  const { isOffline, syncStatus, educationalContext: offlineContext } = useOfflineStatus();
  const { currentTheme, isHighContrast } = useTheme();

  // Component state
  const [isRetrying, setIsRetrying] = useState(false);
  const [isReporting, setIsReporting] = useState(false);
  const [reportDescription, setReportDescription] = useState('');
  const [showReportDialog, setShowReportDialog] = useState(false);

  // Generate educational error message
  const errorMessage = useMemo(() => 
    getEducationalErrorMessage(error, errorInfo, userRole, educationalContext),
    [error, errorInfo, userRole, educationalContext]
  );

  // Recovery action handlers
  const handleRetryAction = useCallback(async () => {
    if (isRetrying || retryAttempts >= maxRetries) return;
    
    setIsRetrying(true);
    try {
      if (onRetry) {
        onRetry();
      } else {
        await handleErrorRetry(resetErrorBoundary, educationalContext);
      }
    } finally {
      setIsRetrying(false);
    }
  }, [isRetrying, retryAttempts, maxRetries, onRetry, resetErrorBoundary, educationalContext]);

  const handleReportAction = useCallback(async (description: string) => {
    if (!enableReporting || isReporting) return;
    
    setIsReporting(true);
    try {
      if (onReport) {
        onReport(error, description);
      } else {
        await handleErrorReport(error, errorInfo, educationalContext, description);
      }
      setShowReportDialog(false);
      setReportDescription('');
    } finally {
      setIsReporting(false);
    }
  }, [enableReporting, isReporting, onReport, error, errorInfo, educationalContext]);

  const handleRefreshAction = useCallback(() => {
    window.location.reload();
  }, []);

  const handleContactAction = useCallback(() => {
    const subject = encodeURIComponent(`School System Error - ${educationalContext.schoolId}`);
    const body = encodeURIComponent(
      `Error occurred in school management system.\n\nSchool: ${educationalContext.schoolId}\nUser Role: ${educationalContext.userRole}\nTime: ${formatDateTime(new Date())}\n\nPlease describe what you were doing when this error occurred:`
    );
    window.open(`mailto:${supportEmail}?subject=${subject}&body=${body}`);
  }, [educationalContext, supportEmail]);

  // Get available recovery actions
  const recoveryActions = useMemo(() => 
    getAvailableRecoveryActions(error, userRole, isOffline, educationalContext, {
      onRetry: handleRetryAction,
      onReport: (description) => {
        setReportDescription(description);
        setShowReportDialog(true);
      },
      onRefresh: handleRefreshAction,
      onContact: handleContactAction
    }),
    [error, userRole, isOffline, educationalContext, handleRetryAction, handleRefreshAction, handleContactAction]
  );

  // Screen reader announcement on error
  useEffect(() => {
    announceErrorToScreenReader(errorMessage.description, errorMessage.severity, educationalContext);
  }, [errorMessage, educationalContext]);

  // Track error fallback display
  useEffect(() => {
    AnalyticsService.trackErrorFallback('error_displayed', {
      errorType: error.name,
      errorMessage: errorMessage.category,
      schoolId: educationalContext.schoolId,
      userRole: educationalContext.userRole,
      isOffline,
      syncStatus: syncStatus?.status
    });
  }, [error, errorMessage, educationalContext, isOffline, syncStatus]);

  // Component classes with educational theming
  const containerClasses = clsx(
    'error-fallback',
    'flex flex-col items-center justify-center',
    'min-h-screen p-6 bg-gradient-to-br',
    isHighContrast 
      ? 'from-white to-gray-50 text-black' 
      : 'from-blue-50 to-indigo-100 text-gray-900',
    'font-sans',
    className
  );

  const cardClasses = clsx(
    'max-w-2xl w-full bg-white rounded-lg shadow-xl',
    'border-l-4',
    errorMessage.severity === 'critical' ? 'border-red-500' : 'border-amber-500',
    'p-8 space-y-6'
  );

  return (
    <div className={containerClasses} role="alert" aria-labelledby="error-title">
      <div className={cardClasses}>
        {/* Error Icon and Title */}
        <div className="flex items-center space-x-4">
          <div className={clsx(
            'flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center',
            errorMessage.severity === 'critical' 
              ? 'bg-red-100 text-red-600' 
              : 'bg-amber-100 text-amber-600'
          )}>
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              {errorMessage.severity === 'critical' ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              )}
            </svg>
          </div>
          <div>
            <h1 id="error-title" className="text-xl font-semibold text-gray-900">
              {errorMessage.title}
            </h1>
            {isOffline && (
              <p className="text-sm text-blue-600 font-medium">
                Offline Mode Active
              </p>
            )}
          </div>
        </div>

        {/* Error Alert */}
        <Alert
          variant="error"
          title={errorMessage.title}
          message={errorMessage.description}
          showIcon={true}
          dismissible={false}
        />

        {/* Recovery Suggestions */}
        {errorMessage.suggestions.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-medium text-gray-900">
              What you can do:
            </h2>
            <ul className="space-y-2">
              {errorMessage.suggestions.map((suggestion, index) => (
                <li key={index} className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center mt-0.5">
                    <span className="text-xs font-medium text-blue-600">
                      {index + 1}
                    </span>
                  </div>
                  <span className="text-gray-700">{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recovery Actions */}
        <div className="flex flex-wrap gap-3">
          {recoveryActions.map((action) => (
            <Button
              key={action.id}
              variant={action.isPrimary ? 'primary' : 'secondary'}
              size="md"
              onClick={action.handler}
              isLoading={
                (action.type === 'retry' && isRetrying) ||
                (action.type === 'report' && isReporting)
              }
              disabled={
                (action.type === 'retry' && retryAttempts >= maxRetries) ||
                (!action.isOfflineAvailable && isOffline)
              }
            >
              {action.label}
            </Button>
          ))}
        </div>

        {/* Retry Counter */}
        {retryAttempts > 0 && (
          <div className="text-sm text-gray-600">
            Retry attempts: {retryAttempts} of {maxRetries}
          </div>
        )}

        {/* Technical Details (Admin Only) */}
        {showTechnicalDetails && userRole === UserRole.DISTRICT_ADMIN && (
          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
              Technical Details
            </summary>
            <div className="mt-3 p-4 bg-gray-50 rounded-md">
              <pre className="text-xs text-gray-600 whitespace-pre-wrap">
                {error.stack}
              </pre>
              {errorInfo.componentStack && (
                <pre className="mt-2 text-xs text-gray-600 whitespace-pre-wrap">
                  Component Stack: {errorInfo.componentStack}
                </pre>
              )}
            </div>
          </details>
        )}

        {/* Error Report Dialog */}
        {showReportDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
              <h3 className="text-lg font-medium">Report Error</h3>
              <p className="text-gray-600">
                Help us improve by describing what happened when the error occurred.
              </p>
              <textarea
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md resize-none h-24"
                placeholder="Optional: Describe what you were doing..."
                aria-label="Error description"
              />
              <div className="flex justify-end space-x-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowReportDialog(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleReportAction(reportDescription)}
                  isLoading={isReporting}
                >
                  Send Report
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Educational Footer */}
        <div className="pt-6 border-t border-gray-200 text-center">
          <p className="text-sm text-gray-600">
            School: {educationalContext.schoolId} • 
            Academic Year: {educationalContext.academicYear}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            For immediate assistance, call {supportPhone}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ErrorFallback;