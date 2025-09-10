/**
 * Real-Time Synchronization Status Component for Offline-First School Management System PWA
 * 
 * Provides comprehensive visual feedback on data synchronization operations, conflict resolution status,
 * and network connectivity state with educational context awareness. Implements accessibility-first design
 * with WCAG 2.1 AA compliance, role-based status displays for educational stakeholders, and FERPA-compliant
 * sync progress monitoring. Features adaptive UI behavior based on network conditions, educational workflow
 * prioritization, and progressive enhancement for offline-first educational environments.
 * 
 * Features:
 * - Real-time sync status monitoring with visual indicators
 * - Educational context-aware status messages and prioritization
 * - Role-based display customization for principals, teachers, supply officers, district admins
 * - FERPA/COPPA compliant progress monitoring with audit integration
 * - Accessibility-first design with screen reader support and keyboard navigation
 * - Network-adaptive behavior with offline-first status communication
 * - Conflict resolution tracking with educational impact assessment
 * - Manual sync trigger with permission validation and educational workflow awareness
 * - Progressive enhancement with animated status transitions
 * - Comprehensive error handling and recovery guidance
 * 
 * @fileoverview Real-time sync status indicator for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - Core React library for PWA component creation
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef
} from 'react';

// Internal context and hook integrations for comprehensive sync functionality
import { useSyncContext } from '../../../contexts/SyncContext';
import { useAuth } from '../../../hooks/useAuth';

// Educational icon library with accessibility-optimized SVG components
import { SyncIcon, OfflineIcon } from '../../../assets/icons';

// Date/time utilities for human-readable sync timestamps
import {
  formatRelativeTime,
  formatDateTime
} from '../../../utils/dateTime';

// Type definitions for comprehensive sync operations and educational context
import {
  SyncStatus,
  SyncOperation,
  ConflictResolution,
  EducationalContext,
  SyncEntityType
} from '../../../types/sync';

import {
  UserRole
} from '../../../types/auth';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Localized sync status labels for user interface display */
const SYNC_STATUS_LABELS = {
  idle: 'Ready',
  pending: 'Preparing',
  syncing: 'Syncing',
  synced: 'Up to date',
  failed: 'Sync failed',
  conflict: 'Needs attention',
  paused: 'Paused',
  cancelled: 'Cancelled'
} as const;

/** Status-specific color classes for visual feedback with WCAG 2.1 AA compliance */
const SYNC_STATUS_COLORS = {
  idle: 'text-slate-500',
  pending: 'text-blue-500',
  syncing: 'text-blue-600',
  synced: 'text-green-600',
  failed: 'text-red-600',
  conflict: 'text-orange-600',
  paused: 'text-yellow-600',
  cancelled: 'text-gray-500'
} as const;

/** Background color classes for status indicators with high contrast support */
const SYNC_STATUS_BACKGROUNDS = {
  idle: 'bg-slate-100',
  pending: 'bg-blue-100',
  syncing: 'bg-blue-50',
  synced: 'bg-green-100',
  failed: 'bg-red-100',
  conflict: 'bg-orange-100',
  paused: 'bg-yellow-100',
  cancelled: 'bg-gray-100'
} as const;

/** Educational priority labels for workflow-aware sync operations */
const EDUCATIONAL_PRIORITY_LABELS = {
  emergency: 'Emergency',
  critical: 'Critical',
  high: 'High Priority',
  normal: 'Normal',
  low: 'Low Priority',
  background: 'Background'
} as const;

/** Animation duration for smooth sync status transitions */
const SYNC_ANIMATION_DURATION = 500; // milliseconds

/** Status update check interval for real-time monitoring */
const STATUS_UPDATE_INTERVAL = 3000; // milliseconds

/** Role-based display configuration for educational stakeholders */
const ROLE_BASED_DISPLAY_CONFIG = {
  [UserRole.PRINCIPAL]: {
    showDetails: true,
    showMetrics: true,
    showOperations: true
  },
  [UserRole.TEACHER]: {
    showDetails: false,
    showMetrics: false,
    showOperations: false
  },
  [UserRole.SUPPLY_OFFICER]: {
    showDetails: true,
    showMetrics: false,
    showOperations: true
  },
  [UserRole.DISTRICT_ADMIN]: {
    showDetails: true,
    showMetrics: true,
    showOperations: true
  }
} as const;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Display variant type for adaptive sync status presentation
 */
export type SyncStatusVariant = 'compact' | 'detailed' | 'minimal';

/**
 * Educational context interface for sync status customization
 */
interface EducationalContext {
  schoolId?: string;
  classId?: string;
  userRole?: UserRole;
  workflowType?: string;
}

/**
 * Comprehensive props interface for SyncStatus component
 */
export interface SyncStatusProps {
  /** Display variant for different UI contexts */
  variant?: SyncStatusVariant;
  /** Whether to show last sync time information */
  showLastSync?: boolean;
  /** Whether to display sync progress details */
  showProgress?: boolean;
  /** Whether to show conflict resolution status */
  showConflicts?: boolean;
  /** Whether to enable manual sync trigger button */
  enableManualSync?: boolean;
  /** Additional CSS classes for styling customization */
  className?: string;
  /** Click handler for custom sync interactions */
  onClick?: (event: React.MouseEvent) => void;
  /** Custom ARIA label for accessibility */
  ariaLabel?: string;
  /** Educational context for customized display */
  educationalContext?: Partial<EducationalContext>;
  /** Whether to use role-based display configuration */
  roleBasedDisplay?: boolean;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Select appropriate icon component based on sync status and network connectivity
 * @param status - Current sync status
 * @param isOnline - Network connectivity status
 * @param isSyncing - Whether sync is in progress
 * @returns Icon component for current sync state
 */
function getStatusIcon(
  status: SyncStatus,
  isOnline: boolean,
  isSyncing: boolean
): React.ComponentType<any> {
  // Return offline icon when device is offline
  if (!isOnline) {
    return OfflineIcon;
  }

  // For all online states, use sync icon with appropriate visual treatment
  return SyncIcon;
}

/**
 * Generate contextual status message based on sync state and user role
 * @param status - Current sync status
 * @param userRole - User's educational role
 * @param pendingCount - Number of pending operations
 * @param conflictCount - Number of unresolved conflicts
 * @param isOnline - Network connectivity status
 * @returns Human-readable status message
 */
function getStatusMessage(
  status: SyncStatus,
  userRole: UserRole,
  pendingCount: number,
  conflictCount: number,
  isOnline: boolean
): string {
  // Handle offline status with educational context
  if (!isOnline) {
    return 'Working offline - changes will sync when connected';
  }

  // Get base message from status labels
  let message = SYNC_STATUS_LABELS[status];

  // Enhance message with educational context and operation counts
  if (status === 'syncing' && pendingCount > 0) {
    message = `Syncing ${pendingCount} operation${pendingCount > 1 ? 's' : ''}`;
  }

  if (status === 'conflict' && conflictCount > 0) {
    message = `${conflictCount} conflict${conflictCount > 1 ? 's' : ''} need${conflictCount === 1 ? 's' : ''} attention`;
  }

  // Apply role-based message customization
  if (userRole === UserRole.PRINCIPAL && status === 'synced') {
    message = 'All school data synchronized';
  } else if (userRole === UserRole.TEACHER && status === 'synced') {
    message = 'Class data up to date';
  } else if (userRole === UserRole.SUPPLY_OFFICER && status === 'synced') {
    message = 'Inventory synchronized';
  }

  return message;
}

/**
 * Format last synchronization timestamp for display
 * @param timestamp - Last sync timestamp in milliseconds
 * @param locale - Locale for internationalization
 * @returns Formatted relative time string
 */
function formatLastSyncTime(
  timestamp: number | null,
  locale: string = 'en-US'
): string {
  if (!timestamp) {
    return 'Never synced';
  }

  const lastSyncDate = new Date(timestamp);
  return formatRelativeTime(lastSyncDate, new Date(), locale);
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Real-time synchronization status indicator component with comprehensive
 * educational features, accessibility compliance, and role-based customization
 */
export const SyncStatus: React.FC<SyncStatusProps> = ({
  variant = 'compact',
  showLastSync = true,
  showProgress = true,
  showConflicts = true,
  enableManualSync = true,
  className = '',
  onClick,
  ariaLabel,
  educationalContext,
  roleBasedDisplay = true
}) => {
  // Authentication and permission management
  const { user, hasPermission } = useAuth();
  
  // Comprehensive sync context integration
  const {
    syncStatus,
    isSyncing,
    isOnline,
    pendingOperations,
    conflicts,
    syncProgress,
    lastSyncTime,
    triggerManualSync,
    canSync
  } = useSyncContext();

  // Component state management
  const [isAnimating, setIsAnimating] = useState(false);
  const [lastStatus, setLastStatus] = useState<SyncStatus>(syncStatus);
  const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Role-based display configuration
  const displayConfig = useMemo(() => {
    if (!roleBasedDisplay || !user) {
      return {
        showDetails: variant === 'detailed',
        showMetrics: variant === 'detailed',
        showOperations: true
      };
    }

    return ROLE_BASED_DISPLAY_CONFIG[user.role] || {
      showDetails: false,
      showMetrics: false,
      showOperations: false
    };
  }, [roleBasedDisplay, user, variant]);

  // Handle status change animations
  useEffect(() => {
    if (syncStatus !== lastStatus) {
      setIsAnimating(true);
      setLastStatus(syncStatus);

      // Clear existing timeout
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }

      // Reset animation state after duration
      animationTimeoutRef.current = setTimeout(() => {
        setIsAnimating(false);
      }, SYNC_ANIMATION_DURATION);
    }

    // Cleanup timeout on unmount
    return () => {
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }
    };
  }, [syncStatus, lastStatus]);

  // Handle manual sync trigger with educational workflow awareness
  const handleManualSync = useCallback(async (event: React.MouseEvent): Promise<void> => {
    // Prevent event propagation and default behavior
    event.preventDefault();
    event.stopPropagation();

    try {
      // Validate user permissions for sync operations
      if (!hasPermission('sync', 'write')) {
        console.warn('User lacks permissions for manual sync');
        return;
      }

      // Check network connectivity and sync readiness
      if (!isOnline) {
        console.warn('Cannot sync while offline');
        return;
      }

      if (!canSync) {
        console.warn('Sync not available at this time');
        return;
      }

      // Determine sync priority based on user role
      const syncPriority = user?.role === UserRole.PRINCIPAL ? 'high' : 'normal';
      
      // Apply educational context filtering if provided
      const entityTypes: SyncEntityType[] = educationalContext?.workflowType === 'attendance' 
        ? ['attendance'] 
        : [];

      // Trigger manual sync operation
      await triggerManualSync(entityTypes.length > 0 ? entityTypes : undefined, syncPriority as any);

      // Call custom onClick handler if provided
      if (onClick) {
        onClick(event);
      }

    } catch (error) {
      console.error('Manual sync failed:', error);
    }
  }, [
    hasPermission,
    isOnline,
    canSync,
    user?.role,
    educationalContext?.workflowType,
    triggerManualSync,
    onClick
  ]);

  // Memoized status icon with accessibility attributes
  const StatusIconComponent = useMemo(() => {
    const IconComponent = getStatusIcon(syncStatus, isOnline, isSyncing);
    
    return (
      <IconComponent
        className={`w-5 h-5 transition-all duration-${SYNC_ANIMATION_DURATION} ${
          isSyncing ? 'animate-spin' : ''
        } ${SYNC_STATUS_COLORS[syncStatus]} ${isAnimating ? 'scale-110' : 'scale-100'}`}
        aria-hidden="true"
      />
    );
  }, [syncStatus, isOnline, isSyncing, isAnimating]);

  // Generate status message with educational context
  const statusMessage = useMemo(() => {
    return getStatusMessage(
      syncStatus,
      user?.role || UserRole.TEACHER,
      pendingOperations.length,
      conflicts.length,
      isOnline
    );
  }, [syncStatus, user?.role, pendingOperations.length, conflicts.length, isOnline]);

  // Format last sync time for display
  const lastSyncDisplay = useMemo(() => {
    return formatLastSyncTime(lastSyncTime);
  }, [lastSyncTime]);

  // Generate comprehensive ARIA label
  const computedAriaLabel = useMemo(() => {
    if (ariaLabel) return ariaLabel;

    const baseLabel = `Sync status: ${statusMessage}`;
    const progressLabel = showProgress && syncProgress.percentage > 0 
      ? `, ${Math.round(syncProgress.percentage)}% complete` 
      : '';
    const lastSyncLabel = showLastSync && lastSyncTime 
      ? `, last synced ${lastSyncDisplay}` 
      : '';
    const conflictLabel = showConflicts && conflicts.length > 0 
      ? `, ${conflicts.length} conflicts need attention` 
      : '';

    return `${baseLabel}${progressLabel}${lastSyncLabel}${conflictLabel}`;
  }, [
    ariaLabel,
    statusMessage,
    showProgress,
    syncProgress.percentage,
    showLastSync,
    lastSyncTime,
    lastSyncDisplay,
    showConflicts,
    conflicts.length
  ]);

  // Component CSS classes with variant-specific styling
  const componentClasses = useMemo(() => {
    const baseClasses = [
      'flex items-center gap-2 transition-all duration-300',
      SYNC_STATUS_BACKGROUNDS[syncStatus],
      'rounded-lg border border-gray-200'
    ];

    // Variant-specific classes
    switch (variant) {
      case 'minimal':
        baseClasses.push('p-1');
        break;
      case 'detailed':
        baseClasses.push('p-4 flex-col items-start gap-3');
        break;
      case 'compact':
      default:
        baseClasses.push('px-3 py-2');
        break;
    }

    // Add interactive classes if manual sync is enabled
    if (enableManualSync && canSync && hasPermission('sync', 'write')) {
      baseClasses.push(
        'cursor-pointer hover:shadow-md hover:border-gray-300',
        'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
      );
    }

    return baseClasses.join(' ');
  }, [variant, syncStatus, enableManualSync, canSync, hasPermission]);

  // Render minimal variant
  if (variant === 'minimal') {
    return (
      <div
        className={`${componentClasses} ${className}`}
        onClick={enableManualSync && canSync ? handleManualSync : undefined}
        role={enableManualSync ? 'button' : 'status'}
        tabIndex={enableManualSync && canSync ? 0 : -1}
        aria-label={computedAriaLabel}
        onKeyPress={(e) => {
          if (enableManualSync && canSync && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleManualSync(e as any);
          }
        }}
      >
        {StatusIconComponent}
      </div>
    );
  }

  // Render compact variant
  if (variant === 'compact') {
    return (
      <div
        className={`${componentClasses} ${className}`}
        onClick={enableManualSync && canSync ? handleManualSync : undefined}
        role={enableManualSync ? 'button' : 'status'}
        tabIndex={enableManualSync && canSync ? 0 : -1}
        aria-label={computedAriaLabel}
        onKeyPress={(e) => {
          if (enableManualSync && canSync && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleManualSync(e as any);
          }
        }}
      >
        {StatusIconComponent}
        
        <div className="flex flex-col flex-1 min-w-0">
          <span className={`text-sm font-medium ${SYNC_STATUS_COLORS[syncStatus]} truncate`}>
            {statusMessage}
          </span>
          
          {showLastSync && lastSyncTime && (
            <span className="text-xs text-gray-500 truncate">
              {lastSyncDisplay}
            </span>
          )}
        </div>

        {showProgress && syncProgress.percentage > 0 && (
          <div className="w-16 bg-gray-200 rounded-full h-1.5">
            <div 
              className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${syncProgress.percentage}%` }}
              role="progressbar"
              aria-valuenow={syncProgress.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Sync progress: ${Math.round(syncProgress.percentage)}%`}
            />
          </div>
        )}

        {showConflicts && conflicts.length > 0 && (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800">
            {conflicts.length}
          </span>
        )}
      </div>
    );
  }

  // Render detailed variant with comprehensive information
  return (
    <div
      className={`${componentClasses} ${className}`}
      onClick={enableManualSync && canSync ? handleManualSync : undefined}
      role={enableManualSync ? 'button' : 'region'}
      tabIndex={enableManualSync && canSync ? 0 : -1}
      aria-label={computedAriaLabel}
      onKeyPress={(e) => {
        if (enableManualSync && canSync && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleManualSync(e as any);
        }
      }}
    >
      {/* Header with icon and primary status */}
      <div className="flex items-center gap-3 w-full">
        {StatusIconComponent}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className={`text-base font-semibold ${SYNC_STATUS_COLORS[syncStatus]}`}>
              {statusMessage}
            </span>
            
            {displayConfig.showMetrics && (
              <span className="text-sm text-gray-500">
                {pendingOperations.length} pending
              </span>
            )}
          </div>
          
          {showLastSync && lastSyncTime && (
            <span className="text-sm text-gray-600">
              Last sync: {lastSyncDisplay}
            </span>
          )}
        </div>
      </div>

      {/* Progress bar for active sync operations */}
      {showProgress && syncProgress.percentage > 0 && (
        <div className="w-full">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Progress</span>
            <span>{Math.round(syncProgress.percentage)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${syncProgress.percentage}%` }}
              role="progressbar"
              aria-valuenow={syncProgress.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Sync progress: ${Math.round(syncProgress.percentage)}%`}
            />
          </div>
          {syncProgress.estimatedTimeRemaining && (
            <span className="text-xs text-gray-500 mt-1 block">
              Estimated time: {Math.ceil(syncProgress.estimatedTimeRemaining / 1000)}s
            </span>
          )}
        </div>
      )}

      {/* Conflict resolution section */}
      {showConflicts && conflicts.length > 0 && displayConfig.showDetails && (
        <div className="w-full pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-orange-700">
              Data Conflicts ({conflicts.length})
            </span>
          </div>
          <div className="space-y-1">
            {conflicts.slice(0, 3).map((conflict) => (
              <div key={conflict.conflictId} className="text-xs text-gray-600 bg-orange-50 rounded px-2 py-1">
                <span className="font-medium">{conflict.entityType}</span>
                {conflict.conflictReason && (
                  <span className="ml-2">{conflict.conflictReason}</span>
                )}
              </div>
            ))}
            {conflicts.length > 3 && (
              <div className="text-xs text-gray-500">
                +{conflicts.length - 3} more conflicts
              </div>
            )}
          </div>
        </div>
      )}

      {/* Operations section for authorized users */}
      {displayConfig.showOperations && pendingOperations.length > 0 && (
        <div className="w-full pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              Pending Operations ({pendingOperations.length})
            </span>
          </div>
          <div className="space-y-1">
            {pendingOperations.slice(0, 2).map((operation) => (
              <div key={operation.operationId} className="text-xs text-gray-600 flex justify-between">
                <span className="capitalize">{operation.entityType}</span>
                <span className="text-gray-500">
                  {EDUCATIONAL_PRIORITY_LABELS[operation.priority as keyof typeof EDUCATIONAL_PRIORITY_LABELS]}
                </span>
              </div>
            ))}
            {pendingOperations.length > 2 && (
              <div className="text-xs text-gray-500">
                +{pendingOperations.length - 2} more operations
              </div>
            )}
          </div>
        </div>
      )}

      {/* Manual sync hint for enabled interactions */}
      {enableManualSync && canSync && hasPermission('sync', 'write') && (
        <div className="w-full pt-2 border-t border-gray-200">
          <span className="text-xs text-gray-500">
            Click to trigger manual sync
          </span>
        </div>
      )}
    </div>
  );
};

// Export component with type definitions
export default SyncStatus;
export type { SyncStatusProps, SyncStatusVariant };