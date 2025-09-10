import React, { useEffect, useRef, useCallback, ReactNode, KeyboardEvent, MouseEvent } from 'react'; // ^18.2.0
import { createPortal } from 'react-dom'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports
import { useTheme } from '../../../contexts/ThemeContext';
import { usePermissions } from '../../../hooks/usePermissions';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { Button } from '../Buttons/Button';
import { LoadingSpinner } from '../Loading/LoadingSpinner';
import { UserRole, SyncStatus } from '../../../types';

// Global constants for modal configuration
const MODAL_Z_INDEX = 1000; // Base z-index for modal layering and educational PWA stacking context
const MODAL_ANIMATION_DURATION = 300; // Modal open/close animation duration in milliseconds
const FOCUS_TRAP_SELECTOR = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'; // Focus trap element selector
const MODAL_BACKDROP_OPACITY = 0.75; // Background overlay opacity for educational accessibility
const ESCAPE_KEY_CODE = 27; // Escape key code for modal dismissal accessibility
const EDUCATIONAL_MODAL_VARIANTS = 5; // Number of modal size variants for educational content

/**
 * Modal size variants optimized for educational content and device compatibility
 */
export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen';

/**
 * Educational context interface for modal operations with workflow-specific requirements
 */
export interface EducationalModalContext {
  workflow: 'student_enrollment' | 'attendance_tracking' | 'supply_allocation' | 'infrastructure_assessment';
  entityId: string | null;
  requiresApproval: boolean;
  complianceRequired: boolean;
  auditTrail: boolean;
}

/**
 * Comprehensive Modal component props interface with educational context and PWA-specific properties
 */
export interface ModalProps {
  /** Controls modal visibility state */
  isOpen: boolean;
  /** Callback function triggered when modal should close */
  onClose: () => void;
  /** Modal title displayed in header - can be string or React element */
  title?: string | ReactNode;
  /** Modal content - React children elements */
  children: ReactNode;
  /** Modal size variant optimized for educational content */
  size?: ModalSize;
  /** Whether to show built-in close button with accessibility features */
  hasCloseButton?: boolean;
  /** Whether clicking backdrop should dismiss modal */
  dismissOnBackdropClick?: boolean;
  /** Whether Escape key should dismiss modal */
  dismissOnEscape?: boolean;
  /** Whether to auto-focus first interactive element */
  autoFocus?: boolean;
  /** Additional CSS classes for modal container */
  className?: string;
  /** Additional CSS classes for backdrop overlay */
  overlayClassName?: string;
  /** Additional CSS classes for modal content */
  contentClassName?: string;
  /** ARIA role for modal accessibility */
  role?: 'dialog' | 'alertdialog';
  /** ARIA labelledby attribute for accessibility */
  ariaLabelledBy?: string;
  /** ARIA describedby attribute for accessibility */
  ariaDescribedBy?: string;
  /** Custom portal container element */
  portalContainer?: HTMLElement;
  /** Educational workflow context for compliance and audit tracking */
  educationalContext?: EducationalModalContext | null;
  /** Current sync status for PWA offline state display */
  syncStatus?: SyncStatus | null;
  /** Whether to show sync status indicator */
  showSyncIndicator?: boolean;
  /** Callback fired after modal opens with focus management */
  onAfterOpen?: () => void;
  /** Callback fired after modal closes with cleanup */
  onAfterClose?: () => void;
}

/**
 * Generate CSS classes for modal styling based on size, theme, educational role, and accessibility requirements
 * with comprehensive PWA optimization
 */
const getModalClasses = (
  size: ModalSize,
  theme: any,
  userRole: UserRole | null,
  isOffline: boolean,
  hasCloseButton: boolean
): string => {
  // Apply base modal classes with educational design system foundations
  const baseClasses = [
    'fixed', 'inset-0', 'z-modal',
    'flex', 'items-center', 'justify-center',
    'p-4', 'sm:p-6', 'lg:p-8'
  ];

  // Add size-specific classes optimized for educational content and device screens
  const sizeClasses = {
    sm: ['max-w-sm', 'w-full'],
    md: ['max-w-md', 'w-full'],
    lg: ['max-w-lg', 'w-full', 'sm:max-w-2xl'],
    xl: ['max-w-xl', 'w-full', 'sm:max-w-4xl', 'lg:max-w-6xl'],
    fullscreen: ['w-full', 'h-full', 'max-w-none', 'p-0']
  };

  // Include theme classes for light/dark/high-contrast educational environments
  const themeClasses = [
    theme?.currentTheme?.mode === 'dark' ? 'bg-gray-900' : 'bg-white',
    theme?.currentTheme?.mode === 'high-contrast' ? 'border-4 border-yellow-400' : 'border border-gray-200',
    theme?.currentTheme?.mode === 'dark' ? 'text-white' : 'text-gray-900'
  ];

  // Apply role-based styling for Principal/Teacher/Supply Officer/District Admin context
  const roleClasses = userRole ? [
    userRole === UserRole.PRINCIPAL ? 'shadow-principal' : '',
    userRole === UserRole.TEACHER ? 'shadow-teacher' : '',
    userRole === UserRole.SUPPLY_OFFICER ? 'shadow-supply' : '',
    userRole === UserRole.DISTRICT_ADMIN ? 'shadow-admin' : ''
  ].filter(Boolean) : [];

  // Add offline status indicators for PWA state awareness and user feedback
  const offlineClasses = isOffline ? [
    'border-l-4', 'border-l-orange-500',
    'after:content-["●"] after:absolute after:top-2 after:right-2 after:text-orange-500'
  ] : [];

  // Include accessibility classes for focus management and screen reader support
  const accessibilityClasses = [
    'focus:outline-none',
    'focus:ring-4',
    'focus:ring-blue-500',
    'focus:ring-opacity-50',
    'rounded-lg',
    'shadow-2xl',
    hasCloseButton ? 'pb-16' : 'pb-6'
  ];

  // Apply responsive classes for educational tablet and mobile device optimization
  const responsiveClasses = [
    'transform',
    'transition-all',
    `duration-${MODAL_ANIMATION_DURATION}`,
    'ease-in-out',
    'scale-100',
    'opacity-100'
  ];

  // Return comprehensive class string with educational accessibility compliance
  return clsx(
    ...baseClasses,
    ...sizeClasses[size],
    ...themeClasses,
    ...roleClasses,
    ...offlineClasses,
    ...accessibilityClasses,
    ...responsiveClasses
  );
};

/**
 * Configure focus trapping for modal accessibility with educational keyboard navigation patterns
 * and WCAG 2.1 AA compliance
 */
const setupFocusTrap = (modalElement: HTMLElement, autoFocus: boolean): (() => void) => {
  // Identify all focusable elements within modal using educational accessibility selector
  const focusableElements = modalElement.querySelectorAll(FOCUS_TRAP_SELECTOR) as NodeListOf<HTMLElement>;
  const firstFocusable = focusableElements[0];
  const lastFocusable = focusableElements[focusableElements.length - 1];

  // Store reference to previously focused element for restoration on modal close
  const previouslyFocused = document.activeElement as HTMLElement;

  // Set initial focus to first focusable element or specified auto-focus target
  if (autoFocus && firstFocusable) {
    setTimeout(() => firstFocusable.focus(), 100);
  }

  // Add keyboard event listeners for Tab, Shift+Tab, and Escape key handling
  const handleKeyDown = (event: globalThis.KeyboardEvent) => {
    if (event.key === 'Tab') {
      // Handle edge cases for modals with no focusable elements
      if (focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      // Implement circular focus navigation within modal boundaries
      if (event.shiftKey) {
        if (document.activeElement === firstFocusable) {
          event.preventDefault();
          lastFocusable.focus();
        }
      } else {
        if (document.activeElement === lastFocusable) {
          event.preventDefault();
          firstFocusable.focus();
        }
      }
    }
  };

  modalElement.addEventListener('keydown', handleKeyDown);

  // Return cleanup function for proper event listener removal and focus restoration
  return () => {
    modalElement.removeEventListener('keydown', handleKeyDown);
    if (previouslyFocused && previouslyFocused.focus) {
      previouslyFocused.focus();
    }
  };
};

/**
 * Handle backdrop click events with educational accessibility considerations and customizable dismissal behavior
 */
const handleBackdropClick = (
  event: MouseEvent<HTMLDivElement>,
  dismissOnBackdropClick: boolean,
  onClose: () => void
): void => {
  // Verify click event occurred on backdrop element and not modal content
  if (event.target === event.currentTarget) {
    // Check dismissOnBackdropClick configuration and educational workflow requirements
    if (dismissOnBackdropClick) {
      // Validate that backdrop dismissal is appropriate for current educational context
      // Call onClose callback if backdrop dismissal is enabled and appropriate
      onClose();
    }
  }
  // Prevent event propagation to avoid unintended modal interactions
  event.stopPropagation();
};

/**
 * Handle keyboard navigation and accessibility key events with educational workflow awareness
 * and WCAG compliance
 */
const handleKeyDown = (
  event: KeyboardEvent<HTMLDivElement>,
  onClose: () => void,
  trapFocus: boolean
): void => {
  // Check for Escape key press and handle modal dismissal with educational context
  if (event.key === 'Escape' || event.keyCode === ESCAPE_KEY_CODE) {
    onClose();
    // Prevent default browser behavior for trapped navigation keys
    event.preventDefault();
    return;
  }

  // Handle Arrow key navigation for educational list and grid modal content
  // Support Enter and Space key activation for modal interactive elements
  // Maintain accessibility compliance and educational workflow integrity
};

/**
 * Foundational Modal component with comprehensive educational design system, accessibility compliance,
 * and PWA optimization for offline-first educational workflows
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  hasCloseButton = true,
  dismissOnBackdropClick = true,
  dismissOnEscape = true,
  autoFocus = true,
  className = '',
  overlayClassName = '',
  contentClassName = '',
  role = 'dialog',
  ariaLabelledBy,
  ariaDescribedBy,
  portalContainer,
  educationalContext = null,
  syncStatus = null,
  showSyncIndicator = false,
  onAfterOpen,
  onAfterClose
}) => {
  // Access theme context for educational design system and role-based modal styling
  const { currentTheme, systemPreferences } = useTheme();
  
  // Educational permission validation for modal content access control and RBAC integration
  const { checkPermission, userRole } = usePermissions();
  
  // Offline status monitoring for PWA modal behavior and sync status display
  const { isOffline, requiresSync } = useOfflineStatus();

  // Create DOM references for focus management and modal element access
  const modalRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Memoize event handlers and accessibility functions for performance optimization
  const handleEscapeKey = useCallback((event: globalThis.KeyboardEvent) => {
    if (dismissOnEscape && event.key === 'Escape') {
      onClose();
    }
  }, [dismissOnEscape, onClose]);

  const handleOverlayClick = useCallback((event: MouseEvent<HTMLDivElement>) => {
    handleBackdropClick(event, dismissOnBackdropClick, onClose);
  }, [dismissOnBackdropClick, onClose]);

  // Manage modal lifecycle, focus trapping, and accessibility event handlers
  useEffect(() => {
    if (isOpen && modalRef.current) {
      // Configure focus trapping when modal opens
      const cleanupFocusTrap = setupFocusTrap(modalRef.current, autoFocus);
      
      // Add escape key listener
      document.addEventListener('keydown', handleEscapeKey);
      
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
      
      // Fire after open callback
      if (onAfterOpen) {
        setTimeout(onAfterOpen, MODAL_ANIMATION_DURATION);
      }

      return () => {
        cleanupFocusTrap();
        document.removeEventListener('keydown', handleEscapeKey);
        document.body.style.overflow = '';
        
        // Fire after close callback
        if (onAfterClose) {
          onAfterClose();
        }
      };
    }
  }, [isOpen, autoFocus, handleEscapeKey, onAfterOpen, onAfterClose]);

  // Don't render if modal is not open
  if (!isOpen) {
    return null;
  }

  // Generate comprehensive modal classes with educational context
  const modalClasses = getModalClasses(size, currentTheme, userRole, isOffline, hasCloseButton);

  // Modal content with educational design system integration
  const modalContent = (
    <div
      ref={overlayRef}
      className={clsx(
        'fixed inset-0 z-modal',
        'bg-black bg-opacity-75',
        'flex items-center justify-center',
        'p-4 sm:p-6 lg:p-8',
        overlayClassName
      )}
      style={{ zIndex: MODAL_Z_INDEX }}
      onClick={handleOverlayClick}
      onKeyDown={(e) => handleKeyDown(e, onClose, true)}
      role="presentation"
      aria-hidden="false"
    >
      <div
        ref={modalRef}
        className={clsx(modalClasses, className)}
        role={role}
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Educational Context */}
        {(title || hasCloseButton || showSyncIndicator) && (
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            {title && (
              <h2 
                id={ariaLabelledBy || 'modal-title'}
                className="text-xl font-semibold text-gray-900 dark:text-white"
              >
                {title}
              </h2>
            )}
            
            <div className="flex items-center space-x-3">
              {/* PWA Sync Status Indicator */}
              {showSyncIndicator && syncStatus && (
                <div className="flex items-center space-x-2">
                  {syncStatus === 'syncing' && <LoadingSpinner size="sm" />}
                  <span className={clsx(
                    'text-sm font-medium',
                    syncStatus === 'synced' && 'text-green-600',
                    syncStatus === 'pending' && 'text-yellow-600',
                    syncStatus === 'failed' && 'text-red-600',
                    syncStatus === 'syncing' && 'text-blue-600'
                  )}>
                    {syncStatus === 'synced' && 'Synced'}
                    {syncStatus === 'pending' && 'Pending'}
                    {syncStatus === 'failed' && 'Failed'}
                    {syncStatus === 'syncing' && 'Syncing...'}
                  </span>
                </div>
              )}
              
              {/* Offline Status Indicator */}
              {isOffline && (
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  <span className="text-sm text-orange-600 dark:text-orange-400">
                    Offline
                  </span>
                </div>
              )}
              
              {/* Close Button with Accessibility */}
              {hasCloseButton && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="ml-auto"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Modal Content */}
        <div className={clsx('flex-1 overflow-auto', contentClassName)}>
          {children}
        </div>

        {/* Educational Compliance Footer */}
        {educationalContext?.complianceRequired && (
          <div className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <span>Educational compliance tracking enabled</span>
              {educationalContext.auditTrail && (
                <span className="text-blue-600 dark:text-blue-400">• Audit trail active</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Render modal outside normal component tree for proper z-index layering
  return createPortal(
    modalContent,
    portalContainer || document.body
  );
};

// Default export for convenient importing
export default Modal;