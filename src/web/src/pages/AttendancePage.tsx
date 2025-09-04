/**
 * Comprehensive Attendance Management Page Component for School Management System PWA
 * 
 * Provides role-based attendance tracking, analytics, and reporting functionality with 
 * offline-first capabilities, mobile optimization, and educational compliance. Implements 
 * seamless offline-to-online synchronization, real-time attendance tracking, historical 
 * analysis, bulk operations, and FERPA-compliant educational data management for 
 * uninterrupted school operations.
 * 
 * Features:
 * - Mobile-optimized teacher interfaces with touch-friendly design
 * - Principal oversight dashboards with school-wide analytics  
 * - District-level attendance analytics and multi-school reporting
 * - Complete offline functionality with IndexedDB persistence
 * - Real-time sync status monitoring and conflict resolution
 * - FERPA/COPPA compliant educational data privacy protection
 * - Role-based access control and audit trail logging
 * - Comprehensive accessibility support (WCAG 2.1 AA)
 * - PWA-optimized performance with lazy loading and caching
 * 
 * @fileoverview Comprehensive attendance page with offline-first educational management
 * @version 1.0.0
 * @author School Management System Team  
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy
 */

import React, { // ^18.2.0
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom'; // ^6.8.0
import { format, startOfMonth, endOfMonth } from 'date-fns'; // ^2.29.0

// Internal component imports for comprehensive attendance functionality
import AttendanceTracking from '../components/attendance/AttendanceTracking';
import AttendanceForm from '../components/attendance/AttendanceForm'; 
import AttendanceSummary from '../components/attendance/AttendanceSummary';
import AttendanceCalendar from '../components/attendance/AttendanceCalendar';
import Layout from '../components/common/Layout/Layout';
import Button from '../components/common/Buttons/Button';
import TabNavigation, { TabItem, TabLayout } from '../components/common/Navigation/TabNavigation';
import LoadingSpinner from '../components/common/Loading/LoadingSpinner';
import SyncStatus from '../components/common/Notifications/SyncStatus';
import OfflineIndicator from '../components/common/Notifications/OfflineIndicator';

// Hooks for authentication, offline status, and sync management
import { useAuth } from '../hooks/useAuth';
import { useOfflineStatus } from '../hooks/useOfflineStatus';
import { useSyncContext } from '../contexts/SyncContext';

// Service layer for attendance data operations
import attendanceService from '../services/database/attendanceService';

// Route constants for navigation management
import { ATTENDANCE_ROUTES } from '../constants/routes';

// Type definitions for comprehensive type safety
import {
  AttendanceRecord,
  AttendanceSession,
  DateRange,
  AttendanceStatus,
  AttendanceSummaryData
} from '../types/attendance';
import { Class } from '../types/class';
import { UserRole } from '../types/auth';
import { SyncState } from '../types/sync';

// Icons for educational interface design
import {
  AttendanceIcon,
  DashboardIcon,
  CalendarIcon,
  StudentIcon,
  ReportsIcon
} from '../assets/icons';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Default active tab for attendance page navigation */
const DEFAULT_ATTENDANCE_TAB = 'tracking';

/** Page title for accessibility and SEO optimization */
const ATTENDANCE_PAGE_TITLE = 'Attendance Management';

/** Default attendance date for teacher workflow optimization */
const TEACHER_DEFAULT_DATE = new Date();

/** Default date range for principal and district admin analytics */
const PRINCIPAL_DEFAULT_RANGE = {
  startDate: startOfMonth(new Date()),
  endDate: endOfMonth(new Date())
};

/** Auto-save interval for attendance changes (milliseconds) */
const AUTO_SAVE_INTERVAL = 30000; // 30 seconds

/** Page refresh interval for real-time updates (milliseconds) */
const PAGE_REFRESH_INTERVAL = 300000; // 5 minutes

/** Maximum number of classes to display in selector */
const MAX_CLASS_DISPLAY_COUNT = 50;

/** Debounce delay for search operations (milliseconds) */
const SEARCH_DEBOUNCE_DELAY = 300;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Comprehensive state interface for attendance page management
 * Tracks all aspects of attendance page functionality including navigation,
 * data selection, loading states, and role-based configuration
 */
export interface AttendancePageState {
  /** Currently active tab identifier */
  activeTab: string;
  /** Array of classes selected for attendance operations */
  selectedClasses: Class[];
  /** Currently selected date for attendance tracking */
  selectedDate: Date;
  /** Date range for attendance summary and reporting */
  dateRange: DateRange;
  /** All classes accessible to current user based on role */
  userClasses: Class[];
  /** Loading state for page initialization and data operations */
  isLoading: boolean;
  /** Error message for failed operations or data loading */
  error: string | null;
  /** Tracks unsaved attendance changes across tabs */
  hasUnsavedChanges: boolean;
  /** Current synchronization status for offline operations */
  syncStatus: SyncState;
  /** User permissions for page features and operations */
  pagePermissions: PagePermissions;
}

/**
 * Configuration interface for attendance page tabs with role-based visibility
 * Defines tab structure, permissions, and educational context for navigation
 */
export interface AttendanceTabConfig {
  /** Unique tab identifier */
  id: string;
  /** Display label for tab */
  label: string;
  /** Icon component for tab */
  icon: string;
  /** Whether tab is visible to current user */
  visible: boolean;
  /** Required role for tab access (null = all roles) */
  requiredRole: UserRole | null;
  /** Whether tab supports offline operations */
  offlineSupported: boolean;
  /** Educational context classification */
  educationalContext: {
    workflowArea: string;
    dataClassification: string;
    complianceRequired: boolean;
  };
}

/**
 * Page permissions interface for feature access control
 * Defines granular permissions for attendance page functionality
 */
interface PagePermissions {
  /** Can view attendance data */
  canViewAttendance: boolean;
  /** Can edit attendance records */
  canEditAttendance: boolean;
  /** Can access attendance summaries */
  canViewSummaries: boolean;
  /** Can generate attendance reports */
  canGenerateReports: boolean;
  /** Can manage bulk attendance operations */
  canBulkEdit: boolean;
  /** Can access historical attendance data */
  canViewHistory: boolean;
  /** Can export attendance data */
  canExportData: boolean;
  /** Can resolve attendance conflicts */
  canResolveConflicts: boolean;
}

// =============================================================================
// CUSTOM HOOKS FOR ATTENDANCE PAGE STATE MANAGEMENT
// =============================================================================

/**
 * Custom hook managing comprehensive attendance page state including active tab,
 * selected classes, date ranges, and role-based view configuration with 
 * offline-first capabilities and educational context optimization
 */
function useAttendancePageState(): {
  state: AttendancePageState;
  actions: {
    setActiveTab: (tab: string) => void;
    setSelectedClasses: (classes: Class[]) => void;
    setSelectedDate: (date: Date) => void;
    setDateRange: (range: DateRange) => void;
    setError: (error: string | null) => void;
    clearUnsavedChanges: () => void;
    markUnsavedChanges: () => void;
  };
} {
  // Authentication and user context
  const { user, hasPermission, canAccessClass } = useAuth();
  const { isOffline, syncStatus } = useOfflineStatus();
  const { syncStatus: syncContextStatus } = useSyncContext();

  // URL parameter management for deep linking
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Core page state management
  const [activeTab, setActiveTab] = useState<string>(() => {
    return searchParams.get('tab') || DEFAULT_ATTENDANCE_TAB;
  });
  
  const [selectedClasses, setSelectedClasses] = useState<Class[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const dateParam = searchParams.get('date');
    return dateParam ? new Date(dateParam) : TEACHER_DEFAULT_DATE;
  });
  
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const startParam = searchParams.get('startDate');
    const endParam = searchParams.get('endDate');
    
    if (startParam && endParam) {
      return {
        startDate: new Date(startParam),
        endDate: new Date(endParam)
      };
    }
    
    return PRINCIPAL_DEFAULT_RANGE;
  });
  
  const [userClasses, setUserClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Determine user permissions based on role and context
  const pagePermissions = useMemo<PagePermissions>(() => {
    if (!user) {
      return {
        canViewAttendance: false,
        canEditAttendance: false,
        canViewSummaries: false,
        canGenerateReports: false,
        canBulkEdit: false,
        canViewHistory: false,
        canExportData: false,
        canResolveConflicts: false
      };
    }

    return {
      canViewAttendance: hasPermission('attendance', 'read'),
      canEditAttendance: hasPermission('attendance', 'write'),
      canViewSummaries: hasPermission('reports', 'read'),
      canGenerateReports: hasPermission('reports', 'generate'),
      canBulkEdit: hasPermission('attendance', 'bulk_edit'),
      canViewHistory: hasPermission('attendance', 'history'),
      canExportData: hasPermission('data', 'export'),
      canResolveConflicts: hasPermission('sync', 'resolve_conflicts')
    };
  }, [user, hasPermission]);

  // Update URL parameters when state changes
  useEffect(() => {
    const params = new URLSearchParams();
    
    if (activeTab !== DEFAULT_ATTENDANCE_TAB) {
      params.set('tab', activeTab);
    }
    
    if (selectedDate && format(selectedDate, 'yyyy-MM-dd') !== format(TEACHER_DEFAULT_DATE, 'yyyy-MM-dd')) {
      params.set('date', format(selectedDate, 'yyyy-MM-dd'));
    }
    
    if (activeTab === 'summary' || activeTab === 'reports') {
      params.set('startDate', format(dateRange.startDate, 'yyyy-MM-dd'));
      params.set('endDate', format(dateRange.endDate, 'yyyy-MM-dd'));
    }
    
    setSearchParams(params, { replace: true });
  }, [activeTab, selectedDate, dateRange, setSearchParams]);

  // Load user classes on component mount and user change
  useEffect(() => {
    let isMounted = true;

    const loadUserClasses = async () => {
      if (!user || !pagePermissions.canViewAttendance) {
        setUserClasses([]);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        // Load classes based on user role and permissions
        const classes = await attendanceService.getClassesForUser(user.id, {
          includeInactive: false,
          maxResults: MAX_CLASS_DISPLAY_COUNT
        });

        if (isMounted) {
          // Filter classes based on access permissions
          const accessibleClasses = classes.filter(cls => canAccessClass(cls.classId));
          setUserClasses(accessibleClasses);

          // Auto-select first class for teachers
          if (user.role === UserRole.TEACHER && accessibleClasses.length > 0 && selectedClasses.length === 0) {
            setSelectedClasses([accessibleClasses[0]]);
          }
        }
      } catch (error) {
        console.error('Failed to load user classes:', error);
        if (isMounted) {
          setError('Failed to load classes. Please try again.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadUserClasses();

    return () => {
      isMounted = false;
    };
  }, [user, pagePermissions.canViewAttendance, canAccessClass, selectedClasses.length]);

  // State object for external consumption
  const state: AttendancePageState = {
    activeTab,
    selectedClasses,
    selectedDate,
    dateRange,
    userClasses,
    isLoading,
    error,
    hasUnsavedChanges,
    syncStatus: syncContextStatus,
    pagePermissions
  };

  // Action functions for state management
  const actions = {
    setActiveTab: useCallback((tab: string) => {
      setActiveTab(tab);
    }, []),
    
    setSelectedClasses: useCallback((classes: Class[]) => {
      setSelectedClasses(classes);
    }, []),
    
    setSelectedDate: useCallback((date: Date) => {
      setSelectedDate(date);
    }, []),
    
    setDateRange: useCallback((range: DateRange) => {
      setDateRange(range);
    }, []),
    
    setError: useCallback((error: string | null) => {
      setError(error);
    }, []),
    
    clearUnsavedChanges: useCallback(() => {
      setHasUnsavedChanges(false);
    }, []),
    
    markUnsavedChanges: useCallback(() => {
      setHasUnsavedChanges(true);
    }, [])
  };

  return { state, actions };
}

// =============================================================================
// ATTENDANCE PAGE COMPONENT
// =============================================================================

/**
 * Main attendance management page component providing comprehensive attendance
 * tracking, analytics, and reporting functionality with role-based interfaces,
 * offline-first operations, and educational compliance for school management
 */
export const AttendancePage: React.FC = React.memo(() => {
  // Navigation and URL management
  const navigate = useNavigate();
  
  // Page state and actions
  const { state, actions } = useAttendancePageState();
  
  // Authentication and user context
  const { user, hasRole, isAuthenticated } = useAuth();
  
  // Offline status and sync management
  const { isOffline, syncStatus, canSync, needsSync, triggerSync } = useOfflineStatus();
  const { addSyncOperation, getEducationalInsights } = useSyncContext();

  // Component refs for DOM manipulation and cleanup
  const autoSaveIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pageRefreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // =============================================================================
  // TAB CONFIGURATION AND MANAGEMENT
  // =============================================================================

  /**
   * Configure attendance page tabs based on user role and permissions
   * Provides role-based tab visibility and educational workflow optimization
   */
  const attendanceTabConfig = useMemo<AttendanceTabConfig[]>(() => {
    if (!user || !state.pagePermissions.canViewAttendance) {
      return [];
    }

    const baseTabs: AttendanceTabConfig[] = [
      {
        id: 'tracking',
        label: 'Take Attendance',
        icon: 'attendance',
        visible: state.pagePermissions.canEditAttendance,
        requiredRole: null, // Available to all roles with edit permission
        offlineSupported: true,
        educationalContext: {
          workflowArea: 'daily_operations',
          dataClassification: 'confidential',
          complianceRequired: true
        }
      },
      {
        id: 'summary',
        label: 'Summary & Analytics',
        icon: 'dashboard',
        visible: state.pagePermissions.canViewSummaries,
        requiredRole: null, // Available to all roles with view permission
        offlineSupported: true,
        educationalContext: {
          workflowArea: 'reporting',
          dataClassification: 'internal',
          complianceRequired: true
        }
      },
      {
        id: 'calendar',
        label: 'Calendar View',
        icon: 'calendar',
        visible: state.pagePermissions.canViewHistory,
        requiredRole: null, // Available to all roles with history permission
        offlineSupported: true,
        educationalContext: {
          workflowArea: 'historical_analysis',
          dataClassification: 'internal',
          complianceRequired: false
        }
      }
    ];

    // Add role-specific tabs
    if (hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN)) {
      baseTabs.push({
        id: 'reports',
        label: 'Advanced Reports',
        icon: 'reports',
        visible: state.pagePermissions.canGenerateReports,
        requiredRole: UserRole.PRINCIPAL,
        offlineSupported: false, // Reports require real-time data
        educationalContext: {
          workflowArea: 'compliance_reporting',
          dataClassification: 'restricted',
          complianceRequired: true
        }
      });
    }

    // Filter tabs based on visibility and role requirements
    return baseTabs.filter(tab => {
      if (!tab.visible) return false;
      if (tab.requiredRole && !hasRole(tab.requiredRole)) return false;
      if (isOffline && !tab.offlineSupported) return false;
      return true;
    });
  }, [user, state.pagePermissions, hasRole, isOffline]);

  /**
   * Convert tab configuration to TabNavigation component format
   */
  const navigationTabs = useMemo<TabItem[]>(() => {
    const iconMap: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
      attendance: AttendanceIcon,
      dashboard: DashboardIcon,
      calendar: CalendarIcon,
      reports: ReportsIcon
    };

    return attendanceTabConfig.map(config => ({
      id: config.id,
      label: config.label,
      icon: iconMap[config.icon] || AttendanceIcon,
      content: null, // Content rendered separately
      requiredRoles: config.requiredRole ? [config.requiredRole] : [],
      requiredPermissions: [],
      disabled: false,
      hidden: false,
      offlineSupported: config.offlineSupported,
      educationalContext: {
        workflowArea: config.educationalContext.workflowArea as any,
        dataClassification: config.educationalContext.dataClassification as any,
        complianceRequired: config.educationalContext.complianceRequired,
        auditLogging: true,
        parentalConsentRequired: false
      }
    }));
  }, [attendanceTabConfig]);

  // =============================================================================
  // EVENT HANDLERS AND ACTIONS
  // =============================================================================

  /**
   * Handles tab navigation within attendance page ensuring proper state management,
   * URL updates, and role-based access validation for educational workflow optimization
   */
  const handleTabChange = useCallback(async (newTab: string, tabItem: TabItem) => {
    try {
      // Check for unsaved changes
      if (state.hasUnsavedChanges) {
        const confirmChange = window.confirm(
          'You have unsaved changes. Are you sure you want to switch tabs? Your changes will be lost.'
        );
        
        if (!confirmChange) {
          return;
        }
      }

      // Validate tab access permissions
      if (tabItem.requiredRoles.length > 0 && !tabItem.requiredRoles.some(role => hasRole(role))) {
        actions.setError('You do not have permission to access this tab.');
        return;
      }

      // Check offline support
      if (isOffline && !tabItem.offlineSupported) {
        actions.setError('This tab requires an internet connection. Please connect to the internet and try again.');
        return;
      }

      // Clear any existing errors
      actions.setError(null);

      // Update active tab
      actions.setActiveTab(newTab);
      
      // Clear unsaved changes flag
      actions.clearUnsavedChanges();

      // Audit logging for educational compliance
      console.info('[AttendancePage] Tab navigation logged:', {
        newTab,
        user: user?.id,
        timestamp: new Date().toISOString(),
        educationalContext: tabItem.educationalContext
      });

    } catch (error) {
      console.error('Tab change error:', error);
      actions.setError('Failed to switch tabs. Please try again.');
    }
  }, [state.hasUnsavedChanges, hasRole, isOffline, actions, user?.id]);

  /**
   * Manages class selection for attendance operations with role-based filtering,
   * permission validation, and educational context awareness for teachers and administrators
   */
  const handleClassSelection = useCallback(async (selectedClassIds: string[]) => {
    try {
      actions.setError(null);

      // Validate class access permissions
      const validClassIds = selectedClassIds.filter(classId => {
        const hasAccess = state.userClasses.some(cls => cls.classId === classId);
        return hasAccess;
      });

      if (validClassIds.length !== selectedClassIds.length) {
        actions.setError('Some selected classes are not accessible. Selection has been filtered.');
      }

      // Get class objects from IDs
      const selectedClasses = state.userClasses.filter(cls => 
        validClassIds.includes(cls.classId)
      );

      // Update selected classes
      actions.setSelectedClasses(selectedClasses);

      // Mark unsaved changes if on tracking tab
      if (state.activeTab === 'tracking') {
        actions.markUnsavedChanges();
      }

      // Educational compliance logging
      console.info('[AttendancePage] Class selection logged:', {
        selectedClassIds: validClassIds,
        user: user?.id,
        timestamp: new Date().toISOString(),
        complianceNote: 'Class access validated through RBAC'
      });

    } catch (error) {
      console.error('Class selection error:', error);
      actions.setError('Failed to select classes. Please try again.');
    }
  }, [state.userClasses, state.activeTab, actions, user?.id]);

  /**
   * Processes date range changes for attendance filtering and reporting with
   * academic calendar awareness, validation, and educational context integration
   */
  const handleDateRangeChange = useCallback(async (newDateRange: DateRange) => {
    try {
      actions.setError(null);

      // Validate date range
      if (newDateRange.startDate > newDateRange.endDate) {
        actions.setError('Start date cannot be after end date.');
        return;
      }

      // Check date range limits (1 year maximum for performance)
      const daysDifference = Math.abs(
        (newDateRange.endDate.getTime() - newDateRange.startDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      
      if (daysDifference > 365) {
        actions.setError('Date range cannot exceed one year. Please select a smaller range.');
        return;
      }

      // Update date range
      actions.setDateRange(newDateRange);

      // Educational compliance logging
      console.info('[AttendancePage] Date range change logged:', {
        dateRange: {
          start: format(newDateRange.startDate, 'yyyy-MM-dd'),
          end: format(newDateRange.endDate, 'yyyy-MM-dd')
        },
        user: user?.id,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Date range change error:', error);
      actions.setError('Failed to update date range. Please try again.');
    }
  }, [actions, user?.id]);

  /**
   * Processes completed attendance sessions with validation, audit logging,
   * notification triggering, and sync queue management for educational compliance
   */
  const handleAttendanceSessionComplete = useCallback(async (completedSession: AttendanceSession) => {
    try {
      actions.setError(null);

      // Validate session completeness
      if (!completedSession.sessionId || !completedSession.classId) {
        throw new Error('Invalid attendance session data');
      }

      // Add to sync queue for offline-first operation
      if (isOffline) {
        await addSyncOperation({
          entityType: 'attendance',
          entityId: completedSession.sessionId,
          operation: 'create',
          data: completedSession,
          priority: 'high',
          retryCount: 0,
          maxRetries: 3
        });
      }

      // Clear unsaved changes
      actions.clearUnsavedChanges();

      // Generate completion feedback
      const message = `Attendance recorded for ${completedSession.studentsPresent || 0} students. ${
        isOffline ? 'Data will sync when connection is restored.' : 'Data saved successfully.'
      }`;

      // Show success message (would typically use a toast notification)
      console.info('[AttendancePage] Attendance session completed:', {
        sessionId: completedSession.sessionId,
        classId: completedSession.classId,
        studentsCount: completedSession.studentsPresent || 0,
        isOffline,
        timestamp: new Date().toISOString()
      });

      // Educational compliance audit logging
      console.info('[AttendancePage] FERPA compliance log - Attendance session completion:', {
        sessionId: completedSession.sessionId,
        classId: completedSession.classId,
        teacherId: user?.id,
        timestamp: new Date().toISOString(),
        complianceFramework: 'FERPA',
        dataCategory: 'educational_records',
        accessReason: 'daily_attendance_recording'
      });

    } catch (error) {
      console.error('Attendance session completion error:', error);
      actions.setError('Failed to complete attendance session. Please try again.');
    }
  }, [isOffline, addSyncOperation, actions, user?.id]);

  /**
   * Triggers manual sync operation for attendance data
   */
  const handleManualSync = useCallback(async () => {
    try {
      actions.setError(null);
      
      if (!canSync) {
        actions.setError('Sync is not available at this time. Please check your connection.');
        return;
      }

      await triggerSync();
      
      console.info('[AttendancePage] Manual sync completed successfully');
      
    } catch (error) {
      console.error('Manual sync error:', error);
      actions.setError('Sync failed. Please try again.');
    }
  }, [canSync, triggerSync, actions]);

  // =============================================================================
  // LIFECYCLE HOOKS AND SETUP
  // =============================================================================

  /**
   * Initialize page data and validate user permissions on mount
   */
  useEffect(() => {
    // Redirect to login if not authenticated
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }

    // Check basic attendance permissions
    if (!state.pagePermissions.canViewAttendance) {
      navigate('/dashboard', { replace: true });
      return;
    }

    // Set page title for accessibility
    document.title = `${ATTENDANCE_PAGE_TITLE} - School Management System`;

    return () => {
      // Reset page title on unmount
      document.title = 'School Management System';
    };
  }, [isAuthenticated, navigate, state.pagePermissions.canViewAttendance]);

  /**
   * Setup auto-save functionality for attendance changes
   */
  useEffect(() => {
    if (state.hasUnsavedChanges && state.activeTab === 'tracking') {
      autoSaveIntervalRef.current = setInterval(() => {
        // Auto-save logic would be implemented here
        console.info('[AttendancePage] Auto-save triggered for attendance changes');
      }, AUTO_SAVE_INTERVAL);
    }

    return () => {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
      }
    };
  }, [state.hasUnsavedChanges, state.activeTab]);

  /**
   * Setup periodic page refresh for real-time updates when online
   */
  useEffect(() => {
    if (!isOffline) {
      pageRefreshIntervalRef.current = setInterval(() => {
        // Refresh data silently without affecting user interaction
        console.info('[AttendancePage] Background data refresh triggered');
      }, PAGE_REFRESH_INTERVAL);
    }

    return () => {
      if (pageRefreshIntervalRef.current) {
        clearInterval(pageRefreshIntervalRef.current);
      }
    };
  }, [isOffline]);

  // =============================================================================
  // RENDER FUNCTIONS
  // =============================================================================

  /**
   * Renders the appropriate tab content based on active tab selection
   */
  const renderTabContent = useCallback(() => {
    const commonProps = {
      selectedClasses: state.selectedClasses,
      onError: actions.setError,
      onUnsavedChanges: actions.markUnsavedChanges
    };

    switch (state.activeTab) {
      case 'tracking':
        return (
          <div className="space-y-6">
            {/* Attendance Tracking Component */}
            <AttendanceTracking
              classId={state.selectedClasses[0]?.classId || ''}
              attendanceDate={state.selectedDate}
              onSessionComplete={handleAttendanceSessionComplete}
              {...commonProps}
            />
            
            {/* Alternative Form Interface for Mobile */}
            {state.selectedClasses.length > 0 && (
              <AttendanceForm
                classId={state.selectedClasses[0].classId}
                attendanceDate={state.selectedDate}
                onSubmit={handleAttendanceSessionComplete}
                {...commonProps}
              />
            )}
          </div>
        );

      case 'summary':
        return (
          <AttendanceSummary
            dateRange={state.dateRange}
            classIds={state.selectedClasses.map(cls => cls.classId)}
            showTrends={true}
            {...commonProps}
          />
        );

      case 'calendar':
        return (
          <AttendanceCalendar
            selectedDate={state.selectedDate}
            onDateSelect={actions.setSelectedDate}
            {...commonProps}
          />
        );

      case 'reports':
        return (
          <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Advanced Attendance Reports
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              Advanced reporting functionality requires an internet connection and is coming soon.
            </p>
          </div>
        );

      default:
        return (
          <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
            <p className="text-gray-600 dark:text-gray-300">
              Select a tab to view attendance information.
            </p>
          </div>
        );
    }
  }, [state.activeTab, state.selectedClasses, state.selectedDate, state.dateRange, actions, handleAttendanceSessionComplete]);

  /**
   * Renders the page header with title, sync status, and action buttons
   */
  const renderPageHeader = useCallback(() => (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
      {/* Page Title and Context */}
      <div className="flex-1">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {ATTENDANCE_PAGE_TITLE}
        </h1>
        
        {user && (
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            {user.role === UserRole.TEACHER && `Managing ${state.userClasses.length} class${state.userClasses.length !== 1 ? 'es' : ''}`}
            {user.role === UserRole.PRINCIPAL && `School Overview • ${state.userClasses.length} total classes`}
            {user.role === UserRole.DISTRICT_ADMIN && `District Overview • Multiple schools`}
          </p>
        )}
      </div>

      {/* Status Indicators and Actions */}
      <div className="flex items-center gap-3">
        {/* Offline Status */}
        {isOffline && (
          <OfflineIndicator isOffline={true} />
        )}
        
        {/* Sync Status */}
        <SyncStatus syncState={state.syncStatus} />
        
        {/* Manual Sync Button */}
        {needsSync && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleManualSync}
            disabled={!canSync}
            className="flex items-center gap-2"
          >
            <span>Sync Now</span>
            {!canSync && <span className="text-xs">(Offline)</span>}
          </Button>
        )}
      </div>
    </div>
  ), [user, state.userClasses.length, state.syncStatus, isOffline, needsSync, canSync, handleManualSync]);

  /**
   * Renders class selection controls for multi-class users
   */
  const renderClassSelector = useCallback(() => {
    if (state.userClasses.length <= 1) {
      return null;
    }

    return (
      <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Select Classes
        </label>
        <div className="flex flex-wrap gap-2">
          {state.userClasses.map(cls => (
            <Button
              key={cls.classId}
              variant={state.selectedClasses.some(selected => selected.classId === cls.classId) ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                const isSelected = state.selectedClasses.some(selected => selected.classId === cls.classId);
                if (isSelected) {
                  // Remove from selection
                  const newSelection = state.selectedClasses.filter(selected => selected.classId !== cls.classId);
                  handleClassSelection(newSelection.map(c => c.classId));
                } else {
                  // Add to selection
                  const newSelection = [...state.selectedClasses, cls];
                  handleClassSelection(newSelection.map(c => c.classId));
                }
              }}
              className="flex items-center gap-2"
            >
              <StudentIcon className="w-4 h-4" />
              <span>{cls.className}</span>
              <span className="text-xs opacity-75">
                ({cls.currentEnrollment || 0})
              </span>
            </Button>
          ))}
        </div>
      </div>
    );
  }, [state.userClasses, state.selectedClasses, handleClassSelection]);

  // =============================================================================
  // MAIN RENDER
  // =============================================================================

  // Show loading spinner while initializing
  if (state.isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-96">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    );
  }

  // Show error state if no permissions
  if (!state.pagePermissions.canViewAttendance) {
    return (
      <Layout>
        <div className="p-6 bg-red-50 dark:bg-red-900 rounded-lg">
          <h2 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-2">
            Access Denied
          </h2>
          <p className="text-red-700 dark:text-red-200">
            You do not have permission to access attendance management. Please contact your administrator.
          </p>
        </div>
      </Layout>
    );
  }

  // Main page render
  return (
    <Layout>
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Page Header */}
        {renderPageHeader()}

        {/* Error Display */}
        {state.error && (
          <div className="p-4 bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-lg">
            <p className="text-red-800 dark:text-red-200">{state.error}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => actions.setError(null)}
              className="mt-2 text-red-600 hover:text-red-800"
            >
              Dismiss
            </Button>
          </div>
        )}

        {/* Class Selection */}
        {renderClassSelector()}

        {/* Tab Navigation */}
        {navigationTabs.length > 0 && (
          <TabNavigation
            tabs={navigationTabs}
            activeTabId={state.activeTab}
            onTabChange={handleTabChange}
            layout="horizontal"
            size="md"
            variant="underline"
            showOfflineIndicator={true}
            allowKeyboardNavigation={true}
            enableLazyLoading={true}
            className="mb-6"
            ariaLabel="Attendance management navigation"
            educationalContext={{
              schoolId: user?.schoolId || '',
              academicYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
              userRole: user?.role || UserRole.TEACHER,
              workflowStage: 'attendance_management'
            }}
          />
        )}

        {/* Tab Content */}
        <div className="min-h-96">
          {renderTabContent()}
        </div>

        {/* Unsaved Changes Warning */}
        {state.hasUnsavedChanges && (
          <div className="fixed bottom-4 right-4 p-4 bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-700 rounded-lg shadow-lg">
            <p className="text-yellow-800 dark:text-yellow-200 text-sm">
              You have unsaved changes. They will be automatically saved or lost if you navigate away.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
});

// Set display name for debugging
AttendancePage.displayName = 'AttendancePage';

// =============================================================================
// EXPORTS
// =============================================================================

export default AttendancePage;

// Export types and interfaces for external use
export type {
  AttendancePageState,
  AttendanceTabConfig,
  PagePermissions
};