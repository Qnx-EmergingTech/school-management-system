/**
 * Comprehensive Offline Status Indicator Component for School Management System PWA
 * 
 * Provides real-time visual feedback for network connectivity, offline capabilities, sync status,
 * and emergency mode with educational context awareness. Features role-based offline information
 * display, accessibility-first design, and seamless integration with PWA offline-first architecture
 * for uninterrupted educational operations in resource-constrained environments.
 * 
 * Key Features:
 * - Real-time offline status communication with network connectivity awareness
 * - Educational context-aware messaging for different user roles
 * - WCAG 2.1 AA compliant accessibility with screen reader support
 * - Progressive Web App offline-first status indication
 * - Role-based offline capabilities display (Principal, Teacher, Supply Officer, District Admin)
 * - Emergency mode indicators for critical educational operations
 * - Sync progress indication and data freshness status
 * - High contrast compatibility and inclusive design
 * - Touch-friendly interface for educational tablets and mobile devices
 * 
 * @version 1.0.0
 * @compliance WCAG 2.1 AA, FERPA, COPPA
 * @author School Management System Team
 */

import React, { // v18.2.0
  useState,
  useEffect,
  useMemo,
  useCallback
} from 'react';
import clsx from 'clsx'; // v2.0.0

// Internal imports for PWA functionality and educational compliance
import { useOfflineContext } from '../../../contexts/OfflineContext';
import { useSyncStatus } from '../../../hooks/useSyncStatus';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { 
  OfflineIcon, 
  SyncIcon, 
  NotificationIcon 
} from '../../../assets/icons';
import { 
  formatDuration, 
  formatRelativeTime 
} from '../../../utils/dateTime';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Update interval for offline indicator status refresh in milliseconds
const OFFLINE_INDICATOR_UPDATE_INTERVAL = 3000;

// Blink animation interval for emergency mode indicator in milliseconds  
const EMERGENCY_MODE_BLINK_INTERVAL = 1000;

// Delay before showing detailed offline status tooltip in milliseconds
const TOOLTIP_DELAY = 1000;

// Debounce for screen reader status announcements in milliseconds
const ACCESSIBILITY_ANNOUNCEMENT_DEBOUNCE = 5000;

// Color palette for offline status indicators
const OFFLINE_COLORS = {
  online: '#4CAF50',
  offline: '#F44336', 
  syncing: '#2196F3',
  emergency: '#FF5722'
};

// Educational role-specific offline messages
const EDUCATIONAL_OFFLINE_MESSAGES = {
  principal: 'School operations available offline',
  teacher: 'Classroom management available offline',
  supply_officer: 'Inventory tracking available offline',
  district_admin: 'District oversight available offline'
};

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Display variant options for offline indicator with different levels of information density
 */
export type OfflineIndicatorVariant = 'compact' | 'standard' | 'detailed';

/**
 * Offline status information interface for component state management
 */
export interface OfflineStatus {
  isOffline: boolean;
  offlineDuration: number;
  emergencyMode: boolean;
  connectionQuality: string;
  syncStatus: any; // From useSyncStatus hook
  capabilities: string[];
  canOperate: boolean;
}

/**
 * Comprehensive tooltip information structure for detailed offline status display
 */
export interface OfflineTooltipInfo {
  title: string;
  description: string;
  capabilities: string[];
  syncInfo: {
    status: string;
    pendingCount: number;
    lastSync: string | null;
  };
  emergencyInfo: {
    active: boolean;
    reason?: string;
    activatedAt?: string;
  };
  recommendations: string[];
  educationalContext: {
    role: string;
    schoolOperations: string[];
    workflowGuidance: string[];
  };
}

/**
 * Educational context interface for offline indicator customization
 */
export interface EducationalOfflineContext {
  userRole: 'principal' | 'teacher' | 'supply_officer' | 'district_admin';
  schoolId: string;
  academicYear: string;
  operationalMode: 'normal' | 'limited' | 'emergency';
  priorityWorkflows: string[];
  availableFeatures: string[];
}

/**
 * Props interface for OfflineIndicator component with comprehensive configuration options
 */
export interface OfflineIndicatorProps {
  /** Display variant controlling information density and space usage */
  variant?: OfflineIndicatorVariant;
  /** Whether to show offline duration in the indicator */
  showDuration?: boolean;
  /** Whether to display available offline capabilities */
  showCapabilities?: boolean;
  /** Whether to show synchronization status information */
  showSyncStatus?: boolean;
  /** Whether to display network connection quality indicator */
  showConnectionQuality?: boolean;
  /** Whether the indicator should respond to user interactions */
  interactive?: boolean;
  /** Whether to enable detailed tooltip on hover/focus */
  enableTooltip?: boolean;
  /** Whether to enable animations and transitions */
  enableAnimations?: boolean;
  /** Position context for styling and layout adaptations */
  position?: 'header' | 'sidebar' | 'floating' | 'inline';
  /** Educational context for role-based customization */
  educationalContext?: EducationalOfflineContext;
  /** Callback function when offline status changes */
  onStatusChange?: (status: OfflineStatus) => void;
  /** Callback function when emergency mode changes */
  onEmergencyModeChange?: (enabled: boolean) => void;
  /** Callback function to trigger manual synchronization */
  onSyncTrigger?: () => void;
  /** Additional CSS class names for styling customization */
  className?: string;
  /** Test identifier for automated testing */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Determines the appropriate icon component based on current offline status, sync state,
 * and emergency mode for educational context awareness
 */
function getOfflineStatusIcon(
  isOffline: boolean,
  isSyncing: boolean,
  emergencyMode: boolean,
  connectionQuality: string
): React.ComponentType<React.SVGProps<SVGSVGElement>> {
  // Check emergency mode status and return notification icon with critical styling
  if (emergencyMode) {
    return NotificationIcon;
  }

  // Check sync status and return sync icon with animation for active synchronization  
  if (isSyncing) {
    return SyncIcon;
  }

  // Check offline status and return offline icon for disconnected state
  if (isOffline) {
    return OfflineIcon;
  }

  // Check connection quality and return appropriate status icon with quality indicator
  if (connectionQuality === 'slow') {
    return SyncIcon; // Indicates slower connection
  }

  // Default to standard offline icon for unknown states with fallback styling
  return OfflineIcon;
}

/**
 * Generates role-specific and educational context-aware status message for current offline state
 * with accessibility support and detailed capability information
 */
function getOfflineStatusMessage(
  isOffline: boolean,
  emergencyMode: boolean,
  offlineDurationHuman: string,
  offlineCapabilities: string[],
  userRole: string,
  canOperate: boolean
): string {
  // Generate base connectivity status message with clear online/offline indication
  let baseMessage = isOffline ? 'Working offline' : 'Connected';

  // Add role-specific offline capabilities information for educational context
  const roleMessage = EDUCATIONAL_OFFLINE_MESSAGES[userRole as keyof typeof EDUCATIONAL_OFFLINE_MESSAGES] 
    || 'Educational operations available offline';

  // Include offline duration for temporal awareness and operational planning
  const durationMessage = isOffline && offlineDurationHuman 
    ? ` for ${offlineDurationHuman}` 
    : '';

  // Add emergency mode information with critical status indicators if applicable
  const emergencyMessage = emergencyMode 
    ? ' - Emergency mode active' 
    : '';

  // Format accessibility-friendly message with screen reader compatibility
  const operationalStatus = canOperate 
    ? ` - ${roleMessage}` 
    : ' - Limited functionality';

  // Include actionable information and available offline features for user guidance
  const capabilitiesHint = isOffline && offlineCapabilities.length > 0
    ? ` (${offlineCapabilities.length} features available)`
    : '';

  return `${baseMessage}${durationMessage}${emergencyMessage}${operationalStatus}${capabilitiesHint}`;
}

/**
 * Compiles comprehensive offline status information for tooltip display including capabilities,
 * sync status, and educational context with role-based filtering
 */
function getDetailedOfflineInfo(
  educationalContext: EducationalOfflineContext | null,
  offlineCapabilities: string[],
  pendingOperationsCount: number,
  lastSyncTime: number | null,
  emergencyMode: boolean
): OfflineTooltipInfo {
  const userRole = educationalContext?.userRole || 'teacher';

  // Compile basic offline status information with connectivity and duration data
  const title = emergencyMode ? 'Emergency Mode Active' : 'Offline Status';
  const description = emergencyMode 
    ? 'Critical operations only - network connectivity issues detected'
    : 'System operating in offline mode with full educational functionality';

  // Filter and organize offline capabilities based on user role and educational context
  const filteredCapabilities = offlineCapabilities.filter(capability => {
    // Role-based capability filtering logic
    switch (userRole) {
      case 'principal':
        return ['student_management', 'staff_oversight', 'reports', 'emergency_procedures'].some(allowed => 
          capability.toLowerCase().includes(allowed));
      case 'teacher':
        return ['attendance', 'grading', 'student_records', 'class_management'].some(allowed =>
          capability.toLowerCase().includes(allowed));
      case 'supply_officer':
        return ['inventory', 'allocations', 'tracking', 'documentation'].some(allowed =>
          capability.toLowerCase().includes(allowed));
      case 'district_admin':
        return ['oversight', 'reports', 'compliance', 'system_admin'].some(allowed =>
          capability.toLowerCase().includes(allowed));
      default:
        return true;
    }
  });

  // Generate sync status information with pending operations and last sync details
  const syncInfo = {
    status: pendingOperationsCount > 0 ? 'Pending sync' : 'Up to date',
    pendingCount: pendingOperationsCount,
    lastSync: lastSyncTime ? formatRelativeTime(new Date(lastSyncTime)) : null
  };

  // Add emergency mode information with critical status indicators and recommendations
  const emergencyInfo = {
    active: emergencyMode,
    reason: emergencyMode ? 'Network connectivity issues' : undefined,
    activatedAt: emergencyMode ? formatRelativeTime(new Date()) : undefined
  };

  // Format educational workflow information with role-specific operational guidance
  const recommendations = [];
  if (emergencyMode) {
    recommendations.push('Focus on critical educational operations only');
    recommendations.push('Document important changes for later sync');
  } else if (pendingOperationsCount > 0) {
    recommendations.push('Data will sync automatically when online');
    recommendations.push(`${pendingOperationsCount} operations waiting to sync`);
  } else {
    recommendations.push('All educational features available offline');
    recommendations.push('Data is up to date and secure');
  }

  // Create comprehensive tooltip data structure with accessibility metadata
  return {
    title,
    description,
    capabilities: filteredCapabilities,
    syncInfo,
    emergencyInfo,
    recommendations,
    educationalContext: {
      role: userRole,
      schoolOperations: educationalContext?.priorityWorkflows || [],
      workflowGuidance: [
        'Continue normal educational operations',
        'Data will be preserved and synchronized',
        'All offline capabilities fully functional'
      ]
    }
  };
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive offline status indicator component with educational context awareness,
 * role-based information display, and accessibility-first design for PWA offline-first
 * school management operations
 */
export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  variant = 'standard',
  showDuration = true,
  showCapabilities = true,
  showSyncStatus = true,
  showConnectionQuality = false,
  interactive = true,
  enableTooltip = true,
  enableAnimations = true,
  position = 'header',
  educationalContext,
  onStatusChange,
  onEmergencyModeChange,
  onSyncTrigger,
  className = '',
  testId = 'offline-indicator'
}) => {
  // =============================================================================
  // CONTEXT AND STATE MANAGEMENT
  // =============================================================================

  // Core offline context with educational awareness
  const {
    isOffline,
    isOnline,
    offlineDuration,
    offlineDurationHuman,
    emergencyMode,
    networkStatus,
    connectionQuality,
    canOperate,
    offlineCapabilities,
    educationalContext: contextEducationalContext
  } = useOfflineContext();

  // Sync status monitoring for offline indicator integration
  const {
    syncStatus,
    isSyncing,
    pendingOperations,
    lastSyncTime
  } = useSyncStatus();

  // User authentication for role-based offline indicator customization
  const { user, isAuthenticated } = useAuth();

  // Theme context integration for offline indicator styling and accessibility
  const { currentTheme, isDarkMode } = useTheme();

  // Component internal state for user interactions and tooltip management
  const [isExpanded, setIsExpanded] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [lastAnnouncementTime, setLastAnnouncementTime] = useState(0);

  // =============================================================================
  // COMPUTED VALUES AND MEMOIZATION
  // =============================================================================

  // Memoized educational context with fallback to props or default
  const effectiveEducationalContext = useMemo(() => {
    return educationalContext || contextEducationalContext || {
      userRole: user?.role || 'teacher',
      schoolId: user?.schoolId || 'default',
      academicYear: new Date().getFullYear().toString(),
      operationalMode: emergencyMode ? 'emergency' : 'normal',
      priorityWorkflows: [],
      availableFeatures: offlineCapabilities || []
    } as EducationalOfflineContext;
  }, [educationalContext, contextEducationalContext, user, emergencyMode, offlineCapabilities]);

  // Memoized offline status object for external communication
  const currentOfflineStatus = useMemo<OfflineStatus>(() => ({
    isOffline,
    offlineDuration,
    emergencyMode,
    connectionQuality,
    syncStatus,
    capabilities: offlineCapabilities,
    canOperate
  }), [isOffline, offlineDuration, emergencyMode, connectionQuality, syncStatus, offlineCapabilities, canOperate]);

  // Memoized status icon component based on current state
  const StatusIcon = useMemo(() => {
    return getOfflineStatusIcon(isOffline, isSyncing, emergencyMode, connectionQuality);
  }, [isOffline, isSyncing, emergencyMode, connectionQuality]);

  // Memoized status message for accessibility and display
  const statusMessage = useMemo(() => {
    return getOfflineStatusMessage(
      isOffline,
      emergencyMode,
      offlineDurationHuman,
      offlineCapabilities,
      effectiveEducationalContext.userRole,
      canOperate
    );
  }, [isOffline, emergencyMode, offlineDurationHuman, offlineCapabilities, effectiveEducationalContext.userRole, canOperate]);

  // Memoized detailed tooltip information
  const tooltipInfo = useMemo(() => {
    if (!enableTooltip) return null;
    
    return getDetailedOfflineInfo(
      effectiveEducationalContext,
      offlineCapabilities,
      pendingOperations.length,
      lastSyncTime,
      emergencyMode
    );
  }, [enableTooltip, effectiveEducationalContext, offlineCapabilities, pendingOperations.length, lastSyncTime, emergencyMode]);

  // =============================================================================
  // CALLBACK FUNCTIONS
  // =============================================================================

  /**
   * Handles user interaction with offline indicator for expanded status display,
   * sync triggers, and educational workflow assistance
   */
  const handleStatusClick = useCallback(() => {
    if (!interactive) return;

    // Toggle expanded status display state for detailed information visibility
    setIsExpanded(prev => !prev);

    // Check user permissions for manual sync operations and educational data access
    if (onSyncTrigger && isAuthenticated && pendingOperations.length > 0) {
      onSyncTrigger();
    }

    // Update accessibility announcements for screen reader users with status changes
    announceStatusChange(statusMessage, true);

    // Log user interaction for educational usage analytics and workflow tracking
    console.debug('Offline indicator interaction:', {
      userId: user?.id,
      role: effectiveEducationalContext.userRole,
      status: currentOfflineStatus,
      timestamp: Date.now()
    });
  }, [interactive, onSyncTrigger, isAuthenticated, pendingOperations.length, statusMessage, user?.id, effectiveEducationalContext.userRole, currentOfflineStatus]);

  /**
   * Announces offline status changes to screen readers with debouncing to prevent
   * excessive announcements while maintaining accessibility compliance
   */
  const announceStatusChange = useCallback((
    newStatus: string,
    isImportant: boolean = false
  ) => {
    const now = Date.now();
    
    // Check if announcement debounce period has elapsed to prevent spam
    if (!isImportant && now - lastAnnouncementTime < ACCESSIBILITY_ANNOUNCEMENT_DEBOUNCE) {
      return;
    }

    // Determine announcement priority based on status importance and user needs
    const priority = emergencyMode || isImportant ? 'assertive' : 'polite';

    // Create accessible announcement message with educational context and clear language
    const announcement = `Offline status: ${newStatus}`;

    // Use aria-live region to announce status changes to assistive technologies
    const announceElement = document.createElement('div');
    announceElement.setAttribute('aria-live', priority);
    announceElement.setAttribute('aria-atomic', 'true');
    announceElement.className = 'sr-only';
    announceElement.textContent = announcement;
    
    document.body.appendChild(announceElement);
    
    // Clean up announcement element after brief delay
    setTimeout(() => {
      if (document.body.contains(announceElement)) {
        document.body.removeChild(announceElement);
      }
    }, 1000);

    // Update debounce timer to manage announcement frequency for optimal user experience
    setLastAnnouncementTime(now);
  }, [lastAnnouncementTime, emergencyMode]);

  // =============================================================================
  // EFFECT HOOKS
  // =============================================================================

  // Monitor offline status changes for external notifications
  useEffect(() => {
    if (onStatusChange) {
      onStatusChange(currentOfflineStatus);
    }
  }, [currentOfflineStatus, onStatusChange]);

  // Monitor emergency mode changes for external notifications
  useEffect(() => {
    if (onEmergencyModeChange) {
      onEmergencyModeChange(emergencyMode);
    }
  }, [emergencyMode, onEmergencyModeChange]);

  // Accessibility announcements for status changes
  useEffect(() => {
    announceStatusChange(statusMessage);
  }, [statusMessage, announceStatusChange]);

  // Periodic status updates for real-time information
  useEffect(() => {
    if (!enableAnimations) return;

    const interval = setInterval(() => {
      // Trigger re-render for time-based updates
      setLastAnnouncementTime(prev => prev); // Force re-render without changing state
    }, OFFLINE_INDICATOR_UPDATE_INTERVAL);

    return () => clearInterval(interval);
  }, [enableAnimations]);

  // =============================================================================
  // STYLING AND CLASSES
  // =============================================================================

  // Base component classes with responsive design and accessibility
  const baseClasses = clsx(
    'offline-indicator',
    'flex items-center gap-2',
    'transition-all duration-200',
    {
      // Variant-specific styling
      'text-xs': variant === 'compact',
      'text-sm': variant === 'standard', 
      'text-base': variant === 'detailed',
      
      // Position-specific styling
      'px-2 py-1': position === 'header',
      'px-3 py-2': position === 'sidebar',
      'fixed bottom-4 right-4 px-4 py-3 rounded-lg shadow-lg': position === 'floating',
      'inline-flex': position === 'inline',
      
      // Interactive states
      'cursor-pointer hover:opacity-80': interactive,
      'select-none': interactive,
      
      // Theme adaptations
      'text-white': isDarkMode,
      'text-gray-900': !isDarkMode,
      
      // Accessibility enhancements
      'focus:outline-none focus:ring-2 focus:ring-blue-500': interactive,
      'focus:ring-offset-2': interactive && !isDarkMode,
      
      // Animation states
      'animate-pulse': enableAnimations && isSyncing,
      'animate-blink': enableAnimations && emergencyMode
    },
    className
  );

  // Status indicator dot classes with color coding
  const statusDotClasses = clsx(
    'w-3 h-3 rounded-full flex-shrink-0',
    'transition-colors duration-200',
    {
      // Status-based colors matching UI specification
      'bg-green-500': isOnline && !isSyncing && !emergencyMode, // Connected
      'bg-red-500': isOffline && !emergencyMode, // Working offline
      'bg-blue-500': isSyncing, // Syncing data
      'bg-orange-500': emergencyMode, // Emergency mode
      
      // Animation for emergency mode
      'animate-pulse': enableAnimations && emergencyMode
    }
  );

  // Icon classes for proper sizing and theming
  const iconClasses = clsx(
    'w-4 h-4 flex-shrink-0',
    {
      'text-green-500': isOnline && !isSyncing && !emergencyMode,
      'text-red-500': isOffline && !emergencyMode,
      'text-blue-500': isSyncing,
      'text-orange-500': emergencyMode,
      'animate-spin': enableAnimations && isSyncing
    }
  );

  // =============================================================================
  // RENDER COMPONENT
  // =============================================================================

  return (
    <div
      className={baseClasses}
      onClick={handleStatusClick}
      onKeyDown={(e) => {
        if (interactive && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleStatusClick();
        }
      }}
      role={interactive ? 'button' : 'status'}
      tabIndex={interactive ? 0 : -1}
      aria-label={statusMessage}
      aria-expanded={interactive ? isExpanded : undefined}
      aria-describedby={enableTooltip ? `${testId}-tooltip` : undefined}
      data-testid={testId}
    >
      {/* Status Indicator Dot */}
      <div className={statusDotClasses} aria-hidden="true" />
      
      {/* Status Icon */}
      <StatusIcon className={iconClasses} aria-hidden="true" />
      
      {/* Status Text Content */}
      <div className="flex flex-col min-w-0">
        {/* Primary Status Message */}
        <span className="font-medium truncate">
          {variant === 'compact' 
            ? (isOffline ? 'Offline' : 'Online')
            : statusMessage.split(' - ')[0]
          }
        </span>
        
        {/* Additional Information for Standard and Detailed Variants */}
        {variant !== 'compact' && (
          <>
            {/* Duration Display */}
            {showDuration && isOffline && offlineDurationHuman && (
              <span className="text-xs opacity-75 truncate">
                for {offlineDurationHuman}
              </span>
            )}
            
            {/* Sync Status */}
            {showSyncStatus && isSyncing && (
              <span className="text-xs text-blue-600 dark:text-blue-400 truncate">
                Syncing {pendingOperations.length} items...
              </span>
            )}
            
            {/* Connection Quality */}
            {showConnectionQuality && !isOffline && connectionQuality && (
              <span className="text-xs opacity-75 truncate">
                {connectionQuality} connection
              </span>
            )}
            
            {/* Capabilities Hint */}
            {showCapabilities && isOffline && offlineCapabilities.length > 0 && (
              <span className="text-xs text-green-600 dark:text-green-400 truncate">
                {offlineCapabilities.length} features available
              </span>
            )}
          </>
        )}
      </div>
      
      {/* Detailed Tooltip for Enhanced Information */}
      {enableTooltip && tooltipInfo && isExpanded && (
        <div
          id={`${testId}-tooltip`}
          className="absolute z-50 top-full left-0 mt-2 p-4 bg-white dark:bg-gray-800 
                     border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg
                     min-w-80 max-w-sm"
          role="tooltip"
          aria-live="polite"
        >
          {/* Tooltip Title */}
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
            {tooltipInfo.title}
          </h3>
          
          {/* Tooltip Description */}
          <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
            {tooltipInfo.description}
          </p>
          
          {/* Available Capabilities */}
          {tooltipInfo.capabilities.length > 0 && (
            <div className="mb-3">
              <h4 className="text-xs font-medium text-gray-900 dark:text-white mb-1">
                Available Features:
              </h4>
              <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                {tooltipInfo.capabilities.slice(0, 3).map((capability, index) => (
                  <li key={index} className="flex items-center gap-1">
                    <span className="w-1 h-1 bg-green-500 rounded-full flex-shrink-0"></span>
                    {capability}
                  </li>
                ))}
                {tooltipInfo.capabilities.length > 3 && (
                  <li className="text-gray-500 dark:text-gray-500">
                    +{tooltipInfo.capabilities.length - 3} more
                  </li>
                )}
              </ul>
            </div>
          )}
          
          {/* Sync Information */}
          {tooltipInfo.syncInfo && (
            <div className="mb-3">
              <h4 className="text-xs font-medium text-gray-900 dark:text-white mb-1">
                Sync Status:
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {tooltipInfo.syncInfo.status}
                {tooltipInfo.syncInfo.lastSync && (
                  <span className="block">Last sync: {tooltipInfo.syncInfo.lastSync}</span>
                )}
              </p>
            </div>
          )}
          
          {/* Recommendations */}
          {tooltipInfo.recommendations.length > 0 && (
            <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
              <h4 className="text-xs font-medium text-gray-900 dark:text-white mb-2">
                Recommendations:
              </h4>
              <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                {tooltipInfo.recommendations.slice(0, 2).map((rec, index) => (
                  <li key={index}>• {rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// =============================================================================
// EXPORTS AND TYPE DEFINITIONS
// =============================================================================

export default OfflineIndicator;

// Export all related types for external consumption
export type {
  OfflineIndicatorVariant,
  OfflineStatus,
  OfflineTooltipInfo,
  EducationalOfflineContext,
  OfflineIndicatorProps
};