/**
 * Comprehensive React component for daily attendance tracking in the School Management System PWA
 * 
 * Implements offline-first attendance recording with real-time student roster display, bulk attendance 
 * operations, mobile-optimized touch interface, and educational compliance features. Designed specifically 
 * for teachers to efficiently record daily attendance with seamless offline-to-online synchronization, 
 * FERPA-compliant audit trails, and role-based access control for educational environments.
 * 
 * Features:
 * - Offline-first attendance recording with IndexedDB persistence
 * - Real-time student roster with photo identification
 * - Touch-optimized mobile interface with 44px minimum touch targets
 * - Bulk attendance operations for efficient class-wide recording
 * - FERPA/COPPA compliance with audit trails and privacy protection
 * - Role-based access control with educational context awareness
 * - Auto-save functionality with 5-second intervals
 * - Background synchronization with conflict resolution
 * - Educational design system with accessibility compliance
 * - Comprehensive error handling with user-friendly messaging
 * 
 * @fileoverview Attendance tracking component for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { 
  useCallback, 
  useEffect, 
  useMemo, 
  useState, 
  useRef 
} from 'react'; // ^18.0.0
import clsx from 'clsx'; // ^2.0.0
import { format, isToday, parseISO } from 'date-fns'; // ^2.29.0

// Internal type definitions for attendance management
import { 
  AttendanceRecord, 
  AttendanceStatus, 
  AttendanceSession,
  AttendanceValidationResult,
  BulkAttendanceOperation 
} from '../../types/attendance';
import { Student } from '../../types/student';
import { Class } from '../../types/class';

// Database service for offline-first operations
import attendanceService from '../../services/database/attendanceService';

// Authentication and authorization hooks
import { useAuth } from '../../hooks/useAuth';

// Network and sync status management
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useSyncContext } from '../../contexts/SyncContext';

// UI components with educational compliance
import StudentCard from '../common/Cards/StudentCard';
import Button from '../common/Buttons/Button';
import Input from '../common/Forms/Input';

// Global constants for attendance behavior and compliance
const ATTENDANCE_AUTO_SAVE_INTERVAL = 5000; // Auto-save interval in milliseconds for real-time persistence
const TOUCH_TARGET_SIZE = 44; // Minimum touch target size in pixels for PWA accessibility
const BULK_OPERATION_BATCH_SIZE = 20; // Maximum batch size for bulk operations to optimize performance
const ATTENDANCE_STATUS_COLORS = {
  PRESENT: 'bg-green-100 text-green-800 border-green-200',
  ABSENT: 'bg-red-100 text-red-800 border-red-200',
  TARDY: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  EXCUSED: 'bg-blue-100 text-blue-800 border-blue-200'
} as const;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Save status enumeration for attendance operations
 */
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/**
 * Bulk operation state for progress tracking
 */
export interface BulkOperationState {
  isActive: boolean;
  progress: number;
  total: number;
  completed: number;
  failed: number;
  operation: 'mark-present' | 'mark-absent' | null;
}

/**
 * Validation error interface for attendance data
 */
export interface ValidationError {
  field: string;
  message: string;
  studentId?: string;
  severity: 'error' | 'warning';
}

/**
 * Network status interface for offline indication
 */
export interface NetworkStatus {
  isOnline: boolean;
  lastSync: Date | null;
  pendingOperations: number;
}

/**
 * Comprehensive props interface for AttendanceTracking component
 */
export interface AttendanceTrackingProps {
  /** Unique identifier for the class session */
  classId: string;
  /** Date for attendance recording (defaults to today) */
  attendanceDate?: Date;
  /** Callback when attendance session is completed */
  onSessionComplete?: (session: AttendanceSession) => void;
  /** Read-only mode for viewing historical attendance */
  readOnly?: boolean;
  /** Enable bulk action toolbar */
  showBulkActions?: boolean;
  /** Enable automatic saving functionality */
  enableAutoSave?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Test identifier for automated testing */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Validates attendance session data for completeness and business rules
 */
function validateAttendanceSession(session: AttendanceSession): ValidationError[] {
  const errors: ValidationError[] = [];
  
  if (!session.sessionId) {
    errors.push({
      field: 'sessionId',
      message: 'Session ID is required',
      severity: 'error'
    });
  }
  
  if (!session.classId) {
    errors.push({
      field: 'classId',
      message: 'Class ID is required',
      severity: 'error'
    });
  }
  
  if (!session.attendanceRecords || session.attendanceRecords.length === 0) {
    errors.push({
      field: 'attendanceRecords',
      message: 'At least one attendance record is required',
      severity: 'error'
    });
  }
  
  // Validate individual attendance records
  session.attendanceRecords?.forEach((record, index) => {
    if (!record.studentId) {
      errors.push({
        field: `attendanceRecords.${index}.studentId`,
        message: `Student ID is required for record ${index + 1}`,
        studentId: record.studentId,
        severity: 'error'
      });
    }
    
    if (!Object.values(AttendanceStatus).includes(record.status)) {
      errors.push({
        field: `attendanceRecords.${index}.status`,
        message: `Invalid attendance status for record ${index + 1}`,
        studentId: record.studentId,
        severity: 'error'
      });
    }
    
    // EXCUSED status requires notes for FERPA compliance
    if (record.status === AttendanceStatus.EXCUSED && (!record.notes || record.notes.trim() === '')) {
      errors.push({
        field: `attendanceRecords.${index}.notes`,
        message: 'Notes are required for excused absences',
        studentId: record.studentId,
        severity: 'warning'
      });
    }
  });
  
  return errors;
}

/**
 * Calculates attendance statistics for session summary
 */
function calculateAttendanceStatistics(records: AttendanceRecord[]) {
  const stats = {
    total: records.length,
    present: 0,
    absent: 0,
    tardy: 0,
    excused: 0
  };
  
  records.forEach(record => {
    switch (record.status) {
      case AttendanceStatus.PRESENT:
        stats.present++;
        break;
      case AttendanceStatus.ABSENT:
        stats.absent++;
        break;
      case AttendanceStatus.TARDY:
        stats.tardy++;
        break;
      case AttendanceStatus.EXCUSED:
        stats.excused++;
        break;
    }
  });
  
  return stats;
}

/**
 * Generates unique attendance record ID with educational context
 */
function generateAttendanceRecordId(studentId: string, classId: string, date: Date): string {
  const dateStr = format(date, 'yyyy-MM-dd');
  return `attendance_${classId}_${studentId}_${dateStr}`;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * AttendanceTracking - Comprehensive React component for daily attendance tracking
 * with offline-first capabilities, educational compliance, and mobile optimization
 */
export const AttendanceTracking: React.FC<AttendanceTrackingProps> = ({
  classId,
  attendanceDate = new Date(),
  onSessionComplete,
  readOnly = false,
  showBulkActions = true,
  enableAutoSave = true,
  className,
  testId = 'attendance-tracking'
}) => {
  // =============================================================================
  // HOOKS AND STATE MANAGEMENT
  // =============================================================================
  
  // Authentication and authorization
  const { user, checkPermission } = useAuth();
  
  // Network and offline status management
  const { 
    isOffline, 
    isOnline, 
    syncQueueSize, 
    canSync, 
    needsSync 
  } = useOfflineStatus({
    enableContinuousMonitoring: true,
    educationalContext: {
      schoolId: user?.schoolId || 'unknown',
      userRole: user?.role || 'teacher',
      academicYear: new Date().getFullYear().toString(),
      classAssignments: [classId],
      permissions: user?.permissions || []
    }
  });
  
  // Sync coordination
  const { addSyncOperation, triggerSync } = useSyncContext();
  
  // Component state management
  const [attendanceSession, setAttendanceSession] = useState<AttendanceSession | null>(null);
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [attendanceNotes, setAttendanceNotes] = useState<Map<string, string>>(new Map());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [bulkOperation, setBulkOperation] = useState<BulkOperationState>({
    isActive: false,
    progress: 0,
    total: 0,
    completed: 0,
    failed: 0,
    operation: null
  });
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  
  // Refs for auto-save and DOM manipulation
  const autoSaveIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveTimeRef = useRef<number>(Date.now());
  const componentMountedRef = useRef<boolean>(true);
  
  // =============================================================================
  // DERIVED STATE AND MEMOIZED VALUES
  // =============================================================================
  
  // Attendance date string for display
  const attendanceDateStr = useMemo(() => format(attendanceDate, 'EEEE, MMMM d, yyyy'), [attendanceDate]);
  
  // Attendance statistics
  const attendanceStats = useMemo(() => {
    if (!attendanceSession?.attendanceRecords) return null;
    return calculateAttendanceStatistics(attendanceSession.attendanceRecords);
  }, [attendanceSession?.attendanceRecords]);
  
  // Network status for UI indication
  const networkStatus: NetworkStatus = useMemo(() => ({
    isOnline,
    lastSync: null, // Would be populated from sync context
    pendingOperations: syncQueueSize
  }), [isOnline, syncQueueSize]);
  
  // Permission checks
  const canTakeAttendance = useMemo(() => {
    return !readOnly && checkPermission('attendance:write') && 
           (user?.role === 'teacher' || user?.role === 'principal');
  }, [readOnly, checkPermission, user?.role]);
  
  const canViewAttendance = useMemo(() => {
    return checkPermission('attendance:read');
  }, [checkPermission]);
  
  // =============================================================================
  // ATTENDANCE SESSION MANAGEMENT
  // =============================================================================
  
  /**
   * Initializes attendance session for the specified class and date
   */
  const initializeAttendanceSession = useCallback(async (
    classId: string, 
    attendanceDate: Date
  ): Promise<AttendanceSession> => {
    try {
      setIsLoading(true);
      
      // Verify user permissions for the class
      if (!canViewAttendance) {
        throw new Error('Insufficient permissions to view attendance');
      }
      
      // Check for existing attendance session
      const existingSession = await attendanceService.getAttendanceSession(
        classId, 
        format(attendanceDate, 'yyyy-MM-dd')
      );
      
      if (existingSession) {
        return existingSession;
      }
      
      // Create new attendance session if none exists
      const classData = await attendanceService.getClassData(classId);
      if (!classData) {
        throw new Error('Class not found');
      }
      
      // Generate attendance records for all students with default PRESENT status
      const attendanceRecords: AttendanceRecord[] = classData.students.map((student: Student) => ({
        attendanceId: generateAttendanceRecordId(student.studentId, classId, attendanceDate),
        studentId: student.studentId,
        status: AttendanceStatus.PRESENT,
        timestamp: new Date(),
        notes: '',
        recordedBy: user?.id || 'system',
        isOfflineCreated: isOffline
      }));
      
      // Create new session
      const newSession: AttendanceSession = {
        sessionId: `session_${classId}_${format(attendanceDate, 'yyyy-MM-dd')}`,
        classId,
        attendanceDate: format(attendanceDate, 'yyyy-MM-dd'),
        attendanceRecords,
        createdBy: user?.id || 'system',
        createdAt: new Date(),
        isCompleted: false,
        lastModified: new Date(),
        isOfflineCreated: isOffline
      };
      
      // Save session to IndexedDB
      await attendanceService.createAttendanceSession(newSession);
      
      return newSession;
      
    } catch (error) {
      console.error('Failed to initialize attendance session:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [canViewAttendance, user?.id, isOffline]);
  
  /**
   * Saves attendance session with validation and sync queuing
   */
  const saveAttendanceSession = useCallback(async (
    session: AttendanceSession
  ): Promise<boolean> => {
    if (!canTakeAttendance) {
      throw new Error('Insufficient permissions to save attendance');
    }
    
    try {
      setIsSaving(true);
      setSaveStatus('saving');
      
      // Validate session data
      const errors = validateAttendanceSession(session);
      setValidationErrors(errors);
      
      if (errors.some(e => e.severity === 'error')) {
        setSaveStatus('error');
        return false;
      }
      
      // Update session metadata
      const updatedSession: AttendanceSession = {
        ...session,
        lastModified: new Date(),
        modifiedBy: user?.id || 'system'
      };
      
      // Save to IndexedDB
      await attendanceService.updateAttendanceSession(updatedSession);
      
      // Queue for background synchronization if offline
      if (isOffline) {
        addSyncOperation({
          id: `sync_attendance_${session.sessionId}`,
          type: 'attendance_session_update',
          data: updatedSession,
          priority: 'high',
          educationalContext: {
            entityType: 'attendance',
            classId: session.classId,
            affectedStudents: session.attendanceRecords.length
          }
        });
      } else if (canSync) {
        // Trigger immediate sync if online
        await triggerSync();
      }
      
      // Generate FERPA-compliant audit log
      await attendanceService.logAttendanceAudit({
        action: 'attendance_session_saved',
        sessionId: session.sessionId,
        userId: user?.id || 'system',
        timestamp: new Date(),
        details: {
          classId: session.classId,
          date: session.attendanceDate,
          recordCount: session.attendanceRecords.length,
          isOffline
        }
      });
      
      setSaveStatus('saved');
      setHasUnsavedChanges(false);
      lastSaveTimeRef.current = Date.now();
      
      return true;
      
    } catch (error) {
      console.error('Failed to save attendance session:', error);
      setSaveStatus('error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [canTakeAttendance, user?.id, isOffline, addSyncOperation, canSync, triggerSync]);
  
  // =============================================================================
  // ATTENDANCE RECORD OPERATIONS
  // =============================================================================
  
  /**
   * Handles individual student attendance status changes
   */
  const handleAttendanceChange = useCallback(async (
    studentId: string,
    newStatus: AttendanceStatus,
    notes?: string
  ): Promise<void> => {
    if (!canTakeAttendance || !attendanceSession) {
      return;
    }
    
    try {
      // Update local state immediately for optimistic UI
      const updatedRecords = attendanceSession.attendanceRecords.map(record => {
        if (record.studentId === studentId) {
          return {
            ...record,
            status: newStatus,
            notes: notes || record.notes,
            timestamp: new Date(),
            recordedBy: user?.id || 'system',
            isModified: true
          };
        }
        return record;
      });
      
      const updatedSession: AttendanceSession = {
        ...attendanceSession,
        attendanceRecords: updatedRecords,
        lastModified: new Date()
      };
      
      setAttendanceSession(updatedSession);
      setHasUnsavedChanges(true);
      
      // Update notes if provided
      if (notes !== undefined) {
        setAttendanceNotes(prev => new Map(prev).set(studentId, notes));
      }
      
      // Create or update attendance record
      await attendanceService.updateAttendanceRecord({
        attendanceId: generateAttendanceRecordId(studentId, classId, attendanceDate),
        studentId,
        status: newStatus,
        notes: notes || '',
        timestamp: new Date(),
        recordedBy: user?.id || 'system',
        isOfflineCreated: isOffline
      });
      
      // Log change for FERPA compliance
      await attendanceService.logAttendanceAudit({
        action: 'attendance_record_updated',
        sessionId: attendanceSession.sessionId,
        studentId,
        userId: user?.id || 'system',
        timestamp: new Date(),
        details: {
          oldStatus: attendanceSession.attendanceRecords.find(r => r.studentId === studentId)?.status,
          newStatus,
          notes: notes || '',
          isOffline
        }
      });
      
    } catch (error) {
      console.error('Failed to update attendance:', error);
      // TODO: Show user-friendly error message
    }
  }, [canTakeAttendance, attendanceSession, classId, attendanceDate, user?.id, isOffline]);
  
  /**
   * Processes bulk attendance operations
   */
  const handleBulkAttendanceOperation = useCallback(async (
    bulkStatus: AttendanceStatus,
    selectedStudentIds: string[]
  ): Promise<void> => {
    if (!canTakeAttendance || !attendanceSession) {
      return;
    }
    
    try {
      setBulkOperation({
        isActive: true,
        progress: 0,
        total: selectedStudentIds.length,
        completed: 0,
        failed: 0,
        operation: bulkStatus === AttendanceStatus.PRESENT ? 'mark-present' : 'mark-absent'
      });
      
      const batchSize = Math.min(BULK_OPERATION_BATCH_SIZE, selectedStudentIds.length);
      let completed = 0;
      let failed = 0;
      
      // Process in batches for performance
      for (let i = 0; i < selectedStudentIds.length; i += batchSize) {
        const batch = selectedStudentIds.slice(i, i + batchSize);
        
        try {
          await Promise.all(
            batch.map(studentId => handleAttendanceChange(studentId, bulkStatus))
          );
          completed += batch.length;
        } catch (error) {
          console.error('Batch operation failed:', error);
          failed += batch.length;
        }
        
        // Update progress
        setBulkOperation(prev => ({
          ...prev,
          progress: Math.round(((completed + failed) / selectedStudentIds.length) * 100),
          completed,
          failed
        }));
      }
      
      // Generate bulk audit log entry
      await attendanceService.logAttendanceAudit({
        action: 'bulk_attendance_operation',
        sessionId: attendanceSession.sessionId,
        userId: user?.id || 'system',
        timestamp: new Date(),
        details: {
          operation: `bulk_${bulkStatus.toLowerCase()}`,
          studentsAffected: selectedStudentIds.length,
          completed,
          failed,
          isOffline
        }
      });
      
    } catch (error) {
      console.error('Bulk attendance operation failed:', error);
    } finally {
      setBulkOperation({
        isActive: false,
        progress: 0,
        total: 0,
        completed: 0,
        failed: 0,
        operation: null
      });
      setSelectedStudents(new Set());
    }
  }, [canTakeAttendance, attendanceSession, handleAttendanceChange, user?.id, isOffline]);
  
  // =============================================================================
  // LIFECYCLE HOOKS
  // =============================================================================
  
  // Initialize attendance session on mount or parameter changes
  useEffect(() => {
    if (classId && attendanceDate && componentMountedRef.current) {
      initializeAttendanceSession(classId, attendanceDate)
        .then(session => {
          setAttendanceSession(session);
          setIsLoading(false);
        })
        .catch(error => {
          console.error('Failed to initialize attendance session:', error);
          setIsLoading(false);
        });
    }
  }, [classId, attendanceDate, initializeAttendanceSession]);
  
  // Auto-save functionality
  useEffect(() => {
    if (enableAutoSave && hasUnsavedChanges && attendanceSession && canTakeAttendance) {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
      }
      
      autoSaveIntervalRef.current = setInterval(async () => {
        const timeSinceLastSave = Date.now() - lastSaveTimeRef.current;
        if (timeSinceLastSave >= ATTENDANCE_AUTO_SAVE_INTERVAL) {
          await saveAttendanceSession(attendanceSession);
        }
      }, ATTENDANCE_AUTO_SAVE_INTERVAL);
    }
    
    return () => {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
      }
    };
  }, [enableAutoSave, hasUnsavedChanges, attendanceSession, canTakeAttendance, saveAttendanceSession]);
  
  // Network status change handling
  useEffect(() => {
    if (isOnline && needsSync && canSync) {
      triggerSync().catch(console.error);
    }
  }, [isOnline, needsSync, canSync, triggerSync]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      componentMountedRef.current = false;
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
      }
    };
  }, []);
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  const handleStudentSelection = useCallback((studentId: string, selected: boolean) => {
    setSelectedStudents(prev => {
      const newSet = new Set(prev);
      if (selected) {
        newSet.add(studentId);
      } else {
        newSet.delete(studentId);
      }
      return newSet;
    });
  }, []);
  
  const handleSelectAll = useCallback(() => {
    if (!attendanceSession) return;
    
    const allStudentIds = attendanceSession.attendanceRecords.map(record => record.studentId);
    setSelectedStudents(new Set(allStudentIds));
  }, [attendanceSession]);
  
  const handleDeselectAll = useCallback(() => {
    setSelectedStudents(new Set());
  }, []);
  
  const handleNotesChange = useCallback((studentId: string, notes: string) => {
    setAttendanceNotes(prev => new Map(prev).set(studentId, notes));
    setHasUnsavedChanges(true);
  }, []);
  
  const handleSaveSession = useCallback(async () => {
    if (attendanceSession) {
      const success = await saveAttendanceSession(attendanceSession);
      if (success && onSessionComplete) {
        onSessionComplete(attendanceSession);
      }
    }
  }, [attendanceSession, saveAttendanceSession, onSessionComplete]);
  
  // =============================================================================
  // COMPONENT RENDER
  // =============================================================================
  
  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading attendance...</span>
      </div>
    );
  }
  
  // Error state
  if (!attendanceSession) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex items-start">
          <svg className="h-5 w-5 text-red-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">
              Failed to load attendance session
            </h3>
            <p className="mt-1 text-sm text-red-700">
              Unable to initialize attendance tracking. Please check your permissions and try again.
            </p>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div 
      className={clsx(
        'w-full max-w-7xl mx-auto p-4 space-y-6',
        className
      )}
      data-testid={testId}
    >
      {/* Header Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Daily Attendance
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              {attendanceDateStr} • Class {classId}
            </p>
          </div>
          
          {/* Status Indicators */}
          <div className="mt-4 sm:mt-0 flex items-center space-x-4">
            {/* Online/Offline Status */}
            <div className={clsx(
              'flex items-center px-3 py-1 rounded-full text-xs font-medium',
              isOffline 
                ? 'bg-orange-100 text-orange-800' 
                : 'bg-green-100 text-green-800'
            )}>
              <div className={clsx(
                'w-2 h-2 rounded-full mr-2',
                isOffline ? 'bg-orange-400' : 'bg-green-400'
              )} />
              {isOffline ? 'Offline Mode' : 'Online'}
            </div>
            
            {/* Save Status */}
            {saveStatus === 'saving' && (
              <div className="flex items-center text-blue-600">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2" />
                <span className="text-xs font-medium">Saving...</span>
              </div>
            )}
            
            {saveStatus === 'saved' && (
              <div className="flex items-center text-green-600">
                <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span className="text-xs font-medium">Saved</span>
              </div>
            )}
            
            {syncQueueSize > 0 && (
              <div className="flex items-center text-amber-600">
                <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                </svg>
                <span className="text-xs font-medium">{syncQueueSize} pending sync</span>
              </div>
            )}
          </div>
        </div>
        
        {/* Attendance Statistics */}
        {attendanceStats && (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-gray-900">{attendanceStats.total}</div>
              <div className="text-sm text-gray-600">Total Students</div>
            </div>
            <div className="bg-green-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-green-600">{attendanceStats.present}</div>
              <div className="text-sm text-green-700">Present</div>
            </div>
            <div className="bg-red-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-red-600">{attendanceStats.absent + attendanceStats.excused}</div>
              <div className="text-sm text-red-700">Absent</div>
            </div>
            <div className="bg-yellow-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-yellow-600">{attendanceStats.tardy}</div>
              <div className="text-sm text-yellow-700">Tardy</div>
            </div>
          </div>
        )}
      </div>
      
      {/* Bulk Actions Toolbar */}
      {showBulkActions && canTakeAttendance && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-gray-700">
                {selectedStudents.size} selected
              </span>
              
              <Button
                variant="outline"
                size="small"
                onClick={handleSelectAll}
                disabled={bulkOperation.isActive}
              >
                Select All
              </Button>
              
              <Button
                variant="outline"
                size="small"
                onClick={handleDeselectAll}
                disabled={bulkOperation.isActive}
              >
                Clear Selection
              </Button>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button
                variant="success"
                size="small"
                onClick={() => handleBulkAttendanceOperation(
                  AttendanceStatus.PRESENT, 
                  Array.from(selectedStudents)
                )}
                disabled={selectedStudents.size === 0 || bulkOperation.isActive}
              >
                Mark Present ({selectedStudents.size})
              </Button>
              
              <Button
                variant="danger"
                size="small"
                onClick={() => handleBulkAttendanceOperation(
                  AttendanceStatus.ABSENT, 
                  Array.from(selectedStudents)
                )}
                disabled={selectedStudents.size === 0 || bulkOperation.isActive}
              >
                Mark Absent ({selectedStudents.size})
              </Button>
              
              <Button
                variant="primary"
                size="small"
                onClick={handleSaveSession}
                disabled={!hasUnsavedChanges || isSaving}
              >
                {isSaving ? 'Saving...' : 'Save Session'}
              </Button>
            </div>
          </div>
          
          {/* Bulk Operation Progress */}
          {bulkOperation.isActive && (
            <div className="mt-4 bg-blue-50 rounded-md p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-blue-900">
                  Processing {bulkOperation.operation}...
                </span>
                <span className="text-blue-700">
                  {bulkOperation.completed}/{bulkOperation.total} completed
                </span>
              </div>
              <div className="mt-2 bg-blue-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${bulkOperation.progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Student Roster Grid */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Student Roster
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {attendanceSession.attendanceRecords.map((record) => {
            const student = attendanceSession.classData?.students?.find(
              s => s.studentId === record.studentId
            );
            
            if (!student) return null;
            
            const isSelected = selectedStudents.has(record.studentId);
            const studentNotes = attendanceNotes.get(record.studentId) || record.notes || '';
            
            return (
              <div
                key={record.studentId}
                className={clsx(
                  'relative bg-white border-2 rounded-lg p-4 transition-all duration-200',
                  isSelected 
                    ? 'border-blue-500 ring-2 ring-blue-200' 
                    : 'border-gray-200 hover:border-gray-300',
                  !readOnly && canTakeAttendance && 'cursor-pointer'
                )}
                onClick={() => !readOnly && canTakeAttendance && handleStudentSelection(record.studentId, !isSelected)}
              >
                {/* Selection Indicator */}
                {showBulkActions && canTakeAttendance && (
                  <div className="absolute top-2 right-2">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => handleStudentSelection(record.studentId, e.target.checked)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                )}
                
                {/* Student Card */}
                <StudentCard
                  student={student}
                  showPhoto={true}
                  showDetails={false}
                  className="mb-3"
                  onClick={(e) => {
                    e.stopPropagation();
                    // Handle student details view
                  }}
                />
                
                {/* Attendance Status Controls */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {Object.values(AttendanceStatus).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!readOnly && canTakeAttendance) {
                            handleAttendanceChange(record.studentId, status);
                          }
                        }}
                        disabled={readOnly || !canTakeAttendance || bulkOperation.isActive}
                        className={clsx(
                          'px-3 py-2 text-xs font-medium rounded-md border transition-all duration-200',
                          'focus:outline-none focus:ring-2 focus:ring-offset-2',
                          record.status === status
                            ? ATTENDANCE_STATUS_COLORS[status] + ' ring-2 ring-offset-2'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50',
                          readOnly || !canTakeAttendance 
                            ? 'cursor-not-allowed opacity-50' 
                            : 'cursor-pointer',
                          `min-h-[${TOUCH_TARGET_SIZE}px] touch-manipulation`
                        )}
                        style={{ minHeight: `${TOUCH_TARGET_SIZE}px` }}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                  
                  {/* Notes Input */}
                  {(record.status === AttendanceStatus.EXCUSED || studentNotes) && (
                    <Input
                      name={`notes-${record.studentId}`}
                      label="Notes"
                      value={studentNotes}
                      onChange={(e) => handleNotesChange(record.studentId, e.target.value)}
                      placeholder="Add notes for this student..."
                      disabled={readOnly || !canTakeAttendance}
                      size="small"
                      className="text-xs"
                      educationalContext={{
                        dataType: 'student',
                        userRole: user?.role || 'teacher',
                        schoolContext: {
                          schoolId: user?.schoolId || 'unknown',
                          districtId: user?.districtId || 'unknown',
                          academicYear: new Date().getFullYear().toString()
                        },
                        complianceLevel: 'medium',
                        ferpaRequired: true,
                        coppaRequired: false
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex items-start">
            <svg className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div className="ml-3 flex-1">
              <h3 className="text-sm font-medium text-red-800">
                Validation Errors
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <ul className="space-y-1">
                  {validationErrors.map((error, index) => (
                    <li key={index} className="flex items-start">
                      <span className="font-medium mr-2">•</span>
                      <span>{error.message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Footer Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div className="flex items-center text-sm text-gray-600">
            <svg className="h-4 w-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            {hasUnsavedChanges ? 'Unsaved changes' : 'All changes saved'}
            {enableAutoSave && ' • Auto-save enabled'}
          </div>
          
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              size="medium"
              onClick={() => window.print()}
            >
              Print Report
            </Button>
            
            <Button
              variant="primary"
              size="medium"
              onClick={handleSaveSession}
              disabled={!hasUnsavedChanges || isSaving}
              loading={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save & Complete'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Set display name for debugging
AttendanceTracking.displayName = 'AttendanceTracking';

// Export default component
export default AttendanceTracking;

// Export types for external use
export type {
  AttendanceTrackingProps,
  SaveStatus,
  BulkOperationState,
  ValidationError,
  NetworkStatus
};