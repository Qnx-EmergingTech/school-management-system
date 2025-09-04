import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'; // v18.2.0
import clsx from 'clsx'; // v2.0.0

// Internal type imports for curriculum tracking functionality
import type {
  Class,
  CurriculumInfo,
  SubjectInfo,
  AcademicStandard,
  CurriculumUnit,
  CurriculumAssessment,
  CurriculumPacing,
  StandardsProgress,
  MasteryLevel,
  AssessmentType,
  AssessmentFrequency,
  AuthUser,
  ValidationResult
} from '../../types';

// Common UI component imports for curriculum interface
import {
  Card,
  ProgressBar,
  DataTable,
  LoadingSpinner,
  Alert,
  BarChart
} from '../common';

// Custom hooks for authentication, database, and offline functionality
import {
  useAuth,
  useIndexedDB,
  useOfflineStatus,
  useDebounce
} from '../../hooks';

// Database services for curriculum data management and audit compliance
import {
  ClassService,
  AuditService
} from '../../services/database';

// Global configuration constants for curriculum management
const CURRICULUM_UPDATE_DEBOUNCE_MS = 500;
const DEFAULT_PROGRESS_COLORS = { low: '#ef4444', medium: '#f59e0b', high: '#10b981' };
const CURRICULUM_CACHE_DURATION = 300000; // 5 minutes

// =============================================================================
// CURRICULUM TRACKING COMPONENT INTERFACES
// =============================================================================

/**
 * Props interface for the CurriculumTracking component defining required and optional properties 
 * for curriculum management functionality with educational context and role-based access
 */
export interface CurriculumTrackingProps {
  /** Unique identifier for the class context */
  classId: string;
  /** Subject identifier for curriculum context */
  subjectId: string;
  /** Callback function for curriculum progress updates */
  onProgressUpdate: (progress: StandardsProgress[]) => void;
  /** Read-only mode flag for limiting user interactions */
  readOnly?: boolean;
  /** Theme variant for component styling */
  theme?: string;
  /** Flag to show/hide analytics visualization */
  showAnalytics?: boolean;
  /** Date range filter for curriculum data */
  dateRange?: DateRange;
  /** Initial filter configuration for curriculum display */
  initialFilter?: CurriculumFilter;
}

/**
 * Filter interface for curriculum data display and analysis with educational context
 */
export interface CurriculumFilter {
  /** Array of mastery levels to filter by */
  masteryLevels?: MasteryLevel[];
  /** Array of assessment types to include */
  assessmentTypes?: AssessmentType[];
  /** Array of specific standard IDs to focus on */
  standardIds?: string[];
  /** Search text for filtering curriculum content */
  searchText?: string;
}

/**
 * Chart data interface for educational analytics visualization with accessibility support
 */
export interface ChartData {
  /** Data array for chart rendering */
  data: any[];
  /** Label array for chart axes and accessibility */
  labels: string[];
  /** Chart configuration options */
  options: ChartOptions;
}

/**
 * Chart options interface for customizing educational visualizations
 */
export interface ChartOptions {
  /** Chart title for accessibility and context */
  title: string;
  /** Color palette for data visualization */
  colors: string[];
  /** Responsive behavior flag */
  responsive: boolean;
  /** Aspect ratio maintenance flag */
  maintainAspectRatio: boolean;
}

/**
 * Date range interface for curriculum progress reporting
 */
export interface DateRange {
  /** Start date for filtering */
  startDate: Date;
  /** End date for filtering */
  endDate: Date;
}

/**
 * Report format enumeration for curriculum progress reports
 */
export type ReportFormat = 'PDF' | 'CSV' | 'JSON' | 'HTML';

/**
 * Report data interface for curriculum progress reports with educational metadata
 */
export interface ReportData {
  /** Unique report identifier */
  reportId: string;
  /** Report format type */
  format: ReportFormat;
  /** Report data payload */
  data: any;
  /** Timestamp of report generation */
  generatedAt: Date;
  /** User who generated the report */
  generatedBy: string;
}

/**
 * Synchronization result interface for curriculum data sync operations
 */
export interface SyncResult {
  /** Sync operation success status */
  success: boolean;
  /** Number of records successfully synchronized */
  recordsSynced: number;
  /** Array of conflicting record identifiers */
  conflicts: string[];
  /** Array of sync operation errors */
  errors: string[];
  /** Timestamp of sync completion */
  syncedAt: Date;
}

// =============================================================================
// UTILITY FUNCTIONS FOR CURRICULUM MANAGEMENT
// =============================================================================

/**
 * Calculate the overall curriculum progress percentage based on completed units, 
 * standards achievement, and assessment outcomes for comprehensive progress tracking
 */
export function calculateOverallProgress(
  curriculumInfo: CurriculumInfo,
  unitProgress: CurriculumUnit[],
  standardsProgress: StandardsProgress[]
): number {
  // Validate input parameters for curriculum calculation
  if (!curriculumInfo || !unitProgress || !standardsProgress) {
    return 0;
  }

  // Calculate unit completion percentage
  const completedUnits = unitProgress.filter(unit => unit.isCompleted === true).length;
  const totalUnits = unitProgress.length || 1;
  const unitCompletionRate = (completedUnits / totalUnits) * 100;

  // Calculate standards achievement percentage
  const totalStandards = standardsProgress.length;
  if (totalStandards === 0) return unitCompletionRate;

  const masteredStandards = standardsProgress.reduce((count, standard) => {
    return count + (standard.averageScore >= 80 ? 1 : 0);
  }, 0);
  const standardsAchievementRate = (masteredStandards / totalStandards) * 100;

  // Calculate assessment completion percentage
  const totalAssessments = curriculumInfo.assessments?.length || 0;
  const completedAssessments = curriculumInfo.assessments?.filter(
    assessment => assessment.isCompleted === true
  ).length || 0;
  const assessmentCompletionRate = totalAssessments > 0 
    ? (completedAssessments / totalAssessments) * 100 
    : 100;

  // Apply weighted average for balanced progress representation
  const weights = {
    units: 0.4,
    standards: 0.4,
    assessments: 0.2
  };

  const overallProgress = (
    unitCompletionRate * weights.units +
    standardsAchievementRate * weights.standards +
    assessmentCompletionRate * weights.assessments
  );

  // Return normalized progress percentage with educational context validation
  return Math.round(Math.max(0, Math.min(100, overallProgress)));
}

/**
 * Format curriculum progress data for chart visualization and educational analytics 
 * display with accessibility considerations
 */
export function formatProgressData(
  progress: StandardsProgress[],
  chartType: string
): ChartData {
  // Extract progress data from standards progress structure
  const data = progress.map(standard => ({
    standardId: standard.standardId,
    studentsMastered: standard.studentsMastered,
    studentsInProgress: standard.studentsInProgress,
    averageScore: standard.averageScore,
    masteryRate: (standard.studentsMastered / (standard.studentsMastered + standard.studentsInProgress)) * 100
  }));

  // Transform data for chart compatibility based on chart type
  const chartData = chartType === 'bar' 
    ? data.map(item => ({
        label: `Standard ${item.standardId}`,
        value: item.averageScore,
        masteryRate: item.masteryRate,
        studentCount: item.studentsMastered + item.studentsInProgress
      }))
    : data;

  // Apply educational color coding for progress visualization
  const colors = data.map(item => {
    if (item.masteryRate >= 80) return DEFAULT_PROGRESS_COLORS.high;
    if (item.masteryRate >= 60) return DEFAULT_PROGRESS_COLORS.medium;
    return DEFAULT_PROGRESS_COLORS.low;
  });

  // Format labels for accessibility and educational context
  const labels = data.map(item => 
    `Standard ${item.standardId} (${Math.round(item.masteryRate)}% mastery)`
  );

  // Return chart-ready data with educational metadata
  return {
    data: chartData,
    labels,
    options: {
      title: `Curriculum Progress - ${chartType.toUpperCase()} Chart`,
      colors,
      responsive: true,
      maintainAspectRatio: false
    }
  };
}

/**
 * Validate curriculum progress updates for educational compliance, data integrity, 
 * and role-based permissions before persistence
 */
export function validateCurriculumUpdate(
  updatedCurriculum: Partial<CurriculumInfo>,
  currentUser: AuthUser,
  classContext: Class
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate user permissions for curriculum modification
  const hasUpdatePermission = currentUser.permissions.some(permission => 
    permission.resource === 'curriculum' && permission.action === 'update'
  );
  
  if (!hasUpdatePermission) {
    errors.push('User does not have permission to update curriculum data');
  }

  // Check if user can access this specific class
  const canAccessClass = currentUser.roles.some(role => 
    role === 'PRINCIPAL' || 
    (role === 'TEACHER' && classContext.teacherId === currentUser.userId)
  );

  if (!canAccessClass) {
    errors.push('User does not have access to this class curriculum');
  }

  // Check data integrity and educational standards compliance
  if (updatedCurriculum.standards) {
    const invalidStandards = updatedCurriculum.standards.filter(standard => 
      !standard.standardId || !standard.title || !standard.description
    );
    if (invalidStandards.length > 0) {
      errors.push(`${invalidStandards.length} standards are missing required fields`);
    }
  }

  // Validate progress values within acceptable educational ranges
  if (updatedCurriculum.units) {
    const invalidUnits = updatedCurriculum.units.filter(unit => 
      unit.estimatedDuration < 0 || unit.estimatedDuration > 1000
    );
    if (invalidUnits.length > 0) {
      warnings.push(`${invalidUnits.length} units have unusual duration estimates`);
    }
  }

  // Validate assessment configurations
  if (updatedCurriculum.assessments) {
    const invalidAssessments = updatedCurriculum.assessments.filter(assessment => 
      assessment.weight < 0 || assessment.weight > 100
    );
    if (invalidAssessments.length > 0) {
      errors.push(`${invalidAssessments.length} assessments have invalid weight values`);
    }
  }

  // Ensure FERPA compliance for educational data handling
  const hasSensitiveData = updatedCurriculum.units?.some(unit => 
    unit.studentData || unit.performanceData
  );
  
  if (hasSensitiveData && !currentUser.permissions.some(p => p.resource === 'student_data')) {
    errors.push('FERPA compliance violation: User cannot modify student performance data');
  }

  // Return validation result with detailed educational context
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

// =============================================================================
// MAIN CURRICULUM TRACKING COMPONENT
// =============================================================================

/**
 * Main curriculum tracking React component providing comprehensive curriculum progress management, 
 * standards alignment tracking, and educational analytics visualization with offline-first 
 * capabilities and FERPA compliance for educational institutions
 */
export const CurriculumTrackingComponent: React.FC<CurriculumTrackingProps> = React.memo(({
  classId,
  subjectId,
  onProgressUpdate,
  readOnly = false,
  theme = 'default',
  showAnalytics = true,
  dateRange,
  initialFilter
}) => {
  // =============================================================================
  // STATE MANAGEMENT
  // =============================================================================

  const [curriculumData, setCurriculumData] = useState<CurriculumInfo | null>(null);
  const [progressData, setProgressData] = useState<StandardsProgress[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [filteredUnits, setFilteredUnits] = useState<CurriculumUnit[]>([]);
  const [filteredStandards, setFilteredStandards] = useState<AcademicStandard[]>([]);
  const [currentFilter, setCurrentFilter] = useState<CurriculumFilter>(initialFilter || {});

  // Refs for component lifecycle management
  const mountedRef = useRef<boolean>(true);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // =============================================================================
  // CUSTOM HOOKS INTEGRATION
  // =============================================================================

  // Authentication and user context
  const { user, hasPermission, canAccessClass } = useAuth();
  
  // Offline-first database operations
  const {
    getRecord,
    updateRecord,
    queryRecords,
    isLoading: dbLoading,
    error: dbError
  } = useIndexedDB<CurriculumInfo>({
    performance: { 
      enableQueryCache: true,
      enableOptimisticUpdates: true,
      enablePerformanceMonitoring: true
    },
    compliance: {
      enableFERPACompliance: true,
      enableAuditLogging: true,
      auditLevel: 'comprehensive'
    }
  });

  // Offline status and network awareness
  const { isOffline, syncStatus, triggerSync } = useOfflineStatus({
    enableEmergencyMode: true,
    maxOfflineDays: 30
  });

  // Debounced search for performance optimization
  const { debouncedValue: debouncedSearchText } = useDebounce(currentFilter.searchText || '', 300);

  // =============================================================================
  // CORE FUNCTIONALITY METHODS
  // =============================================================================

  /**
   * Load curriculum information and progress data from IndexedDB with offline-first 
   * approach and educational context validation
   */
  const loadCurriculumData = useCallback(async (
    targetClassId: string,
    targetSubjectId: string
  ): Promise<void> => {
    if (!user) {
      setError('Authentication required to access curriculum data');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Validate user permissions for class and subject access
      if (!canAccessClass(targetClassId)) {
        throw new Error('User does not have permission to access this class curriculum');
      }

      // Query IndexedDB for curriculum information with educational context
      const curriculumQuery = {
        classId: targetClassId,
        subjectId: targetSubjectId,
        academicYear: new Date().getFullYear().toString()
      };

      const curriculum = await getRecord(`curriculum_${targetClassId}_${targetSubjectId}`);
      
      if (curriculum) {
        setCurriculumData(curriculum);
        
        // Load associated progress data and standards alignment
        const progressQuery = {
          curriculumId: curriculum.curriculumId,
          dateRange: dateRange || {
            startDate: new Date(new Date().getFullYear(), 8, 1), // School year start
            endDate: new Date(new Date().getFullYear() + 1, 5, 30) // School year end
          }
        };

        const progress = await queryRecords('standards_progress', progressQuery);
        setProgressData(progress);

        // Apply role-based data filtering for educational permissions
        const filteredData = applyRoleBasedFiltering(curriculum, progress, user);
        setFilteredUnits(filteredData.units);
        setFilteredStandards(filteredData.standards);

        // Log data access for FERPA compliance and audit requirements
        await AuditService.getInstance().logDataAccess(
          user.userId,
          'curriculum',
          [curriculum.curriculumId],
          'read',
          { classId: targetClassId, subjectId: targetSubjectId }
        );

        // Update component state with loaded curriculum information
        onProgressUpdate(progress);
      } else {
        throw new Error('Curriculum data not found for the specified class and subject');
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load curriculum data';
      setError(errorMessage);
      console.error('Error loading curriculum data:', err);

      // Log error for audit purposes
      if (user) {
        await AuditService.getInstance().logUserAction(
          user.userId,
          {
            type: 'curriculum_load_error',
            educationalContext: { classId: targetClassId, subjectId: targetSubjectId }
          },
          'curriculum',
          `${targetClassId}_${targetSubjectId}`,
          { error: errorMessage }
        );
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [user, canAccessClass, getRecord, queryRecords, dateRange, onProgressUpdate]);

  /**
   * Update curriculum progress with educational validation, offline storage, 
   * and FERPA-compliant audit logging
   */
  const updateProgress = useCallback(async (
    unitId: string,
    progressValue: number,
    updateType: string
  ): Promise<void> => {
    if (!user || !curriculumData || readOnly) {
      return;
    }

    try {
      setIsUpdating(true);

      // Validate progress update permissions and educational context
      const validationResult = validateCurriculumUpdate(
        { units: [{ unitId, progress: progressValue } as any] },
        user,
        { classId, teacherId: user.userId } as Class
      );

      if (!validationResult.isValid) {
        throw new Error(`Validation failed: ${validationResult.errors.join(', ')}`);
      }

      // Apply educational validation rules for progress values
      if (progressValue < 0 || progressValue > 100) {
        throw new Error('Progress value must be between 0 and 100');
      }

      // Update local curriculum progress data structure
      const updatedCurriculum = {
        ...curriculumData,
        units: curriculumData.units?.map(unit => 
          unit.unitId === unitId 
            ? { ...unit, progress: progressValue, lastUpdated: new Date() }
            : unit
        ) || []
      };

      // Store updated progress in IndexedDB for offline persistence
      await updateRecord(`curriculum_${classId}_${subjectId}`, updatedCurriculum);
      setCurriculumData(updatedCurriculum);

      // Queue progress update for background synchronization
      if (!isOffline) {
        await triggerSync();
      }

      // Log progress modification for educational audit compliance
      await AuditService.getInstance().logDataModification(
        user.userId,
        'curriculum_unit',
        unitId,
        'update',
        { progress: curriculumData.units?.find(u => u.unitId === unitId)?.progress },
        { progress: progressValue },
        {
          classId,
          subjectId,
          updateType,
          timestamp: new Date()
        }
      );

      // Trigger parent component progress update callback
      const updatedProgress = await calculateUpdatedProgress(updatedCurriculum);
      setProgressData(updatedProgress);
      onProgressUpdate(updatedProgress);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update progress';
      setError(errorMessage);
      console.error('Error updating curriculum progress:', err);
    } finally {
      setIsUpdating(false);
    }
  }, [user, curriculumData, readOnly, classId, subjectId, updateRecord, isOffline, triggerSync, onProgressUpdate]);

  /**
   * Manage academic standards alignment tracking with curriculum units and 
   * educational compliance requirements
   */
  const handleStandardsAlignment = useCallback(async (
    standardId: string,
    isAligned: boolean
  ): Promise<void> => {
    if (!user || !curriculumData || readOnly) {
      return;
    }

    try {
      setIsUpdating(true);

      // Validate standards modification permissions
      if (!hasPermission('curriculum', 'update')) {
        throw new Error('Insufficient permissions to modify standards alignment');
      }

      // Update curriculum standards alignment data
      const updatedStandards = curriculumData.standards.map(standard =>
        standard.standardId === standardId
          ? { ...standard, isAligned, lastUpdated: new Date() }
          : standard
      );

      const updatedCurriculum = {
        ...curriculumData,
        standards: updatedStandards
      };

      // Recalculate overall curriculum compliance metrics
      const complianceMetrics = calculateComplianceMetrics(updatedStandards);

      // Store alignment changes in offline database
      await updateRecord(`curriculum_${classId}_${subjectId}`, {
        ...updatedCurriculum,
        complianceMetrics
      });

      setCurriculumData(updatedCurriculum);

      // Log standards modification for educational audit trail
      await AuditService.getInstance().logDataModification(
        user.userId,
        'academic_standard',
        standardId,
        'update',
        { isAligned: !isAligned },
        { isAligned },
        {
          classId,
          subjectId,
          complianceMetrics,
          timestamp: new Date()
        }
      );

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update standards alignment';
      setError(errorMessage);
      console.error('Error updating standards alignment:', err);
    } finally {
      setIsUpdating(false);
    }
  }, [user, curriculumData, readOnly, hasPermission, classId, subjectId, updateRecord]);

  /**
   * Generate comprehensive curriculum progress report with educational analytics 
   * and accessibility features
   */
  const generateProgressReport = useCallback(async (
    format: ReportFormat,
    reportDateRange: DateRange
  ): Promise<ReportData> => {
    if (!user || !curriculumData) {
      throw new Error('User authentication and curriculum data required for report generation');
    }

    try {
      // Validate report generation permissions and educational context
      if (!hasPermission('reports', 'generate')) {
        throw new Error('User does not have permission to generate reports');
      }

      // Aggregate curriculum progress data for specified date range
      const reportData = {
        curriculum: curriculumData,
        progressSummary: {
          overallProgress: calculateOverallProgress(curriculumData, filteredUnits, progressData),
          unitCompletion: calculateUnitCompletion(filteredUnits),
          standardsAlignment: calculateStandardsAlignment(filteredStandards),
          assessmentProgress: calculateAssessmentProgress(curriculumData.assessments)
        },
        analyticsData: showAnalytics ? formatProgressData(progressData, 'summary') : null,
        dateRange: reportDateRange,
        generatedBy: user.userId,
        timestamp: new Date()
      };

      // Calculate educational analytics and performance metrics
      const analytics = {
        masteryDistribution: calculateMasteryDistribution(progressData),
        performanceTrends: calculatePerformanceTrends(progressData, reportDateRange),
        complianceMetrics: calculateComplianceMetrics(curriculumData.standards)
      };

      // Format report data with accessibility and educational standards
      const formattedReport: ReportData = {
        reportId: `curriculum_report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        format,
        data: {
          ...reportData,
          analytics,
          metadata: {
            classId,
            subjectId,
            academicYear: new Date().getFullYear().toString(),
            reportType: 'curriculum_progress',
            complianceLevel: 'FERPA_compliant'
          }
        },
        generatedAt: new Date(),
        generatedBy: user.userId
      };

      // Log report generation for educational audit compliance
      await AuditService.getInstance().logUserAction(
        user.userId,
        {
          type: 'report_generation',
          educationalContext: { classId, subjectId, reportType: 'curriculum_progress' }
        },
        'curriculum_report',
        formattedReport.reportId,
        {
          format,
          dateRange: reportDateRange,
          recordCount: progressData.length
        }
      );

      return formattedReport;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate progress report';
      console.error('Error generating curriculum progress report:', err);
      throw new Error(errorMessage);
    }
  }, [user, curriculumData, hasPermission, classId, subjectId, filteredUnits, filteredStandards, progressData, showAnalytics]);

  /**
   * Synchronize curriculum data with cloud services while maintaining offline-first 
   * capabilities and educational data protection
   */
  const syncCurriculumData = useCallback(async (forceSync: boolean = false): Promise<SyncResult> => {
    try {
      // Check network connectivity and sync eligibility
      if (isOffline && !forceSync) {
        return {
          success: false,
          recordsSynced: 0,
          conflicts: [],
          errors: ['Cannot sync while offline unless forced'],
          syncedAt: new Date()
        };
      }

      // Validate curriculum data for synchronization compliance
      if (!curriculumData) {
        throw new Error('No curriculum data available for synchronization');
      }

      // Execute background sync with conflict resolution
      const syncResult = await triggerSync();

      // Handle educational data conflicts with appropriate resolution
      const conflicts: string[] = [];
      const errors: string[] = [];
      let recordsSynced = 0;

      if (syncResult.success) {
        recordsSynced = 1; // Curriculum record
        
        // Update local curriculum data with synchronized information
        const syncedCurriculum = await getRecord(`curriculum_${classId}_${subjectId}`);
        if (syncedCurriculum) {
          setCurriculumData(syncedCurriculum);
          
          // Recalculate progress data after sync
          const updatedProgress = await calculateUpdatedProgress(syncedCurriculum);
          setProgressData(updatedProgress);
          onProgressUpdate(updatedProgress);
        }
      } else {
        errors.push('Synchronization failed due to network or server issues');
      }

      const result: SyncResult = {
        success: syncResult.success,
        recordsSynced,
        conflicts,
        errors,
        syncedAt: new Date()
      };

      // Log sync operation for educational audit and compliance tracking
      if (user) {
        await AuditService.getInstance().logUserAction(
          user.userId,
          {
            type: 'curriculum_sync',
            educationalContext: { classId, subjectId }
          },
          'curriculum',
          `${classId}_${subjectId}`,
          {
            syncResult: result,
            forceSync,
            timestamp: new Date()
          }
        );
      }

      return result;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sync operation failed';
      const errorResult: SyncResult = {
        success: false,
        recordsSynced: 0,
        conflicts: [],
        errors: [errorMessage],
        syncedAt: new Date()
      };

      console.error('Error syncing curriculum data:', err);
      return errorResult;
    }
  }, [isOffline, curriculumData, triggerSync, classId, subjectId, getRecord, user, onProgressUpdate]);

  // =============================================================================
  // HELPER FUNCTIONS
  // =============================================================================

  /**
   * Apply role-based filtering to curriculum data based on user permissions
   */
  const applyRoleBasedFiltering = useCallback((
    curriculum: CurriculumInfo,
    progress: StandardsProgress[],
    currentUser: AuthUser
  ) => {
    let filteredUnits = curriculum.units || [];
    let filteredStandards = curriculum.standards || [];

    // Apply teacher-specific filtering for assigned classes only
    if (currentUser.roles.includes('TEACHER') && !currentUser.roles.includes('PRINCIPAL')) {
      filteredUnits = filteredUnits.filter(unit => 
        unit.assignedTeacher === currentUser.userId || !unit.assignedTeacher
      );
    }

    // Apply current filter criteria
    if (currentFilter.masteryLevels?.length) {
      filteredStandards = filteredStandards.filter(standard =>
        currentFilter.masteryLevels!.includes(standard.masteryLevel)
      );
    }

    if (currentFilter.standardIds?.length) {
      filteredStandards = filteredStandards.filter(standard =>
        currentFilter.standardIds!.includes(standard.standardId)
      );
    }

    if (debouncedSearchText) {
      const searchLower = debouncedSearchText.toLowerCase();
      filteredUnits = filteredUnits.filter(unit =>
        unit.unitTitle.toLowerCase().includes(searchLower)
      );
      filteredStandards = filteredStandards.filter(standard =>
        standard.title.toLowerCase().includes(searchLower) ||
        standard.description.toLowerCase().includes(searchLower)
      );
    }

    return { units: filteredUnits, standards: filteredStandards };
  }, [currentFilter, debouncedSearchText]);

  /**
   * Calculate updated progress data after curriculum changes
   */
  const calculateUpdatedProgress = useCallback(async (curriculum: CurriculumInfo): Promise<StandardsProgress[]> => {
    const updatedProgress = curriculum.standards.map(standard => {
      const relatedUnits = curriculum.units?.filter(unit => 
        unit.alignedStandards?.includes(standard.standardId)
      ) || [];

      const completedUnits = relatedUnits.filter(unit => unit.isCompleted);
      const totalStudents = 30; // Mock student count - would come from class roster

      return {
        standardId: standard.standardId,
        studentsMastered: Math.round(completedUnits.length * totalStudents * 0.7),
        studentsInProgress: Math.round(completedUnits.length * totalStudents * 0.3),
        averageScore: completedUnits.length > 0 ? 
          completedUnits.reduce((sum, unit) => sum + (unit.averageScore || 75), 0) / completedUnits.length : 0
      };
    });

    return updatedProgress;
  }, []);

  /**
   * Calculate various metrics for reporting and analytics
   */
  const calculateUnitCompletion = useCallback((units: CurriculumUnit[]): number => {
    if (!units.length) return 0;
    const completed = units.filter(unit => unit.isCompleted).length;
    return Math.round((completed / units.length) * 100);
  }, []);

  const calculateStandardsAlignment = useCallback((standards: AcademicStandard[]): number => {
    if (!standards.length) return 0;
    const aligned = standards.filter(standard => standard.isAligned).length;
    return Math.round((aligned / standards.length) * 100);
  }, []);

  const calculateAssessmentProgress = useCallback((assessments: CurriculumAssessment[] = []): number => {
    if (!assessments.length) return 0;
    const completed = assessments.filter(assessment => assessment.isCompleted).length;
    return Math.round((completed / assessments.length) * 100);
  }, []);

  const calculateMasteryDistribution = useCallback((progress: StandardsProgress[]) => {
    return progress.reduce((acc, standard) => {
      const masteryRate = standard.studentsMastered / (standard.studentsMastered + standard.studentsInProgress);
      if (masteryRate >= 0.8) acc.advanced++;
      else if (masteryRate >= 0.6) acc.proficient++;
      else if (masteryRate >= 0.4) acc.developing++;
      else acc.beginning++;
      return acc;
    }, { advanced: 0, proficient: 0, developing: 0, beginning: 0 });
  }, []);

  const calculatePerformanceTrends = useCallback((progress: StandardsProgress[], range: DateRange) => {
    // Mock trend calculation - would analyze historical data
    return progress.map(standard => ({
      standardId: standard.standardId,
      trend: standard.averageScore > 75 ? 'improving' : 'stable',
      changeRate: Math.random() * 10 - 5 // Mock change rate
    }));
  }, []);

  const calculateComplianceMetrics = useCallback((standards: AcademicStandard[]) => {
    return {
      alignmentRate: (standards.filter(s => s.isAligned).length / standards.length) * 100,
      completionRate: (standards.filter(s => s.isCompleted).length / standards.length) * 100,
      masteryRate: (standards.filter(s => s.masteryLevel === MasteryLevel.PROFICIENT || s.masteryLevel === MasteryLevel.ADVANCED).length / standards.length) * 100
    };
  }, []);

  // =============================================================================
  // EFFECT HOOKS
  // =============================================================================

  // Load curriculum data on component mount and parameter changes
  useEffect(() => {
    if (classId && subjectId && user) {
      loadCurriculumData(classId, subjectId);
    }

    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, [classId, subjectId, user, loadCurriculumData]);

  // Apply filtering when filter criteria or data changes
  useEffect(() => {
    if (curriculumData && user) {
      const filtered = applyRoleBasedFiltering(curriculumData, progressData, user);
      setFilteredUnits(filtered.units);
      setFilteredStandards(filtered.standards);
    }
  }, [curriculumData, progressData, user, currentFilter, debouncedSearchText, applyRoleBasedFiltering]);

  // Handle database loading states
  useEffect(() => {
    setIsLoading(dbLoading);
    if (dbError) {
      setError(dbError.message || 'Database operation failed');
    }
  }, [dbLoading, dbError]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // =============================================================================
  // MEMOIZED VALUES
  // =============================================================================

  const overallProgress = useMemo(() => 
    curriculumData ? calculateOverallProgress(curriculumData, filteredUnits, progressData) : 0,
    [curriculumData, filteredUnits, progressData]
  );

  const chartData = useMemo(() => 
    showAnalytics ? formatProgressData(progressData, 'bar') : null,
    [progressData, showAnalytics]
  );

  const tableColumns = useMemo(() => [
    {
      header: 'Unit Title',
      accessor: 'unitTitle',
      sortable: true
    },
    {
      header: 'Sequence',
      accessor: 'sequence',
      sortable: true
    },
    {
      header: 'Duration (Hours)',
      accessor: 'estimatedDuration',
      sortable: true
    },
    {
      header: 'Progress',
      accessor: 'progress',
      render: (value: number) => (
        <ProgressBar
          value={value}
          max={100}
          label={`${value}%`}
          color={value >= 80 ? 'green' : value >= 60 ? 'yellow' : 'red'}
        />
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (value: string, row: CurriculumUnit) => (
        <span className={clsx(
          'px-2 py-1 rounded-full text-xs font-medium',
          row.isCompleted ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
        )}>
          {row.isCompleted ? 'Completed' : 'In Progress'}
        </span>
      )
    }
  ], []);

  // =============================================================================
  // RENDER COMPONENT
  // =============================================================================

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner size="large" message="Loading curriculum data..." />
      </div>
    );
  }

  if (error) {
    return (
      <Alert
        type="error"
        message={`Error loading curriculum: ${error}`}
        onClose={() => setError(null)}
      />
    );
  }

  if (!curriculumData) {
    return (
      <Alert
        type="info"
        message="No curriculum data found for this class and subject."
      />
    );
  }

  return (
    <div className={clsx(
      'curriculum-tracking-container',
      'space-y-6 p-6',
      theme === 'dark' && 'bg-gray-900 text-white',
      'max-w-7xl mx-auto'
    )}>
      {/* Header Section with Overall Progress */}
      <Card
        title={`${curriculumData.name} - Progress Overview`}
        className="bg-gradient-to-r from-blue-50 to-indigo-50"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-indigo-600 mb-2">
              {overallProgress}%
            </div>
            <div className="text-sm text-gray-600">Overall Progress</div>
            <ProgressBar
              value={overallProgress}
              max={100}
              label=""
              color={overallProgress >= 80 ? 'green' : overallProgress >= 60 ? 'yellow' : 'red'}
              className="mt-2"
            />
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">
              {calculateUnitCompletion(filteredUnits)}%
            </div>
            <div className="text-sm text-gray-600">Units Completed</div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">
              {calculateStandardsAlignment(filteredStandards)}%
            </div>
            <div className="text-sm text-gray-600">Standards Aligned</div>
          </div>
        </div>

        {/* Sync Status Indicator */}
        {isOffline && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
              <span className="text-sm text-yellow-800">
                Operating offline - Changes will sync when connection is restored
              </span>
              <button
                onClick={() => syncCurriculumData(true)}
                className="ml-auto px-3 py-1 bg-yellow-500 text-white rounded text-sm hover:bg-yellow-600"
                disabled={isUpdating}
              >
                Force Sync
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Analytics Section */}
      {showAnalytics && chartData && (
        <Card title="Progress Analytics" className="bg-white">
          <BarChart
            data={chartData.data}
            xAxisKey="label"
            yAxisKey="value"
            title="Standards Mastery Progress"
          />
        </Card>
      )}

      {/* Curriculum Units Table */}
      <Card title="Curriculum Units" className="bg-white">
        {filteredUnits.length > 0 ? (
          <DataTable
            data={filteredUnits}
            columns={tableColumns}
            loading={isUpdating}
            onRowClick={(unit) => {
              if (!readOnly) {
                // Handle unit selection for detailed view
                console.log('Selected unit:', unit.unitId);
              }
            }}
          />
        ) : (
          <div className="text-center py-8 text-gray-500">
            No curriculum units found matching current filters.
          </div>
        )}
      </Card>

      {/* Standards Progress Section */}
      <Card title="Academic Standards Progress" className="bg-white">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStandards.map((standard) => {
            const standardProgress = progressData.find(p => p.standardId === standard.standardId);
            const masteryRate = standardProgress ? 
              (standardProgress.studentsMastered / (standardProgress.studentsMastered + standardProgress.studentsInProgress)) * 100 : 0;

            return (
              <div
                key={standard.standardId}
                className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-gray-900 text-sm">
                    {standard.title}
                  </h4>
                  <span className={clsx(
                    'px-2 py-1 rounded-full text-xs font-medium',
                    standard.masteryLevel === MasteryLevel.ADVANCED && 'bg-green-100 text-green-800',
                    standard.masteryLevel === MasteryLevel.PROFICIENT && 'bg-blue-100 text-blue-800',
                    standard.masteryLevel === MasteryLevel.DEVELOPING && 'bg-yellow-100 text-yellow-800',
                    standard.masteryLevel === MasteryLevel.BEGINNING && 'bg-red-100 text-red-800',
                    standard.masteryLevel === MasteryLevel.NOT_STARTED && 'bg-gray-100 text-gray-800'
                  )}>
                    {standard.masteryLevel}
                  </span>
                </div>
                
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                  {standard.description}
                </p>
                
                {standardProgress && (
                  <div className="space-y-2">
                    <ProgressBar
                      value={masteryRate}
                      max={100}
                      label={`${Math.round(masteryRate)}% mastery`}
                      color={masteryRate >= 80 ? 'green' : masteryRate >= 60 ? 'yellow' : 'red'}
                    />
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Mastered: {standardProgress.studentsMastered}</span>
                      <span>In Progress: {standardProgress.studentsInProgress}</span>
                      <span>Avg: {Math.round(standardProgress.averageScore)}%</span>
                    </div>
                  </div>
                )}

                {!readOnly && (
                  <button
                    onClick={() => handleStandardsAlignment(standard.standardId, !standard.isAligned)}
                    className={clsx(
                      'mt-3 w-full px-3 py-1 rounded text-sm font-medium transition-colors',
                      standard.isAligned
                        ? 'bg-green-500 text-white hover:bg-green-600'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    )}
                    disabled={isUpdating}
                  >
                    {standard.isAligned ? 'Aligned' : 'Not Aligned'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Action Buttons */}
      {!readOnly && (
        <div className="flex justify-end space-x-4">
          <button
            onClick={() => generateProgressReport('PDF', dateRange || {
              startDate: new Date(new Date().getFullYear(), 8, 1),
              endDate: new Date()
            })}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            disabled={isUpdating}
          >
            Generate Report
          </button>
          
          <button
            onClick={() => syncCurriculumData()}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
            disabled={isUpdating || isOffline}
          >
            {isUpdating ? 'Syncing...' : 'Sync Data'}
          </button>
        </div>
      )}
    </div>
  );
});

// Set display name for React DevTools
CurriculumTrackingComponent.displayName = 'CurriculumTrackingComponent';

// =============================================================================
// EXPORTS
// =============================================================================

// Export main component with utility functions and interfaces
export default CurriculumTrackingComponent;

// Export utility functions for external use
export {
  calculateOverallProgress,
  formatProgressData,
  validateCurriculumUpdate
};

// Export interfaces for TypeScript support
export type {
  CurriculumTrackingProps,
  CurriculumFilter,
  ChartData,
  ChartOptions,
  DateRange,
  ReportFormat,
  ReportData,
  SyncResult
};

// Named export for component
export { CurriculumTrackingComponent as CurriculumTracking };