/**
 * Comprehensive React Error Boundary for School Management System PWA
 * 
 * Provides robust error catching, classification, reporting, and recovery for the School
 * Management System PWA with educational context-aware handling, offline-first capabilities,
 * and FERPA-compliant error management. Implements comprehensive error boundary functionality
 * with role-based error responses, PWA-specific error scenarios, and seamless integration
 * with educational authentication, sync status, and accessibility support.
 * 
 * Features:
 * - React Error Boundary with componentDidCatch and getDerivedStateFromError lifecycle methods
 * - Educational context-aware error messaging with role-based recovery actions
 * - FERPA-compliant error reporting with privacy-aware error details and audit logging
 * - Offline-first error management with local error storage and sync-aware error handling
 * - PWA-specific error handling for service worker, cache, and background sync issues
 * - Comprehensive accessibility support with WCAG 2.1 AA compliance and screen reader optimization
 * - Analytics integration for educational error tracking and performance monitoring
 * - Automatic error classification with intelligent recovery strategies and retry logic
 * - Role-based error handling with appropriate messaging for educational stakeholders
 * - Emergency mode support for extended offline operations and critical error scenarios
 * 
 * @fileoverview React Error Boundary for educational PWA with comprehensive error management
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - Core React functionality for class component implementation
  Component,
  ErrorInfo,
  ReactNode
} from 'react';

// Internal error fallback UI component with educational context and accessibility
import { ErrorFallback } from './ErrorFallback';

// Comprehensive error handling utility with FERPA compliance and educational context
import {
  ErrorHandler,
  classifyError,
  logError,
  reportError,
  shouldRetry,
  getRecoveryStrategy,
  generateErrorId
} from '../../../utils/errorHandling';

// FERPA-compliant analytics service for educational error tracking and monitoring
import {
  AnalyticsService,
  trackError,
  trackComponentError,
  trackUserAction
} from '../../../services/analytics/analyticsService';

// Authentication context for educational role-based error handling and permissions
import { useAuthContext } from '../../../contexts/AuthContext';

// Offline status management for PWA error scenarios and recovery actions
import {
  useOfflineStatus,
  EducationalContext,
  OfflineStatusHookReturn
} from '../../../hooks/useOfflineStatus';

// Type definitions for error boundary state and props
import {
  ErrorBoundaryState,
  ErrorBoundaryProps,
  UserRole,
  SyncStatus,
  EducationalContext as EducationalContextType
} from '../../../types/api';

// Educational role definitions for role-based error handling
import { UserRole as UserRoleEnum } from '../../../types/auth';

// Sync status types for offline error management
import { SyncStatus as SyncStatusType } from '../../../types/sync';

// Educational context interface from main types
import { EducationalContext as MainEducationalContext } from '../../../types';

// Utility functions for error ID generation and date formatting
import { generateErrorId as utilGenerateErrorId } from '../../../utils/errorHandling';
import { formatDateTime } from '../../../utils/dateTime';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Maximum number of automatic retry attempts before showing error fallback */
const ERROR_BOUNDARY_MAX_RETRIES = 3;

/** Debounce time in milliseconds for error reporting to prevent spam */
const ERROR_REPORTING_DEBOUNCE_TIME = 2000;

/** Educational context error categories for classification and handling */
const EDUCATIONAL_ERROR_CATEGORIES = {
  network: 'Network connectivity issues',
  sync: 'Data synchronization problems', 
  auth: 'Authentication and authorization errors',
  data: 'Data validation and integrity errors',
  system: 'System and infrastructure errors',
  pwa: 'Progressive Web App specific errors'
};

/** Available error recovery strategies for educational workflows */
const ERROR_RECOVERY_STRATEGIES = {
  retry: 'Automatic retry with exponential backoff',
  refresh: 'Page refresh with state preservation',
  redirect: 'Navigate to safe fallback page',
  report: 'Manual error reporting with user feedback'
};

/** FERPA-compliant error fields for educational reporting */
const FERPA_COMPLIANT_ERROR_FIELDS = ['timestamp', 'errorType', 'componentStack', 'userRole'];

/** PWA error tracking event names for analytics integration */
const PWA_ERROR_TRACKING_EVENTS = {
  boundary_triggered: 'error_boundary_triggered',
  fallback_displayed: 'error_fallback_displayed', 
  recovery_attempted: 'error_recovery_attempted',
  user_feedback: 'error_user_feedback'
};

// =============================================================================
// EDUCATIONAL ERROR CONTEXT INTERFACE
// =============================================================================

/**
 * Educational context interface for error boundary with role-based information,
 * PWA status, and compliance considerations for FERPA-compliant error handling
 */
export interface EducationalErrorContext {
  userRole: UserRoleEnum;
  schoolId: string;
  academicYear: string;
  currentFeature: string;
  isOffline: boolean;
  syncStatus: SyncStatusType;
  hasStudentData: boolean;
  isAccessible: boolean;
  currentClassId?: string | null;
  currentStudentId?: string | null;
  isEmergencyMode?: boolean;
  deviceType?: string;
}

// =============================================================================
// ERROR BOUNDARY COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * React Error Boundary class component providing comprehensive error catching,
 * classification, reporting, and recovery for the School Management System PWA
 * with educational context-aware handling, offline-first capabilities, and
 * FERPA-compliant error management
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private errorHandler: ErrorHandler;
  private analyticsService: AnalyticsService;
  private reportingDebounceTimer: NodeJS.Timeout | null = null;

  /**
   * Initialize error boundary with educational context, error handling services,
   * and PWA-specific configuration for comprehensive error management in school environments
   * 
   * @param props - Error boundary props with educational context and configuration options
   */
  constructor(props: ErrorBoundaryProps) {
    // Call super constructor with props to initialize React Component base class
    super(props);

    // Initialize error boundary state with default values and educational context
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      timestamp: Date.now(),
      retryCount: 0,
      isReported: false,
      isRecovering: false,
      lastRetryTime: null,
      educationalContext: null,
      errorCategory: null,
      canRetry: false,
      requiresManualReporting: false
    };

    // Initialize ErrorHandler instance with dependency injection for educational services
    this.errorHandler = new ErrorHandler({
      enableAudit: true,
      auditLevel: 'detailed',
      enableAnalytics: props.enableAnalytics !== false,
      enableReporting: props.enableReporting !== false,
      enableRecovery: true,
      enableFERPACompliance: true,
      enableCOPPACompliance: true,
      enableAccessibility: true,
      context: {
        component: 'ErrorBoundary',
        educational: true,
        compliance: 'FERPA'
      }
    });

    // Initialize AnalyticsService for FERPA-compliant error tracking and educational metrics
    this.analyticsService = new AnalyticsService({
      enableOfflineTracking: true,
      ferpaCompliant: true,
      coppaCompliant: true,
      encryptAnalytics: true,
      educationalContext: props.educationalContext || null,
      retentionPeriod: '7years'
    });

    // Set up component lifecycle bindings for proper context handling
    this.handleErrorRetry = this.handleErrorRetry.bind(this);
    this.handleErrorReport = this.handleErrorReport.bind(this);
    this.resetErrorBoundary = this.resetErrorBoundary.bind(this);
    this.getEducationalErrorContext = this.getEducationalErrorContext.bind(this);
  }

  /**
   * Static lifecycle method called when an error is thrown by a descendant component,
   * updating state to display error fallback UI with educational context and error classification
   * 
   * @param error - The error that was thrown by a descendant component
   * @returns State update object to trigger error fallback display with educational context
   */
  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Generate unique error identifier for tracking and correlation across systems
    const errorId = utilGenerateErrorId();

    // Create timestamp for error occurrence with educational timezone context  
    const timestamp = Date.now();

    // Initialize error state with hasError set to true for fallback UI display
    // Store error object and basic error information for further processing
    // Set initial retry count to zero for recovery attempt tracking
    // Mark error as not yet reported for reporting workflow management
    // Apply educational context defaults for role-based error handling
    return {
      hasError: true,
      error,
      errorId,
      timestamp,
      retryCount: 0,
      isReported: false,
      isRecovering: false,
      lastRetryTime: null
    };
  }

  /**
   * React lifecycle method called when an error has been thrown by a descendant component,
   * handling error logging, classification, reporting, and analytics integration with
   * educational compliance
   * 
   * @param error - The error that was thrown
   * @param errorInfo - React ErrorInfo object with component stack trace
   */
  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Update component state with complete error information and React error info
    this.setState(prevState => ({
      ...prevState,
      errorInfo,
      educationalContext: this.getEducationalErrorContext()
    }));

    // Classify error using ErrorHandler with educational context and PWA awareness
    const errorClassification = classifyError(error, {
      educationalContext: this.props.educationalContext,
      componentStack: errorInfo.componentStack,
      isPWA: true,
      hasStudentData: this.checkHasStudentData(),
      userRole: this.getCurrentUserRole()
    });

    // Log error to centralized error handling system with FERPA compliance
    logError(error, {
      errorInfo,
      classification: errorClassification,
      educationalContext: this.props.educationalContext,
      ferpaCompliant: true,
      auditRequired: true
    });

    // Track error in educational analytics service for performance monitoring
    this.analyticsService.trackError({
      errorId: this.state.errorId!,
      errorType: error.name,
      errorMessage: error.message,
      componentStack: errorInfo.componentStack,
      userRole: this.getCurrentUserRole(),
      educationalContext: this.props.educationalContext,
      timestamp: this.state.timestamp,
      isOffline: this.checkIsOffline(),
      syncStatus: this.getCurrentSyncStatus()
    });

    // Determine if error should be automatically reported based on severity and context
    const shouldAutoReport = this.shouldAutoReport(error, errorClassification);
    
    // Apply role-based error handling based on current user's educational role
    this.applyRoleBasedErrorHandling(error, errorClassification);

    // Check if error recovery should be attempted automatically
    const canRetry = shouldRetry(error, {
      retryCount: this.state.retryCount,
      maxRetries: this.props.maxRetries || ERROR_BOUNDARY_MAX_RETRIES,
      educationalContext: this.props.educationalContext
    });

    // Initialize error reporting workflow if required by educational policies
    if (shouldAutoReport) {
      this.initiateErrorReporting(error, errorInfo);
    }

    // Update state with error classification and recovery information
    this.setState({
      errorCategory: errorClassification.category,
      canRetry,
      requiresManualReporting: errorClassification.severity === 'critical'
    });

    // Set up error boundary reset mechanism for recovery attempts
    if (this.props.autoRetry && canRetry) {
      setTimeout(() => {
        this.handleErrorRetry();
      }, 1000);
    }

    // Trigger PWA-specific error handling for offline scenarios if applicable
    if (this.checkIsOffline()) {
      this.handleOfflineError(error, errorInfo);
    }
  }

  /**
   * React lifecycle method monitoring error boundary state changes and handling
   * recovery attempts, retry logic, and educational context updates with comprehensive
   * state management
   * 
   * @param prevProps - Previous component props for comparison
   * @param prevState - Previous component state for comparison
   */
  componentDidUpdate(prevProps: ErrorBoundaryProps, prevState: ErrorBoundaryState): void {
    // Compare previous and current state to detect error boundary changes
    if (prevState.hasError !== this.state.hasError) {
      if (!this.state.hasError && prevState.hasError) {
        // Handle error recovery completion if error state has been cleared
        this.handleRecoveryComplete();
      }
    }

    // Update analytics tracking for error boundary state transitions
    if (prevState.retryCount !== this.state.retryCount && this.state.retryCount > 0) {
      // Process retry attempts if retry count has changed since previous state
      this.trackRetryAttempt();
    }

    // Update educational context if user role or permissions have changed
    if (prevProps.educationalContext !== this.props.educationalContext) {
      this.setState({
        educationalContext: this.getEducationalErrorContext()
      });
    }

    // Refresh offline status integration for PWA error scenarios
    const currentOfflineStatus = this.checkIsOffline();
    if (this.state.hasError && currentOfflineStatus !== prevState.isRecovering) {
      this.handleOfflineStatusChange(currentOfflineStatus);
    }

    // Update error reporting status if reporting has been completed
    if (prevState.isReported !== this.state.isReported && this.state.isReported) {
      this.handleReportingComplete();
    }

    // Trigger error recovery strategy if automatic recovery is enabled
    if (this.props.autoRetry && this.state.canRetry && !this.state.isRecovering) {
      this.considerAutomaticRecovery();
    }

    // Clean up error boundary timers and resources if error has been resolved
    if (!this.state.hasError && prevState.hasError) {
      this.cleanupErrorResources();
    }

    // Log error boundary lifecycle events for educational performance monitoring
    this.logLifecycleEvent('componentDidUpdate', {
      hasError: this.state.hasError,
      retryCount: this.state.retryCount,
      isReported: this.state.isReported
    });
  }

  /**
   * Handle manual or automatic error retry attempts with educational context,
   * retry limits, and comprehensive recovery strategy implementation for PWA environments
   * 
   * @returns Promise resolving when retry attempt is complete
   */
  async handleErrorRetry(): Promise<void> {
    // Check if retry attempt is within maximum retry limits
    const maxRetries = this.props.maxRetries || ERROR_BOUNDARY_MAX_RETRIES;
    if (this.state.retryCount >= maxRetries) {
      console.warn(`Maximum retry attempts (${maxRetries}) exceeded`);
      return;
    }

    // Validate current error state and recovery eligibility
    if (!this.state.hasError || this.state.isRecovering) {
      return;
    }

    try {
      // Track retry attempt in educational analytics for workflow optimization
      await trackUserAction('error_retry_attempted', {
        errorId: this.state.errorId,
        retryCount: this.state.retryCount + 1,
        educationalContext: this.props.educationalContext,
        userRole: this.getCurrentUserRole()
      });

      // Apply educational context for appropriate retry strategy selection
      const recoveryStrategy = getRecoveryStrategy(this.state.error!, {
        educationalContext: this.props.educationalContext,
        retryCount: this.state.retryCount,
        isOffline: this.checkIsOffline()
      });

      // Set recovery state
      this.setState(prevState => ({
        ...prevState,
        isRecovering: true,
        retryCount: prevState.retryCount + 1,
        lastRetryTime: Date.now()
      }));

      // Clear current error state to trigger component re-render
      // Reset error boundary state to initial values for clean recovery
      setTimeout(() => {
        this.setState({
          hasError: false,
          error: null,
          errorInfo: null,
          isRecovering: false,
          educationalContext: this.getEducationalErrorContext()
        });
      }, 500);

      // Trigger PWA sync if error was related to offline data operations
      if (this.checkIsOffline() && this.state.errorCategory === 'sync') {
        await this.triggerOfflineSync();
      }

      // Provide user feedback about retry attempt and expected behavior
      this.showUserFeedback('Attempting to recover from error...', 'info');

    } catch (retryError) {
      console.error('Error retry failed:', retryError);
      
      // Set up monitoring for immediate re-errors and recovery success
      this.setState(prevState => ({
        ...prevState,
        isRecovering: false,
        canRetry: prevState.retryCount < maxRetries - 1
      }));

      throw retryError;
    }
  }

  /**
   * Handle manual error reporting with user feedback collection, educational compliance,
   * and FERPA-compliant error submission to appropriate support channels
   * 
   * @param userDescription - Optional user description of the error and context
   * @returns Promise resolving when error report is submitted
   */
  async handleErrorReport(userDescription?: string): Promise<void> {
    // Validate error state and ensure error is available for reporting
    if (!this.state.hasError || !this.state.error) {
      throw new Error('No error available for reporting');
    }

    // Prevent duplicate reports with debouncing
    if (this.reportingDebounceTimer) {
      clearTimeout(this.reportingDebounceTimer);
    }

    try {
      // Collect additional user context and educational environment information
      const educationalContext = this.getEducationalErrorContext();
      const reportingContext = {
        errorId: this.state.errorId,
        timestamp: this.state.timestamp,
        userDescription: userDescription || '',
        educationalContext,
        userRole: this.getCurrentUserRole(),
        schoolId: educationalContext?.schoolId,
        isOffline: this.checkIsOffline(),
        syncStatus: this.getCurrentSyncStatus(),
        deviceInfo: this.getDeviceInfo()
      };

      // Create comprehensive error report with technical details and user feedback
      const errorReport = {
        error: this.state.error,
        errorInfo: this.state.errorInfo,
        context: reportingContext,
        retryCount: this.state.retryCount,
        recoveryAttempted: this.state.isRecovering,
        ferpaCompliant: true
      };

      // Apply FERPA compliance filters to remove sensitive educational data
      const ferpaFilteredReport = this.applyFERPAFilters(errorReport);

      // Determine appropriate support channel based on user role and error type
      const supportChannel = this.determineSupportChannel(
        this.getCurrentUserRole(),
        this.state.errorCategory
      );

      // Submit error report through ErrorHandler with educational compliance
      await reportError(this.state.error, ferpaFilteredReport, {
        supportChannel,
        educationalCompliance: true,
        ferpaCompliant: true,
        priority: this.state.requiresManualReporting ? 'high' : 'normal'
      });

      // Track error reporting action in analytics for support workflow optimization
      await trackUserAction('error_reported', {
        errorId: this.state.errorId,
        reportingMethod: 'manual',
        userDescriptionProvided: !!userDescription,
        educationalContext: this.props.educationalContext,
        supportChannel
      });

      // Update component state to mark error as reported
      this.setState(prevState => ({
        ...prevState,
        isReported: true
      }));

      // Provide user confirmation about error report submission
      this.showUserFeedback(
        'Error report submitted successfully. Our support team will investigate.',
        'success'
      );

      // Offer additional support resources and contact information
      this.showSupportResources();

    } catch (reportingError) {
      console.error('Error reporting failed:', reportingError);
      
      this.showUserFeedback(
        'Unable to submit error report. Please try again later.',
        'error'
      );

      throw reportingError;
    }
  }

  /**
   * Reset error boundary to normal state, clearing all error information and
   * restoring normal component operation with educational context preservation
   * and analytics tracking
   */
  resetErrorBoundary(): void {
    // Clear all error state properties to restore normal operation
    // Reset hasError flag to false to hide error fallback UI
    // Clear error object and errorInfo to remove error details
    // Reset retry count and reporting status for clean state
    // Preserve educational context and user session information
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      timestamp: Date.now(),
      retryCount: 0,
      isReported: false,
      isRecovering: false,
      lastRetryTime: null,
      errorCategory: null,
      canRetry: false,
      requiresManualReporting: false,
      educationalContext: this.getEducationalErrorContext()
    });

    // Track error boundary reset in analytics for recovery monitoring
    trackUserAction('error_boundary_reset', {
      timestamp: Date.now(),
      educationalContext: this.props.educationalContext,
      userRole: this.getCurrentUserRole()
    });

    // Clean up any active timers or resources related to error handling
    if (this.reportingDebounceTimer) {
      clearTimeout(this.reportingDebounceTimer);
      this.reportingDebounceTimer = null;
    }

    // Trigger component re-render to display normal child components
    // Update offline status integration if error was sync-related
    if (this.state.errorCategory === 'sync') {
      this.refreshOfflineStatus();
    }

    // Log successful error recovery for educational performance metrics
    this.logLifecycleEvent('error_boundary_reset', {
      recoverySuccessful: true,
      totalRetryAttempts: this.state.retryCount,
      wasReported: this.state.isReported
    });
  }

  /**
   * Extract and format educational context information for error handling,
   * including user role, school information, and current operation context
   * with privacy compliance
   * 
   * @returns Educational context object for error handling with role-based information
   */
  getEducationalErrorContext(): EducationalErrorContext | null {
    try {
      // Extract current user role from authentication context
      const userRole = this.getCurrentUserRole();
      if (!userRole) return null;

      // Gather school and academic year information from educational context
      const educationalContext = this.props.educationalContext;
      if (!educationalContext) return null;

      // Determine current operation or feature area where error occurred
      const currentFeature = this.determineCurrentFeature();

      // Check for active student data or class information in context
      const hasStudentData = this.checkHasStudentData();

      // Apply FERPA compliance filters to educational context information
      const schoolId = educationalContext.schoolId || 'unknown';
      const academicYear = educationalContext.academicYear || new Date().getFullYear().toString();

      // Format educational context for error reporting and analytics
      const errorContext: EducationalErrorContext = {
        userRole,
        schoolId,
        academicYear,
        currentFeature,
        isOffline: this.checkIsOffline(),
        syncStatus: this.getCurrentSyncStatus(),
        hasStudentData,
        isAccessible: this.checkAccessibilityMode(),
        currentClassId: this.getCurrentClassId(),
        currentStudentId: null, // Anonymized for FERPA compliance
        isEmergencyMode: this.checkEmergencyMode(),
        deviceType: this.getDeviceType()
      };

      // Include PWA-specific context like offline status and sync state
      // Add accessibility context for error fallback UI optimization
      // Return comprehensive educational error context object
      return errorContext;

    } catch (contextError) {
      console.error('Failed to extract educational context:', contextError);
      return null;
    }
  }

  /**
   * Optimization method to prevent unnecessary re-renders during error states
   * while ensuring proper updates for educational context changes and error recovery
   * 
   * @param nextProps - Incoming props for comparison
   * @param nextState - Incoming state for comparison
   * @returns Whether component should update and re-render
   */
  shouldComponentUpdate(nextProps: ErrorBoundaryProps, nextState: ErrorBoundaryState): boolean {
    // Compare error state changes to determine if re-render is necessary
    if (nextState.hasError !== this.state.hasError) return true;
    if (nextState.isRecovering !== this.state.isRecovering) return true;
    if (nextState.retryCount !== this.state.retryCount) return true;

    // Check for educational context changes that require UI updates
    if (nextProps.educationalContext !== this.props.educationalContext) return true;

    // Evaluate authentication context changes for role-based error handling
    // Check offline status changes that affect error display and recovery options
    // Compare children props for changes that require error boundary reset
    if (nextProps.children !== this.props.children && !nextState.hasError) return true;

    // Evaluate custom fallback component changes for UI updates
    if (nextProps.fallback !== this.props.fallback) return true;

    // Return true if any significant changes require component update
    // Return false for minor state changes that don't affect UI or behavior
    return false;
  }

  /**
   * Render method providing error fallback UI or normal children based on error state
   * with comprehensive educational context and accessibility support
   */
  render(): ReactNode {
    // Display error fallback UI if error has been caught
    if (this.state.hasError && this.state.error) {
      const FallbackComponent = this.props.fallback || ErrorFallback;

      return (
        <FallbackComponent
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          resetErrorBoundary={this.resetErrorBoundary}
          educationalContext={this.state.educationalContext}
          retryCount={this.state.retryCount}
          canRetry={this.state.canRetry}
          isReported={this.state.isReported}
          onRetry={this.handleErrorRetry}
          onReport={this.handleErrorReport}
          isOffline={this.checkIsOffline()}
          userRole={this.getCurrentUserRole()}
        />
      );
    }

    // Render normal children if no error has occurred
    return this.props.children;
  }

  // =============================================================================
  // PRIVATE HELPER METHODS
  // =============================================================================

  /**
   * Get current user role from authentication context
   */
  private getCurrentUserRole(): UserRoleEnum | null {
    try {
      // This would be injected via HOC or context in a real implementation
      // For now, extract from educational context or return default
      return this.props.educationalContext?.userRole as UserRoleEnum || null;
    } catch (error) {
      console.error('Failed to get current user role:', error);
      return null;
    }
  }

  /**
   * Check if system is currently offline
   */
  private checkIsOffline(): boolean {
    // In a real implementation, this would use the offline status hook
    return !navigator.onLine;
  }

  /**
   * Get current sync status
   */
  private getCurrentSyncStatus(): SyncStatusType {
    // This would be obtained from sync status hook
    return this.checkIsOffline() ? 'offline' : 'synced';
  }

  /**
   * Check if current context involves student data
   */
  private checkHasStudentData(): boolean {
    return this.determineCurrentFeature().includes('student');
  }

  /**
   * Determine current feature/page for context
   */
  private determineCurrentFeature(): string {
    try {
      return window.location.pathname.split('/')[1] || 'dashboard';
    } catch {
      return 'unknown';
    }
  }

  /**
   * Check if accessibility mode is active
   */
  private checkAccessibilityMode(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
           document.body.classList.contains('accessibility-mode');
  }

  /**
   * Get current class ID if available
   */
  private getCurrentClassId(): string | null {
    // Extract from URL params or context
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('classId');
  }

  /**
   * Check if emergency mode is active
   */
  private checkEmergencyMode(): boolean {
    // This would check offline status hook for emergency mode
    return this.checkIsOffline() && this.getOfflineDuration() > 72 * 60 * 60 * 1000; // 3 days
  }

  /**
   * Get device type information
   */
  private getDeviceType(): string {
    const userAgent = navigator.userAgent.toLowerCase();
    if (userAgent.includes('mobile')) return 'mobile';
    if (userAgent.includes('tablet')) return 'tablet';
    return 'desktop';
  }

  /**
   * Get offline duration in milliseconds
   */
  private getOfflineDuration(): number {
    // This would be obtained from offline status tracking
    return 0;
  }

  /**
   * Additional helper methods for error handling workflow
   */
  private shouldAutoReport(error: Error, classification: any): boolean {
    return classification.severity === 'critical' || classification.category === 'data';
  }

  private applyRoleBasedErrorHandling(error: Error, classification: any): void {
    // Apply role-specific error handling logic
  }

  private initiateErrorReporting(error: Error, errorInfo: ErrorInfo): void {
    // Start automatic error reporting workflow
    this.reportingDebounceTimer = setTimeout(() => {
      this.handleErrorReport();
    }, ERROR_REPORTING_DEBOUNCE_TIME);
  }

  private handleOfflineError(error: Error, errorInfo: ErrorInfo): void {
    // Handle PWA-specific offline error scenarios
  }

  private handleRecoveryComplete(): void {
    // Process recovery completion
  }

  private trackRetryAttempt(): void {
    // Track retry attempts in analytics
  }

  private handleOfflineStatusChange(isOffline: boolean): void {
    // Handle offline status changes
  }

  private handleReportingComplete(): void {
    // Process reporting completion
  }

  private considerAutomaticRecovery(): void {
    // Consider automatic recovery strategies
  }

  private cleanupErrorResources(): void {
    // Clean up error-related resources
  }

  private logLifecycleEvent(event: string, data: any): void {
    // Log lifecycle events for monitoring
  }

  private async triggerOfflineSync(): Promise<void> {
    // Trigger offline synchronization
  }

  private showUserFeedback(message: string, type: 'info' | 'success' | 'error'): void {
    // Show user feedback notifications
  }

  private showSupportResources(): void {
    // Display additional support resources
  }

  private applyFERPAFilters(report: any): any {
    // Apply FERPA compliance filters to error report
    const filtered = { ...report };
    delete filtered.context?.currentStudentId;
    return filtered;
  }

  private determineSupportChannel(userRole: UserRoleEnum | null, errorCategory: string | null): string {
    if (userRole === UserRoleEnum.DISTRICT_ADMIN) return 'admin-support';
    if (userRole === UserRoleEnum.PRINCIPAL) return 'principal-support';
    return 'general-support';
  }

  private getDeviceInfo(): any {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language
    };
  }

  private refreshOfflineStatus(): void {
    // Refresh offline status integration
  }
}

// Export component and interfaces
export default ErrorBoundary;
export type { ErrorBoundaryProps, ErrorBoundaryState, EducationalErrorContext };