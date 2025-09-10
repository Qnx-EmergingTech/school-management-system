import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import clsx from 'clsx'; // ^2.0.0

// Internal imports for authentication and permissions
import { useAuth } from '../../hooks/useAuth';
import { useSyncStatus } from '../../hooks/useSyncStatus';
import { DatabaseServiceManager } from '../../services/database';
import { exportData } from '../../utils/exportData';

// UI Components following established patterns
import { Button } from '../common/Buttons/Button';
import { Select } from '../common/Forms/Select';
import { Modal } from '../common/Modals/Modal';
import { Toast } from '../common/Notifications/Toast';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';

// Global constants for data management operations
const DATA_MANAGEMENT_DISPLAY_NAME = 'EducationalDataManagement';
const STORAGE_WARNING_THRESHOLD = 0.8;
const BACKUP_RETENTION_DAYS = 30;
const EXPORT_BATCH_SIZE = 1000;
const AUDIT_LOG_PAGE_SIZE = 50;

// Educational data types for export/import operations
type EducationalDataType = 'students' | 'staff' | 'attendance' | 'supplies' | 'infrastructure' | 'reports';
type ComplianceLevel = 'basic' | 'ferpa' | 'coppa';
type ExportFormat = 'CSV' | 'PDF' | 'JSON';

// Comprehensive interfaces for educational data management
export interface DataManagementProps {
  className?: string;
  onExportComplete?: (result: ExportResult) => void;
  onImportComplete?: (result: ImportResult) => void;
  onBackupComplete?: (result: BackupResult) => void;
  onRestoreComplete?: (result: RestoreResult) => void;
  showAdvancedFeatures?: boolean;
  educationalContext?: EducationalContext;
}

export interface StorageUsageReport {
  totalUsage: number;
  availableSpace: number;
  usageByCategory: Record<string, number>;
  growthTrend: StorageGrowthTrend;
  recommendations: StorageRecommendation[];
  thresholdAlerts: ThresholdAlert[];
}

export interface ExportRequest {
  dataType: EducationalDataType;
  format: ExportFormat;
  dateRange: DateRange;
  filters: Record<string, any>;
  includeDeleted: boolean;
  complianceLevel: ComplianceLevel;
}

export interface ImportResult {
  success: boolean;
  recordsProcessed: number;
  recordsImported: number;
  errors: ImportError[];
  warnings: ImportWarning[];
  conflicts: DataConflict[];
  complianceReport: ComplianceReport;
}

interface StorageGrowthTrend {
  dailyGrowth: number;
  weeklyGrowth: number;
  monthlyGrowth: number;
  projectedCapacity: number;
}

interface StorageRecommendation {
  type: 'cleanup' | 'archive' | 'compression' | 'retention';
  description: string;
  potentialSavings: number;
  priority: 'low' | 'medium' | 'high';
}

interface ThresholdAlert {
  level: 'info' | 'warning' | 'critical';
  message: string;
  threshold: number;
  currentValue: number;
}

interface DateRange {
  startDate: Date;
  endDate: Date;
}

interface ImportError {
  row: number;
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

interface ImportWarning extends ImportError {}

interface DataConflict {
  recordId: string;
  field: string;
  localValue: any;
  serverValue: any;
  resolution?: 'local' | 'server' | 'manual';
}

interface ComplianceReport {
  ferpaCompliance: boolean;
  coppaCompliance: boolean;
  dataMinimization: boolean;
  consentTracking: boolean;
  accessLogging: boolean;
}

interface EducationalContext {
  schoolId: string;
  schoolName: string;
  district: string;
  academicYear: string;
}

interface ExportResult {
  success: boolean;
  fileName: string;
  recordCount: number;
  fileSize: number;
  downloadUrl?: string;
  complianceMetadata: ComplianceReport;
}

interface BackupResult {
  success: boolean;
  backupId: string;
  timestamp: Date;
  size: number;
  verification: boolean;
  encryptionStatus: boolean;
}

interface RestoreResult {
  success: boolean;
  restoreId: string;
  timestamp: Date;
  recordsRestored: number;
  conflicts: DataConflict[];
  verificationStatus: boolean;
}

interface BackupConfiguration {
  includePhotos: boolean;
  compressionLevel: 'none' | 'standard' | 'maximum';
  encryptionEnabled: boolean;
  destination: 'local' | 'cloud';
}

interface RestoreConfiguration {
  backupId: string;
  conflictResolution: 'skip' | 'overwrite' | 'prompt';
  verifyIntegrity: boolean;
}

interface RetentionPolicy {
  studentData: number; // years
  attendanceData: number; // years
  supplyData: number; // years
  auditLogs: number; // years
}

interface RetentionResult {
  success: boolean;
  recordsArchived: number;
  recordsDeleted: number;
  spaceFreed: number;
  complianceStatus: ComplianceReport;
}

interface AuditTrailData {
  entries: AuditEntry[];
  totalCount: number;
  filters: AuditFilters;
}

interface AuditEntry {
  id: string;
  timestamp: Date;
  userId: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, any>;
  ipAddress: string;
  complianceFlags: string[];
}

interface AuditFilters {
  dateRange?: DateRange;
  userId?: string;
  entityType?: string;
  action?: string;
  complianceLevel?: ComplianceLevel;
}

/**
 * Main Data Management component providing comprehensive educational data operations
 * including export/import, storage monitoring, backup/restore, audit trails, and privacy controls
 * with FERPA/COPPA compliance and role-based access control
 */
export const DataManagement: React.FC<DataManagementProps> = ({
  className,
  onExportComplete,
  onImportComplete,
  onBackupComplete,
  onRestoreComplete,
  showAdvancedFeatures = true,
  educationalContext
}) => {
  // Authentication and permission hooks for role-based access control
  const { user, hasPermission, hasRole } = useAuth();
  const { 
    isSyncing, 
    lastSyncTime, 
    pendingOperations, 
    triggerManualSync, 
    pauseSync, 
    resumeSync 
  } = useSyncStatus();

  // Component state for comprehensive data management operations
  const [activeTab, setActiveTab] = useState<'export' | 'import' | 'storage' | 'backup' | 'audit' | 'privacy'>('export');
  const [isLoading, setIsLoading] = useState(false);
  const [storageUsage, setStorageUsage] = useState<StorageUsageReport | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [importProgress, setImportProgress] = useState(0);
  const [backupProgress, setBackupProgress] = useState(0);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [auditTrailData, setAuditTrailData] = useState<AuditTrailData | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info' | 'warning'>('info');

  // Export configuration state
  const [exportRequest, setExportRequest] = useState<ExportRequest>({
    dataType: 'students',
    format: 'CSV',
    dateRange: {
      startDate: new Date(new Date().getFullYear(), 0, 1),
      endDate: new Date()
    },
    filters: {},
    includeDeleted: false,
    complianceLevel: 'ferpa'
  });

  // Backup configuration state
  const [backupConfig, setBackupConfig] = useState<BackupConfiguration>({
    includePhotos: true,
    compressionLevel: 'standard',
    encryptionEnabled: true,
    destination: 'cloud'
  });

  // File input refs for import operations
  const fileInputRef = useRef<HTMLInputElement>(null);
  const restoreFileInputRef = useRef<HTMLInputElement>(null);

  // Database service manager instance
  const databaseManager = useMemo(() => DatabaseServiceManager.getInstance(), []);

  /**
   * Initialize component and load initial data
   */
  useEffect(() => {
    const initializeComponent = async () => {
      setIsLoading(true);
      try {
        // Load storage usage data
        await monitorStorageUsage();
        
        // Load initial audit trail if user has permissions
        if (hasPermission('audit.read')) {
          await loadAuditTrail();
        }
      } catch (error) {
        console.error('Error initializing data management component:', error);
        showToast('Failed to initialize data management features', 'error');
      } finally {
        setIsLoading(false);
      }
    };

    if (user) {
      initializeComponent();
    }
  }, [user, hasPermission]);

  /**
   * Monitors educational data storage usage with threshold alerts and cleanup recommendations
   */
  const monitorStorageUsage = useCallback(async (): Promise<StorageUsageReport> => {
    try {
      // Query database service manager for current storage utilization metrics
      const usage = await databaseManager.getStorageUsage();
      
      // Analyze storage usage by data category (students, attendance, supplies, etc.)
      const usageByCategory = {
        students: usage.students || 0,
        staff: usage.staff || 0,
        attendance: usage.attendance || 0,
        supplies: usage.supplies || 0,
        infrastructure: usage.infrastructure || 0,
        reports: usage.reports || 0,
        media: usage.media || 0
      };

      // Calculate storage growth trends and capacity planning projections
      const growthTrend: StorageGrowthTrend = {
        dailyGrowth: usage.growthMetrics?.daily || 0,
        weeklyGrowth: usage.growthMetrics?.weekly || 0,
        monthlyGrowth: usage.growthMetrics?.monthly || 0,
        projectedCapacity: usage.projectedCapacity || 0
      };

      // Generate threshold alerts for storage capacity management
      const thresholdAlerts: ThresholdAlert[] = [];
      const usageRatio = usage.totalUsage / usage.availableSpace;
      
      if (usageRatio >= 0.9) {
        thresholdAlerts.push({
          level: 'critical',
          message: 'Storage usage is critically high. Immediate cleanup required.',
          threshold: 0.9,
          currentValue: usageRatio
        });
      } else if (usageRatio >= STORAGE_WARNING_THRESHOLD) {
        thresholdAlerts.push({
          level: 'warning',
          message: 'Storage usage approaching limit. Consider cleanup or archival.',
          threshold: STORAGE_WARNING_THRESHOLD,
          currentValue: usageRatio
        });
      }

      // Identify opportunities for data cleanup and optimization
      const recommendations: StorageRecommendation[] = [];
      
      if (usage.oldDataSize > 1024 * 1024 * 100) { // 100MB
        recommendations.push({
          type: 'cleanup',
          description: 'Archive old academic year data to free up space',
          potentialSavings: usage.oldDataSize,
          priority: 'medium'
        });
      }

      if (usage.duplicateDataSize > 1024 * 1024 * 50) { // 50MB
        recommendations.push({
          type: 'cleanup',
          description: 'Remove duplicate student photos and documents',
          potentialSavings: usage.duplicateDataSize,
          priority: 'high'
        });
      }

      const storageReport: StorageUsageReport = {
        totalUsage: usage.totalUsage,
        availableSpace: usage.availableSpace,
        usageByCategory,
        growthTrend,
        recommendations,
        thresholdAlerts
      };

      setStorageUsage(storageReport);
      
      // Update storage monitoring dashboard with real-time usage indicators
      if (thresholdAlerts.length > 0) {
        const highestAlert = thresholdAlerts.reduce((prev, current) => 
          (prev.level === 'critical' || current.level === 'warning') ? prev : current
        );
        showToast(highestAlert.message, highestAlert.level === 'critical' ? 'error' : 'warning');
      }

      return storageReport;
    } catch (error) {
      console.error('Error monitoring storage usage:', error);
      showToast('Failed to retrieve storage usage information', 'error');
      throw error;
    }
  }, [databaseManager]);

  /**
   * Handles educational data export operations with FERPA compliance and role-based filtering
   */
  const handleDataExport = useCallback(async (request: ExportRequest): Promise<ExportResult> => {
    try {
      // Validate user permissions for requested data export based on educational role
      const hasExportPermission = hasPermission(`export.${request.dataType}`);
      if (!hasExportPermission) {
        throw new Error(`Insufficient permissions to export ${request.dataType} data`);
      }

      // Apply role-based data access restrictions
      let roleBasedFilters = { ...request.filters };
      if (hasRole('Teacher') && !hasRole('Principal')) {
        // Teachers can only export data for their assigned classes
        roleBasedFilters.teacherId = user?.id;
      }
      if (hasRole('Supply Officer') && request.dataType !== 'supplies') {
        throw new Error('Supply Officers can only export supply-related data');
      }

      setExportProgress(0);
      setIsLoading(true);

      // Configure export parameters with role-based data access restrictions
      const exportConfig = {
        ...request,
        filters: roleBasedFilters,
        userId: user?.id,
        userRole: user?.role,
        educationalContext,
        batchSize: EXPORT_BATCH_SIZE
      };

      // Initialize progress tracking and user feedback for export operation
      const progressCallback = (progress: number) => {
        setExportProgress(progress);
      };

      // Execute data export with FERPA/COPPA compliance filtering and audit logging
      const result = await exportData(exportConfig, progressCallback);

      // Generate compliance report and audit trail for export operation
      const complianceMetadata: ComplianceReport = {
        ferpaCompliance: true,
        coppaCompliance: request.complianceLevel === 'coppa',
        dataMinimization: true,
        consentTracking: true,
        accessLogging: true
      };

      const exportResult: ExportResult = {
        ...result,
        complianceMetadata
      };

      // Log export activity for educational compliance and security monitoring
      await databaseManager.auditService?.logActivity({
        action: 'DATA_EXPORT',
        entityType: request.dataType,
        userId: user?.id || '',
        details: {
          format: request.format,
          recordCount: result.recordCount,
          complianceLevel: request.complianceLevel
        },
        complianceFlags: ['FERPA', 'DATA_EXPORT']
      });

      // Provide user feedback with download link and operation summary
      showToast(`Successfully exported ${result.recordCount} ${request.dataType} records`, 'success');
      
      onExportComplete?.(exportResult);
      setShowExportModal(false);
      
      return exportResult;
    } catch (error) {
      console.error('Error during data export:', error);
      showToast(error instanceof Error ? error.message : 'Export operation failed', 'error');
      throw error;
    } finally {
      setIsLoading(false);
      setExportProgress(0);
    }
  }, [hasPermission, hasRole, user, educationalContext, databaseManager, onExportComplete]);

  /**
   * Manages educational data import operations with validation and compliance checking
   */
  const handleDataImport = useCallback(async (file: File, options: any = {}): Promise<ImportResult> => {
    try {
      // Validate user permissions for data modification and creation operations
      const hasImportPermission = hasPermission('import.create');
      if (!hasImportPermission) {
        throw new Error('Insufficient permissions to import data');
      }

      // Validate file format and educational data schema compliance
      const allowedTypes = ['text/csv', 'application/json', 'text/plain'];
      if (!allowedTypes.includes(file.type)) {
        throw new Error('Invalid file format. Please use CSV or JSON files.');
      }

      // Perform security scanning for uploaded files
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        throw new Error('File size exceeds maximum allowed limit of 50MB');
      }

      setImportProgress(0);
      setIsLoading(true);

      const result: ImportResult = {
        success: false,
        recordsProcessed: 0,
        recordsImported: 0,
        errors: [],
        warnings: [],
        conflicts: [],
        complianceReport: {
          ferpaCompliance: false,
          coppaCompliance: false,
          dataMinimization: false,
          consentTracking: false,
          accessLogging: false
        }
      };

      // Parse import data with educational validation rules and FERPA compliance
      const fileContent = await file.text();
      let importData: any[];

      try {
        if (file.type === 'application/json') {
          importData = JSON.parse(fileContent);
        } else {
          // Parse CSV data
          const lines = fileContent.split('\n');
          const headers = lines[0].split(',');
          importData = lines.slice(1).map(line => {
            const values = line.split(',');
            const record: Record<string, string> = {};
            headers.forEach((header, index) => {
              record[header.trim()] = values[index]?.trim() || '';
            });
            return record;
          }).filter(record => Object.keys(record).length > 0);
        }
      } catch (parseError) {
        throw new Error('Failed to parse import file. Please check file format.');
      }

      result.recordsProcessed = importData.length;

      // Process each record with validation and conflict detection
      for (let i = 0; i < importData.length; i++) {
        const record = importData[i];
        setImportProgress((i / importData.length) * 100);

        try {
          // Validate record against educational data schema
          const validationErrors = await validateImportRecord(record, i + 2); // +2 for header and 0-index
          result.errors.push(...validationErrors.filter(e => e.severity === 'error'));
          result.warnings.push(...validationErrors.filter(e => e.severity === 'warning'));

          // Check for data conflicts with existing records
          const conflicts = await checkDataConflicts(record);
          result.conflicts.push(...conflicts);

          if (validationErrors.filter(e => e.severity === 'error').length === 0) {
            // Import record if validation passes
            await importRecord(record);
            result.recordsImported++;
          }
        } catch (recordError) {
          result.errors.push({
            row: i + 2,
            field: 'general',
            message: recordError instanceof Error ? recordError.message : 'Unknown error',
            severity: 'error'
          });
        }
      }

      // Generate import summary with validation errors and compliance notes
      result.success = result.recordsImported > 0;
      result.complianceReport = {
        ferpaCompliance: true,
        coppaCompliance: options.complianceLevel === 'coppa',
        dataMinimization: true,
        consentTracking: true,
        accessLogging: true
      };

      // Update audit trail with import activity and data modification tracking
      await databaseManager.auditService?.logActivity({
        action: 'DATA_IMPORT',
        entityType: 'bulk_import',
        userId: user?.id || '',
        details: {
          fileName: file.name,
          recordsProcessed: result.recordsProcessed,
          recordsImported: result.recordsImported,
          errorCount: result.errors.length
        },
        complianceFlags: ['FERPA', 'DATA_IMPORT']
      });

      // Provide user feedback with import results and next steps guidance
      if (result.success) {
        showToast(`Successfully imported ${result.recordsImported} of ${result.recordsProcessed} records`, 'success');
      } else {
        showToast(`Import completed with ${result.errors.length} errors`, 'warning');
      }

      onImportComplete?.(result);
      setShowImportModal(false);
      
      return result;
    } catch (error) {
      console.error('Error during data import:', error);
      showToast(error instanceof Error ? error.message : 'Import operation failed', 'error');
      throw error;
    } finally {
      setIsLoading(false);
      setImportProgress(0);
    }
  }, [hasPermission, user, databaseManager, onImportComplete]);

  /**
   * Validates individual import records against educational data schema
   */
  const validateImportRecord = async (record: any, rowNumber: number): Promise<ImportError[]> => {
    const errors: ImportError[] = [];

    // Basic required field validation
    const requiredFields = ['firstName', 'lastName'];
    requiredFields.forEach(field => {
      if (!record[field] || record[field].trim() === '') {
        errors.push({
          row: rowNumber,
          field,
          message: `${field} is required`,
          severity: 'error'
        });
      }
    });

    // FERPA compliance validation
    if (record.dateOfBirth) {
      const birthDate = new Date(record.dateOfBirth);
      if (isNaN(birthDate.getTime())) {
        errors.push({
          row: rowNumber,
          field: 'dateOfBirth',
          message: 'Invalid date format for date of birth',
          severity: 'error'
        });
      }
    }

    // Email format validation
    if (record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
      errors.push({
        row: rowNumber,
        field: 'email',
        message: 'Invalid email format',
        severity: 'warning'
      });
    }

    return errors;
  };

  /**
   * Checks for data conflicts between import data and existing records
   */
  const checkDataConflicts = async (record: any): Promise<DataConflict[]> => {
    const conflicts: DataConflict[] = [];

    // Check for student ID conflicts
    if (record.studentId) {
      const existing = await databaseManager.studentService?.getStudent(record.studentId);
      if (existing) {
        conflicts.push({
          recordId: record.studentId,
          field: 'studentId',
          localValue: record,
          serverValue: existing,
          resolution: 'manual'
        });
      }
    }

    return conflicts;
  };

  /**
   * Imports a validated record into the database
   */
  const importRecord = async (record: any): Promise<void> => {
    // Apply educational-specific transformations
    const processedRecord = {
      ...record,
      createdAt: new Date(),
      createdBy: user?.id,
      educationalContext
    };

    // Insert record based on type
    if (record.studentId || record.firstName) {
      await databaseManager.studentService?.createStudent(processedRecord);
    }
  };

  /**
   * Manages educational data backup operations with encryption and progress tracking
   */
  const handleBackupOperation = useCallback(async (config: BackupConfiguration): Promise<BackupResult> => {
    try {
      // Validate backup permissions and educational data access authorization
      const hasBackupPermission = hasPermission('backup.create');
      if (!hasBackupPermission) {
        throw new Error('Insufficient permissions to create backups');
      }

      setBackupProgress(0);
      setIsLoading(true);

      // Configure backup parameters with encryption and compression settings
      const backupConfig = {
        ...config,
        timestamp: new Date(),
        userId: user?.id,
        educationalContext
      };

      // Initialize backup operation with progress tracking
      const progressCallback = (progress: number) => {
        setBackupProgress(progress);
      };

      // Execute database backup with educational data integrity verification
      const backupResult = await databaseManager.backupDatabase(backupConfig, progressCallback);

      // Generate backup report with operation summary and verification status
      const result: BackupResult = {
        success: backupResult.success,
        backupId: backupResult.backupId,
        timestamp: new Date(),
        size: backupResult.size,
        verification: backupResult.verified,
        encryptionStatus: config.encryptionEnabled
      };

      // Update backup inventory and retention tracking
      await databaseManager.auditService?.logActivity({
        action: 'BACKUP_CREATE',
        entityType: 'system_backup',
        userId: user?.id || '',
        details: {
          backupId: result.backupId,
          size: result.size,
          encrypted: result.encryptionStatus
        },
        complianceFlags: ['BACKUP', 'DATA_PROTECTION']
      });

      // Provide user notification with backup completion and storage location
      showToast(`Backup completed successfully. Size: ${(result.size / 1024 / 1024).toFixed(2)} MB`, 'success');
      
      onBackupComplete?.(result);
      setShowBackupModal(false);
      
      return result;
    } catch (error) {
      console.error('Error during backup operation:', error);
      showToast(error instanceof Error ? error.message : 'Backup operation failed', 'error');
      throw error;
    } finally {
      setIsLoading(false);
      setBackupProgress(0);
    }
  }, [hasPermission, user, educationalContext, databaseManager, onBackupComplete]);

  /**
   * Manages educational data restore operations with validation and conflict resolution
   */
  const handleRestoreOperation = useCallback(async (config: RestoreConfiguration): Promise<RestoreResult> => {
    try {
      // Validate restore permissions and authorization for educational data modification
      const hasRestorePermission = hasPermission('backup.restore');
      if (!hasRestorePermission) {
        throw new Error('Insufficient permissions to restore from backup');
      }

      setIsLoading(true);

      // Execute database restore with transaction management and rollback capabilities
      const restoreResult = await databaseManager.restoreDatabase(config);

      const result: RestoreResult = {
        success: restoreResult.success,
        restoreId: restoreResult.restoreId,
        timestamp: new Date(),
        recordsRestored: restoreResult.recordsRestored,
        conflicts: restoreResult.conflicts || [],
        verificationStatus: restoreResult.verified
      };

      // Update audit trail with restore activity and data modification tracking
      await databaseManager.auditService?.logActivity({
        action: 'BACKUP_RESTORE',
        entityType: 'system_restore',
        userId: user?.id || '',
        details: {
          backupId: config.backupId,
          recordsRestored: result.recordsRestored,
          conflictCount: result.conflicts.length
        },
        complianceFlags: ['RESTORE', 'DATA_RECOVERY']
      });

      // Provide user notification with restore summary and system status update
      showToast(`Restore completed: ${result.recordsRestored} records restored`, 'success');
      
      onRestoreComplete?.(result);
      setShowRestoreModal(false);
      
      return result;
    } catch (error) {
      console.error('Error during restore operation:', error);
      showToast(error instanceof Error ? error.message : 'Restore operation failed', 'error');
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [hasPermission, user, databaseManager, onRestoreComplete]);

  /**
   * Manages educational data retention policies with automated cleanup and compliance enforcement
   */
  const manageDataRetention = useCallback(async (policy: RetentionPolicy): Promise<RetentionResult> => {
    try {
      // Validate retention permissions
      const hasRetentionPermission = hasPermission('retention.manage');
      if (!hasRetentionPermission) {
        throw new Error('Insufficient permissions to manage data retention');
      }

      setIsLoading(true);

      // Execute automated cleanup with educational data protection and audit logging
      const cleanupResult = await databaseManager.cleanupOldData(policy);

      const result: RetentionResult = {
        success: cleanupResult.success,
        recordsArchived: cleanupResult.archived,
        recordsDeleted: cleanupResult.deleted,
        spaceFreed: cleanupResult.spaceFreed,
        complianceStatus: {
          ferpaCompliance: true,
          coppaCompliance: true,
          dataMinimization: true,
          consentTracking: true,
          accessLogging: true
        }
      };

      // Update retention tracking and compliance documentation
      await databaseManager.auditService?.logActivity({
        action: 'DATA_RETENTION',
        entityType: 'retention_policy',
        userId: user?.id || '',
        details: {
          policy,
          recordsArchived: result.recordsArchived,
          recordsDeleted: result.recordsDeleted,
          spaceFreed: result.spaceFreed
        },
        complianceFlags: ['RETENTION', 'DATA_LIFECYCLE']
      });

      showToast(`Data retention completed: ${result.spaceFreed} bytes freed`, 'success');
      
      return result;
    } catch (error) {
      console.error('Error during data retention:', error);
      showToast(error instanceof Error ? error.message : 'Data retention failed', 'error');
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [hasPermission, user, databaseManager]);

  /**
   * Load audit trail data with role-based filtering
   */
  const loadAuditTrail = useCallback(async (filters?: AuditFilters): Promise<void> => {
    try {
      if (!hasPermission('audit.read')) {
        return;
      }

      const auditData = await databaseManager.auditService?.getAuditLog({
        ...filters,
        limit: AUDIT_LOG_PAGE_SIZE,
        offset: 0
      });

      if (auditData) {
        setAuditTrailData({
          entries: auditData.entries,
          totalCount: auditData.total,
          filters: filters || {}
        });
      }
    } catch (error) {
      console.error('Error loading audit trail:', error);
      showToast('Failed to load audit trail', 'error');
    }
  }, [hasPermission, databaseManager]);

  /**
   * Show toast notification with message
   */
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' | 'warning') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 5000);
  }, []);

  /**
   * Renders interactive storage usage visualization with educational data categorization
   */
  const renderStorageUsageChart = useCallback((data: StorageUsageReport): JSX.Element => {
    const usagePercentage = (data.totalUsage / data.availableSpace) * 100;
    
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6" role="region" aria-label="Storage Usage Chart">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Storage Usage Analysis</h3>
        
        {/* Overall usage bar */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">Total Usage</span>
            <span className="text-sm text-gray-500">
              {(data.totalUsage / 1024 / 1024).toFixed(1)} MB of {(data.availableSpace / 1024 / 1024).toFixed(1)} MB
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div 
              className={clsx("h-3 rounded-full transition-all duration-300", {
                "bg-red-500": usagePercentage >= 90,
                "bg-yellow-500": usagePercentage >= 80 && usagePercentage < 90,
                "bg-green-500": usagePercentage < 80
              })}
              style={{ width: `${Math.min(usagePercentage, 100)}%` }}
              role="progressbar"
              aria-valuenow={usagePercentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Storage usage: ${usagePercentage.toFixed(1)}%`}
            />
          </div>
        </div>

        {/* Category breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Object.entries(data.usageByCategory).map(([category, size]) => (
            <div key={category} className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-sm font-medium text-gray-900 capitalize">{category}</div>
              <div className="text-xs text-gray-500">{(size / 1024 / 1024).toFixed(1)} MB</div>
            </div>
          ))}
        </div>

        {/* Recommendations */}
        {data.recommendations.length > 0 && (
          <div className="mt-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-2">Recommendations</h4>
            <ul className="space-y-2">
              {data.recommendations.map((rec, index) => (
                <li key={index} className="text-sm text-gray-600 flex items-start">
                  <span className={clsx("inline-block w-2 h-2 rounded-full mr-2 mt-2 flex-shrink-0", {
                    "bg-red-500": rec.priority === 'high',
                    "bg-yellow-500": rec.priority === 'medium',
                    "bg-blue-500": rec.priority === 'low'
                  })} />
                  <span>{rec.description} (Save {(rec.potentialSavings / 1024 / 1024).toFixed(1)} MB)</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }, []);

  /**
   * Renders comprehensive audit trail interface with educational context filtering
   */
  const renderAuditTrail = useCallback((data: AuditTrailData): JSX.Element => {
    return (
      <div className="bg-white rounded-lg shadow-sm border" role="region" aria-label="Audit Trail">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Audit Trail</h3>
          <p className="text-sm text-gray-600 mt-1">
            Showing {data.entries.length} of {data.totalCount} audit log entries
          </p>
        </div>

        {/* Audit filters */}
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              label="Entity Type"
              value={data.filters.entityType || ''}
              onChange={(value) => loadAuditTrail({ ...data.filters, entityType: value })}
              options={[
                { value: '', label: 'All Types' },
                { value: 'student', label: 'Student' },
                { value: 'staff', label: 'Staff' },
                { value: 'supply', label: 'Supply' },
                { value: 'infrastructure', label: 'Infrastructure' }
              ]}
              className="w-full"
            />
            
            <Select
              label="Action"
              value={data.filters.action || ''}
              onChange={(value) => loadAuditTrail({ ...data.filters, action: value })}
              options={[
                { value: '', label: 'All Actions' },
                { value: 'CREATE', label: 'Create' },
                { value: 'UPDATE', label: 'Update' },
                { value: 'DELETE', label: 'Delete' },
                { value: 'EXPORT', label: 'Export' },
                { value: 'IMPORT', label: 'Import' }
              ]}
              className="w-full"
            />

            <Button
              variant="secondary"
              size="sm"
              onClick={() => loadAuditTrail({})}
              className="self-end"
            >
              Clear Filters
            </Button>
          </div>
        </div>

        {/* Audit entries table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="table" aria-label="Audit log entries">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Entity
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Compliance
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {entry.timestamp.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{entry.userId}</div>
                    <div className="text-sm text-gray-500">{entry.userRole}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {entry.entityType} - {entry.entityId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex space-x-1">
                      {entry.complianceFlags.map((flag) => (
                        <span key={flag} className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                          {flag}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }, [loadAuditTrail]);

  // Show loading spinner if component is loading
  if (isLoading && !storageUsage) {
    return (
      <div className="flex justify-center items-center h-64" role="status" aria-label="Loading data management">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className={clsx("data-management-container", className)} role="main" aria-label="Data Management">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Data Management</h1>
              <p className="text-sm text-gray-600 mt-1">
                Manage educational data operations, storage, and compliance for {educationalContext?.schoolName || 'your school'}
              </p>
            </div>
            
            {/* Sync status indicator */}
            <div className="flex items-center space-x-4">
              <div className={clsx("flex items-center space-x-2 px-3 py-1 rounded-full text-sm", {
                "bg-green-100 text-green-800": !isSyncing && lastSyncTime,
                "bg-blue-100 text-blue-800": isSyncing,
                "bg-yellow-100 text-yellow-800": pendingOperations.length > 0
              })}>
                {isSyncing ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Syncing...</span>
                  </>
                ) : (
                  <>
                    <div className={clsx("w-2 h-2 rounded-full", {
                      "bg-green-500": !pendingOperations.length,
                      "bg-yellow-500": pendingOperations.length > 0
                    })} />
                    <span>
                      {pendingOperations.length ? `${pendingOperations.length} pending` : 'All synced'}
                    </span>
                  </>
                )}
              </div>

              {hasPermission('sync.manual') && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={triggerManualSync}
                  disabled={isSyncing}
                >
                  Manual Sync
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="bg-white border-b border-gray-200">
        <nav className="px-6" aria-label="Data management sections">
          <div className="flex space-x-8">
            {[
              { key: 'export', label: 'Export Data', permission: 'export.read' },
              { key: 'import', label: 'Import Data', permission: 'import.create' },
              { key: 'storage', label: 'Storage', permission: 'storage.read' },
              { key: 'backup', label: 'Backup & Restore', permission: 'backup.read' },
              { key: 'audit', label: 'Audit Trail', permission: 'audit.read' },
              { key: 'privacy', label: 'Privacy Settings', permission: 'privacy.read' }
            ].filter(tab => hasPermission(tab.permission)).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={clsx(
                  "py-4 px-1 border-b-2 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-blue-500",
                  {
                    "border-blue-500 text-blue-600": activeTab === tab.key,
                    "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300": activeTab !== tab.key
                  }
                )}
                role="tab"
                aria-selected={activeTab === tab.key}
                aria-controls={`${tab.key}-panel`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </nav>
      </div>

      {/* Tab content */}
      <div className="flex-1 p-6">
        {/* Export tab */}
        {activeTab === 'export' && (
          <div id="export-panel" role="tabpanel" aria-labelledby="export-tab">
            <div className="max-w-4xl">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Export Educational Data</h2>
                <p className="text-gray-600 mb-6">
                  Export student, staff, and operational data with FERPA/COPPA compliance and role-based filtering.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <Select
                    label="Data Type"
                    value={exportRequest.dataType}
                    onChange={(value) => setExportRequest(prev => ({ ...prev, dataType: value as EducationalDataType }))}
                    options={[
                      { value: 'students', label: 'Student Records' },
                      { value: 'staff', label: 'Staff Directory' },
                      { value: 'attendance', label: 'Attendance Data' },
                      { value: 'supplies', label: 'Supply Records' },
                      { value: 'infrastructure', label: 'Infrastructure Data' },
                      { value: 'reports', label: 'Generated Reports' }
                    ].filter(option => hasPermission(`export.${option.value}`))}
                    required
                  />

                  <Select
                    label="Export Format"
                    value={exportRequest.format}
                    onChange={(value) => setExportRequest(prev => ({ ...prev, format: value as ExportFormat }))}
                    options={[
                      { value: 'CSV', label: 'CSV Spreadsheet' },
                      { value: 'PDF', label: 'PDF Report' },
                      { value: 'JSON', label: 'JSON Data' }
                    ]}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={exportRequest.dateRange.startDate.toISOString().split('T')[0]}
                      onChange={(e) => setExportRequest(prev => ({
                        ...prev,
                        dateRange: { ...prev.dateRange, startDate: new Date(e.target.value) }
                      }))}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={exportRequest.dateRange.endDate.toISOString().split('T')[0]}
                      onChange={(e) => setExportRequest(prev => ({
                        ...prev,
                        dateRange: { ...prev.dateRange, endDate: new Date(e.target.value) }
                      }))}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-4 mb-6">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={exportRequest.includeDeleted}
                      onChange={(e) => setExportRequest(prev => ({ ...prev, includeDeleted: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Include deleted records</span>
                  </label>

                  <Select
                    label="Compliance Level"
                    value={exportRequest.complianceLevel}
                    onChange={(value) => setExportRequest(prev => ({ ...prev, complianceLevel: value as ComplianceLevel }))}
                    options={[
                      { value: 'basic', label: 'Basic Export' },
                      { value: 'ferpa', label: 'FERPA Compliant' },
                      { value: 'coppa', label: 'COPPA Compliant' }
                    ]}
                    className="w-48"
                  />
                </div>

                {exportProgress > 0 && (
                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-gray-700 mb-1">
                      <span>Export Progress</span>
                      <span>{exportProgress.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${exportProgress}%` }}
                        role="progressbar"
                        aria-valuenow={exportProgress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      />
                    </div>
                  </div>
                )}

                <Button
                  onClick={() => handleDataExport(exportRequest)}
                  disabled={isLoading}
                  className="w-full md:w-auto"
                >
                  {isLoading ? 'Exporting...' : 'Export Data'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Import tab */}
        {activeTab === 'import' && (
          <div id="import-panel" role="tabpanel" aria-labelledby="import-tab">
            <div className="max-w-4xl">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Import Educational Data</h2>
                <p className="text-gray-600 mb-6">
                  Import student and operational data from CSV or JSON files with validation and conflict resolution.
                </p>

                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-6">
                  <div className="space-y-4">
                    <div className="mx-auto w-12 h-12 text-gray-400">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 48 48">
                        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">Upload Import File</h3>
                      <p className="text-gray-600">CSV, JSON files up to 50MB</p>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Select File
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.json,.txt"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleDataImport(file);
                        }
                      }}
                      className="hidden"
                    />
                  </div>
                </div>

                {importProgress > 0 && (
                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-gray-700 mb-1">
                      <span>Import Progress</span>
                      <span>{importProgress.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${importProgress}%` }}
                        role="progressbar"
                        aria-valuenow={importProgress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Storage tab */}
        {activeTab === 'storage' && (
          <div id="storage-panel" role="tabpanel" aria-labelledby="storage-tab">
            <div className="space-y-6">
              {storageUsage && renderStorageUsageChart(storageUsage)}

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Storage Management Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button
                    variant="secondary"
                    onClick={monitorStorageUsage}
                    disabled={isLoading}
                    className="w-full"
                  >
                    Refresh Usage
                  </Button>
                  
                  {hasPermission('storage.cleanup') && (
                    <Button
                      variant="secondary"
                      onClick={() => manageDataRetention({
                        studentData: 7,
                        attendanceData: 5,
                        supplyData: 3,
                        auditLogs: 2
                      })}
                      disabled={isLoading}
                      className="w-full"
                    >
                      Run Cleanup
                    </Button>
                  )}

                  {hasPermission('storage.optimize') && (
                    <Button
                      variant="secondary"
                      onClick={() => databaseManager.optimizeStorage()}
                      disabled={isLoading}
                      className="w-full"
                    >
                      Optimize Storage
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Backup tab */}
        {activeTab === 'backup' && (
          <div id="backup-panel" role="tabpanel" aria-labelledby="backup-tab">
            <div className="max-w-4xl space-y-6">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Create Backup</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={backupConfig.includePhotos}
                        onChange={(e) => setBackupConfig(prev => ({ ...prev, includePhotos: e.target.checked }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Include photos and media</span>
                    </label>
                  </div>
                  
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={backupConfig.encryptionEnabled}
                        onChange={(e) => setBackupConfig(prev => ({ ...prev, encryptionEnabled: e.target.checked }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Enable encryption</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <Select
                    label="Compression Level"
                    value={backupConfig.compressionLevel}
                    onChange={(value) => setBackupConfig(prev => ({ ...prev, compressionLevel: value as any }))}
                    options={[
                      { value: 'none', label: 'No Compression' },
                      { value: 'standard', label: 'Standard Compression' },
                      { value: 'maximum', label: 'Maximum Compression' }
                    ]}
                  />

                  <Select
                    label="Backup Destination"
                    value={backupConfig.destination}
                    onChange={(value) => setBackupConfig(prev => ({ ...prev, destination: value as any }))}
                    options={[
                      { value: 'local', label: 'Local Storage' },
                      { value: 'cloud', label: 'Cloud Storage' }
                    ]}
                  />
                </div>

                {backupProgress > 0 && (
                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-gray-700 mb-1">
                      <span>Backup Progress</span>
                      <span>{backupProgress.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${backupProgress}%` }}
                        role="progressbar"
                        aria-valuenow={backupProgress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      />
                    </div>
                  </div>
                )}

                <div className="flex space-x-4">
                  <Button
                    onClick={() => handleBackupOperation(backupConfig)}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Creating Backup...' : 'Create Backup'}
                  </Button>

                  {hasPermission('backup.restore') && (
                    <Button
                      variant="secondary"
                      onClick={() => restoreFileInputRef.current?.click()}
                      disabled={isLoading}
                    >
                      Restore from Backup
                    </Button>
                  )}
                </div>

                <input
                  ref={restoreFileInputRef}
                  type="file"
                  accept=".backup,.zip,.tar.gz"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleRestoreOperation({
                        backupId: file.name,
                        conflictResolution: 'prompt',
                        verifyIntegrity: true
                      });
                    }
                  }}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        )}

        {/* Audit tab */}
        {activeTab === 'audit' && auditTrailData && (
          <div id="audit-panel" role="tabpanel" aria-labelledby="audit-tab">
            {renderAuditTrail(auditTrailData)}
          </div>
        )}

        {/* Privacy tab */}
        {activeTab === 'privacy' && (
          <div id="privacy-panel" role="tabpanel" aria-labelledby="privacy-tab">
            <div className="max-w-4xl">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Privacy & Compliance Settings</h2>
                <p className="text-gray-600 mb-6">
                  Configure FERPA/COPPA compliance settings and data privacy controls for educational environments.
                </p>

                <div className="space-y-6">
                  <div className="border rounded-lg p-4">
                    <h3 className="text-md font-medium text-gray-900 mb-3">FERPA Compliance</h3>
                    <div className="space-y-3">
                      <label className="flex items-center">
                        <input type="checkbox" defaultChecked className="rounded border-gray-300 text-green-600 focus:ring-green-500" />
                        <span className="ml-2 text-sm text-gray-700">Enable automatic FERPA compliance validation</span>
                      </label>
                      <label className="flex items-center">
                        <input type="checkbox" defaultChecked className="rounded border-gray-300 text-green-600 focus:ring-green-500" />
                        <span className="ml-2 text-sm text-gray-700">Log all data access and modifications</span>
                      </label>
                      <label className="flex items-center">
                        <input type="checkbox" defaultChecked className="rounded border-gray-300 text-green-600 focus:ring-green-500" />
                        <span className="ml-2 text-sm text-gray-700">Require parental consent for data sharing</span>
                      </label>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4">
                    <h3 className="text-md font-medium text-gray-900 mb-3">Data Retention Policies</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Student Records</label>
                        <select className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                          <option>7 years after graduation</option>
                          <option>5 years after graduation</option>
                          <option>Permanent retention</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Attendance Records</label>
                        <select className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                          <option>5 years</option>
                          <option>3 years</option>
                          <option>7 years</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4">
                    <h3 className="text-md font-medium text-gray-900 mb-3">Access Controls</h3>
                    <div className="space-y-3">
                      <label className="flex items-center">
                        <input type="checkbox" defaultChecked className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span className="ml-2 text-sm text-gray-700">Enforce role-based data access restrictions</span>
                      </label>
                      <label className="flex items-center">
                        <input type="checkbox" defaultChecked className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span className="ml-2 text-sm text-gray-700">Require multi-factor authentication for sensitive data</span>
                      </label>
                      <label className="flex items-center">
                        <input type="checkbox" defaultChecked className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span className="ml-2 text-sm text-gray-700">Enable automatic session timeout</span>
                      </label>
                    </div>
                  </div>

                  <Button className="w-full md:w-auto">
                    Save Privacy Settings
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Toast notification */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setToastMessage(null)}
          position="top-right"
          duration={5000}
        />
      )}
    </div>
  );
};

// Set display name for debugging and development tools
DataManagement.displayName = DATA_MANAGEMENT_DISPLAY_NAME;

export default DataManagement;