/**
 * Comprehensive Notification Center Component for School Management System PWA
 * 
 * Serves as the centralized notification management hub for educational stakeholders,
 * providing multi-channel notification coordination, role-based filtering, offline-first
 * notification orchestration, and FERPA-compliant educational communication management.
 * Features progressive web app optimization, emergency alert handling, and seamless
 * online/offline notification delivery for uninterrupted educational operations.
 * 
 * Key Features:
 * - Centralized educational notification management with role-based access control
 * - Multi-channel notification display coordination (Toast, Alert, Push, In-App)
 * - Offline-first notification orchestration with background sync capabilities
 * - FERPA/COPPA compliant notification interface with data privacy protection
 * - Emergency communication management for critical school safety protocols
 * - Progressive Web App optimization with service worker integration
 * - Role-based notification filtering for educational stakeholders
 * - Real-time notification updates with accessibility-first design
 * - Educational context awareness with workflow-specific notifications
 * - Comprehensive audit trailing for compliance and security monitoring
 * 
 * @fileoverview Central notification management interface for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - Core React library for PWA functionality
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';

// Internal notification management and PWA functionality
import { useNotifications } from '../../../hooks/useNotifications';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { useAuth } from '../../../hooks/useAuth';

// Notification display components for comprehensive UI coordination
import { Toast } from './Toast';
import { Alert } from './Alert';
import { OfflineIndicator } from './OfflineIndicator';
import { SyncStatus } from './SyncStatus';

// Common UI components for notification management interface
import { Button } from '../Buttons/Button';
import { LoadingSpinner } from '../Loading/LoadingSpinner';

// Type definitions for comprehensive notification management
import {
  Notification,
  NotificationPriority,
  NotificationType,
  NotificationFilter,
  CreateNotificationRequest,
  EducationalNotificationContext
} from '../../../types/notification';

import {
  UserRole
} from '../../../types/auth';

// Utility functions for notification processing and display
import { formatRelativeTime } from '../../../utils/dateTime';

// Permission constants for role-based access control
import {
  NOTIFICATION_PERMISSIONS
} from '../../../constants/permissions';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Notification center configuration with educational optimization
const NOTIFICATION_CENTER_CONFIG = {
  maxDisplayed: 50,
  autoRefreshInterval: 30000,
  groupByPriority: true,
  enableRealTimeUpdates: true
};

// Notification polling interval for real-time updates
const NOTIFICATION_POLLING_INTERVAL = 15000;

// Emergency notification timeout for critical alerts
const EMERGENCY_NOTIFICATION_TIMEOUT = 5000;

// Toast auto-dismiss timeout for temporary notifications
const TOAST_AUTO_DISMISS_TIMEOUT = 8000;

// Maximum unread notifications display count
const MAX_UNREAD_DISPLAY = 99;

// Educational priority order for notification sorting
const EDUCATIONAL_PRIORITY_ORDER: Record<NotificationPriority, number> = {
  [NotificationPriority.EMERGENCY]: 5,
  [NotificationPriority.CRITICAL]: 4,
  [NotificationPriority.HIGH]: 3,
  [NotificationPriority.NORMAL]: 2,
  [NotificationPriority.LOW]: 1
};

// Role-based notification type access control
const ROLE_NOTIFICATION_ACCESS: Record<UserRole, NotificationType[]> = {
  [UserRole.DISTRICT_ADMIN]: [
    NotificationType.EMERGENCY_ALERT,
    NotificationType.ADMINISTRATIVE_NOTICE,
    NotificationType.ACADEMIC_PERFORMANCE,
    NotificationType.ATTENDANCE_ALERT,
    NotificationType.SUPPLY_ALERT
  ],
  [UserRole.PRINCIPAL]: [
    NotificationType.EMERGENCY_ALERT,
    NotificationType.ADMINISTRATIVE_NOTICE,
    NotificationType.ACADEMIC_PERFORMANCE,
    NotificationType.ATTENDANCE_ALERT,
    NotificationType.SUPPLY_ALERT
  ],
  [UserRole.TEACHER]: [
    NotificationType.ACADEMIC_PERFORMANCE,
    NotificationType.ATTENDANCE_ALERT,
    NotificationType.ADMINISTRATIVE_NOTICE
  ],
  [UserRole.SUPPLY_OFFICER]: [
    NotificationType.SUPPLY_ALERT,
    NotificationType.ADMINISTRATIVE_NOTICE
  ]
};

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Props interface for NotificationCenter component with comprehensive configuration
 */
export interface NotificationCenterProps {
  /** Additional CSS class names for styling customization */
  className?: string;
  /** Whether the notification center is currently open/visible */
  isOpen?: boolean;
  /** Callback function to close the notification center */
  onClose?: () => void;
  /** Maximum height for the notification center container */
  maxHeight?: number;
  /** Whether to enable notification filtering capabilities */
  enableFiltering?: boolean;
  /** Whether to enable bulk notification actions */
  enableBulkActions?: boolean;
  /** Whether to enable automatic refresh of notifications */
  autoRefresh?: boolean;
  /** Callback when a notification is clicked */
  onNotificationClick?: (notification: Notification) => void;
  /** Callback for emergency alert handling */
  onEmergencyAlert?: (notification: Notification) => void;
}

/**
 * Internal state interface for notification center management
 */
interface NotificationCenterState {
  selectedNotifications: string[];
  currentFilter: NotificationFilter;
  showFilterPanel: boolean;
  isLoading: boolean;
  error: string | null;
  lastRefresh: number;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Filter notifications based on user role and educational permissions
 */
function filterNotificationsByRole(
  notifications: Notification[],
  userRole: UserRole,
  permissions: string[]
): Notification[] {
  // Get allowed notification types for the user's role
  const allowedTypes = ROLE_NOTIFICATION_ACCESS[userRole] || [];
  
  return notifications.filter(notification => {
    // Check type-based access
    if (!allowedTypes.includes(notification.type)) {
      return false;
    }
    
    // Check permission-based access
    if (notification.type === NotificationType.EMERGENCY_ALERT) {
      return permissions.includes(NOTIFICATION_PERMISSIONS.SEND_EMERGENCY_NOTIFICATION);
    }
    
    // Apply FERPA compliance filtering
    if (notification.educationalContext?.containsPII) {
      return permissions.includes(NOTIFICATION_PERMISSIONS.MANAGE_NOTIFICATIONS);
    }
    
    return true;
  });
}

/**
 * Group notifications by priority for educational workflow display
 */
function groupNotificationsByPriority(
  notifications: Notification[]
): Record<NotificationPriority, Notification[]> {
  const grouped: Record<NotificationPriority, Notification[]> = {
    [NotificationPriority.EMERGENCY]: [],
    [NotificationPriority.CRITICAL]: [],
    [NotificationPriority.HIGH]: [],
    [NotificationPriority.NORMAL]: [],
    [NotificationPriority.LOW]: []
  };
  
  // Sort notifications by priority and timestamp
  const sortedNotifications = [...notifications].sort((a, b) => {
    const priorityDiff = EDUCATIONAL_PRIORITY_ORDER[b.priority] - EDUCATIONAL_PRIORITY_ORDER[a.priority];
    if (priorityDiff !== 0) return priorityDiff;
    
    return b.createdAt - a.createdAt;
  });
  
  // Group by priority
  sortedNotifications.forEach(notification => {
    grouped[notification.priority].push(notification);
  });
  
  return grouped;
}

/**
 * Get appropriate icon class for notification type and priority
 */
function getNotificationIcon(
  type: NotificationType,
  priority: NotificationPriority
): string {
  // Emergency and critical notifications get attention-grabbing icons
  if (priority === NotificationPriority.EMERGENCY || priority === NotificationPriority.CRITICAL) {
    return 'notification-icon-critical';
  }
  
  // Type-specific icons for educational context
  switch (type) {
    case NotificationType.ATTENDANCE_ALERT:
      return 'notification-icon-attendance';
    case NotificationType.ACADEMIC_PERFORMANCE:
      return 'notification-icon-academic';
    case NotificationType.SUPPLY_ALERT:
      return 'notification-icon-supply';
    case NotificationType.ADMINISTRATIVE_NOTICE:
      return 'notification-icon-admin';
    case NotificationType.EMERGENCY_ALERT:
      return 'notification-icon-emergency';
    default:
      return 'notification-icon-default';
  }
}

/**
 * Handle notification actions with educational workflow integration
 */
async function handleNotificationAction(
  notificationId: string,
  actionType: string,
  markAsRead: (id: string) => Promise<void>,
  deleteNotification: (id: string) => Promise<void>
): Promise<void> {
  try {
    switch (actionType) {
      case 'mark_read':
        await markAsRead(notificationId);
        break;
      case 'delete':
        await deleteNotification(notificationId);
        break;
      case 'archive':
        // Archive notification (mark as read and hide)
        await markAsRead(notificationId);
        break;
      default:
        console.warn(`Unknown notification action: ${actionType}`);
    }
  } catch (error) {
    console.error(`Failed to handle notification action ${actionType}:`, error);
    throw error;
  }
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Comprehensive notification center component for centralized educational
 * notification management with offline-first capabilities and role-based filtering
 */
export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  className = '',
  isOpen = false,
  onClose,
  maxHeight = 600,
  enableFiltering = true,
  enableBulkActions = true,
  autoRefresh = true,
  onNotificationClick,
  onEmergencyAlert
}) => {
  // =============================================================================
  // HOOKS AND CONTEXT
  // =============================================================================
  
  // Primary notification management with comprehensive CRUD operations
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    filterNotifications,
    sendNotification,
    isLoading,
    error
  } = useNotifications();
  
  // Offline status management for notification sync coordination
  const {
    isOffline,
    syncStatus,
    pendingOperations,
    triggerSync
  } = useOfflineStatus();
  
  // Authentication and role-based access control
  const {
    user,
    role,
    permissions
  } = useAuth();
  
  // Component state management
  const [state, setState] = useState<NotificationCenterState>({
    selectedNotifications: [],
    currentFilter: {
      types: [],
      priorities: [],
      statuses: [],
      dateRange: { start: null, end: null }
    },
    showFilterPanel: false,
    isLoading: false,
    error: null,
    lastRefresh: Date.now()
  });
  
  // Refs for component lifecycle management
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const emergencyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // =============================================================================
  // COMPUTED VALUES AND MEMOIZATION
  // =============================================================================
  
  // Filter notifications based on user role and permissions
  const filteredNotifications = useMemo(() => {
    if (!user || !role) return [];
    
    let filtered = filterNotificationsByRole(notifications, role, permissions);
    
    // Apply additional filters if specified
    if (state.currentFilter.types?.length > 0) {
      filtered = filtered.filter(n => state.currentFilter.types!.includes(n.type));
    }
    
    if (state.currentFilter.priorities?.length > 0) {
      filtered = filtered.filter(n => state.currentFilter.priorities!.includes(n.priority));
    }
    
    if (state.currentFilter.statuses?.length > 0) {
      filtered = filtered.filter(n => state.currentFilter.statuses!.includes(n.status));
    }
    
    return filtered.slice(0, NOTIFICATION_CENTER_CONFIG.maxDisplayed);
  }, [notifications, user, role, permissions, state.currentFilter]);
  
  // Group notifications by priority for educational workflow organization
  const groupedNotifications = useMemo(() => {
    if (!NOTIFICATION_CENTER_CONFIG.groupByPriority) {
      return { [NotificationPriority.NORMAL]: filteredNotifications };
    }
    
    return groupNotificationsByPriority(filteredNotifications);
  }, [filteredNotifications]);
  
  // Emergency notifications requiring immediate attention
  const emergencyNotifications = useMemo(() => {
    return filteredNotifications.filter(n => 
      n.priority === NotificationPriority.EMERGENCY &&
      n.type === NotificationType.EMERGENCY_ALERT
    );
  }, [filteredNotifications]);
  
  // Unread count display with maximum limit
  const displayUnreadCount = useMemo(() => {
    return unreadCount > MAX_UNREAD_DISPLAY ? `${MAX_UNREAD_DISPLAY}+` : unreadCount.toString();
  }, [unreadCount]);
  
  // =============================================================================
  // CALLBACK FUNCTIONS
  // =============================================================================
  
  /**
   * Handle notification click with educational workflow integration
   */
  const handleNotificationClick = useCallback(async (notification: Notification) => {
    try {
      // Mark notification as read if not already read
      if (notification.status === 'unread') {
        await markAsRead(notification.notificationId);
      }
      
      // Handle emergency notifications with special processing
      if (notification.priority === NotificationPriority.EMERGENCY && onEmergencyAlert) {
        onEmergencyAlert(notification);
      }
      
      // Call custom click handler if provided
      if (onNotificationClick) {
        onNotificationClick(notification);
      }
      
      // Log interaction for audit trail
      console.debug('Notification clicked:', {
        notificationId: notification.notificationId,
        type: notification.type,
        userId: user?.id,
        timestamp: Date.now()
      });
      
    } catch (error) {
      console.error('Failed to handle notification click:', error);
      setState(prev => ({ ...prev, error: 'Failed to update notification status' }));
    }
  }, [markAsRead, onEmergencyAlert, onNotificationClick, user?.id]);
  
  /**
   * Handle bulk actions on selected notifications
   */
  const handleBulkAction = useCallback(async (action: string) => {
    if (state.selectedNotifications.length === 0) return;
    
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const promises = state.selectedNotifications.map(notificationId =>
        handleNotificationAction(notificationId, action, markAsRead, deleteNotification)
      );
      
      await Promise.all(promises);
      
      // Clear selection after successful action
      setState(prev => ({
        ...prev,
        selectedNotifications: [],
        isLoading: false
      }));
      
    } catch (error) {
      console.error('Bulk action failed:', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: `Failed to ${action} selected notifications`
      }));
    }
  }, [state.selectedNotifications, markAsRead, deleteNotification]);
  
  /**
   * Handle filter changes for notification display
   */
  const handleFilterChange = useCallback((newFilter: Partial<NotificationFilter>) => {
    setState(prev => ({
      ...prev,
      currentFilter: { ...prev.currentFilter, ...newFilter }
    }));
  }, []);
  
  /**
   * Toggle notification selection for bulk actions
   */
  const handleNotificationSelection = useCallback((notificationId: string, selected: boolean) => {
    setState(prev => ({
      ...prev,
      selectedNotifications: selected
        ? [...prev.selectedNotifications, notificationId]
        : prev.selectedNotifications.filter(id => id !== notificationId)
    }));
  }, []);
  
  /**
   * Refresh notifications manually
   */
  const handleRefresh = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      if (isOffline && pendingOperations.length > 0) {
        await triggerSync();
      }
      
      setState(prev => ({
        ...prev,
        isLoading: false,
        lastRefresh: Date.now()
      }));
      
    } catch (error) {
      console.error('Failed to refresh notifications:', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Failed to refresh notifications'
      }));
    }
  }, [isOffline, pendingOperations, triggerSync]);
  
  // =============================================================================
  // EFFECT HOOKS
  // =============================================================================
  
  // Auto-refresh notifications when enabled and online
  useEffect(() => {
    if (!autoRefresh || isOffline) return;
    
    refreshIntervalRef.current = setInterval(() => {
      handleRefresh();
    }, NOTIFICATION_POLLING_INTERVAL);
    
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [autoRefresh, isOffline, handleRefresh]);
  
  // Handle emergency notifications with immediate display
  useEffect(() => {
    if (emergencyNotifications.length === 0) return;
    
    emergencyNotifications.forEach(notification => {
      // Clear any existing emergency timeout
      if (emergencyTimeoutRef.current) {
        clearTimeout(emergencyTimeoutRef.current);
      }
      
      // Set timeout for emergency notification handling
      emergencyTimeoutRef.current = setTimeout(() => {
        if (onEmergencyAlert) {
          onEmergencyAlert(notification);
        }
      }, EMERGENCY_NOTIFICATION_TIMEOUT);
    });
    
    return () => {
      if (emergencyTimeoutRef.current) {
        clearTimeout(emergencyTimeoutRef.current);
      }
    };
  }, [emergencyNotifications, onEmergencyAlert]);
  
  // =============================================================================
  // RENDER COMPONENT
  // =============================================================================
  
  return (
    <div
      className={`notification-center bg-white dark:bg-gray-800 border border-gray-200 
                  dark:border-gray-700 rounded-lg shadow-lg ${className}`}
      style={{ maxHeight: `${maxHeight}px` }}
      role="region"
      aria-label="Notification Center"
      aria-live="polite"
    >
      {/* Header */}
      <div className="notification-center-header flex items-center justify-between p-4 border-b 
                      border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Notifications
          </h2>
          
          {unreadCount > 0 && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs 
                           font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
              {displayUnreadCount}
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {/* Offline Indicator */}
          <OfflineIndicator
            variant="compact"
            showSyncStatus={true}
            position="inline"
            interactive={false}
          />
          
          {/* Sync Status */}
          <SyncStatus
            variant="minimal"
            showProgress={true}
            enableManualSync={true}
          />
          
          {/* Refresh Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={state.isLoading}
            aria-label="Refresh notifications"
          >
            {state.isLoading ? <LoadingSpinner size="sm" /> : '↻'}
          </Button>
          
          {/* Close Button */}
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close notification center"
            >
              ✕
            </Button>
          )}
        </div>
      </div>
      
      {/* Filter Panel */}
      {enableFiltering && state.showFilterPanel && (
        <div className="notification-filter-panel p-4 border-b border-gray-200 dark:border-gray-700 
                        bg-gray-50 dark:bg-gray-750">
          <div className="grid grid-cols-2 gap-4">
            {/* Notification Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Type
              </label>
              <select
                multiple
                className="w-full text-sm border-gray-300 rounded-md focus:ring-blue-500 
                         focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600"
                value={state.currentFilter.types || []}
                onChange={(e) => {
                  const types = Array.from(e.target.selectedOptions, option => option.value as NotificationType);
                  handleFilterChange({ types });
                }}
              >
                {ROLE_NOTIFICATION_ACCESS[role || UserRole.TEACHER].map(type => (
                  <option key={type} value={type}>
                    {type.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Priority Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Priority
              </label>
              <select
                multiple
                className="w-full text-sm border-gray-300 rounded-md focus:ring-blue-500 
                         focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600"
                value={state.currentFilter.priorities || []}
                onChange={(e) => {
                  const priorities = Array.from(e.target.selectedOptions, option => option.value as NotificationPriority);
                  handleFilterChange({ priorities });
                }}
              >
                {Object.values(NotificationPriority).map(priority => (
                  <option key={priority} value={priority}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleFilterChange({
                types: [],
                priorities: [],
                statuses: []
              })}
            >
              Clear Filters
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setState(prev => ({ ...prev, showFilterPanel: false }))}
            >
              Close
            </Button>
          </div>
        </div>
      )}
      
      {/* Bulk Actions */}
      {enableBulkActions && state.selectedNotifications.length > 0 && (
        <div className="notification-bulk-actions p-3 bg-blue-50 dark:bg-blue-900/20 
                        border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {state.selectedNotifications.length} notifications selected
            </span>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('mark_read')}
                disabled={state.isLoading}
              >
                Mark as Read
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('delete')}
                disabled={state.isLoading}
              >
                Delete
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setState(prev => ({ ...prev, selectedNotifications: [] }))}
              >
                Clear Selection
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Error Message */}
      {(state.error || error) && (
        <Alert
          type="error"
          title="Error"
          message={state.error || error || 'An unknown error occurred'}
          dismissible
          onDismiss={() => setState(prev => ({ ...prev, error: null }))}
          className="m-4"
        />
      )}
      
      {/* Notifications List */}
      <div
        className="notification-list overflow-y-auto flex-1"
        style={{ maxHeight: `${maxHeight - 200}px` }}
      >
        {state.isLoading || isLoading ? (
          <div className="flex items-center justify-center p-8">
            <LoadingSpinner size="lg" />
            <span className="ml-3 text-gray-600 dark:text-gray-400">
              Loading notifications...
            </span>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center 
                          justify-center mb-4">
              <span className="text-2xl text-gray-400">📢</span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">
              No notifications
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              You're all caught up! New notifications will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {/* Emergency Notifications - Always at top */}
            {emergencyNotifications.map(notification => (
              <div
                key={notification.notificationId}
                className="notification-item p-4 hover:bg-red-50 dark:hover:bg-red-900/20 
                         cursor-pointer transition-colors border-l-4 border-red-500"
                onClick={() => handleNotificationClick(notification)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleNotificationClick(notification);
                  }
                }}
              >
                <div className="flex items-start gap-3">
                  {enableBulkActions && (
                    <input
                      type="checkbox"
                      checked={state.selectedNotifications.includes(notification.notificationId)}
                      onChange={(e) => handleNotificationSelection(
                        notification.notificationId,
                        e.target.checked
                      )}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-1"
                    />
                  )}
                  
                  <div className="flex-shrink-0">
                    <div className={`w-10 h-10 rounded-full bg-red-100 dark:bg-red-900 
                                   flex items-center justify-center ${getNotificationIcon(notification.type, notification.priority)}`}>
                      <span className="text-red-600 dark:text-red-400 text-lg">⚠️</span>
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-red-900 dark:text-red-100 truncate">
                        {notification.title}
                      </h4>
                      <div className="flex items-center gap-2 ml-2">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs 
                                       font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                          EMERGENCY
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          {formatRelativeTime(new Date(notification.createdAt))}
                        </span>
                      </div>
                    </div>
                    
                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
                      {notification.message}
                    </p>
                    
                    {notification.educationalContext?.schoolName && (
                      <span className="inline-flex items-center mt-2 px-2 py-0.5 rounded text-xs 
                                     bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                        {notification.educationalContext.schoolName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {/* Regular Notifications by Priority */}
            {Object.entries(groupedNotifications).map(([priority, notifications]) => {
              if (priority === NotificationPriority.EMERGENCY || notifications.length === 0) return null;
              
              return (
                <div key={priority}>
                  {NOTIFICATION_CENTER_CONFIG.groupByPriority && notifications.length > 0 && (
                    <div className="sticky top-0 bg-gray-50 dark:bg-gray-750 px-4 py-2 
                                   border-b border-gray-200 dark:border-gray-600">
                      <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                        {priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase()} Priority
                      </h3>
                    </div>
                  )}
                  
                  {notifications.map(notification => (
                    <div
                      key={notification.notificationId}
                      className={`notification-item p-4 hover:bg-gray-50 dark:hover:bg-gray-750 
                                cursor-pointer transition-colors ${
                                  notification.status === 'unread' ? 'bg-blue-50 dark:bg-blue-900/10' : ''
                                }`}
                      onClick={() => handleNotificationClick(notification)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleNotificationClick(notification);
                        }
                      }}
                    >
                      <div className="flex items-start gap-3">
                        {enableBulkActions && (
                          <input
                            type="checkbox"
                            checked={state.selectedNotifications.includes(notification.notificationId)}
                            onChange={(e) => handleNotificationSelection(
                              notification.notificationId,
                              e.target.checked
                            )}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-1"
                          />
                        )}
                        
                        <div className="flex-shrink-0">
                          <div className={`w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 
                                         flex items-center justify-center ${getNotificationIcon(notification.type, notification.priority)}`}>
                            <span className="text-gray-600 dark:text-gray-400 text-sm">
                              {notification.type === NotificationType.ATTENDANCE_ALERT && '👥'}
                              {notification.type === NotificationType.ACADEMIC_PERFORMANCE && '📊'}
                              {notification.type === NotificationType.SUPPLY_ALERT && '📦'}
                              {notification.type === NotificationType.ADMINISTRATIVE_NOTICE && '📋'}
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className={`text-sm font-medium truncate ${
                              notification.status === 'unread' 
                                ? 'text-gray-900 dark:text-white' 
                                : 'text-gray-700 dark:text-gray-300'
                            }`}>
                              {notification.title}
                            </h4>
                            
                            <div className="flex items-center gap-2 ml-2">
                              {notification.status === 'unread' && (
                                <span className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0"></span>
                              )}
                              <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                {formatRelativeTime(new Date(notification.createdAt))}
                              </span>
                            </div>
                          </div>
                          
                          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                            {notification.message}
                          </p>
                          
                          <div className="flex items-center gap-2 mt-2">
                            {notification.educationalContext?.className && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs 
                                             bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                {notification.educationalContext.className}
                              </span>
                            )}
                            
                            {notification.educationalContext?.schoolName && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs 
                                             bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                                {notification.educationalContext.schoolName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
      
      {/* Footer */}
      <div className="notification-center-footer p-4 border-t border-gray-200 dark:border-gray-700 
                      bg-gray-50 dark:bg-gray-750">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {enableFiltering && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setState(prev => ({ ...prev, showFilterPanel: !prev.showFilterPanel }))}
              >
                🔍 Filters
              </Button>
            )}
            
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => markAllAsRead()}
                disabled={isLoading}
              >
                Mark all as read
              </Button>
            )}
          </div>
          
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Last updated: {formatRelativeTime(new Date(state.lastRefresh))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Export component as default with type definitions
export default NotificationCenter;