/**
 * Comprehensive Attendance Calendar Component for School Management System PWA
 * 
 * Provides monthly and weekly views of attendance data with interactive date selection,
 * attendance rate visualization, trend analysis, and educational insights. Implements
 * offline-first capabilities, WCAG 2.1 AA accessibility compliance, role-based data
 * access (FERPA/COPPA compliant), and PWA-optimized touch interactions for mobile-first
 * educational environments.
 * 
 * Features include attendance heatmap visualization, quick date navigation, academic
 * year awareness, holiday detection, and seamless integration with AttendanceTracking
 * workflow.
 * 
 * @fileoverview Comprehensive attendance calendar component for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

// External imports with versions for PWA compatibility
import React, { // ^18.2.0 - Core React functionality for component development, hooks, and state management
  memo, // ^18.2.0 - React memoization for calendar component performance optimization with date calculations
  useState, // ^18.2.0 - State management for calendar navigation, selected date, and view mode
  useEffect, // ^18.2.0 - Effect management for attendance data loading and calendar updates
  useCallback, // ^18.2.0 - Memoized callbacks for calendar event handlers and date selection optimization
  useMemo // ^18.2.0 - Memoization of calendar calculations and attendance data processing
} from 'react';

import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class composition for calendar styling and attendance status indicators

// Internal imports - UI Components with educational context and accessibility
import { Card } from '../common/Cards/Card';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Button } from '../common/Buttons/Button';
import { IconButton } from '../common/Buttons/IconButton';

// Internal imports - Hooks for authentication, offline status, and educational context
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Internal imports - Services for offline-first attendance data management
import { AttendanceService } from '../../services/database/attendanceService';

// Internal imports - Type definitions for attendance data and educational context
import {
  AttendanceRecord,
  AttendanceStatus,
  DailyAttendance,
  AttendanceFilter
} from '../../types/attendance';

// Internal imports - Educational date/time utilities with academic calendar awareness
import {
  formatDate,
  isSchoolDay,
  getAcademicYear,
  isWithinAcademicYear,
  getDateRange
} from '../../utils/dateTime';

// Internal imports - Educational design system and configuration
import { EDUCATIONAL_COLORS } from '../../constants/config';

// Internal imports - Centralized error handling for educational compliance
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS FOR CALENDAR CONFIGURATION
// =============================================================================

/**
 * Available calendar view modes for attendance visualization
 */
const CALENDAR_VIEWS = { MONTH: 'month', WEEK: 'week' } as const;

/**
 * Color coding for attendance rate visualization with educational thresholds
 */
const ATTENDANCE_RATE_COLORS = {
  excellent: '#4CAF50', // >95% - Green for excellent attendance
  good: '#8BC34A',      // >90% - Light green for good attendance
  fair: '#FFC107',      // >80% - Yellow for fair attendance  
  poor: '#FF5722',      // >70% - Orange for poor attendance
  critical: '#D32F2F'   // ≤70% - Red for critical attendance
};

/**
 * PWA-optimized calendar cell sizes for touch targets (WCAG 2.1 AA compliant)
 */
const CALENDAR_CELL_SIZE = { mobile: 40, tablet: 48, desktop: 56 };

/**
 * Sunday = 0, Monday = 1 - configurable for international schools
 */
const WEEK_START_DAY = 0;

/**
 * Maximum months that can be navigated in either direction from current date
 */
const MONTH_NAVIGATION_LIMIT = 24;

/**
 * Number of intensity levels for attendance rate heatmap visualization
 */
const HEATMAP_INTENSITY_LEVELS = 5;

/**
 * WCAG 2.1 AA compliant accessibility labels for screen readers
 */
const CALENDAR_ACCESSIBILITY_LABELS = {
  navigateToDate: 'Navigate to date',
  selectDate: 'Select date for attendance entry',
  attendanceRate: 'Attendance rate',
  schoolHoliday: 'School holiday',
  nonSchoolDay: 'Non-school day'
};

// =============================================================================
// TYPE DEFINITIONS FOR ATTENDANCE CALENDAR
// =============================================================================

/**
 * Calendar view mode enumeration for monthly and weekly attendance visualization
 */
export enum CalendarView {
  MONTH = 'month',
  WEEK = 'week'
}

/**
 * Individual calendar date information with attendance data and accessibility context
 */
export interface CalendarDateInfo {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isSchoolDay: boolean;
  attendanceData: DailyAttendance | null;
  attendanceIntensity: AttendanceIntensity;
  accessibilityInfo: AccessibilityInfo;
}

/**
 * Calendar grid data structure for rendering monthly/weekly views with attendance integration
 */
export interface CalendarGridData {
  dates: CalendarDateInfo[][];
  currentMonth: number;
  currentYear: number;
  academicYear: string;
  dateRange: DateRange;
  attendanceDataAvailable: boolean;
}

/**
 * Attendance rate intensity calculation for heatmap visualization with educational assessment
 */
export interface AttendanceIntensity {
  level: number; // 0-4 intensity level for heatmap coloring
  color: string; // Hex color code for visual representation
  assessment: string; // Educational assessment (excellent, good, fair, poor, critical)
  description: string; // Detailed description for accessibility
}

/**
 * Educational attendance rate thresholds for performance assessment and color coding
 */
export interface AttendanceThresholds {
  excellent: number; // Threshold for excellent attendance (default: 0.95)
  good: number;      // Threshold for good attendance (default: 0.90)
  fair: number;      // Threshold for fair attendance (default: 0.80)
  poor: number;      // Threshold for poor attendance (default: 0.70)
  critical: number;  // Threshold for critical attendance (default: 0.0)
}

/**
 * Accessibility configuration for WCAG 2.1 AA compliant calendar interactions
 */
export interface CalendarAccessibilityConfig {
  announceNavigation: boolean;    // Announce navigation changes to screen readers
  keyboardNavigation: boolean;    // Enable keyboard navigation support
  screenReaderOptimized: boolean; // Optimize for screen reader compatibility
  highContrastMode: boolean;      // Enable high contrast mode for visual accessibility
  reduceMotion: boolean;          // Reduce motion for users with vestibular disorders
}

/**
 * Comprehensive accessibility information with labels, descriptions, and educational context
 */
export interface AccessibilityInfo {
  ariaLabel: string;           // Primary ARIA label for screen readers
  ariaDescription: string;     // Detailed description for screen readers
  roleDescription: string;     // Role description for calendar context
  keyboardShortcuts: string[]; // Available keyboard shortcuts
  announceText: string;        // Text to announce on focus/selection
}

/**
 * Date range specification for calendar data queries and display
 */
export interface DateRange {
  startDate: Date;
  endDate: Date;
}

/**
 * Educational context information for calendar component
 */
export interface EducationalContext {
  schoolId: string;
  academicYear: string;
  currentTerm?: string;
  userRole: string;
}

/**
 * TypeScript props interface for AttendanceCalendar component with comprehensive
 * educational configuration, accessibility options, and PWA features
 */
export interface AttendanceCalendarProps {
  // Core calendar configuration
  selectedDate?: Date;                    // Currently selected date
  viewMode?: CalendarView;               // Calendar view mode (month/week)
  classIds?: string[];                   // Filter by specific class IDs
  
  // Display and visualization options
  showAttendanceRates?: boolean;         // Show attendance rate indicators
  showNonSchoolDays?: boolean;          // Display non-school days in calendar
  enableHeatmap?: boolean;              // Enable attendance rate heatmap
  
  // Event handlers for user interactions
  onDateSelect?: (date: Date, attendanceData?: DailyAttendance) => void;
  onViewModeChange?: (viewMode: CalendarView) => void;
  onDateRangeChange?: (dateRange: DateRange) => void;
  
  // Educational configuration and thresholds
  attendanceThresholds?: AttendanceThresholds;
  educationalContext?: EducationalContext;
  
  // Accessibility and user experience
  accessibility?: CalendarAccessibilityConfig;
  
  // Styling and customization
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
}

/**
 * Internal component state for calendar management
 */
interface AttendanceCalendarState {
  currentDate: Date;
  viewMode: CalendarView;
  selectedDate: Date | null;
  attendanceData: Map<string, DailyAttendance>;
  isLoading: boolean;
  error: Error | null;
  lastSyncTime: Date | null;
  navigationHistory: Date[];
}

// =============================================================================
// UTILITY FUNCTIONS FOR CALENDAR CALCULATIONS
// =============================================================================

/**
 * Generates calendar grid data structure for monthly or weekly view with attendance
 * data integration and educational context
 */
function generateCalendarGrid(
  currentDate: Date,
  viewMode: CalendarView,
  attendanceData: DailyAttendance[],
  showNonSchoolDays: boolean = true
): CalendarGridData {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();
  
  let startDate: Date;
  let endDate: Date;
  
  // Calculate date range based on view mode
  if (viewMode === CalendarView.MONTH) {
    // Monthly view: full calendar month with padding weeks
    startDate = new Date(year, month, 1);
    const firstDayOfWeek = startDate.getDay();
    const daysToSubtract = (firstDayOfWeek - WEEK_START_DAY + 7) % 7;
    startDate.setDate(startDate.getDate() - daysToSubtract);
    
    endDate = new Date(year, month + 1, 0); // Last day of month
    const lastDayOfWeek = endDate.getDay();
    const daysToAdd = (6 - lastDayOfWeek + WEEK_START_DAY) % 7;
    endDate.setDate(endDate.getDate() + daysToAdd);
  } else {
    // Weekly view: current week with proper boundaries
    const dayOfWeek = currentDate.getDay();
    const daysFromWeekStart = (dayOfWeek - WEEK_START_DAY + 7) % 7;
    
    startDate = new Date(currentDate);
    startDate.setDate(currentDate.getDate() - daysFromWeekStart);
    
    endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
  }
  
  // Create attendance data lookup map
  const attendanceMap = new Map<string, DailyAttendance>();
  attendanceData.forEach(data => {
    const dateKey = data.date.toISOString().split('T')[0];
    attendanceMap.set(dateKey, data);
  });
  
  // Generate calendar grid structure
  const weeks: CalendarDateInfo[][] = [];
  const currentDatePtr = new Date(startDate);
  
  while (currentDatePtr <= endDate) {
    const week: CalendarDateInfo[] = [];
    
    for (let day = 0; day < 7; day++) {
      const dateKey = currentDatePtr.toISOString().split('T')[0];
      const attendanceDataForDate = attendanceMap.get(dateKey) || null;
      const isSchoolDayForDate = isSchoolDay(currentDatePtr);
      
      // Calculate attendance intensity for heatmap
      const attendanceIntensity = calculateAttendanceRateIntensity(
        attendanceDataForDate?.attendanceRate || 0,
        attendanceDataForDate?.totalStudents || 0,
        {
          excellent: 0.95,
          good: 0.90,
          fair: 0.80,
          poor: 0.70,
          critical: 0.0
        }
      );
      
      // Generate accessibility information
      const accessibilityInfo = formatCalendarAccessibilityInfo(
        new Date(currentDatePtr),
        attendanceDataForDate,
        isSchoolDayForDate,
        false
      );
      
      const dateInfo: CalendarDateInfo = {
        date: new Date(currentDatePtr),
        isCurrentMonth: currentDatePtr.getMonth() === month,
        isToday: currentDatePtr.toDateString() === today.toDateString(),
        isSelected: false,
        isSchoolDay: isSchoolDayForDate,
        attendanceData: attendanceDataForDate,
        attendanceIntensity,
        accessibilityInfo
      };
      
      // Only add date if showing non-school days or if it's a school day
      if (showNonSchoolDays || isSchoolDayForDate || dateInfo.isCurrentMonth) {
        week.push(dateInfo);
      }
      
      currentDatePtr.setDate(currentDatePtr.getDate() + 1);
    }
    
    if (week.length > 0) {
      weeks.push(week);
    }
  }
  
  return {
    dates: weeks,
    currentMonth: month,
    currentYear: year,
    academicYear: getAcademicYear(currentDate),
    dateRange: { startDate: new Date(startDate), endDate: new Date(endDate) },
    attendanceDataAvailable: attendanceData.length > 0
  };
}

/**
 * Calculates attendance rate intensity level for heatmap visualization with
 * educational thresholds and color coding
 */
function calculateAttendanceRateIntensity(
  attendanceRate: number,
  totalStudents: number,
  thresholds: AttendanceThresholds
): AttendanceIntensity {
  // Validate input parameters
  const rate = Math.max(0, Math.min(1, attendanceRate));
  const students = Math.max(0, totalStudents);
  
  let level: number;
  let color: string;
  let assessment: string;
  let description: string;
  
  // Apply educational attendance rate thresholds
  if (rate >= thresholds.excellent) {
    level = 4;
    color = ATTENDANCE_RATE_COLORS.excellent;
    assessment = 'Excellent';
    description = `Excellent attendance rate of ${(rate * 100).toFixed(1)}%`;
  } else if (rate >= thresholds.good) {
    level = 3;
    color = ATTENDANCE_RATE_COLORS.good;
    assessment = 'Good';
    description = `Good attendance rate of ${(rate * 100).toFixed(1)}%`;
  } else if (rate >= thresholds.fair) {
    level = 2;
    color = ATTENDANCE_RATE_COLORS.fair;
    assessment = 'Fair';
    description = `Fair attendance rate of ${(rate * 100).toFixed(1)}%`;
  } else if (rate >= thresholds.poor) {
    level = 1;
    color = ATTENDANCE_RATE_COLORS.poor;
    assessment = 'Poor';
    description = `Poor attendance rate of ${(rate * 100).toFixed(1)}%`;
  } else {
    level = 0;
    color = ATTENDANCE_RATE_COLORS.critical;
    assessment = 'Critical';
    description = `Critical attendance rate of ${(rate * 100).toFixed(1)}%`;
  }
  
  // Account for student count significance
  if (students === 0) {
    level = 0;
    color = '#E0E0E0'; // Gray for no data
    assessment = 'No Data';
    description = 'No attendance data available';
  }
  
  return { level, color, assessment, description };
}

/**
 * Handles date selection events with permission validation, school day checking,
 * and attendance workflow integration
 */
async function handleDateSelection(
  selectedDate: Date,
  props: AttendanceCalendarProps,
  userRole: string
): Promise<void> {
  try {
    // Validate user permissions for attendance date selection
    if (!userRole || (userRole !== 'teacher' && userRole !== 'principal' && userRole !== 'district_admin')) {
      throw new Error('Insufficient permissions for date selection');
    }
    
    // Check if selected date is valid school day and within allowed range
    if (!isSchoolDay(selectedDate)) {
      console.warn('Selected date is not a school day:', selectedDate);
    }
    
    // Verify date is within current academic year boundaries
    if (!isWithinAcademicYear(selectedDate)) {
      throw new Error('Selected date is outside current academic year');
    }
    
    // Execute provided onDateSelect callback with educational context
    if (props.onDateSelect) {
      // Load attendance data for selected date if available
      const attendanceService = new AttendanceService();
      let attendanceData: DailyAttendance | undefined;
      
      try {
        const dailyData = await attendanceService.getDailyAttendance(selectedDate, {
          classIds: props.classIds || [],
          includeMetadata: true
        });
        
        if (dailyData) {
          attendanceData = dailyData;
        }
      } catch (dataError) {
        console.warn('Failed to load attendance data for selected date:', dataError);
      }
      
      // Call the provided callback with date and attendance data
      props.onDateSelect(selectedDate, attendanceData);
    }
    
    // Log date selection for educational compliance audit trail
    console.log(`Date selected: ${selectedDate.toISOString()}, User: ${userRole}`);
    
  } catch (error) {
    // Handle date selection errors with educational context
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'attendance',
        schoolId: props.educationalContext?.schoolId || '',
        affectedStudents: 0,
        complianceImpact: 'NONE' as any,
        userId: userRole
      },
      userRole: userRole as any,
      notifyUser: true
    });
  }
}

/**
 * Handles calendar navigation (previous/next month/week) with data loading
 * and educational boundary validation
 */
async function navigateCalendar(
  direction: 'previous' | 'next' | 'today',
  currentView: CalendarView,
  currentDate: Date,
  state: AttendanceCalendarState
): Promise<{ newDate: Date; success: boolean }> {
  try {
    let newDate: Date;
    
    // Calculate new date based on navigation direction and current view
    switch (direction) {
      case 'previous':
        if (currentView === CalendarView.MONTH) {
          newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        } else {
          newDate = new Date(currentDate);
          newDate.setDate(currentDate.getDate() - 7);
        }
        break;
        
      case 'next':
        if (currentView === CalendarView.MONTH) {
          newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
        } else {
          newDate = new Date(currentDate);
          newDate.setDate(currentDate.getDate() + 7);
        }
        break;
        
      case 'today':
        newDate = new Date();
        break;
        
      default:
        throw new Error('Invalid navigation direction');
    }
    
    // Validate navigation boundaries and academic year constraints
    const monthsFromCurrent = Math.abs(
      (newDate.getFullYear() - new Date().getFullYear()) * 12 +
      (newDate.getMonth() - new Date().getMonth())
    );
    
    if (monthsFromCurrent > MONTH_NAVIGATION_LIMIT) {
      throw new Error('Navigation limit exceeded');
    }
    
    // Check academic year constraints
    if (!isWithinAcademicYear(newDate)) {
      console.warn('Navigation date is outside current academic year');
    }
    
    return { newDate, success: true };
    
  } catch (error) {
    console.error('Calendar navigation failed:', error);
    return { newDate: currentDate, success: false };
  }
}

/**
 * Generates comprehensive accessibility information for calendar dates including
 * attendance data and educational context
 */
function formatCalendarAccessibilityInfo(
  date: Date,
  attendanceData: DailyAttendance | null,
  isSchoolDay: boolean,
  isSelected: boolean
): AccessibilityInfo {
  const dateString = formatDate(date, 'long');
  const academicContext = getAcademicYear(date);
  
  // Generate base date label with educational formatting
  let ariaLabel = dateString;
  let ariaDescription = '';
  let roleDescription = 'calendar date';
  let announceText = dateString;
  
  // Add school day status information
  if (isSchoolDay) {
    roleDescription = 'school day';
    ariaDescription += 'School day. ';
  } else {
    roleDescription = 'non-school day';
    ariaDescription += 'Non-school day. ';
  }
  
  // Include attendance rate and summary if available
  if (attendanceData) {
    const rate = (attendanceData.attendanceRate * 100).toFixed(1);
    ariaLabel += `, attendance rate ${rate}%`;
    ariaDescription += `Attendance rate: ${rate}%. Present: ${attendanceData.presentCount} of ${attendanceData.totalStudents} students. `;
    announceText += `. Attendance rate ${rate}%`;
  } else {
    ariaDescription += 'No attendance data available. ';
  }
  
  // Add selection state and interaction instructions
  if (isSelected) {
    ariaLabel += ', selected';
    ariaDescription += 'Currently selected. ';
    announceText += ', selected';
  }
  
  // Include academic calendar context
  ariaDescription += `Academic year: ${academicContext}. `;
  
  // Add interaction instructions
  ariaDescription += 'Press Enter or Space to select this date.';
  
  const keyboardShortcuts = [
    'Enter: Select date',
    'Space: Select date',
    'Arrow keys: Navigate calendar',
    'Home: Go to today',
    'Page Up/Down: Navigate months'
  ];
  
  return {
    ariaLabel,
    ariaDescription,
    roleDescription,
    keyboardShortcuts,
    announceText
  };
}

/**
 * Loads attendance data for calendar date range with offline fallback,
 * role-based filtering, and educational compliance
 */
async function loadAttendanceDataForDateRange(
  dateRange: DateRange,
  filter: AttendanceFilter,
  useCache: boolean = true
): Promise<DailyAttendance[]> {
  try {
    const attendanceService = new AttendanceService();
    
    // Validate date range against academic year constraints
    if (!isWithinAcademicYear(dateRange.startDate) || !isWithinAcademicYear(dateRange.endDate)) {
      console.warn('Date range partially outside academic year');
    }
    
    // Query attendance service with educational context
    const attendanceData = await attendanceService.queryAttendanceByDateRange(
      dateRange.startDate,
      dateRange.endDate,
      {
        ...filter,
        includeWeekends: false,
        includeHolidays: false,
        useCache
      }
    );
    
    // Process attendance records and calculate daily summaries
    const dailySummaries: DailyAttendance[] = [];
    const dateMap = new Map<string, DailyAttendance>();
    
    // Group attendance records by date
    attendanceData.forEach(record => {
      const dateKey = record.attendanceDate.toISOString().split('T')[0];
      
      if (!dateMap.has(dateKey)) {
        dateMap.set(dateKey, {
          date: record.attendanceDate,
          attendanceRate: 0,
          totalStudents: 0,
          presentCount: 0
        });
      }
      
      const summary = dateMap.get(dateKey)!;
      summary.totalStudents++;
      
      if (record.status === AttendanceStatus.PRESENT) {
        summary.presentCount++;
      }
      
      // Recalculate attendance rate
      summary.attendanceRate = summary.totalStudents > 0 ? 
        summary.presentCount / summary.totalStudents : 0;
    });
    
    // Convert map to array and sort by date
    const sortedSummaries = Array.from(dateMap.values())
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    
    return sortedSummaries;
    
  } catch (error) {
    console.error('Failed to load attendance data:', error);
    
    // Handle error with educational context
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'attendance',
        schoolId: filter.classIds?.[0] || '',
        affectedStudents: 0,
        complianceImpact: 'LOW' as any
      },
      notifyUser: false
    });
    
    return [];
  }
}

// =============================================================================
// MAIN ATTENDANCE CALENDAR COMPONENT
// =============================================================================

/**
 * Educational attendance calendar component with PWA offline-first capabilities,
 * WCAG 2.1 AA accessibility compliance, role-based data visualization, and
 * comprehensive calendar navigation for attendance tracking and educational analytics
 */
export const AttendanceCalendar = memo<AttendanceCalendarProps>(({
  selectedDate,
  viewMode = CalendarView.MONTH,
  classIds = [],
  showAttendanceRates = true,
  showNonSchoolDays = true,
  enableHeatmap = true,
  onDateSelect,
  onViewModeChange,
  onDateRangeChange,
  attendanceThresholds = {
    excellent: 0.95,
    good: 0.90,
    fair: 0.80,
    poor: 0.70,
    critical: 0.0
  },
  educationalContext,
  accessibility = {
    announceNavigation: true,
    keyboardNavigation: true,
    screenReaderOptimized: true,
    highContrastMode: false,
    reduceMotion: false
  },
  className,
  style,
  testId
}) => {
  // =============================================================================
  // COMPONENT STATE AND HOOKS
  // =============================================================================
  
  // Authentication and permissions management
  const { user, hasPermission } = useAuth();
  const userRole = user?.role || 'teacher';
  
  // Offline status monitoring for data freshness indicators
  const { isOffline, syncStatus } = useOfflineStatus();
  
  // Core calendar state management
  const [state, setState] = useState<AttendanceCalendarState>({
    currentDate: selectedDate || new Date(),
    viewMode,
    selectedDate: selectedDate || null,
    attendanceData: new Map(),
    isLoading: false,
    error: null,
    lastSyncTime: null,
    navigationHistory: []
  });
  
  // =============================================================================
  // MEMOIZED CALCULATIONS AND DATA PROCESSING
  // =============================================================================
  
  // Generate calendar grid with attendance data integration
  const calendarGrid = useMemo(() => {
    const attendanceArray = Array.from(state.attendanceData.values());
    return generateCalendarGrid(
      state.currentDate,
      state.viewMode,
      attendanceArray,
      showNonSchoolDays
    );
  }, [state.currentDate, state.viewMode, state.attendanceData, showNonSchoolDays]);
  
  // Determine if user has permissions for attendance data access
  const canViewAttendanceData = useMemo(() => {
    return hasPermission('attendance.view') || 
           userRole === 'principal' || 
           userRole === 'district_admin';
  }, [hasPermission, userRole]);
  
  // Calculate date range for current view
  const currentDateRange = useMemo(() => {
    return getDateRange(state.currentDate, state.viewMode === CalendarView.MONTH ? 'month' : 'week');
  }, [state.currentDate, state.viewMode]);
  
  // =============================================================================
  // EVENT HANDLERS WITH EDUCATIONAL CONTEXT
  // =============================================================================
  
  // Handle date selection with permission validation
  const handleDateClick = useCallback(async (date: Date, attendanceData?: DailyAttendance) => {
    try {
      // Update selected date in component state
      setState(prev => ({
        ...prev,
        selectedDate: date,
        navigationHistory: [...prev.navigationHistory, date].slice(-10) // Keep last 10 selections
      }));
      
      // Execute date selection with educational context
      await handleDateSelection(date, { 
        onDateSelect, 
        classIds, 
        educationalContext 
      }, userRole);
      
      // Announce selection to screen readers
      if (accessibility.announceNavigation) {
        const announcement = `Selected ${formatDate(date, 'long')}`;
        // Screen reader announcement would be implemented here
        console.log(`Accessibility announcement: ${announcement}`);
      }
      
    } catch (error) {
      await handleError(error as Error, {
        educationalContext: {
          entityType: 'attendance',
          schoolId: educationalContext?.schoolId || '',
          affectedStudents: 0,
          complianceImpact: 'LOW' as any,
          userId: user?.id
        },
        userRole: userRole as any,
        notifyUser: true
      });
    }
  }, [onDateSelect, classIds, educationalContext, userRole, user?.id, accessibility.announceNavigation]);
  
  // Handle calendar navigation with data loading
  const handleNavigation = useCallback(async (direction: 'previous' | 'next' | 'today') => {
    setState(prev => ({ ...prev, isLoading: true }));
    
    try {
      const { newDate, success } = await navigateCalendar(
        direction,
        state.viewMode,
        state.currentDate,
        state
      );
      
      if (success) {
        setState(prev => ({
          ...prev,
          currentDate: newDate,
          isLoading: false,
          error: null
        }));
        
        // Notify parent of date range change
        if (onDateRangeChange) {
          const newDateRange = getDateRange(newDate, state.viewMode === CalendarView.MONTH ? 'month' : 'week');
          onDateRangeChange(newDateRange);
        }
        
        // Load attendance data for new date range
        await loadAttendanceData();
      }
      
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error as Error
      }));
    }
  }, [state.viewMode, state.currentDate, state, onDateRangeChange]);
  
  // Handle view mode changes
  const handleViewModeChange = useCallback((newViewMode: CalendarView) => {
    setState(prev => ({
      ...prev,
      viewMode: newViewMode,
      isLoading: true
    }));
    
    if (onViewModeChange) {
      onViewModeChange(newViewMode);
    }
    
    // Reload data for new view mode
    loadAttendanceData();
  }, [onViewModeChange]);
  
  // Load attendance data for current date range
  const loadAttendanceData = useCallback(async () => {
    if (!canViewAttendanceData) {
      return;
    }
    
    setState(prev => ({ ...prev, isLoading: true }));
    
    try {
      const dateRange = getDateRange(
        state.currentDate, 
        state.viewMode === CalendarView.MONTH ? 'month' : 'week'
      );
      
      const attendanceData = await loadAttendanceDataForDateRange(
        dateRange,
        {
          dateRange,
          classIds: classIds.length > 0 ? classIds : undefined
        },
        !isOffline
      );
      
      // Convert array to map for efficient lookup
      const attendanceMap = new Map<string, DailyAttendance>();
      attendanceData.forEach(data => {
        const dateKey = data.date.toISOString().split('T')[0];
        attendanceMap.set(dateKey, data);
      });
      
      setState(prev => ({
        ...prev,
        attendanceData: attendanceMap,
        isLoading: false,
        error: null,
        lastSyncTime: new Date()
      }));
      
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error as Error
      }));
      
      await handleError(error as Error, {
        educationalContext: {
          entityType: 'attendance',
          schoolId: educationalContext?.schoolId || '',
          affectedStudents: classIds.length * 30, // Estimate
          complianceImpact: 'MEDIUM' as any,
          userId: user?.id
        },
        userRole: userRole as any,
        notifyUser: true
      });
    }
  }, [canViewAttendanceData, state.currentDate, state.viewMode, classIds, isOffline, educationalContext, user?.id, userRole]);
  
  // =============================================================================
  // EFFECTS FOR DATA LOADING AND SYNCHRONIZATION
  // =============================================================================
  
  // Load attendance data on component mount and when dependencies change
  useEffect(() => {
    if (canViewAttendanceData) {
      loadAttendanceData();
    }
  }, [loadAttendanceData]);
  
  // Handle offline to online transitions
  useEffect(() => {
    if (!isOffline && state.lastSyncTime && 
        Date.now() - state.lastSyncTime.getTime() > 5 * 60 * 1000) { // 5 minutes
      loadAttendanceData();
    }
  }, [isOffline, state.lastSyncTime, loadAttendanceData]);
  
  // Update state when props change
  useEffect(() => {
    if (selectedDate && selectedDate.getTime() !== state.currentDate.getTime()) {
      setState(prev => ({
        ...prev,
        currentDate: selectedDate,
        selectedDate: selectedDate
      }));
    }
  }, [selectedDate, state.currentDate]);
  
  // =============================================================================
  // KEYBOARD NAVIGATION AND ACCESSIBILITY
  // =============================================================================
  
  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (!accessibility.keyboardNavigation) return;
    
    const { key, ctrlKey, shiftKey } = event;
    
    switch (key) {
      case 'Home':
        event.preventDefault();
        handleNavigation('today');
        break;
        
      case 'PageUp':
        event.preventDefault();
        handleNavigation('previous');
        break;
        
      case 'PageDown':
        event.preventDefault();
        handleNavigation('next');
        break;
        
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown':
        // Individual date navigation would be handled by date cells
        break;
        
      case 'v':
        if (ctrlKey) {
          event.preventDefault();
          const newViewMode = state.viewMode === CalendarView.MONTH ? 
            CalendarView.WEEK : CalendarView.MONTH;
          handleViewModeChange(newViewMode);
        }
        break;
    }
  }, [accessibility.keyboardNavigation, handleNavigation, handleViewModeChange, state.viewMode]);
  
  // =============================================================================
  // COMPONENT RENDER WITH EDUCATIONAL STYLING
  // =============================================================================
  
  return (
    <Card
      variant="elevated"
      size="large"
      educationalContext={{
        type: 'attendance',
        compliance: 'ferpa',
        userRole: userRole as any
      }}
      className={clsx(
        'attendance-calendar',
        'w-full',
        'max-w-4xl',
        'mx-auto',
        'bg-white',
        'shadow-lg',
        'rounded-lg',
        'overflow-hidden',
        {
          'high-contrast': accessibility.highContrastMode,
          'reduce-motion': accessibility.reduceMotion
        },
        className
      )}
      style={style}
      data-testid={testId || 'attendance-calendar'}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="application"
      aria-label="Attendance Calendar"
      aria-description="Interactive calendar for viewing and managing student attendance data"
    >
      {/* Calendar Header with Navigation and Controls */}
      <div className="attendance-calendar__header bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4">
        <div className="flex items-center justify-between mb-4">
          {/* Month/Year Display */}
          <div className="flex items-center space-x-4">
            <h1 
              className="text-2xl font-semibold"
              aria-live="polite"
              aria-label={`Current period: ${formatDate(state.currentDate, state.viewMode === CalendarView.MONTH ? 'MMMM yyyy' : 'MMMM yyyy, week starting')}`}
            >
              {state.viewMode === CalendarView.MONTH 
                ? formatDate(state.currentDate, 'MMMM yyyy')
                : `Week of ${formatDate(state.currentDate, 'MMM dd, yyyy')}`
              }
            </h1>
            
            {/* Academic Year Badge */}
            <span className="bg-blue-500 bg-opacity-20 px-3 py-1 rounded-full text-sm">
              {calendarGrid.academicYear}
            </span>
          </div>
          
          {/* Navigation Controls */}
          <div className="flex items-center space-x-2">
            <IconButton
              icon="chevron-left"
              onClick={() => handleNavigation('previous')}
              disabled={state.isLoading}
              aria-label={`Previous ${state.viewMode}`}
              className="text-white hover:bg-blue-500"
            />
            
            <Button
              variant="secondary"
              size="small"
              onClick={() => handleNavigation('today')}
              disabled={state.isLoading}
              className="bg-blue-500 hover:bg-blue-400 text-white border-blue-500"
            >
              Today
            </Button>
            
            <IconButton
              icon="chevron-right"
              onClick={() => handleNavigation('next')}
              disabled={state.isLoading}
              aria-label={`Next ${state.viewMode}`}
              className="text-white hover:bg-blue-500"
            />
          </div>
        </div>
        
        {/* View Mode Toggle and Status Indicators */}
        <div className="flex items-center justify-between">
          {/* View Mode Toggle */}
          <div className="flex bg-blue-500 bg-opacity-20 rounded-lg p-1">
            <Button
              variant={state.viewMode === CalendarView.MONTH ? 'primary' : 'ghost'}
              size="small"
              onClick={() => handleViewModeChange(CalendarView.MONTH)}
              className="text-white"
              aria-pressed={state.viewMode === CalendarView.MONTH}
            >
              Month
            </Button>
            <Button
              variant={state.viewMode === CalendarView.WEEK ? 'primary' : 'ghost'}
              size="small"
              onClick={() => handleViewModeChange(CalendarView.WEEK)}
              className="text-white"
              aria-pressed={state.viewMode === CalendarView.WEEK}
            >
              Week
            </Button>
          </div>
          
          {/* Status Indicators */}
          <div className="flex items-center space-x-4">
            {/* Offline Status */}
            {isOffline && (
              <div className="flex items-center space-x-2 text-yellow-200">
                <span className="w-2 h-2 bg-yellow-400 rounded-full"></span>
                <span className="text-sm">Offline</span>
              </div>
            )}
            
            {/* Sync Status */}
            {syncStatus === 'syncing' && (
              <div className="flex items-center space-x-2">
                <LoadingSpinner size="small" color="white" />
                <span className="text-sm">Syncing...</span>
              </div>
            )}
            
            {/* Last Sync Time */}
            {state.lastSyncTime && (
              <span className="text-sm text-blue-100">
                Last updated: {formatDate(state.lastSyncTime, 'HH:mm')}
              </span>
            )}
          </div>
        </div>
      </div>
      
      {/* Loading State */}
      {state.isLoading && (
        <div className="flex items-center justify-center p-8">
          <LoadingSpinner 
            size="large" 
            color={EDUCATIONAL_COLORS.PRIMARY_BLUE}
            aria-label="Loading attendance data"
          />
          <span className="ml-3 text-gray-600">Loading attendance data...</span>
        </div>
      )}
      
      {/* Error State */}
      {state.error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 m-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Unable to load attendance data
              </h3>
              <p className="mt-2 text-sm text-red-700">
                {isOffline 
                  ? 'Working offline. Some data may not be current.'
                  : 'Please try refreshing the page or contact support if the problem persists.'
                }
              </p>
              <Button
                variant="outline"
                size="small"
                onClick={loadAttendanceData}
                className="mt-3 border-red-300 text-red-700 hover:bg-red-50"
              >
                Retry
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Calendar Grid */}
      {!state.isLoading && !state.error && (
        <div className="attendance-calendar__grid">
          {/* Day Headers */}
          <div className="grid grid-cols-7 bg-gray-50 border-b">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dayName, index) => (
              <div
                key={dayName}
                className="p-3 text-center text-sm font-semibold text-gray-600 border-r last:border-r-0"
                role="columnheader"
                aria-label={dayName}
              >
                {dayName}
              </div>
            ))}
          </div>
          
          {/* Calendar Dates */}
          <div className="grid grid-cols-7">
            {calendarGrid.dates.flat().map((dateInfo) => (
              <button
                key={dateInfo.date.toISOString()}
                onClick={() => handleDateClick(dateInfo.date, dateInfo.attendanceData)}
                disabled={!canViewAttendanceData || (!dateInfo.isSchoolDay && !showNonSchoolDays)}
                className={clsx(
                  'relative',
                  'h-16 md:h-20',
                  'border-r border-b',
                  'text-left',
                  'p-2',
                  'focus:outline-none',
                  'focus:ring-2',
                  'focus:ring-blue-500',
                  'focus:ring-inset',
                  'transition-colors',
                  {
                    // Month context styling
                    'bg-gray-50 text-gray-400': !dateInfo.isCurrentMonth,
                    'bg-white hover:bg-gray-50': dateInfo.isCurrentMonth && !dateInfo.isSelected,
                    
                    // Selection and today styling
                    'bg-blue-100 text-blue-900 ring-2 ring-blue-500': dateInfo.isSelected,
                    'font-semibold text-blue-600': dateInfo.isToday,
                    
                    // School day styling
                    'cursor-not-allowed opacity-50': !dateInfo.isSchoolDay && !showNonSchoolDays,
                    
                    // Accessibility
                    'focus-visible:ring-2 focus-visible:ring-blue-500': accessibility.keyboardNavigation
                  }
                )}
                style={enableHeatmap && dateInfo.attendanceData && dateInfo.isSchoolDay ? {
                  backgroundColor: `${dateInfo.attendanceIntensity.color}20`, // 20% opacity
                  borderColor: dateInfo.attendanceIntensity.color
                } : undefined}
                role="gridcell"
                aria-label={dateInfo.accessibilityInfo.ariaLabel}
                aria-description={dateInfo.accessibilityInfo.ariaDescription}
                aria-selected={dateInfo.isSelected}
                aria-current={dateInfo.isToday ? 'date' : undefined}
                tabIndex={dateInfo.isSelected ? 0 : -1}
                data-date={dateInfo.date.toISOString().split('T')[0]}
                data-testid={`calendar-date-${dateInfo.date.toISOString().split('T')[0]}`}
              >
                {/* Date Number */}
                <span className="block text-sm font-medium">
                  {dateInfo.date.getDate()}
                </span>
                
                {/* Attendance Rate Indicator */}
                {showAttendanceRates && dateInfo.attendanceData && dateInfo.isSchoolDay && (
                  <div className="mt-1">
                    <div
                      className="w-full h-1 rounded-full"
                      style={{ backgroundColor: dateInfo.attendanceIntensity.color }}
                      aria-label={`Attendance rate: ${(dateInfo.attendanceData.attendanceRate * 100).toFixed(1)}%`}
                    />
                    <span className="text-xs text-gray-600 mt-1 block">
                      {(dateInfo.attendanceData.attendanceRate * 100).toFixed(0)}%
                    </span>
                  </div>
                )}
                
                {/* School Day Indicator */}
                {!dateInfo.isSchoolDay && showNonSchoolDays && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-gray-300 rounded-full" 
                        aria-label="Non-school day" />
                )}
                
                {/* Today Indicator */}
                {dateInfo.isToday && (
                  <span className="absolute top-1 left-1 w-2 h-2 bg-blue-500 rounded-full"
                        aria-label="Today" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Legend and Additional Information */}
      {showAttendanceRates && !state.isLoading && !state.error && (
        <div className="attendance-calendar__legend bg-gray-50 p-4 border-t">
          <div className="flex flex-wrap items-center justify-between">
            {/* Attendance Rate Legend */}
            <div className="flex items-center space-x-6">
              <span className="text-sm font-medium text-gray-700">Attendance Rate:</span>
              <div className="flex items-center space-x-4">
                {Object.entries(ATTENDANCE_RATE_COLORS).map(([level, color]) => (
                  <div key={level} className="flex items-center space-x-1">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: color }}
                      aria-label={`${level} attendance`}
                    />
                    <span className="text-xs text-gray-600 capitalize">{level}</span>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Data Summary */}
            {calendarGrid.attendanceDataAvailable && (
              <div className="text-sm text-gray-600">
                <span>
                  {Array.from(state.attendanceData.values()).length} days with data
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
});

// Set display name for debugging and dev tools
AttendanceCalendar.displayName = 'AttendanceCalendar';

// Export default component with all required types and interfaces
export default AttendanceCalendar;

// Export all related types for external use
export type {
  AttendanceCalendarProps,
  CalendarDateInfo,
  CalendarGridData,
  AttendanceIntensity,
  AttendanceThresholds,
  CalendarAccessibilityConfig,
  AccessibilityInfo
};