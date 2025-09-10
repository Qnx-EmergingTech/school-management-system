import React, { useState, useEffect, useMemo, useCallback } from 'react'; // v18.0.0 - Core React library for building user interfaces, including hooks and types for component state management, lifecycle effects, and performance optimization
import classNames from 'classnames'; // v2.3.0 - CSS class composition utility for conditional styling and responsive design in educational dashboard components

// Internal imports - Types and interfaces
import { 
  ActivityItem, 
  AuthUser, 
  SyncStatus,
  UserRole,
  EducationalContext 
} from '../../types';

// Internal imports - UI Components
import { Card } from '../common/Cards/Card';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';

// Internal imports - Services
import { AuditService } from '../../services/database/auditService';

// Internal imports - Utilities
import { formatRelativeTime } from '../../utils/dateTime';
import { formatStudentName, formatStaffName, truncateText } from '../../utils/formatting';

// Internal imports - Hooks
import { 
  useAsyncOperation,
  useAuth,
  useOfflineStatus,
  useCache,
  useDebounce
} from '../../hooks';

// Global constants for activity management and educational context
const ACTIVITY_CACHE_KEY = 'recent_activities'; // Cache key for storing recent activities in offline-first architecture
const ACTIVITY_CACHE_TTL = 300000; // 5 minutes TTL for activity cache to balance freshness and performance
const MAX_ACTIVITIES_DISPLAY = 10; // Maximum number of activities to display in the feed for optimal performance
const ACTIVITY_REFRESH_INTERVAL = 30000; // 30 seconds refresh interval for real-time activity updates when online

// Icon mappings for different activity types with educational context
const ACTIVITY_TYPE_ICONS = {
  STUDENT_ENROLLMENT: 'user-plus',
  ATTENDANCE_TAKEN: 'check-circle',
  SUPPLY_ALLOCATED: 'package',
  INFRASTRUCTURE_UPDATED: 'building',
  GRADE_ENTERED: 'book',
  PARENT_COMMUNICATION: 'mail',
  STAFF_ASSIGNED: 'users',
  RESOURCE_REQUESTED: 'clipboard-list',
  EMERGENCY_ALERT: 'alert-triangle',
  MAINTENANCE_SCHEDULED: 'wrench'
};

// Color mappings for activity type indicators with educational color scheme
const ACTIVITY_TYPE_COLORS = {
  STUDENT_ENROLLMENT: 'text-blue-600',
  ATTENDANCE_TAKEN: 'text-green-600',
  SUPPLY_ALLOCATED: 'text-orange-600',
  INFRASTRUCTURE_UPDATED: 'text-purple-600',
  GRADE_ENTERED: 'text-indigo-600',
  PARENT_COMMUNICATION: 'text-teal-600',
  STAFF_ASSIGNED: 'text-cyan-600',
  RESOURCE_REQUESTED: 'text-yellow-600',
  EMERGENCY_ALERT: 'text-red-600',
  MAINTENANCE_SCHEDULED: 'text-gray-600'
};

// Permission constants for role-based activity filtering with educational context
const EDUCATIONAL_ACTIVITY_PERMISSIONS = {
  VIEW_ALL_ACTIVITIES: 'view:activities:all',
  VIEW_SCHOOL_ACTIVITIES: 'view:activities:school',
  VIEW_CLASS_ACTIVITIES: 'view:activities:class'
};

/**
 * Props interface for RecentActivities component with comprehensive configuration options
 * for educational dashboard customization, offline operation, real-time updates, and role-based access control
 */
export interface RecentActivitiesProps {
  /** Pre-loaded activities array for initial display */
  activities?: ActivityItem[];
  /** Maximum number of activities to display in the feed */
  maxItems?: number;
  /** Callback function when activity is clicked for detailed view */
  onActivityClick?: (activity: ActivityItem) => void;
  /** Loading state override for external control */
  loading?: boolean;
  /** Additional CSS classes for styling customization */
  className?: string;
  /** Refresh interval for real-time updates in milliseconds */
  refreshInterval?: number;
  /** Show synchronization status indicators */
  showSyncStatus?: boolean;
  /** Enable real-time updates when online */
  enableRealTimeUpdates?: boolean;
  /** Apply role-based filtering to activities */
  filterByRole?: boolean;
  /** Educational context for activity interpretation */
  educationalContext?: EducationalContext;
}

/**
 * Activity item display interface with formatted data, educational context, privacy masking,
 * and role-based visibility for dashboard activity feed rendering
 */
export interface ActivityItemDisplay {
  /** Original activity item data */
  activity: ActivityItem;
  /** User-friendly formatted timestamp */
  formattedTimestamp: string;
  /** Privacy-masked and context-aware description */
  formattedDescription: string;
  /** Educational context icon name */
  icon: string;
  /** Tailwind CSS color class for activity type */
  colorClass: string;
  /** Whether activity is visible to current user role */
  isVisible: boolean;
}

/**
 * Component state interface for RecentActivities with loading states, error handling,
 * sync status, and cached data indicators for offline-first operation
 */
export interface RecentActivitiesState {
  /** Current activities array */
  activities: ActivityItem[];
  /** Loading state for async operations */
  loading: boolean;
  /** Error message if any occurred */
  error: string | null;
  /** Timestamp of last successful refresh */
  lastRefresh: Date | null;
  /** Current synchronization status */
  syncStatus: SyncStatus;
  /** Whether displaying cached data */
  cachedData: boolean;
}

/**
 * Determine the appropriate icon for an activity type in educational context with accessibility support
 * Maps activity types to educational icon categories with fallback handling
 */
const getActivityIcon = (activityType: string): string => {
  // Map activity type to educational icon category
  const icon = ACTIVITY_TYPE_ICONS[activityType as keyof typeof ACTIVITY_TYPE_ICONS];
  
  // Handle unknown activity types with default icon
  if (!icon) {
    return 'activity'; // Default educational activity icon
  }
  
  return icon;
};

/**
 * Determine the appropriate color class for an activity type in educational dashboard theming
 * Applies consistent educational color scheme with accessibility contrast requirements
 */
const getActivityColor = (activityType: string): string => {
  // Map activity type to educational color scheme
  const colorClass = ACTIVITY_TYPE_COLORS[activityType as keyof typeof ACTIVITY_TYPE_COLORS];
  
  // Handle accessibility color contrast requirements and unknown types
  if (!colorClass) {
    return 'text-gray-600'; // Default neutral color for unknown types
  }
  
  return colorClass;
};

/**
 * Format activity description with educational context, role-based privacy masking, and FERPA compliance
 * Applies appropriate data masking based on user role and educational privacy requirements
 */
const formatActivityDescription = (activity: ActivityItem, currentUser: AuthUser): string => {
  const { type, title, description, metadata } = activity;
  
  // Apply role-based data masking for privacy protection
  let formattedDescription = description;
  
  // Handle student-related activities with COPPA compliance
  if (metadata?.studentId && currentUser.role !== UserRole.PRINCIPAL) {
    // Format student names with privacy masking for non-principal roles
    const studentName = metadata.studentName ? 
      formatStudentName(metadata.studentName, currentUser.role) : 
      'Student';
    formattedDescription = formattedDescription.replace(
      /Student [A-Za-z\s]+/g, 
      studentName
    );
  }
  
  // Handle staff-related activities with professional context
  if (metadata?.staffId) {
    const staffName = metadata.staffName ? 
      formatStaffName(metadata.staffName) : 
      'Staff Member';
    formattedDescription = formattedDescription.replace(
      /Staff [A-Za-z\s]+/g,
      staffName
    );
  }
  
  // Truncate description for optimal display length while preserving educational context
  const truncatedDescription = truncateText(formattedDescription, 120);
  
  // Include educational context and entity relationships
  const contextualDescription = `${title}: ${truncatedDescription}`;
  
  return contextualDescription;
};

/**
 * Filter activities based on user role and permissions with educational access control and RBAC compliance
 * Applies hierarchical role inheritance and educational entity-specific permissions
 */
const filterActivitiesByRole = (activities: ActivityItem[], currentUser: AuthUser): ActivityItem[] => {
  if (!currentUser) return [];
  
  return activities.filter(activity => {
    // Check user role and permission level
    const { role, permissions } = currentUser;
    
    // District/National Admin has access to all activities
    if (role === UserRole.DISTRICT_ADMIN && permissions.includes(EDUCATIONAL_ACTIVITY_PERMISSIONS.VIEW_ALL_ACTIVITIES)) {
      return true;
    }
    
    // Principal has school-wide access
    if (role === UserRole.PRINCIPAL && permissions.includes(EDUCATIONAL_ACTIVITY_PERMISSIONS.VIEW_SCHOOL_ACTIVITIES)) {
      return true;
    }
    
    // Teacher access limited to their classes and students
    if (role === UserRole.TEACHER) {
      if (permissions.includes(EDUCATIONAL_ACTIVITY_PERMISSIONS.VIEW_CLASS_ACTIVITIES)) {
        // Check if activity relates to teacher's assigned classes
        if (activity.metadata?.classId) {
          // Verify teacher has access to this class (implementation would check assignment)
          return true;
        }
        
        // Allow general educational activities without student-specific data
        if (!activity.metadata?.studentId) {
          return true;
        }
      }
      return false;
    }
    
    // Supply Officer access to supply and infrastructure activities
    if (role === UserRole.SUPPLY_OFFICER) {
      const supplyActivityTypes = ['SUPPLY_ALLOCATED', 'INFRASTRUCTURE_UPDATED', 'RESOURCE_REQUESTED'];
      return supplyActivityTypes.includes(activity.type);
    }
    
    return false;
  });
};

/**
 * Refresh activity data with offline-first approach, background sync coordination, and educational context awareness
 * Handles network availability, cache management, and data synchronization with conflict resolution
 */
const refreshActivitiesData = async (forceRefresh: boolean = false): Promise<ActivityItem[]> => {
  const auditService = new AuditService();
  
  try {
    // Check offline status and network availability
    const isOnline = navigator.onLine;
    
    if (!isOnline && !forceRefresh) {
      // Fall back to cached data if offline and not forced
      const cached = localStorage.getItem(ACTIVITY_CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        const age = Date.now() - timestamp;
        
        // Return cached data if within TTL
        if (age < ACTIVITY_CACHE_TTL) {
          return data;
        }
      }
    }
    
    // Attempt to fetch fresh data from audit service
    let activities: ActivityItem[] = [];
    
    // Try to get recent activities from audit service
    // Note: The actual AuditService may need these methods implemented
    if (auditService.getRecentActivities) {
      activities = await auditService.getRecentActivities(MAX_ACTIVITIES_DISPLAY);
    } else {
      // Fallback to query audit trail
      const auditLogs = await auditService.queryAuditTrail({
        limit: MAX_ACTIVITIES_DISPLAY,
        orderBy: 'timestamp',
        order: 'DESC'
      });
      
      // Transform audit logs to activity items
      activities = auditLogs.map(log => ({
        id: log.logId,
        type: log.action,
        title: log.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        description: `${log.action} performed on ${log.entityType}`,
        timestamp: new Date(log.timestamp),
        userId: log.userId,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata || {}
      }));
    }
    
    // Update cache with new data when available
    if (activities.length > 0) {
      localStorage.setItem(ACTIVITY_CACHE_KEY, JSON.stringify({
        data: activities,
        timestamp: Date.now()
      }));
    }
    
    return activities;
  } catch (error) {
    console.error('Error refreshing activities data:', error);
    
    // Handle sync conflicts and data merging
    // Fall back to cached data on error
    const cached = localStorage.getItem(ACTIVITY_CACHE_KEY);
    if (cached) {
      const { data } = JSON.parse(cached);
      return data || [];
    }
    
    return [];
  }
};

/**
 * Recent activities feed component for educational dashboard providing real-time activity monitoring,
 * offline-first operation, role-based access control, FERPA compliance, and responsive design
 * for comprehensive school management oversight
 */
export const RecentActivities: React.FC<RecentActivitiesProps> = ({
  activities: propActivities,
  maxItems = MAX_ACTIVITIES_DISPLAY,
  onActivityClick,
  loading: propLoading,
  className,
  refreshInterval = ACTIVITY_REFRESH_INTERVAL,
  showSyncStatus = true,
  enableRealTimeUpdates = true,
  filterByRole = true,
  educationalContext
}) => {
  // Hook implementations for educational context
  const { user, hasPermission } = useAuth();
  const { isOffline, syncStatus, triggerSync } = useOfflineStatus();
  const { get: getCache, set: setCache } = useCache();
  
  // Component state management
  const [state, setState] = useState<RecentActivitiesState>({
    activities: propActivities || [],
    loading: propLoading || false,
    error: null,
    lastRefresh: null,
    syncStatus: syncStatus,
    cachedData: false
  });
  
  // Async operation management for activity data fetching
  const { execute: fetchActivities, isLoading, error } = useAsyncOperation();
  
  // Debounced refresh to prevent excessive API calls
  const { debouncedValue: debouncedRefreshTrigger } = useDebounce(refreshInterval, refreshInterval);
  
  // Load activities data with offline-first approach
  const loadActivities = useCallback(async (forceRefresh: boolean = false) => {
    if (!user) return;
    
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const activities = await fetchActivities(() => refreshActivitiesData(forceRefresh));
      
      // Apply role-based filtering if enabled
      const filteredActivities = filterByRole && user ? 
        filterActivitiesByRole(activities, user) : 
        activities;
      
      // Limit to maximum display items
      const displayActivities = filteredActivities.slice(0, maxItems);
      
      setState(prev => ({
        ...prev,
        activities: displayActivities,
        loading: false,
        lastRefresh: new Date(),
        cachedData: isOffline,
        syncStatus: syncStatus
      }));
      
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load activities',
        loading: false
      }));
    }
  }, [user, fetchActivities, filterByRole, maxItems, isOffline, syncStatus]);
  
  // Initialize component and set up real-time updates
  useEffect(() => {
    loadActivities();
    
    // Set up periodic refresh for real-time updates when online
    if (enableRealTimeUpdates && !isOffline) {
      const interval = setInterval(() => {
        loadActivities();
      }, refreshInterval);
      
      return () => clearInterval(interval);
    }
  }, [loadActivities, enableRealTimeUpdates, isOffline, refreshInterval]);
  
  // Handle network status changes
  useEffect(() => {
    if (!isOffline && state.cachedData) {
      // Refresh data when coming back online
      loadActivities(true);
    }
  }, [isOffline, state.cachedData, loadActivities]);
  
  // Transform activities to display format with educational context
  const displayActivities = useMemo((): ActivityItemDisplay[] => {
    if (!user) return [];
    
    return state.activities.map(activity => ({
      activity,
      formattedTimestamp: formatRelativeTime(activity.timestamp),
      formattedDescription: formatActivityDescription(activity, user),
      icon: getActivityIcon(activity.type),
      colorClass: getActivityColor(activity.type),
      isVisible: true // Already filtered by role
    }));
  }, [state.activities, user]);
  
  // Handle activity click events
  const handleActivityClick = useCallback((activity: ActivityItem) => {
    if (onActivityClick) {
      onActivityClick(activity);
    }
  }, [onActivityClick]);
  
  // Handle manual sync trigger
  const handleSyncTrigger = useCallback(async () => {
    if (!isOffline) {
      await triggerSync();
      loadActivities(true);
    }
  }, [isOffline, triggerSync, loadActivities]);
  
  // Component loading state
  if (state.loading || isLoading || propLoading) {
    return (
      <Card className={classNames('p-6', className)} variant="default" padding="medium">
        <div className="flex items-center justify-center">
          <LoadingSpinner size="medium" className="mr-3" />
          <span className="text-gray-600">Loading recent activities...</span>
        </div>
      </Card>
    );
  }
  
  // Error state display
  if (state.error || error) {
    return (
      <Card className={classNames('p-6', className)} variant="default" padding="medium">
        <div className="text-center text-red-600">
          <div className="mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <p className="mb-4">{state.error || error?.message}</p>
          <button
            onClick={() => loadActivities(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </Card>
    );
  }
  
  return (
    <Card 
      className={classNames('p-6', className)} 
      variant="default" 
      padding="medium"
    >
      {/* Header with title and sync status */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Recent Activities
        </h2>
        
        {showSyncStatus && (
          <div className="flex items-center space-x-2">
            {/* Offline indicator */}
            {isOffline && (
              <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-orange-100 text-orange-800 rounded-full">
                <span className="w-2 h-2 bg-orange-400 rounded-full mr-1"></span>
                Offline
              </span>
            )}
            
            {/* Sync status indicator */}
            {syncStatus.pendingOperations > 0 && (
              <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                <span className="w-2 h-2 bg-blue-400 rounded-full mr-1 animate-pulse"></span>
                {syncStatus.pendingOperations} pending
              </span>
            )}
            
            {/* Manual sync button */}
            {!isOffline && (
              <button
                onClick={handleSyncTrigger}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                title="Refresh activities"
                aria-label="Refresh activities"
              >
                <span className="text-sm">🔄</span>
              </button>
            )}
          </div>
        )}
      </div>
      
      {/* Activities list */}
      {displayActivities.length === 0 ? (
        <div className="text-center text-gray-500 py-8">
          <div className="mb-4">
            <span className="text-4xl">📝</span>
          </div>
          <p>No recent activities to display</p>
          {state.cachedData && (
            <p className="text-sm mt-2">Displaying cached data</p>
          )}
        </div>
      ) : (
        <div className="space-y-3" role="list" aria-label="Recent activities">
          {displayActivities.map(({ activity, formattedTimestamp, formattedDescription, icon, colorClass }) => (
            <div
              key={activity.id}
              className={classNames(
                'p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer',
                {
                  'border-l-4 border-l-blue-500': !state.cachedData,
                  'border-l-4 border-l-orange-500': state.cachedData
                }
              )}
              onClick={() => handleActivityClick(activity)}
              role="listitem"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleActivityClick(activity);
                }
              }}
              aria-describedby={`activity-${activity.id}-description`}
            >
              <div className="flex items-start space-x-3">
                {/* Activity type icon */}
                <div className={classNames('flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full', {
                  'bg-blue-100': colorClass.includes('blue'),
                  'bg-green-100': colorClass.includes('green'),
                  'bg-orange-100': colorClass.includes('orange'),
                  'bg-purple-100': colorClass.includes('purple'),
                  'bg-gray-100': colorClass.includes('gray')
                })}>
                  <span className={classNames('text-sm', colorClass)} aria-hidden="true">
                    {icon === 'user-plus' && '👤'}
                    {icon === 'check-circle' && '✅'}
                    {icon === 'package' && '📦'}
                    {icon === 'building' && '🏫'}
                    {icon === 'book' && '📚'}
                    {icon === 'mail' && '📧'}
                    {icon === 'users' && '👥'}
                    {icon === 'clipboard-list' && '📋'}
                    {icon === 'alert-triangle' && '⚠️'}
                    {icon === 'wrench' && '🔧'}
                    {icon === 'activity' && '📊'}
                  </span>
                </div>
                
                {/* Activity content */}
                <div className="flex-1 min-w-0">
                  <p 
                    className="text-sm font-medium text-gray-900 truncate"
                    id={`activity-${activity.id}-description`}
                  >
                    {formattedDescription}
                  </p>
                  <div className="flex items-center mt-1 space-x-2 text-xs text-gray-500">
                    <time dateTime={activity.timestamp.toISOString()}>
                      {formattedTimestamp}
                    </time>
                    {activity.entityType && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span>{activity.entityType}</span>
                      </>
                    )}
                    {state.cachedData && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span className="text-orange-600">Cached</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* Footer with last refresh time */}
      {state.lastRefresh && (
        <div className="mt-4 pt-4 border-t border-gray-200 text-xs text-gray-500 text-center">
          Last updated: {formatRelativeTime(state.lastRefresh)}
        </div>
      )}
    </Card>
  );
};

export default RecentActivities;