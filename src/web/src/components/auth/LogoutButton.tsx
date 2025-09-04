import React, { useCallback, useState, useEffect, useMemo } from 'react'; // ^18.2.0
import { useNavigate } from 'react-router-dom'; // ^6.8.0
import { useAuth } from '../../hooks/useAuth';
import { Button, ButtonProps } from '../common/Buttons/Button';
import { AUTH_ROUTES } from '../../constants/routes';
import { LogoutOptions, UserRole } from '../../types/auth';
import { handleError } from '../../utils/errorHandling';

// Global constants for logout button configuration
const LOGOUT_BUTTON_DEFAULT_TEXT = 'Sign Out'; // Default button text for educational logout
const LOGOUT_CONFIRMATION_TIMEOUT = 3000; // 3-second timeout for logout confirmation display
const LOGOUT_ERROR_RETRY_ATTEMPTS = 3; // Maximum retry attempts for failed logout operations
const LOGOUT_REDIRECT_DELAY = 1000; // 1-second delay before post-logout navigation

/**
 * Props interface for LogoutButton component with educational logout configuration and event handling
 */
export interface LogoutButtonProps extends Omit<ButtonProps, 'onClick'> {
  /** Logout confirmation display flag */
  showConfirmation?: boolean;
  /** Clear all device sessions during logout */
  clearAllDevices?: boolean;
  /** Custom redirect URL after logout */
  redirectUrl?: string | null;
  /** Callback function executed on successful logout */
  onLogoutComplete?: () => void;
  /** Callback function executed on logout error */
  onLogoutError?: (error: string) => void;
}

/**
 * Internal component state interface for logout button error handling and UI state management
 */
interface LogoutButtonState {
  /** Loading state during logout operation */
  isLoggingOut: boolean;
  /** Current error message if any */
  error: string | null;
  /** Current retry attempt count */
  retryCount: number;
  /** Confirmation message display state */
  showConfirmation: boolean;
}

/**
 * Educational context interface for logout operations with FERPA compliance and audit trail requirements
 */
interface EducationalLogoutContext {
  /** Current user's educational role */
  userRole: UserRole | null;
  /** Associated school identifier */
  schoolId: string | null;
  /** Current session duration in milliseconds */
  sessionDuration: number;
  /** Last activity timestamp */
  lastActivity: Date | null;
  /** FERPA compliance requirement flag */
  complianceRequired: boolean;
}

/**
 * Secure logout button component for the School Management System PWA implementing comprehensive 
 * session termination, audit logging, and educational compliance. Provides role-aware logout 
 * functionality with FERPA-compliant session cleanup, multi-device logout options, offline-capable 
 * design, and seamless integration with educational workflows.
 */
export const LogoutButton: React.FC<LogoutButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  showConfirmation: propShowConfirmation = false,
  clearAllDevices = false,
  redirectUrl = null,
  onLogoutComplete,
  onLogoutError,
  disabled = false,
  ...buttonProps
}) => {
  // Navigation hook for post-logout redirection
  const navigate = useNavigate();
  
  // Authentication hooks for logout functionality and state management
  const { logout, isLoading: authLoading, user, isAuthenticated } = useAuth();

  // Internal component state for logout process management
  const [state, setState] = useState<LogoutButtonState>({
    isLoggingOut: false,
    error: null,
    retryCount: 0,
    showConfirmation: false
  });

  // Educational context derived from current user and session
  const educationalContext = useMemo<EducationalLogoutContext>(() => {
    return {
      userRole: user?.role || null,
      schoolId: user?.schoolId || null,
      sessionDuration: user?.sessionStartTime ? Date.now() - user.sessionStartTime : 0,
      lastActivity: user?.lastActivity ? new Date(user.lastActivity) : null,
      complianceRequired: Boolean(user?.role && [
        UserRole.DISTRICT_ADMIN,
        UserRole.PRINCIPAL,
        UserRole.TEACHER
      ].includes(user.role))
    };
  }, [user]);

  // Clear confirmation state after timeout
  useEffect(() => {
    if (state.showConfirmation) {
      const timer = setTimeout(() => {
        setState(prev => ({ ...prev, showConfirmation: false }));
      }, LOGOUT_CONFIRMATION_TIMEOUT);

      return () => clearTimeout(timer);
    }
  }, [state.showConfirmation]);

  /**
   * Determine appropriate button text based on user role, logout state, and educational context 
   * for clear user communication and accessibility
   */
  const getLogoutButtonText = useCallback((
    userRole: UserRole | null,
    isLoading: boolean,
    error: string | null
  ): string => {
    // Check loading state and return loading-specific text with accessibility context
    if (isLoading || state.isLoggingOut) {
      return 'Signing Out...';
    }

    // Check error state and return retry-focused text for user guidance
    if (error && state.retryCount > 0) {
      return `Retry Sign Out (${state.retryCount}/${LOGOUT_ERROR_RETRY_ATTEMPTS})`;
    }

    // Apply role-based text customization for educational context
    switch (userRole) {
      case UserRole.DISTRICT_ADMIN:
        return 'End Admin Session';
      case UserRole.PRINCIPAL:
        return 'Sign Out (Principal)';
      case UserRole.TEACHER:
        return 'End Class Session';
      case UserRole.SUPPLY_OFFICER:
        return 'Sign Out (Supply)';
      default:
        // Return default logout text with educational terminology
        return LOGOUT_BUTTON_DEFAULT_TEXT;
    }
  }, [state.isLoggingOut, state.retryCount]);

  /**
   * Generate comprehensive ARIA label for logout button with educational context, role information, 
   * and accessibility compliance for screen reader users
   */
  const getLogoutAriaLabel = useCallback((
    userRole: UserRole | null,
    isLoading: boolean,
    error: string | null
  ): string => {
    let ariaLabel = '';

    // Include base logout action description for screen reader context
    if (isLoading || state.isLoggingOut) {
      ariaLabel = 'Currently signing out of the school management system. Please wait.';
    } else if (error) {
      ariaLabel = `Sign out failed. ${error}. Click to retry.`;
    } else {
      ariaLabel = 'Sign out of the school management system';
    }

    // Add educational role context for personalized accessibility experience
    if (userRole) {
      const roleContext = {
        [UserRole.DISTRICT_ADMIN]: ' as District Administrator',
        [UserRole.PRINCIPAL]: ' as School Principal',
        [UserRole.TEACHER]: ' as Teacher',
        [UserRole.SUPPLY_OFFICER]: ' as Supply Officer'
      }[userRole] || '';
      
      ariaLabel += roleContext;
    }

    // Include loading state information for dynamic accessibility feedback
    if (clearAllDevices) {
      ariaLabel += '. This will sign out all your devices.';
    }

    // Add error state context for accessibility error communication
    if (educationalContext.complianceRequired) {
      ariaLabel += '. FERPA compliant logout will be performed.';
    }

    // Return comprehensive accessibility label for WCAG 2.1 AA compliance
    return ariaLabel;
  }, [state.isLoggingOut, clearAllDevices, educationalContext.complianceRequired]);

  /**
   * Execute secure logout operation with comprehensive session cleanup, educational audit logging, 
   * error handling, and post-logout navigation for FERPA-compliant session termination
   */
  const handleLogout = useCallback(async (options: LogoutOptions = {}) => {
    // Validate current authentication state and user session
    if (!isAuthenticated || !user) {
      const error = 'No active session to logout from';
      await handleError(new Error(error), {
        context: 'LogoutButton.handleLogout',
        user: user || undefined,
        additionalInfo: { educationalContext }
      });
      onLogoutError?.(error);
      return;
    }

    try {
      // Set loading state for user feedback and accessibility announcements
      setState(prev => ({
        ...prev,
        isLoggingOut: true,
        error: null
      }));

      // Configure logout options with educational context and audit requirements
      const logoutConfig: LogoutOptions = {
        clearAllDevices,
        reason: 'user_initiated',
        redirectUrl: redirectUrl || AUTH_ROUTES.LOGIN,
        ...options,
        // Educational context metadata for audit logging
        metadata: {
          userRole: educationalContext.userRole,
          schoolId: educationalContext.schoolId,
          sessionDuration: educationalContext.sessionDuration,
          complianceRequired: educationalContext.complianceRequired,
          timestamp: new Date().toISOString(),
          ...options.metadata
        }
      };

      // Execute logout through authentication service with error handling
      await logout(logoutConfig);

      // Clear local component state and reset error conditions
      setState(prev => ({
        ...prev,
        isLoggingOut: false,
        error: null,
        retryCount: 0,
        showConfirmation: propShowConfirmation
      }));

      // Execute success callback
      onLogoutComplete?.();

      // Navigate to login page with appropriate timing for user experience
      setTimeout(() => {
        navigate(redirectUrl || AUTH_ROUTES.LOGIN, { 
          replace: true,
          state: { 
            fromLogout: true,
            userRole: educationalContext.userRole 
          }
        });
      }, LOGOUT_REDIRECT_DELAY);

      // Log successful logout completion for educational audit trail
      console.info('Logout completed successfully', {
        userRole: educationalContext.userRole,
        schoolId: educationalContext.schoolId,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      // Handle logout errors with retry logic and user-friendly messaging
      const errorMessage = error instanceof Error ? error.message : 'Logout failed unexpectedly';
      
      setState(prev => ({
        ...prev,
        isLoggingOut: false,
        error: errorMessage,
        retryCount: prev.retryCount + 1
      }));

      // Log error with educational context
      await handleError(error instanceof Error ? error : new Error(errorMessage), {
        context: 'LogoutButton.handleLogout',
        user,
        additionalInfo: {
          educationalContext,
          retryCount: state.retryCount + 1,
          logoutOptions: options
        }
      });

      // Execute error callback
      onLogoutError?.(errorMessage);

      // Auto-retry for transient errors up to maximum attempts
      if (state.retryCount < LOGOUT_ERROR_RETRY_ATTEMPTS) {
        setTimeout(() => {
          handleLogout(options);
        }, 1000 * Math.pow(2, state.retryCount)); // Exponential backoff
      }
    }
  }, [
    isAuthenticated,
    user,
    logout,
    clearAllDevices,
    redirectUrl,
    educationalContext,
    navigate,
    onLogoutComplete,
    onLogoutError,
    propShowConfirmation,
    state.retryCount
  ]);

  // Memoized button text with educational context
  const buttonText = useMemo(() => {
    if (children) return children;
    return getLogoutButtonText(educationalContext.userRole, authLoading, state.error);
  }, [children, getLogoutButtonText, educationalContext.userRole, authLoading, state.error]);

  // Memoized ARIA label for accessibility
  const ariaLabel = useMemo(() => {
    return getLogoutAriaLabel(educationalContext.userRole, authLoading || state.isLoggingOut, state.error);
  }, [getLogoutAriaLabel, educationalContext.userRole, authLoading, state.isLoggingOut, state.error]);

  // Don't render if user is not authenticated
  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      <Button
        variant={state.error ? 'error' : variant}
        size={size}
        className={`logout-button ${className} ${
          educationalContext.userRole ? `logout-button--${educationalContext.userRole.toLowerCase()}` : ''
        }`}
        onClick={() => handleLogout()}
        disabled={disabled || state.isLoggingOut || authLoading}
        isLoading={state.isLoggingOut || authLoading}
        aria-label={ariaLabel}
        aria-describedby={state.error ? 'logout-error-message' : undefined}
        data-testid="logout-button"
        data-user-role={educationalContext.userRole}
        data-school-id={educationalContext.schoolId}
        permission="auth:logout"
        educationalContext={{
          userRole: educationalContext.userRole,
          complianceRequired: educationalContext.complianceRequired,
          auditAction: 'user_logout'
        }}
        {...buttonProps}
      >
        {buttonText}
      </Button>

      {/* Error message display for accessibility */}
      {state.error && (
        <div
          id="logout-error-message"
          role="alert"
          aria-live="polite"
          className="logout-button__error-message sr-only"
        >
          Logout error: {state.error}. 
          {state.retryCount < LOGOUT_ERROR_RETRY_ATTEMPTS && ' Will retry automatically.'}
        </div>
      )}

      {/* Success confirmation message */}
      {state.showConfirmation && (
        <div
          role="status"
          aria-live="polite"
          className="logout-button__success-message sr-only"
        >
          Successfully signed out. Redirecting to login page.
        </div>
      )}
    </>
  );
};

// Export additional types for external use
export type { LogoutButtonProps, EducationalLogoutContext };

// Default export
export default LogoutButton;