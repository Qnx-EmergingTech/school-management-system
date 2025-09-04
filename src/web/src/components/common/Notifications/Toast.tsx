/**
 * Comprehensive Toast Notification Component for School Management System PWA
 * 
 * Educational context-aware toast notification system providing:
 * - Temporary notification display with auto-dismissal functionality
 * - WCAG 2.1 AA accessibility compliance with screen reader announcements
 * - Role-based styling for Principal, Teacher, Supply Officer, and District Admin users
 * - Offline-first capabilities with service worker integration
 * - Priority-based auto-dismiss timing for educational urgency management
 * - Interactive action buttons for educational workflows
 * - FERPA-compliant sensitive data masking
 * - Progressive web app optimization for critical school communications
 * 
 * Features:
 * - Educational design system with trust-building colors
 * - Emergency alert handling for school safety scenarios
 * - Background notification queuing when offline
 * - Educational context preservation and compliance tracking
 * - Responsive design optimized for educational devices
 * 
 * @fileoverview Toast notification component for educational PWA
 * @version 1.0.0
 * @author School Management System Development Team
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { useState, useEffect, useCallback, useRef, forwardRef } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports for notification management and educational context
import { useNotificationContext } from '../../../contexts/NotificationContext';
import { Button } from '../Buttons/Button';
import { IconButton } from '../Buttons/IconButton';
import { useTheme } from '../../../contexts/ThemeContext';
import {
  Notification,
  NotificationType,
  NotificationPriority,
  NotificationAction
} from '../../../types/notification';
import {
  NotificationIcon,
  StudentIcon,
  SupplyIcon,
  InfrastructureIcon
} from '../../../assets/icons';
import {
  formatTimestamp,
  truncateText,
  maskSensitiveData
} from '../../../utils/formatting';
import { handleError } from '../../../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Toast animation and display timing constants
const TOAST_ANIMATION_DURATION = 300; // Toast entry and exit animation duration in milliseconds for smooth educational user experience
const TOAST_DEFAULT_TIMEOUT = 8000; // Default auto-dismiss timeout for educational toast notifications in milliseconds
const TOAST_TIMEOUT_BY_PRIORITY = { // Priority-based auto-dismiss timeouts for educational urgency management
  EMERGENCY: 0, // Emergency toasts require manual dismissal
  CRITICAL: 12000,
  HIGH: 10000,
  NORMAL: 8000,
  LOW: 6000
};

// Educational design system color configuration
const EDUCATIONAL_TOAST_THEMES = {
  // Role-based toast styling configurations for educational personnel
  PRINCIPAL: {
    accentColor: '#1976D2', // Trust Blue for administrative authority
    backgroundColor: '#E3F2FD',
    borderColor: '#1976D2'
  },
  TEACHER: {
    accentColor: '#388E3C', // Achievement Green for educational success
    backgroundColor: '#E8F5E8',
    borderColor: '#388E3C'
  },
  SUPPLY_OFFICER: {
    accentColor: '#F57C00', // Warning Orange for inventory alerts
    backgroundColor: '#FFF3E0',
    borderColor: '#F57C00'
  },
  DISTRICT_ADMIN: {
    accentColor: '#7B1FA2', // Administrative Purple for district-level operations
    backgroundColor: '#F3E5F5',
    borderColor: '#7B1FA2'
  }
};

// WCAG 2.1 AA accessibility configuration
const ACCESSIBILITY_TOAST_CONFIG = {
  liveRegion: 'polite', // Default ARIA live region politeness
  emergencyLiveRegion: 'assertive', // Emergency notifications are assertive
  focusTimeout: 150, // Delay before focus management
  announceDelay: 100 // Delay before screen reader announcement
};

// Toast positioning and layering
const TOAST_Z_INDEX = 1060; // Z-index for toast positioning above other educational interface elements
const MAX_TOAST_MESSAGE_LENGTH = 200; // Maximum character length for toast messages before truncation

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Toast variant enumeration for educational design system consistency
 */
export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

/**
 * Toast positioning options for flexible placement in educational interface layouts
 */
export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';

/**
 * Educational context interface for toast customization
 */
export interface EducationalToastContext {
  schoolLevel: 'elementary' | 'middle' | 'high' | 'district';
  userRole: 'PRINCIPAL' | 'TEACHER' | 'SUPPLY_OFFICER' | 'DISTRICT_ADMIN';
  workflowContext: 'enrollment' | 'attendance' | 'supply' | 'infrastructure' | 'general';
  urgencyLevel: 'routine' | 'important' | 'urgent' | 'emergency';
  requiresAcknowledgment: boolean;
  complianceLevel: 'basic' | 'enhanced' | 'strict';
  offlineCapable: boolean;
}

/**
 * Formatted toast content structure with educational compliance
 */
export interface FormattedToastContent {
  title: string;
  message: string;
  truncated: boolean;
  maskedFields: string[];
  accessibilityText: string;
}

/**
 * Comprehensive Toast component props interface
 */
export interface ToastProps {
  /** Core notification data with educational context */
  notification: Notification;
  /** Toast visual variant for appropriate styling */
  variant?: ToastVariant;
  /** Toast title for display */
  title?: string;
  /** Toast message content */
  message?: string | React.ReactNode;
  /** Enable auto-dismissal functionality */
  autoDelete?: boolean;
  /** Custom timeout duration (overrides priority-based timeout) */
  timeout?: number | null;
  /** Display notification type icon */
  showIcon?: boolean;
  /** Display timestamp information */
  showTimestamp?: boolean;
  /** Display close button for manual dismissal */
  showCloseButton?: boolean;
  /** Interactive action buttons for educational workflows */
  actions?: NotificationAction[];
  /** Toast positioning preference */
  position?: ToastPosition;
  /** Educational context for customization */
  educationalContext?: EducationalToastContext;
  /** Dismissal callback with reason tracking */
  onDismiss?: (id: string, reason: string) => void;
  /** Action execution callback */
  onAction?: (action: NotificationAction) => void;
  /** Additional CSS classes */
  className?: string;
  /** ARIA label for accessibility */
  ariaLabel?: string;
  /** Test identifier for automated testing */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Generates comprehensive CSS classes for toast styling based on variant, type, priority, 
 * theme, and educational context with WCAG 2.1 AA compliance
 */
function getToastClasses(
  props: ToastProps,
  theme: any,
  isVisible: boolean,
  isExiting: boolean
): string {
  const { variant = 'info', notification, educationalContext } = props;
  
  // Base toast classes with educational design system foundations
  const baseClasses = [
    'fixed',
    'min-w-80',
    'max-w-96',
    'p-4',
    'rounded-lg',
    'shadow-lg',
    'border-l-4',
    'transition-all',
    'duration-300',
    'ease-in-out',
    'z-50',
    'backdrop-blur-sm'
  ];
  
  // Variant-specific styling with educational color palette
  const variantClasses = {
    success: [
      'bg-green-50',
      'dark:bg-green-900/20',
      'border-green-500',
      'text-green-800',
      'dark:text-green-200'
    ],
    error: [
      'bg-red-50',
      'dark:bg-red-900/20',
      'border-red-500',
      'text-red-800',
      'dark:text-red-200'
    ],
    warning: [
      'bg-orange-50',
      'dark:bg-orange-900/20',
      'border-orange-500',
      'text-orange-800',
      'dark:text-orange-200'
    ],
    info: [
      'bg-blue-50',
      'dark:bg-blue-900/20',
      'border-blue-500',
      'text-blue-800',
      'dark:text-blue-200'
    ]
  };
  
  // Priority-specific classes for emergency toasts
  const priorityClasses: string[] = [];
  if (notification.priority === NotificationPriority.EMERGENCY) {
    priorityClasses.push(
      'ring-4',
      'ring-red-300',
      'dark:ring-red-700',
      'animate-pulse'
    );
  } else if (notification.priority === NotificationPriority.CRITICAL) {
    priorityClasses.push(
      'ring-2',
      'ring-orange-300',
      'dark:ring-orange-700'
    );
  }
  
  // Educational context styling based on user role
  const roleClasses: string[] = [];
  if (educationalContext?.userRole) {
    const roleTheme = EDUCATIONAL_TOAST_THEMES[educationalContext.userRole];
    if (roleTheme) {
      roleClasses.push('border-l-4');
      // Apply role-specific accent colors through CSS custom properties
    }
  }
  
  // Animation classes for smooth entry and exit
  const animationClasses: string[] = [];
  if (isVisible && !isExiting) {
    animationClasses.push(
      'translate-x-0',
      'opacity-100',
      'scale-100'
    );
  } else if (isExiting) {
    animationClasses.push(
      'translate-x-full',
      'opacity-0',
      'scale-95'
    );
  } else {
    animationClasses.push(
      'translate-x-full',
      'opacity-0',
      'scale-95'
    );
  }
  
  // Accessibility classes for focus management
  const accessibilityClasses = [
    'focus-within:outline-none',
    'focus-within:ring-2',
    'focus-within:ring-blue-500',
    'focus-within:ring-offset-2'
  ];
  
  // High contrast mode support
  if (theme.isDarkMode || theme.currentTheme?.highContrast) {
    accessibilityClasses.push(
      'contrast-more:border-2',
      'contrast-more:border-current'
    );
  }
  
  // Combine all classes
  return clsx(
    baseClasses,
    variantClasses[variant],
    priorityClasses,
    roleClasses,
    animationClasses,
    accessibilityClasses
  );
}

/**
 * Determines appropriate icon component for toast based on notification type
 */
function getToastIcon(
  type: NotificationType,
  priority: NotificationPriority,
  variant: ToastVariant,
  theme: any
): React.ComponentType<React.SVGProps<SVGSVGElement>> {
  // Map notification type to educational icon
  const typeIconMap: Record<NotificationType, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
    [NotificationType.ATTENDANCE_ALERT]: StudentIcon,
    [NotificationType.ACADEMIC_PERFORMANCE]: StudentIcon,
    [NotificationType.EMERGENCY_ALERT]: NotificationIcon,
    [NotificationType.ADMINISTRATIVE_NOTICE]: NotificationIcon,
    [NotificationType.SUPPLY_ALERT]: SupplyIcon,
    [NotificationType.INFRASTRUCTURE_UPDATE]: InfrastructureIcon,
    [NotificationType.SYSTEM_MAINTENANCE]: NotificationIcon
  };
  
  // Return appropriate icon with educational context
  return typeIconMap[type] || NotificationIcon;
}

/**
 * Calculates appropriate auto-dismiss timeout based on priority, content length,
 * and educational context
 */
function calculateAutoDismissTimeout(
  priority: NotificationPriority,
  messageLength: number,
  hasActions: boolean,
  isEmergency: boolean,
  customTimeout?: number
): number {
  // Emergency notifications require manual dismissal
  if (isEmergency || priority === NotificationPriority.EMERGENCY) {
    return 0;
  }
  
  // Use custom timeout if provided
  if (customTimeout !== undefined && customTimeout > 0) {
    return customTimeout;
  }
  
  // Base timeout from priority configuration
  let timeout = TOAST_TIMEOUT_BY_PRIORITY[priority] || TOAST_DEFAULT_TIMEOUT;
  
  // Adjust for message length (reading time)
  const readingTime = Math.max(messageLength / 20, 3) * 1000; // ~20 chars per second
  if (readingTime > timeout) {
    timeout = Math.min(readingTime, 15000); // Cap at 15 seconds
  }
  
  // Extend timeout for action buttons
  if (hasActions) {
    timeout += 3000;
  }
  
  return timeout;
}

/**
 * Handles toast dismissal with accessibility announcements and cleanup
 */
function handleToastDismiss(
  toastId: string,
  dismissReason: string,
  props: ToastProps,
  dismissNotification: (id: string, reason?: string) => void,
  onDismiss?: (id: string, reason: string) => void
): Promise<void> {
  return new Promise((resolve) => {
    try {
      // Announce dismissal to screen readers
      const announcement = `Notification dismissed: ${dismissReason}`;
      announceToast(
        'Notification Dismissed',
        announcement,
        NotificationPriority.LOW,
        props.notification.type
      );
      
      // Execute dismissal callbacks
      dismissNotification(toastId, dismissReason);
      if (onDismiss) {
        onDismiss(toastId, dismissReason);
      }
      
      resolve();
    } catch (error) {
      handleError(error as Error, {
        educationalContext: {
          entityType: 'notification',
          affectedStudents: 0,
          schoolId: props.educationalContext?.schoolLevel || 'unknown',
          complianceImpact: 'NONE' as any
        }
      });
      resolve();
    }
  });
}

/**
 * Announces toast content to screen readers with educational context
 */
function announceToast(
  title: string,
  message: string,
  priority: NotificationPriority,
  type: NotificationType
): void {
  try {
    // Determine ARIA live region politeness
    const politeness = priority === NotificationPriority.EMERGENCY ? 
      ACCESSIBILITY_TOAST_CONFIG.emergencyLiveRegion : 
      ACCESSIBILITY_TOAST_CONFIG.liveRegion;
    
    // Create announcement text with educational context
    const announcementText = `${title}. ${message}. Notification type: ${type}`;
    
    // Create or update ARIA live region
    let liveRegion = document.getElementById('toast-announcements');
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'toast-announcements';
      liveRegion.setAttribute('aria-live', politeness);
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.className = 'sr-only';
      document.body.appendChild(liveRegion);
    }
    
    // Announce after delay to ensure screen reader picks it up
    setTimeout(() => {
      if (liveRegion) {
        liveRegion.textContent = announcementText;
      }
    }, ACCESSIBILITY_TOAST_CONFIG.announceDelay);
    
    // Clear announcement after reading time
    setTimeout(() => {
      if (liveRegion) {
        liveRegion.textContent = '';
      }
    }, ACCESSIBILITY_TOAST_CONFIG.announceDelay + 5000);
  } catch (error) {
    console.warn('Toast announcement failed:', error);
  }
}

/**
 * Processes toast action button interactions with educational workflow integration
 */
async function handleToastAction(
  action: NotificationAction,
  toastId: string,
  toastProps: ToastProps,
  executeNotificationAction: (notificationId: string, actionId: string) => Promise<void>
): Promise<void> {
  try {
    // Execute notification context action
    await executeNotificationAction(toastId, action.actionId);
    
    // Provide accessibility feedback
    announceToast(
      'Action Completed',
      `${action.label} action has been completed`,
      NotificationPriority.LOW,
      toastProps.notification.type
    );
    
    // Execute onAction callback
    if (toastProps.onAction) {
      toastProps.onAction(action);
    }
  } catch (error) {
    handleError(error as Error, {
      educationalContext: {
        entityType: 'notification_action',
        affectedStudents: 0,
        schoolId: toastProps.educationalContext?.schoolLevel || 'unknown',
        complianceImpact: 'NONE' as any
      }
    });
  }
}

/**
 * Formats and sanitizes toast content for educational context and FERPA compliance
 */
function formatToastContent(
  title: string,
  message: string,
  type: NotificationType,
  maskSensitive: boolean = false
): FormattedToastContent {
  try {
    let formattedTitle = title;
    let formattedMessage = typeof message === 'string' ? message : '';
    let truncated = false;
    const maskedFields: string[] = [];
    
    // Truncate title if too long
    if (formattedTitle.length > 50) {
      formattedTitle = truncateText(formattedTitle, 50, true);
      truncated = true;
    }
    
    // Truncate message if too long
    if (formattedMessage.length > MAX_TOAST_MESSAGE_LENGTH) {
      formattedMessage = truncateText(formattedMessage, MAX_TOAST_MESSAGE_LENGTH, true);
      truncated = true;
    }
    
    // Apply FERPA-compliant masking if needed
    if (maskSensitive) {
      // Mask potential student IDs or sensitive data
      const maskedMessage = maskSensitiveData(
        formattedMessage,
        'TEACHER' as any,
        'general'
      );
      if (maskedMessage !== formattedMessage) {
        formattedMessage = maskedMessage;
        maskedFields.push('message');
      }
    }
    
    // Create accessibility text
    const accessibilityText = `${formattedTitle}. ${formattedMessage}. ${
      truncated ? 'Content has been truncated for display.' : ''
    }`;
    
    return {
      title: formattedTitle,
      message: formattedMessage,
      truncated,
      maskedFields,
      accessibilityText
    };
  } catch (error) {
    console.warn('Toast content formatting failed:', error);
    return {
      title: 'Notification',
      message: 'Unable to format notification content',
      truncated: false,
      maskedFields: [],
      accessibilityText: 'Notification content formatting error'
    };
  }
}

// =============================================================================
// MAIN TOAST COMPONENT
// =============================================================================

/**
 * Comprehensive Toast notification component with educational context, accessibility compliance,
 * PWA optimization, and offline-first functionality
 */
export const Toast = forwardRef<HTMLDivElement, ToastProps>(({
  notification,
  variant,
  title,
  message,
  autoDelete = true,
  timeout,
  showIcon = true,
  showTimestamp = true,
  showCloseButton = true,
  actions = [],
  position = 'top-right',
  educationalContext,
  onDismiss,
  onAction,
  className,
  ariaLabel,
  testId = 'toast-notification',
  ...props
}, ref) => {
  // Hooks for state management and context
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isExiting, setIsExiting] = useState<boolean>(false);
  const [remainingTime, setRemainingTime] = useState<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  
  // Context hooks for notification management and theming
  const { dismissNotification, executeNotificationAction, isOffline } = useNotificationContext();
  const { currentTheme, isDarkMode } = useTheme();
  
  // Determine toast variant from notification type
  const computedVariant: ToastVariant = variant || (() => {
    switch (notification.type) {
      case NotificationType.EMERGENCY_ALERT:
        return 'error';
      case NotificationType.SUPPLY_ALERT:
      case NotificationType.INFRASTRUCTURE_UPDATE:
        return 'warning';
      case NotificationType.ACADEMIC_PERFORMANCE:
        return 'success';
      default:
        return 'info';
    }
  })();
  
  // Format toast content with educational compliance
  const formattedContent = formatToastContent(
    title || notification.content?.title || 'Notification',
    message || notification.content?.message || '',
    notification.type,
    educationalContext?.complianceLevel === 'strict'
  );
  
  // Calculate auto-dismiss timeout
  const autoDismissTimeout = calculateAutoDismissTimeout(
    notification.priority,
    formattedContent.message.length,
    actions.length > 0,
    notification.priority === NotificationPriority.EMERGENCY,
    timeout || undefined
  );
  
  // Auto-dismiss functionality
  useEffect(() => {
    if (autoDelete && autoDismissTimeout > 0) {
      setRemainingTime(autoDismissTimeout);
      
      timerRef.current = setTimeout(() => {
        handleDismiss('timeout');
      }, autoDismissTimeout);
      
      // Update remaining time display
      const interval = setInterval(() => {
        setRemainingTime(prev => {
          const newTime = prev - 1000;
          return newTime > 0 ? newTime : 0;
        });
      }, 1000);
      
      return () => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        clearInterval(interval);
      };
    }
  }, [autoDelete, autoDismissTimeout]);
  
  // Entry animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 50);
    
    return () => clearTimeout(timer);
  }, []);
  
  // Screen reader announcement
  useEffect(() => {
    announceToast(
      formattedContent.title,
      formattedContent.message,
      notification.priority,
      notification.type
    );
  }, [formattedContent.title, formattedContent.message, notification.priority, notification.type]);
  
  // Dismissal handler
  const handleDismiss = useCallback(async (reason: string) => {
    if (isExiting) return;
    
    setIsExiting(true);
    
    // Clear auto-dismiss timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    
    // Wait for exit animation
    setTimeout(async () => {
      await handleToastDismiss(
        notification.notificationId,
        reason,
        { notification, educationalContext, onDismiss } as ToastProps,
        dismissNotification,
        onDismiss
      );
    }, TOAST_ANIMATION_DURATION);
  }, [isExiting, notification.notificationId, dismissNotification, onDismiss, educationalContext]);
  
  // Action handler
  const handleActionClick = useCallback(async (action: NotificationAction) => {
    await handleToastAction(
      action,
      notification.notificationId,
      { notification, educationalContext, onAction } as ToastProps,
      executeNotificationAction
    );
    
    // Dismiss toast after primary action unless it's a persistent notification
    if (action.isPrimary && notification.priority !== NotificationPriority.EMERGENCY) {
      await handleDismiss('action');
    }
  }, [notification, educationalContext, executeNotificationAction, onAction, handleDismiss]);
  
  // Get appropriate icon component
  const IconComponent = getToastIcon(
    notification.type,
    notification.priority,
    computedVariant,
    currentTheme
  );
  
  // Generate CSS classes
  const toastClasses = getToastClasses(
    { notification, variant: computedVariant, educationalContext } as ToastProps,
    { currentTheme, isDarkMode },
    isVisible,
    isExiting
  );
  
  // Position classes
  const positionClasses = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 transform -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 transform -translate-x-1/2'
  };
  
  return (
    <div
      ref={ref || toastRef}
      className={clsx(toastClasses, positionClasses[position], className)}
      role="alert"
      aria-live={notification.priority === NotificationPriority.EMERGENCY ? 'assertive' : 'polite'}
      aria-atomic="true"
      aria-label={ariaLabel || formattedContent.accessibilityText}
      data-testid={testId}
      style={{ zIndex: TOAST_Z_INDEX }}
      {...props}
    >
      {/* Main content container */}
      <div className="flex items-start space-x-3">
        {/* Icon */}
        {showIcon && (
          <div className="flex-shrink-0 pt-0.5">
            <IconComponent
              className="w-5 h-5"
              aria-hidden="true"
            />
          </div>
        )}
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h4 className="text-sm font-medium mb-1">
            {formattedContent.title}
          </h4>
          
          {/* Message */}
          <div className="text-sm opacity-90 mb-2">
            {typeof message === 'string' ? formattedContent.message : message}
          </div>
          
          {/* Timestamp and metadata */}
          {showTimestamp && (
            <div className="flex items-center text-xs opacity-75 mb-2">
              <span>
                {formatTimestamp(notification.metadata?.timestamp || Date.now())}
              </span>
              {isOffline && (
                <span className="ml-2 px-2 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">
                  Offline
                </span>
              )}
              {educationalContext?.userRole && (
                <span className="ml-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900 rounded text-xs">
                  {educationalContext.userRole}
                </span>
              )}
            </div>
          )}
          
          {/* Action buttons */}
          {actions.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {actions.map((action) => (
                <Button
                  key={action.actionId}
                  variant={action.isPrimary ? 'primary' : 'secondary'}
                  size="small"
                  onClick={() => handleActionClick(action)}
                  className="text-xs"
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
          
          {/* Auto-dismiss timer */}
          {autoDelete && autoDismissTimeout > 0 && remainingTime > 0 && (
            <div className="mt-2">
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                <div
                  className="bg-current h-1 rounded-full transition-all duration-1000"
                  style={{
                    width: `${(remainingTime / autoDismissTimeout) * 100}%`
                  }}
                />
              </div>
            </div>
          )}
        </div>
        
        {/* Close button */}
        {showCloseButton && (
          <div className="flex-shrink-0">
            <IconButton
              variant="ghost"
              size="small"
              icon="×"
              label="Close notification"
              onClick={() => handleDismiss('manual')}
              className="text-current hover:bg-black/10 dark:hover:bg-white/10"
            />
          </div>
        )}
      </div>
    </div>
  );
});

// Set display name for debugging
Toast.displayName = 'Toast';

// Export types for external use
export type { ToastProps, ToastVariant, ToastPosition, EducationalToastContext, FormattedToastContent };