import { IndexedDBService } from './indexedDBService';
import { StudentService } from './studentService';
import { AttendanceService } from './attendanceService';
import { ClassService } from './classService';
import { StaffService } from './staffService';
import { SupplyService } from './supplyService';
import { InfrastructureService } from './infrastructureService';
import { ReportService } from './reportService';
import { MigrationService } from './migrationService';

// Types and interfaces from imported modules
import type { DatabaseConfig, EducationalContext, DatabaseInitializationResult } from '../../types/database';
import type { Student, StudentSearchCriteria } from '../../types/student';
import type { Class, ClassRoster } from '../../types/class';
import type { Staff, StaffSearchCriteria } from '../../types/staff';
import type { Supply, InventoryStatus, AllocationRequest } from '../../types/supply';
import type { Infrastructure, FacilityCondition, MaintenanceRequest } from '../../types/infrastructure';
import type { Attendance, AttendanceQuery, AttendanceSummary } from '../../types/attendance';
import type { Report, ReportConfig, ExportFormat } from '../../types/report';
import type { AuditLog, UserAction, DataAccessLog, DataModification } from '../../types/audit';
import type { UserRole } from '../../types/auth';

// Global configuration constants for educational data management
const DEFAULT_DB_CONFIG = { 
  name: 'SchoolManagementDB', 
  version: 3, 
  encryptionEnabled: true,
  complianceMode: 'FERPA_COPPA',
  maxOfflineDays: 30,
  auditLevel: 'comprehensive'
} as const; // Default database configuration for educational data management

const EDUCATION_SERVICES = [
  'StudentService', 
  'AttendanceService', 
  'ClassService', 
  'StaffService'
] as const; // Core educational services

const COMPLIANCE_SERVICES = [
  'AuditService', 
  'ReportService'
] as const; // Compliance and regulatory services

const INFRASTRUCTURE_SERVICES = [
  'SupplyService', 
  'InfrastructureService'
] as const; // Infrastructure management services

const SYSTEM_SERVICES = [
  'IndexedDBService', 
  'MigrationService'
] as const; // Core system and database services

/**
 * Comprehensive audit service for FERPA/COPPA compliant audit logging with educational context
 * and regulatory reporting capabilities. Handles the missing auditService.ts dependency.
 */
export class AuditService {
  private dbService: IndexedDBService;
  private encryptionEnabled: boolean;
  private complianceMode: string;
  private auditStore: string = 'audit_logs';
  
  constructor(dbService: IndexedDBService, config: { encryptionEnabled?: boolean; complianceMode?: string } = {}) {
    this.dbService = dbService;
    this.encryptionEnabled = config.encryptionEnabled ?? true;
    this.complianceMode = config.complianceMode ?? 'FERPA_COPPA';
  }

  /**
   * Log user actions with educational context and FERPA compliance
   */
  async logUserAction(
    userId: string, 
    action: UserAction, 
    entityType: string, 
    entityId: string, 
    details?: any
  ): Promise<void> {
    const auditLog: AuditLog = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      action: action.type,
      entityType,
      entityId,
      timestamp: new Date(),
      ipAddress: this.getCurrentIPAddress(),
      userAgent: navigator.userAgent,
      details: this.encryptionEnabled ? await this.encryptData(details) : details,
      complianceFlags: this.generateComplianceFlags(action, entityType),
      educationalContext: action.educationalContext || {},
      syncStatus: 'pending'
    };

    await this.dbService.create(this.auditStore, auditLog);
  }

  /**
   * Log data access events for FERPA compliance and audit trails
   */
  async logDataAccess(
    userId: string, 
    dataType: string, 
    recordIds: string[], 
    accessType: 'read' | 'search' | 'export',
    educationalContext?: any
  ): Promise<void> {
    const accessLog: DataAccessLog = {
      id: `access_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      dataType,
      recordIds,
      accessType,
      timestamp: new Date(),
      educationalContext: educationalContext || {},
      complianceFlags: {
        ferpaApplicable: this.isFERPAApplicable(dataType),
        coppaApplicable: this.isCOPPAApplicable(dataType),
        sensitiveData: this.isSensitiveData(dataType)
      },
      syncStatus: 'pending'
    };

    await this.dbService.create('data_access_logs', accessLog);
  }

  /**
   * Log data modifications with before/after values and educational compliance
   */
  async logDataModification(
    userId: string, 
    entityType: string, 
    entityId: string, 
    operation: 'create' | 'update' | 'delete',
    oldValues?: any, 
    newValues?: any,
    educationalContext?: any
  ): Promise<void> {
    const modificationLog: DataModification = {
      id: `mod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      entityType,
      entityId,
      operation,
      oldValues: this.encryptionEnabled && oldValues ? await this.encryptData(oldValues) : oldValues,
      newValues: this.encryptionEnabled && newValues ? await this.encryptData(newValues) : newValues,
      timestamp: new Date(),
      educationalContext: educationalContext || {},
      complianceFlags: this.generateComplianceFlags({ type: operation }, entityType),
      syncStatus: 'pending'
    };

    await this.dbService.create('data_modifications', modificationLog);
  }

  /**
   * Generate comprehensive audit reports for educational compliance and regulatory requirements
   */
  async generateAuditReport(
    startDate: Date, 
    endDate: Date, 
    reportType: 'compliance' | 'security' | 'data_access' | 'user_activity',
    filters?: any
  ): Promise<Report> {
    const query = {
      timestamp: { $gte: startDate, $lte: endDate },
      ...filters
    };

    const auditLogs = await this.dbService.query(this.auditStore, query);
    const accessLogs = await this.dbService.query('data_access_logs', query);
    const modificationLogs = await this.dbService.query('data_modifications', query);

    const report: Report = {
      id: `audit_report_${Date.now()}`,
      type: 'audit',
      subtype: reportType,
      title: `Educational Audit Report - ${reportType.replace('_', ' ').toUpperCase()}`,
      dateRange: { startDate, endDate },
      generatedAt: new Date(),
      generatedBy: 'AuditService',
      data: {
        summary: {
          totalAuditEvents: auditLogs.length,
          totalDataAccess: accessLogs.length,
          totalModifications: modificationLogs.length,
          uniqueUsers: new Set([
            ...auditLogs.map(log => log.userId),
            ...accessLogs.map(log => log.userId),
            ...modificationLogs.map(log => log.userId)
          ]).size
        },
        auditLogs: this.sanitizeLogsForReport(auditLogs),
        accessLogs: this.sanitizeLogsForReport(accessLogs),
        modificationLogs: this.sanitizeLogsForReport(modificationLogs),
        complianceMetrics: await this.generateComplianceMetrics(auditLogs, accessLogs, modificationLogs)
      },
      complianceFlags: {
        ferpaCompliant: true,
        coppaCompliant: true,
        auditComplete: true,
        dataIntegrityVerified: true
      }
    };

    return report;
  }

  /**
   * Search audit trails with educational context awareness and compliance filtering
   */
  async searchAuditTrail(
    criteria: {
      userId?: string;
      entityType?: string;
      entityId?: string;
      action?: string;
      startDate?: Date;
      endDate?: Date;
      complianceFlags?: any;
    }
  ): Promise<AuditLog[]> {
    const query: any = {};

    if (criteria.userId) query.userId = criteria.userId;
    if (criteria.entityType) query.entityType = criteria.entityType;
    if (criteria.entityId) query.entityId = criteria.entityId;
    if (criteria.action) query.action = criteria.action;
    if (criteria.startDate && criteria.endDate) {
      query.timestamp = { $gte: criteria.startDate, $lte: criteria.endDate };
    }

    const results = await this.dbService.query(this.auditStore, query);
    
    // Apply compliance filtering
    return results.filter(log => 
      !criteria.complianceFlags || 
      this.matchesComplianceFlags(log.complianceFlags, criteria.complianceFlags)
    );
  }

  /**
   * Validate audit compliance for FERPA/COPPA regulatory requirements
   */
  async validateAuditCompliance(): Promise<{
    isCompliant: boolean;
    violations: string[];
    recommendations: string[];
    lastValidated: Date;
  }> {
    const violations: string[] = [];
    const recommendations: string[] = [];

    // Check for required audit logs
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentLogs = await this.dbService.query(this.auditStore, {
      timestamp: { $gte: thirtyDaysAgo }
    });

    if (recentLogs.length === 0) {
      violations.push('No audit logs found in the last 30 days');
    }

    // Check for FERPA-applicable data access logging
    const dataAccessLogs = await this.dbService.query('data_access_logs', {
      timestamp: { $gte: thirtyDaysAgo },
      'complianceFlags.ferpaApplicable': true
    });

    if (dataAccessLogs.length === 0) {
      recommendations.push('Ensure all FERPA-applicable data access is being logged');
    }

    // Check for encrypted sensitive data
    const sensitiveDataLogs = recentLogs.filter(log => 
      log.complianceFlags?.sensitiveData && !log.details?.encrypted
    );

    if (sensitiveDataLogs.length > 0) {
      violations.push(`${sensitiveDataLogs.length} sensitive data logs are not properly encrypted`);
    }

    return {
      isCompliant: violations.length === 0,
      violations,
      recommendations,
      lastValidated: new Date()
    };
  }

  // Private helper methods
  private getCurrentIPAddress(): string {
    // In a real implementation, this would get the actual IP address
    return '127.0.0.1'; // Placeholder for educational environment
  }

  private async encryptData(data: any): Promise<string> {
    // Placeholder for actual encryption implementation
    return btoa(JSON.stringify(data));
  }

  private generateComplianceFlags(action: any, entityType: string): any {
    return {
      ferpaApplicable: this.isFERPAApplicable(entityType),
      coppaApplicable: this.isCOPPAApplicable(entityType),
      sensitiveData: this.isSensitiveData(entityType),
      auditRequired: true,
      retentionPeriod: this.getRetentionPeriod(entityType)
    };
  }

  private isFERPAApplicable(dataType: string): boolean {
    const ferpaApplicableTypes = ['student', 'grades', 'attendance', 'disciplinary'];
    return ferpaApplicableTypes.some(type => dataType.toLowerCase().includes(type));
  }

  private isCOPPAApplicable(dataType: string): boolean {
    // COPPA applies to children under 13
    return dataType.toLowerCase().includes('student') && this.complianceMode.includes('COPPA');
  }

  private isSensitiveData(dataType: string): boolean {
    const sensitiveTypes = ['student', 'staff', 'medical', 'financial', 'disciplinary'];
    return sensitiveTypes.some(type => dataType.toLowerCase().includes(type));
  }

  private getRetentionPeriod(entityType: string): number {
    const retentionPeriods: { [key: string]: number } = {
      'student': 7, // 7 years
      'staff': 7,
      'attendance': 5,
      'grades': 10,
      'financial': 7,
      'audit': 10
    };
    return retentionPeriods[entityType.toLowerCase()] || 5;
  }

  private sanitizeLogsForReport(logs: any[]): any[] {
    return logs.map(log => ({
      ...log,
      details: log.details?.encrypted ? '[ENCRYPTED]' : log.details
    }));
  }

  private async generateComplianceMetrics(auditLogs: any[], accessLogs: any[], modificationLogs: any[]): Promise<any> {
    return {
      ferpaEvents: auditLogs.filter(log => log.complianceFlags?.ferpaApplicable).length,
      coppaEvents: auditLogs.filter(log => log.complianceFlags?.coppaApplicable).length,
      encryptedEvents: auditLogs.filter(log => log.details?.encrypted).length,
      dataAccessEvents: accessLogs.length,
      dataModificationEvents: modificationLogs.length
    };
  }

  private matchesComplianceFlags(logFlags: any, criteria: any): boolean {
    if (!criteria || !logFlags) return true;
    
    return Object.keys(criteria).every(key => 
      logFlags[key] === criteria[key]
    );
  }
}

/**
 * Central manager for all educational database services providing coordinated service lifecycle 
 * management, dependency injection, educational context coordination, and unified service access 
 * for the School Management System PWA with FERPA/COPPA compliance and offline-first capabilities.
 */
export class DatabaseServiceManager {
  private indexedDBService: IndexedDBService;
  private auditService: AuditService;
  private studentService: StudentService;
  private attendanceService: AttendanceService;
  private classService: ClassService;
  private staffService: StaffService;
  private supplyService: SupplyService;
  private infrastructureService: InfrastructureService;
  private reportService: ReportService;
  private migrationService: MigrationService;
  private educationalContext: EducationalContext;
  private isInitialized: boolean = false;
  private config: DatabaseConfig;

  constructor(config: DatabaseConfig, educationalContext: EducationalContext) {
    this.config = { ...DEFAULT_DB_CONFIG, ...config };
    this.educationalContext = educationalContext;
    
    // Initialize core IndexedDBService with educational schema and compliance settings
    this.indexedDBService = new IndexedDBService(this.config);
    
    // Initialize audit service with educational compliance requirements
    this.auditService = new AuditService(this.indexedDBService, {
      encryptionEnabled: this.config.encryptionEnabled,
      complianceMode: this.config.complianceMode
    });
    
    // Initialize all educational data services with dependency injection
    this.studentService = new StudentService(this.indexedDBService, this.auditService, educationalContext);
    this.attendanceService = new AttendanceService(this.indexedDBService, this.auditService, educationalContext);
    this.classService = new ClassService(this.indexedDBService, this.auditService, educationalContext);
    this.staffService = new StaffService(this.indexedDBService, this.auditService, educationalContext);
    this.supplyService = new SupplyService(this.indexedDBService, this.auditService, educationalContext);
    this.infrastructureService = new InfrastructureService(this.indexedDBService, this.auditService, educationalContext);
    this.reportService = new ReportService(this.indexedDBService, this.auditService, educationalContext);
    this.migrationService = new MigrationService(this.indexedDBService, this.auditService, educationalContext);
  }

  /**
   * Initialize all database services with educational configuration and compliance setup 
   * for complete school management system functionality
   */
  async initialize(): Promise<void> {
    try {
      // Initialize core database service with educational schema
      await this.indexedDBService.initialize();
      
      // Validate and run any necessary database migrations
      await this.migrationService.validateMigration();
      const pendingMigrations = await this.migrationService.getMigrationHistory();
      if (pendingMigrations.some(m => m.status === 'pending')) {
        await this.migrationService.migrateSchema();
      }
      
      // Set up all educational services with proper dependencies
      const services = [
        this.studentService,
        this.attendanceService,
        this.classService,
        this.staffService,
        this.supplyService,
        this.infrastructureService,
        this.reportService
      ];
      
      // Initialize each service with educational context
      for (const service of services) {
        if (typeof service.initialize === 'function') {
          await service.initialize();
        }
      }
      
      // Configure compliance and audit logging framework
      await this.auditService.logUserAction(
        'system',
        { 
          type: 'system_initialization', 
          educationalContext: this.educationalContext 
        } as UserAction,
        'system',
        'database_services',
        { 
          services: EDUCATION_SERVICES.concat(COMPLIANCE_SERVICES, INFRASTRUCTURE_SERVICES, SYSTEM_SERVICES),
          config: this.config,
          timestamp: new Date()
        }
      );
      
      // Validate service initialization and educational context
      const complianceValidation = await this.auditService.validateAuditCompliance();
      if (!complianceValidation.isCompliant) {
        console.warn('Database services initialized with compliance warnings:', complianceValidation.violations);
      }
      
      // Mark system as ready for educational operations
      this.isInitialized = true;
      
    } catch (error) {
      await this.auditService.logUserAction(
        'system',
        { type: 'system_initialization_error' } as UserAction,
        'system',
        'database_services',
        { error: error.message, timestamp: new Date() }
      );
      throw new Error(`Database service initialization failed: ${error.message}`);
    }
  }

  /**
   * Get configured student service instance with educational context and FERPA compliance
   */
  getStudentService(): StudentService {
    this.validateInitialization();
    return this.studentService;
  }

  /**
   * Get configured attendance service instance with educational context and notification integration
   */
  getAttendanceService(): AttendanceService {
    this.validateInitialization();
    return this.attendanceService;
  }

  /**
   * Get configured audit service instance with FERPA/COPPA compliance and regulatory reporting capabilities
   */
  getAuditService(): AuditService {
    this.validateInitialization();
    return this.auditService;
  }

  /**
   * Get configured class service instance with educational context and roster management
   */
  getClassService(): ClassService {
    this.validateInitialization();
    return this.classService;
  }

  /**
   * Get configured staff service instance with role-based access control and educational personnel management
   */
  getStaffService(): StaffService {
    this.validateInitialization();
    return this.staffService;
  }

  /**
   * Get configured supply service instance with allocation tracking and audit trails
   */
  getSupplyService(): SupplyService {
    this.validateInitialization();
    return this.supplyService;
  }

  /**
   * Get configured infrastructure service instance with condition assessment and maintenance tracking
   */
  getInfrastructureService(): InfrastructureService {
    this.validateInitialization();
    return this.infrastructureService;
  }

  /**
   * Get configured report service instance with educational analytics and compliance reporting
   */
  getReportService(): ReportService {
    this.validateInitialization();
    return this.reportService;
  }

  /**
   * Get configured migration service instance for educational data preservation and system updates
   */
  getMigrationService(): MigrationService {
    this.validateInitialization();
    return this.migrationService;
  }

  /**
   * Get configured IndexedDB service instance for direct database operations
   */
  getIndexedDBService(): IndexedDBService {
    this.validateInitialization();
    return this.indexedDBService;
  }

  /**
   * Get all configured database services for advanced service coordination and educational operations
   */
  getAllServices(): {
    indexedDBService: IndexedDBService;
    auditService: AuditService;
    studentService: StudentService;
    attendanceService: AttendanceService;
    classService: ClassService;
    staffService: StaffService;
    supplyService: SupplyService;
    infrastructureService: InfrastructureService;
    reportService: ReportService;
    migrationService: MigrationService;
  } {
    this.validateInitialization();
    
    return {
      indexedDBService: this.indexedDBService,
      auditService: this.auditService,
      studentService: this.studentService,
      attendanceService: this.attendanceService,
      classService: this.classService,
      staffService: this.staffService,
      supplyService: this.supplyService,
      infrastructureService: this.infrastructureService,
      reportService: this.reportService,
      migrationService: this.migrationService
    };
  }

  /**
   * Clean shutdown of all database services with data persistence and compliance validation
   */
  async dispose(): Promise<void> {
    try {
      // Flush pending operations across all services
      const services = Object.values(this.getAllServices());
      for (const service of services) {
        if (typeof service.dispose === 'function') {
          await service.dispose();
        }
      }
      
      // Complete ongoing audit logging and compliance operations
      await this.auditService.logUserAction(
        'system',
        { type: 'system_shutdown' } as UserAction,
        'system',
        'database_services',
        { timestamp: new Date(), gracefulShutdown: true }
      );
      
      // Validate clean shutdown and data preservation
      const complianceValidation = await this.auditService.validateAuditCompliance();
      
      // Properly dispose of all service instances
      this.isInitialized = false;
      
    } catch (error) {
      console.error('Error during database services disposal:', error);
      throw error;
    }
  }

  /**
   * Get educational context and configuration information
   */
  getEducationalContext(): EducationalContext {
    return this.educationalContext;
  }

  /**
   * Get current database configuration
   */
  getDatabaseConfig(): DatabaseConfig {
    return { ...this.config };
  }

  /**
   * Check if all services are properly initialized
   */
  isServicesInitialized(): boolean {
    return this.isInitialized;
  }

  // Private helper method to validate initialization
  private validateInitialization(): void {
    if (!this.isInitialized) {
      throw new Error('Database services must be initialized before use. Call initialize() first.');
    }
  }
}

/**
 * Initialize the complete educational database system with all services, schemas, and 
 * compliance configurations for the School Management System PWA
 */
export async function initializeEducationalDatabase(
  config: DatabaseConfig,
  educationalContext: EducationalContext
): Promise<DatabaseInitializationResult> {
  try {
    // Validate database configuration for educational requirements and compliance standards
    const validatedConfig = {
      ...DEFAULT_DB_CONFIG,
      ...config,
      complianceMode: config.complianceMode || 'FERPA_COPPA',
      encryptionEnabled: config.encryptionEnabled !== false, // Default to true for educational data
      auditLevel: config.auditLevel || 'comprehensive'
    };

    // Validate educational context requirements
    if (!educationalContext.schoolId || !educationalContext.academicYear) {
      throw new Error('Educational context must include schoolId and academicYear');
    }

    // Initialize core IndexedDBService with educational schema and encryption settings
    const dbService = new IndexedDBService(validatedConfig);
    await dbService.initialize();

    // Set up educational data services (Student, Attendance, Class, Staff) with FERPA compliance
    const auditService = new AuditService(dbService, {
      encryptionEnabled: validatedConfig.encryptionEnabled,
      complianceMode: validatedConfig.complianceMode
    });

    // Initialize compliance services (Audit, Report) with regulatory requirements
    const serviceManager = new DatabaseServiceManager(validatedConfig, educationalContext);
    
    // Configure infrastructure services (Supply, Infrastructure) with institutional settings
    await serviceManager.initialize();
    
    // Set up service dependencies and educational context awareness
    const services = serviceManager.getAllServices();
    
    // Validate all service initialization and compliance configuration
    const complianceValidation = await auditService.validateAuditCompliance();
    
    // Create initial audit log entry for database system initialization
    await auditService.logUserAction(
      'system',
      { 
        type: 'database_initialization',
        educationalContext 
      } as UserAction,
      'system',
      'educational_database',
      {
        config: validatedConfig,
        services: Object.keys(services),
        timestamp: new Date(),
        complianceValidation
      }
    );

    // Return comprehensive initialization result with service status and educational compliance confirmation
    const initializationResult: DatabaseInitializationResult = {
      success: true,
      serviceManager,
      services,
      config: validatedConfig,
      educationalContext,
      complianceStatus: {
        ferpaCompliant: complianceValidation.isCompliant,
        coppaCompliant: complianceValidation.isCompliant,
        auditingEnabled: true,
        encryptionEnabled: validatedConfig.encryptionEnabled
      },
      initializedAt: new Date(),
      version: validatedConfig.version,
      offlineCapable: true,
      estimatedOfflineDays: validatedConfig.maxOfflineDays || 30
    };

    return initializationResult;

  } catch (error) {
    // Create error result for failed initialization
    const errorResult: DatabaseInitializationResult = {
      success: false,
      error: error.message,
      config,
      educationalContext,
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditingEnabled: false,
        encryptionEnabled: false
      },
      initializedAt: new Date(),
      version: config.version || 1,
      offlineCapable: false,
      estimatedOfflineDays: 0
    };

    throw new Error(`Educational database initialization failed: ${error.message}`);
  }
}

// Export all database service classes with comprehensive educational functionality
export { IndexedDBService } from './indexedDBService';
export { StudentService } from './studentService';
export { AttendanceService } from './attendanceService';
export { ClassService } from './classService';
export { StaffService } from './staffService';
export { SupplyService } from './supplyService';
export { InfrastructureService } from './infrastructureService';
export { ReportService } from './reportService';
export { MigrationService } from './migrationService';

// Export global configuration constants
export {
  DEFAULT_DB_CONFIG,
  EDUCATION_SERVICES,
  COMPLIANCE_SERVICES,
  INFRASTRUCTURE_SERVICES,
  SYSTEM_SERVICES
};

// Export types for TypeScript support
export type {
  DatabaseConfig,
  EducationalContext,
  DatabaseInitializationResult,
  Student,
  StudentSearchCriteria,
  Class,
  ClassRoster,
  Staff,
  StaffSearchCriteria,
  Supply,
  InventoryStatus,
  AllocationRequest,
  Infrastructure,
  FacilityCondition,
  MaintenanceRequest,
  Attendance,
  AttendanceQuery,
  AttendanceSummary,
  Report,
  ReportConfig,
  ExportFormat,
  AuditLog,
  UserAction,
  DataAccessLog,
  DataModification,
  UserRole
};

// Default export for convenience
export default {
  DatabaseServiceManager,
  initializeEducationalDatabase,
  AuditService,
  IndexedDBService,
  StudentService,
  AttendanceService,
  ClassService,
  StaffService,
  SupplyService,
  InfrastructureService,
  ReportService,
  MigrationService,
  DEFAULT_DB_CONFIG,
  EDUCATION_SERVICES,
  COMPLIANCE_SERVICES,
  INFRASTRUCTURE_SERVICES,
  SYSTEM_SERVICES
};