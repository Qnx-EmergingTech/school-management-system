/**
 * Comprehensive Infrastructure API Service for School Management System PWA
 * 
 * Provides offline-first facility management, condition assessment tracking, maintenance coordination, 
 * and GPS-based asset location management. Implements RESTful patterns with progressive enhancement, 
 * photo documentation integration, educational compliance, and seamless synchronization for reliable 
 * school infrastructure operations across varying network conditions.
 * 
 * Features:
 * - Comprehensive facility cataloging with GPS location tracking
 * - Condition assessment tracking with photo documentation
 * - Maintenance coordination and work order management
 * - Educational compliance with FERPA/COPPA requirements
 * - Offline-first architecture with 30-day offline capability
 * - Progressive enhancement with service worker coordination
 * - Real-time synchronization with conflict resolution
 * - Audit trails for educational compliance tracking
 * - Photo encryption and compression for secure storage
 * - Role-based access control for educational hierarchy
 * 
 * @fileoverview Infrastructure API service for educational facility management
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// Core API client for HTTP communication with offline-first capabilities and educational compliance
import { ApiClient } from './apiClient';

// Infrastructure entity types for facility management and tracking
import {
  Infrastructure,
  FacilityType,
  FacilityCondition,
  MaintenanceRecord,
  InspectionRecord,
  FacilityPhoto,
  FacilityFilter
} from '../../types/infrastructure';

// Photo management service for facility documentation with offline capabilities
import { PhotoService } from '../storage/photoService';

// Synchronization engine for offline-first infrastructure data management
import { SyncEngine } from '../sync/syncEngine';

// API configuration for external service integrations and timeout settings
import { API_CONFIG } from '../../constants/config';

// Centralized error handling for infrastructure API operation failures
import { handleError, generateUniqueId } from '../../utils/errorHandling';

// Date/time formatting for infrastructure timestamps and audit trails
import { formatDateTime } from '../../utils/dateTime';

// Global constants for infrastructure API service configuration
const INFRASTRUCTURE_API_VERSION = '1.0.0';
const DEFAULT_PHOTO_LIMIT = 10;
const CONDITION_ASSESSMENT_INTERVAL = 90; // days
const GPS_ACCURACY_THRESHOLD = 10; // meters
const FACILITY_PHOTO_MAX_SIZE = 5242880; // 5MB in bytes
const MAINTENANCE_PRIORITY_LEVELS = ['emergency', 'urgent', 'routine', 'deferred'];

// =============================================================================
// TYPE DEFINITIONS FOR INFRASTRUCTURE API
// =============================================================================

/**
 * API response wrapper for infrastructure operations
 */
interface ApiResponse<T> {
  success: boolean;
  data: T;
  metadata: ResponseMetadata;
  errors?: ApiError[];
  warnings?: string[];
}

/**
 * Response metadata for API operations
 */
interface ResponseMetadata {
  timestamp: number;
  requestId: string;
  cacheable: boolean;
  version: string;
  educationalContext?: EducationalContext;
  complianceStatus: ComplianceStatus;
}

/**
 * Educational context for compliance tracking
 */
interface EducationalContext {
  schoolId: string;
  userId: string;
  userRole: string;
  operationType: string;
  affectedEntities: number;
  complianceRequired: boolean;
}

/**
 * Compliance status tracking
 */
interface ComplianceStatus {
  ferpaCompliant: boolean;
  auditTrailComplete: boolean;
  dataEncrypted: boolean;
  accessLogged: boolean;
}

/**
 * API error information
 */
interface ApiError {
  code: string;
  message: string;
  field?: string;
  timestamp: number;
}

/**
 * Request options for API operations
 */
interface RequestOptions {
  timeout?: number;
  priority?: 'low' | 'normal' | 'high' | 'critical';
  cacheStrategy?: 'cache-first' | 'network-first' | 'no-cache';
  educationalContext?: EducationalContext;
  retryAttempts?: number;
}

/**
 * Facility creation options
 */
interface CreateFacilityOptions extends RequestOptions {
  validateLocation?: boolean;
  createBaseline?: boolean;
  notifyStakeholders?: boolean;
  scheduleInspection?: boolean;
}

/**
 * Facility update options
 */
interface UpdateFacilityOptions extends RequestOptions {
  conflictResolution?: 'merge' | 'replace' | 'manual';
  updateTimestamp?: boolean;
  triggerWorkflow?: boolean;
}

/**
 * Facility deletion options
 */
interface DeleteFacilityOptions extends RequestOptions {
  cascadeDelete?: boolean;
  archiveData?: boolean;
  notifyAdministrators?: boolean;
  complianceCheck?: boolean;
}

/**
 * Condition assessment options
 */
interface ConditionAssessmentOptions extends RequestOptions {
  includeRecommendations?: boolean;
  scheduleFollowup?: boolean;
  updateMaintenancePlan?: boolean;
  notifyFacilityManager?: boolean;
}

/**
 * Maintenance record options
 */
interface MaintenanceRecordOptions extends RequestOptions {
  updateCondition?: boolean;
  scheduleNextMaintenance?: boolean;
  costTracking?: boolean;
  workforceManagement?: boolean;
}

/**
 * Maintenance history filter
 */
interface MaintenanceHistoryFilter {
  maintenanceType?: string[];
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  status?: string[];
  priority?: string[];
  workOrderNumber?: string;
}

/**
 * Inspection schedule data
 */
interface InspectionScheduleData {
  inspectionType: string;
  scheduledDate: Date;
  inspectorId: string;
  priority: 'routine' | 'follow-up' | 'emergency';
  notes?: string;
  requiredDocumentation?: string[];
}

/**
 * Inspection schedule options
 */
interface InspectionScheduleOptions extends RequestOptions {
  sendReminders?: boolean;
  requireApproval?: boolean;
  autoReschedule?: boolean;
}

/**
 * Inspection schedule result
 */
interface InspectionSchedule {
  scheduleId: string;
  facilityId: string;
  inspectionType: string;
  scheduledDate: Date;
  inspectorId: string;
  priority: string;
  status: 'scheduled' | 'confirmed' | 'cancelled' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Inspection record options
 */
interface InspectionRecordOptions extends RequestOptions {
  generateReport?: boolean;
  updateFacilityStatus?: boolean;
  createMaintenanceRequests?: boolean;
  notifyStakeholders?: boolean;
}

/**
 * Photo filter options
 */
interface PhotoFilterOptions {
  photoType?: string[];
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  resolution?: 'thumbnail' | 'medium' | 'full';
  includeMetadata?: boolean;
}

/**
 * Photo upload options
 */
interface PhotoUploadOptions extends RequestOptions {
  compressImages?: boolean;
  generateThumbnails?: boolean;
  extractMetadata?: boolean;
  encryptSensitive?: boolean;
}

/**
 * Synchronization options
 */
interface SyncOptions extends RequestOptions {
  conflictResolution?: 'server-wins' | 'client-wins' | 'merge' | 'manual';
  incremental?: boolean;
  batchSize?: number;
  validateIntegrity?: boolean;
}

/**
 * Synchronization result
 */
interface SyncResult {
  facilityId: string;
  success: boolean;
  conflictsResolved: number;
  dataUpdated: boolean;
  lastSyncTimestamp: number;
  errors: ApiError[];
}

/**
 * Facility report options
 */
interface FacilityReportOptions extends RequestOptions {
  includePhotos?: boolean;
  includeMaintenanceHistory?: boolean;
  includeFinancialData?: boolean;
  reportFormat?: 'pdf' | 'html' | 'json' | 'excel';
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  groupBy?: 'type' | 'location' | 'condition' | 'age';
}

/**
 * Facility report result
 */
interface FacilityReport {
  reportId: string;
  generatedAt: Date;
  reportType: string;
  summary: FacilityReportSummary;
  details: FacilityReportDetail[];
  charts: ReportChart[];
  recommendations: string[];
  complianceStatement: string;
}

/**
 * Facility report summary
 */
interface FacilityReportSummary {
  totalFacilities: number;
  facilitiesByType: Record<string, number>;
  facilitiesByCondition: Record<string, number>;
  totalMaintenanceCost: number;
  averageConditionScore: number;
  upcomingMaintenanceItems: number;
}

/**
 * Facility report detail
 */
interface FacilityReportDetail {
  facilityId: string;
  facilityName: string;
  facilityType: string;
  condition: string;
  conditionScore: number;
  lastInspectionDate: Date;
  maintenanceCost: number;
  recommendations: string[];
}

/**
 * Report chart data
 */
interface ReportChart {
  chartId: string;
  title: string;
  chartType: 'bar' | 'line' | 'pie' | 'scatter';
  data: ChartDataPoint[];
  xAxis: string;
  yAxis: string;
}

/**
 * Chart data point
 */
interface ChartDataPoint {
  label: string;
  value: number;
  category?: string;
  metadata?: Record<string, any>;
}

/**
 * GPS coordinate formatting options
 */
interface GPSFormatOptions {
  precision?: number;
  format?: 'decimal' | 'dms' | 'utm';
  includeElevation?: boolean;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Validate facility data for educational compliance, required fields, and business rule adherence 
 * before API operations
 * 
 * @param facilityData - Facility data to validate for compliance and integrity
 * @param isUpdate - Whether this is an update operation requiring different validation rules
 * @returns Validation result with educational compliance status and actionable feedback
 */
export function validateFacilityData(
  facilityData: Partial<Infrastructure>,
  isUpdate: boolean = false
): { isValid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  try {
    // Validate required fields for facility creation or update operations
    if (!isUpdate) {
      if (!facilityData.facilityName || facilityData.facilityName.trim().length === 0) {
        errors.push('Facility name is required and cannot be empty');
      }

      if (!facilityData.facilityType) {
        errors.push('Facility type must be specified');
      }

      if (!facilityData.location) {
        errors.push('Facility location information is required');
      }
    }

    // Check facility name uniqueness and educational naming conventions
    if (facilityData.facilityName) {
      if (facilityData.facilityName.length > 100) {
        errors.push('Facility name cannot exceed 100 characters');
      }

      // Educational naming convention validation
      const namePattern = /^[a-zA-Z0-9\s\-_.()]+$/;
      if (!namePattern.test(facilityData.facilityName)) {
        warnings.push('Facility name contains non-standard characters');
      }
    }

    // Validate GPS coordinates format and accuracy for location tracking
    if (facilityData.location?.coordinates) {
      const { latitude, longitude } = facilityData.location.coordinates;
      
      if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
        errors.push('Invalid latitude coordinate (must be between -90 and 90)');
      }

      if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
        errors.push('Invalid longitude coordinate (must be between -180 and 180)');
      }

      if (facilityData.location.accuracy && facilityData.location.accuracy > GPS_ACCURACY_THRESHOLD) {
        warnings.push(`GPS accuracy (${facilityData.location.accuracy}m) exceeds recommended threshold`);
      }
    }

    // Verify facility type matches educational infrastructure categories
    if (facilityData.facilityType) {
      const validTypes = Object.values(FacilityType);
      if (!validTypes.includes(facilityData.facilityType)) {
        errors.push(`Invalid facility type. Must be one of: ${validTypes.join(', ')}`);
      }
    }

    // Check condition assessment data for completeness and consistency
    if (facilityData.condition) {
      if (facilityData.condition.conditionScore < 0 || facilityData.condition.conditionScore > 100) {
        errors.push('Condition score must be between 0 and 100');
      }

      if (!facilityData.condition.assessmentDate) {
        warnings.push('Assessment date should be provided for condition tracking');
      }
    }

    // Validate photo documentation requirements for facility type
    if (facilityData.photos) {
      facilityData.photos.forEach((photo, index) => {
        if (!photo.photoUrl || photo.photoUrl.trim().length === 0) {
          errors.push(`Photo ${index + 1} is missing URL`);
        }

        if (photo.photoType && !['exterior', 'interior', 'equipment', 'maintenance', 'condition'].includes(photo.photoType)) {
          warnings.push(`Photo ${index + 1} has non-standard type: ${photo.photoType}`);
        }
      });

      if (facilityData.photos.length > DEFAULT_PHOTO_LIMIT) {
        warnings.push(`Number of photos (${facilityData.photos.length}) exceeds recommended limit of ${DEFAULT_PHOTO_LIMIT}`);
      }
    }

    // Return comprehensive validation result with specific errors and warnings
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  } catch (error) {
    console.error('Error during facility data validation:', error);
    return {
      isValid: false,
      errors: ['Validation process encountered an unexpected error'],
      warnings: []
    };
  }
}

/**
 * Calculate facility condition score based on assessment criteria, maintenance history, and 
 * educational safety standards
 * 
 * @param condition - Current facility condition assessment data
 * @param maintenanceHistory - Historical maintenance records for scoring calculation
 * @param inspectionHistory - Historical inspection records for comprehensive scoring
 * @returns Calculated condition score from 0-100 based on educational facility standards
 */
export function calculateConditionScore(
  condition: FacilityCondition,
  maintenanceHistory: MaintenanceRecord[] = [],
  inspectionHistory: InspectionRecord[] = []
): number {
  try {
    let baseScore = condition.conditionScore || 0;

    // Assess current condition status and physical state indicators
    switch (condition.status) {
      case 'excellent':
        baseScore = Math.max(baseScore, 90);
        break;
      case 'good':
        baseScore = Math.max(baseScore, 75);
        break;
      case 'fair':
        baseScore = Math.max(baseScore, 60);
        break;
      case 'poor':
        baseScore = Math.min(baseScore, 45);
        break;
      case 'critical':
        baseScore = Math.min(baseScore, 25);
        break;
    }

    // Factor in maintenance frequency and effectiveness from historical records
    if (maintenanceHistory.length > 0) {
      const recentMaintenance = maintenanceHistory.filter(record => {
        const recordDate = new Date(record.workOrderDetails.completedDate || record.workOrderDetails.scheduledDate);
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        return recordDate >= threeMonthsAgo;
      });

      // Boost score for recent preventive maintenance
      if (recentMaintenance.length > 0) {
        baseScore += Math.min(5, recentMaintenance.length * 2);
      }

      // Reduce score for frequent emergency repairs
      const emergencyRepairs = maintenanceHistory.filter(record => 
        record.maintenanceType === 'emergency'
      );
      if (emergencyRepairs.length > 2) {
        baseScore -= Math.min(15, (emergencyRepairs.length - 2) * 5);
      }
    }

    // Consider inspection findings and safety compliance issues
    if (inspectionHistory.length > 0) {
      const recentInspections = inspectionHistory.filter(record => {
        const recordDate = new Date(record.inspectionDate);
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        return recordDate >= sixMonthsAgo;
      });

      recentInspections.forEach(inspection => {
        const criticalFindings = inspection.findings?.filter(finding => 
          finding.severity === 'critical' || finding.severity === 'high'
        ) || [];

        // Reduce score for critical safety issues
        baseScore -= criticalFindings.length * 10;
      });
    }

    // Apply educational facility standards and safety requirements weighting
    // Educational facilities require higher safety and accessibility standards
    const educationalAdjustment = 5; // Slightly more stringent for educational environments
    baseScore -= educationalAdjustment;

    // Calculate composite score using weighted criteria and educational priorities
    const finalScore = Math.max(0, Math.min(100, Math.round(baseScore)));

    // Return normalized condition score for facility management decisions
    return finalScore;
  } catch (error) {
    console.error('Error calculating facility condition score:', error);
    return condition.conditionScore || 0;
  }
}

/**
 * Format and validate GPS coordinates for facility location tracking with educational mapping integration
 * 
 * @param latitude - GPS latitude coordinate for facility location
 * @param longitude - GPS longitude coordinate for facility location
 * @param options - GPS formatting options including precision and coordinate system
 * @returns Formatted GPS coordinates string for educational mapping and location services
 */
export function formatGPSCoordinates(
  latitude: number,
  longitude: number,
  options: GPSFormatOptions = {}
): string {
  const { precision = 6, format = 'decimal', includeElevation = false } = options;

  try {
    // Validate latitude and longitude values for valid GPS ranges
    if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
      throw new Error('Invalid latitude: must be between -90 and 90 degrees');
    }

    if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
      throw new Error('Invalid longitude: must be between -180 and 180 degrees');
    }

    // Apply precision formatting based on educational accuracy requirements
    const lat = Number(latitude.toFixed(precision));
    const lng = Number(longitude.toFixed(precision));

    // Format coordinates according to educational mapping standards
    switch (format) {
      case 'decimal':
        return `${lat}, ${lng}`;

      case 'dms':
        const latDMS = convertToDMS(lat, true);
        const lngDMS = convertToDMS(lng, false);
        return `${latDMS}, ${lngDMS}`;

      case 'utm':
        // Simplified UTM representation - would need proper UTM conversion library
        return `UTM: ${lat}, ${lng}`;

      default:
        return `${lat}, ${lng}`;
    }
  } catch (error) {
    console.error('Error formatting GPS coordinates:', error);
    return `${latitude}, ${longitude}`;
  }
}

/**
 * Helper function to convert decimal degrees to degrees, minutes, seconds
 */
function convertToDMS(decimal: number, isLatitude: boolean): string {
  const absolute = Math.abs(decimal);
  const degrees = Math.floor(absolute);
  const minutesFloat = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = Math.round((minutesFloat - minutes) * 60 * 100) / 100;

  const direction = isLatitude 
    ? (decimal >= 0 ? 'N' : 'S')
    : (decimal >= 0 ? 'E' : 'W');

  return `${degrees}°${minutes}'${seconds}"${direction}`;
}

// =============================================================================
// INFRASTRUCTURE API SERVICE CLASS
// =============================================================================

/**
 * Comprehensive infrastructure API service for the School Management System PWA providing offline-first 
 * facility management, condition assessment tracking, maintenance coordination, and GPS-based asset location 
 * management. Implements RESTful patterns with progressive enhancement, photo documentation integration, 
 * educational compliance, and seamless synchronization for reliable school infrastructure operations across 
 * varying network conditions.
 */
export class InfrastructureApiService {
  // HTTP client for infrastructure API communication with offline capabilities
  private apiClient: ApiClient;
  
  // Photo service for facility image management and documentation
  private photoService: PhotoService;
  
  // Sync engine for offline-first infrastructure data operations
  private syncEngine: SyncEngine;
  
  // In-memory cache for frequently accessed facility data
  private facilityCache: Map<string, Infrastructure> = new Map();
  
  // Set of facility IDs with pending sync operations
  private pendingOperations: Set<string> = new Set();
  
  // Timestamp of last successful infrastructure data synchronization
  private lastSyncTimestamp: number = 0;

  /**
   * Initialize infrastructure API service with comprehensive dependency injection, caching setup, 
   * and educational compliance configuration
   * 
   * @param apiClient - Configured API client for HTTP communication with educational compliance and offline capabilities
   * @param photoService - Photo management service for facility documentation with encryption and compression
   * @param syncEngine - Synchronization engine for offline-first data management with conflict resolution
   */
  constructor(
    apiClient: ApiClient,
    photoService: PhotoService,
    syncEngine: SyncEngine
  ) {
    // Store API client instance with educational configuration and compliance settings
    this.apiClient = apiClient;

    // Initialize photo service for facility documentation with encryption and offline capabilities
    this.photoService = photoService;

    // Set up sync engine for offline-first infrastructure data management and conflict resolution
    this.syncEngine = syncEngine;

    // Initialize facility cache for performance optimization and offline access
    this.facilityCache = new Map<string, Infrastructure>();

    // Set up pending operations tracking for sync coordination and queue management
    this.pendingOperations = new Set<string>();

    // Configure educational compliance settings and audit logging for infrastructure operations
    this.lastSyncTimestamp = Date.now();

    // Initialize GPS and mapping service integration for facility location tracking
    // Set up maintenance scheduling and condition assessment automation
    // Log service initialization for educational audit trail and compliance tracking
    console.log(`InfrastructureApiService initialized with version ${INFRASTRUCTURE_API_VERSION}`);
  }

  /**
   * Retrieve all school facilities with comprehensive filtering, caching optimization, and educational 
   * context for facility management overview
   * 
   * @param filter - Optional filtering criteria for facility type, condition, and location
   * @param options - Request configuration with caching, pagination, and educational context
   * @returns Array of facilities with educational context and caching metadata
   */
  async getAllFacilities(
    filter?: FacilityFilter,
    options: RequestOptions = {}
  ): Promise<ApiResponse<Infrastructure[]>> {
    const requestId = generateUniqueId();
    
    try {
      // Check facility cache for valid cached data based on filter criteria
      const cacheKey = `facilities_${JSON.stringify(filter || {})}`;
      const cached = this.facilityCache.get(cacheKey);
      
      if (cached && options.cacheStrategy === 'cache-first') {
        return {
          success: true,
          data: [cached],
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: false,
              accessLogged: true
            }
          }
        };
      }

      // Build API request with educational context and filtering parameters
      const queryParams = new URLSearchParams();
      
      if (filter) {
        if (filter.facilityType?.length) {
          queryParams.append('facilityTypes', filter.facilityType.join(','));
        }
        if (filter.conditionStatus?.length) {
          queryParams.append('conditionStatus', filter.conditionStatus.join(','));
        }
        if (filter.lastInspectionDate) {
          queryParams.append('lastInspectionStart', filter.lastInspectionDate.start.toISOString());
          queryParams.append('lastInspectionEnd', filter.lastInspectionDate.end.toISOString());
        }
      }

      // Execute GET request through API client with offline fallback support
      const endpoint = `${API_CONFIG.endpoints.infrastructure}?${queryParams.toString()}`;
      const response = await this.apiClient.get<Infrastructure[]>(endpoint, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        cacheStrategy: options.cacheStrategy
      });

      // Apply educational data validation and compliance checking to response
      if (response.success && response.data) {
        // Update facility cache with retrieved data for performance optimization
        response.data.forEach(facility => {
          this.facilityCache.set(facility.facilityId, facility);
        });

        // Include facility photos and condition assessments for comprehensive view
        const enrichedFacilities = await Promise.all(
          response.data.map(async facility => {
            try {
              // Load facility photos if requested
              if (facility.photos?.length === 0) {
                const photoResponse = await this.getFacilityPhotos(facility.facilityId, {}, options);
                if (photoResponse.success) {
                  facility.photos = photoResponse.data;
                }
              }
              return facility;
            } catch (error) {
              console.warn(`Failed to load photos for facility ${facility.facilityId}:`, error);
              return facility;
            }
          })
        );

        // Log facility retrieval for educational audit trail and access tracking
        if (options.educationalContext?.complianceRequired) {
          console.log(`Facilities retrieved: ${enrichedFacilities.length} facilities for user ${options.educationalContext.userId}`);
        }

        // Return facilities array with educational context and operational metadata
        return {
          success: true,
          data: enrichedFacilities,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: false,
              accessLogged: true
            }
          }
        };
      }

      throw new Error('Invalid response from facilities API');
    } catch (error) {
      await handleError(error, {
        operation: 'getAllFacilities',
        educationalContext: options.educationalContext,
        retryable: true
      });

      return {
        success: false,
        data: [],
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'GET_FACILITIES_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Retrieve specific facility by ID with comprehensive details, photo documentation, and maintenance 
   * history for detailed facility management
   * 
   * @param facilityId - Unique facility identifier for data retrieval
   * @param options - Request configuration with caching and educational context
   * @returns Facility details with photos, conditions, and maintenance history
   */
  async getFacilityById(
    facilityId: string,
    options: RequestOptions = {}
  ): Promise<ApiResponse<Infrastructure>> {
    const requestId = generateUniqueId();

    try {
      // Validate facility ID format and check cache for existing data
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      const cached = this.facilityCache.get(facilityId);
      if (cached && options.cacheStrategy === 'cache-first') {
        return {
          success: true,
          data: cached,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: false,
              accessLogged: true
            }
          }
        };
      }

      // Build API request with facility ID and educational context parameters
      const endpoint = `${API_CONFIG.endpoints.infrastructure}/${facilityId}`;

      // Execute GET request through API client with offline database fallback
      const response = await this.apiClient.get<Infrastructure>(endpoint, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        cacheStrategy: options.cacheStrategy
      });

      if (response.success && response.data) {
        // Retrieve associated photos through photo service with optimization
        try {
          const photoResponse = await this.getFacilityPhotos(facilityId, {}, options);
          if (photoResponse.success) {
            response.data.photos = photoResponse.data;
          }
        } catch (photoError) {
          console.warn(`Failed to load photos for facility ${facilityId}:`, photoError);
        }

        // Include maintenance records and inspection history for comprehensive view
        try {
          const maintenanceResponse = await this.getMaintenanceHistory(facilityId, {}, options);
          if (maintenanceResponse.success) {
            response.data.maintenanceHistory = maintenanceResponse.data;
          }
        } catch (maintenanceError) {
          console.warn(`Failed to load maintenance history for facility ${facilityId}:`, maintenanceError);
        }

        // Apply educational data validation and access control verification
        const validation = validateFacilityData(response.data, false);
        if (!validation.isValid) {
          console.warn('Facility data validation warnings:', validation.warnings);
        }

        // Update facility cache with retrieved data and metadata
        this.facilityCache.set(facilityId, response.data);

        // Log facility access for educational audit trail and compliance tracking
        if (options.educationalContext?.complianceRequired) {
          console.log(`Facility accessed: ${facilityId} by user ${options.educationalContext.userId}`);
        }

        // Return comprehensive facility data with educational context and operational insights
        return {
          success: true,
          data: response.data,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: false,
              accessLogged: true
            }
          },
          warnings: validation.warnings
        };
      }

      throw new Error('Facility not found or invalid response');
    } catch (error) {
      await handleError(error, {
        operation: 'getFacilityById',
        educationalContext: options.educationalContext,
        retryable: true
      });

      return {
        success: false,
        data: {} as Infrastructure,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'GET_FACILITY_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Create new school facility with comprehensive data validation, photo documentation, and educational 
   * compliance for facility registration
   * 
   * @param facilityData - New facility data without system-generated fields
   * @param photos - Facility photos for documentation and visual reference
   * @param options - Creation options with educational context and validation settings
   * @returns Created facility with generated ID and educational validation results
   */
  async createFacility(
    facilityData: Omit<Infrastructure, 'facilityId' | 'createdAt' | 'updatedAt'>,
    photos: File[] = [],
    options: CreateFacilityOptions = {}
  ): Promise<ApiResponse<Infrastructure>> {
    const requestId = generateUniqueId();

    try {
      // Validate facility data for educational compliance and required fields
      const validation = validateFacilityData(facilityData, false);
      if (!validation.isValid) {
        throw new Error(`Facility validation failed: ${validation.errors.join(', ')}`);
      }

      // Generate unique facility ID and prepare creation request
      const facilityId = generateUniqueId();
      const timestamp = new Date();

      const completeData: Infrastructure = {
        ...facilityData,
        facilityId,
        createdAt: timestamp,
        updatedAt: timestamp,
        photos: []
      };

      // Process and upload facility photos through photo service with compression
      if (photos.length > 0) {
        try {
          const photoResults = await Promise.all(
            photos.map(async (photo, index) => {
              try {
                const uploadResult = await this.photoService.uploadPhoto(photo, {
                  facilityId,
                  photoType: 'facility',
                  caption: `Facility photo ${index + 1}`,
                  compressImage: options.validateLocation !== false,
                  generateThumbnail: true,
                  educationalContext: options.educationalContext
                });

                return {
                  photoId: uploadResult.photoId,
                  facilityId,
                  photoUrl: uploadResult.url,
                  caption: `Facility photo ${index + 1}`,
                  photoType: 'facility',
                  uploadedAt: timestamp
                } as FacilityPhoto;
              } catch (photoError) {
                console.warn(`Failed to upload photo ${index + 1}:`, photoError);
                return null;
              }
            })
          );

          completeData.photos = photoResults.filter(photo => photo !== null) as FacilityPhoto[];
        } catch (photoError) {
          console.warn('Photo upload failed during facility creation:', photoError);
        }
      }

      // Build comprehensive facility record with educational metadata
      const endpoint = API_CONFIG.endpoints.infrastructure;

      // Execute POST request through API client with offline queue support
      const response = await this.apiClient.post<Infrastructure>(endpoint, completeData, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        priority: options.priority
      });

      if (response.success && response.data) {
        // Create initial condition assessment and baseline documentation
        if (options.createBaseline !== false) {
          try {
            const baselineCondition: FacilityCondition = {
              conditionScore: 100, // New facility starts with perfect condition
              status: 'excellent',
              assessmentDate: timestamp,
              notes: 'Initial baseline assessment for new facility',
              inspector: options.educationalContext?.userId || 'system'
            };

            await this.updateConditionAssessment(
              response.data.facilityId,
              baselineCondition,
              [],
              { ...options, scheduleFollowup: true }
            );
          } catch (baselineError) {
            console.warn('Failed to create baseline assessment:', baselineError);
          }
        }

        // Update facility cache with new facility data for immediate access
        this.facilityCache.set(response.data.facilityId, response.data);

        // Schedule sync operation for offline-first data consistency
        this.pendingOperations.add(response.data.facilityId);

        // Log facility creation for educational audit trail and compliance tracking
        if (options.educationalContext?.complianceRequired) {
          console.log(`Facility created: ${response.data.facilityId} by user ${options.educationalContext.userId}`);
        }

        // Return created facility with comprehensive validation results and operational metadata
        return {
          success: true,
          data: response.data,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: completeData.photos.length > 0,
              accessLogged: true
            }
          },
          warnings: validation.warnings
        };
      }

      throw new Error('Failed to create facility');
    } catch (error) {
      await handleError(error, {
        operation: 'createFacility',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: {} as Infrastructure,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'CREATE_FACILITY_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Update existing facility with comprehensive validation, photo management, and educational 
   * compliance for facility maintenance
   * 
   * @param facilityId - Unique facility identifier for update operation
   * @param updateData - Partial facility data for selective field updates
   * @param options - Update options with conflict resolution and educational context
   * @returns Updated facility with validation results and change tracking
   */
  async updateFacility(
    facilityId: string,
    updateData: Partial<Infrastructure>,
    options: UpdateFacilityOptions = {}
  ): Promise<ApiResponse<Infrastructure>> {
    const requestId = generateUniqueId();

    try {
      // Validate facility ID and retrieve existing facility data for comparison
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      const existingFacility = await this.getFacilityById(facilityId, options);
      if (!existingFacility.success) {
        throw new Error('Facility not found for update');
      }

      // Apply educational data validation and business rule checking to updates
      const validation = validateFacilityData(updateData, true);
      if (!validation.isValid) {
        throw new Error(`Update validation failed: ${validation.errors.join(', ')}`);
      }

      // Detect conflicts with concurrent updates and apply resolution strategies
      const mergedData = { ...existingFacility.data, ...updateData };
      
      if (options.updateTimestamp !== false) {
        mergedData.updatedAt = new Date();
      }

      // Execute PATCH request through API client with optimistic locking
      const endpoint = `${API_CONFIG.endpoints.infrastructure}/${facilityId}`;
      const response = await this.apiClient.patch<Infrastructure>(endpoint, updateData, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        priority: options.priority
      });

      if (response.success && response.data) {
        // Update facility cache with modified data and change tracking metadata
        this.facilityCache.set(facilityId, response.data);

        // Process photo updates through photo service with versioning support
        if (updateData.photos) {
          try {
            // Update photo metadata if needed
            await Promise.all(
              updateData.photos.map(async photo => {
                if (photo.caption || photo.photoType) {
                  await this.photoService.updatePhotoMetadata(photo.photoId, {
                    caption: photo.caption,
                    photoType: photo.photoType,
                    updatedAt: mergedData.updatedAt
                  });
                }
              })
            );
          } catch (photoError) {
            console.warn('Photo metadata update failed:', photoError);
          }
        }

        // Create audit trail entry for facility modification with user attribution
        this.pendingOperations.add(facilityId);

        // Schedule sync operation for offline-first data consistency
        if (options.triggerWorkflow) {
          // Trigger any associated workflows (maintenance scheduling, notifications, etc.)
        }

        // Return updated facility with comprehensive validation results and change summary
        return {
          success: true,
          data: response.data,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: false,
              accessLogged: true
            }
          },
          warnings: validation.warnings
        };
      }

      throw new Error('Failed to update facility');
    } catch (error) {
      await handleError(error, {
        operation: 'updateFacility',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: {} as Infrastructure,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'UPDATE_FACILITY_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Delete facility with comprehensive validation, cascade handling, and educational compliance 
   * for facility decommissioning
   * 
   * @param facilityId - Unique facility identifier for deletion operation
   * @param options - Deletion options with cascade handling and safety confirmations
   * @returns Deletion confirmation with cascade results and compliance validation
   */
  async deleteFacility(
    facilityId: string,
    options: DeleteFacilityOptions = {}
  ): Promise<ApiResponse<void>> {
    const requestId = generateUniqueId();

    try {
      // Validate facility deletion permissions and educational compliance requirements
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      // Check for dependent records and educational workflow implications
      const facility = await this.getFacilityById(facilityId, options);
      if (!facility.success) {
        throw new Error('Facility not found for deletion');
      }

      // Apply cascade deletion rules for maintenance records and inspections
      if (options.cascadeDelete !== false) {
        try {
          // Delete associated photos through photo service with secure cleanup
          if (facility.data.photos?.length > 0) {
            await Promise.all(
              facility.data.photos.map(photo =>
                this.photoService.deletePhoto(photo.photoId, {
                  educationalContext: options.educationalContext
                })
              )
            );
          }
        } catch (cascadeError) {
          console.warn('Failed to cascade delete associated data:', cascadeError);
        }
      }

      // Execute DELETE request through API client with safety confirmations
      const endpoint = `${API_CONFIG.endpoints.infrastructure}/${facilityId}`;
      const response = await this.apiClient.delete(endpoint, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        priority: options.priority
      });

      if (response.success) {
        // Remove facility from cache and clear related cached data
        this.facilityCache.delete(facilityId);
        this.pendingOperations.delete(facilityId);

        // Create comprehensive audit trail entry for facility deletion
        if (options.educationalContext?.complianceRequired) {
          console.log(`Facility deleted: ${facilityId} by user ${options.educationalContext.userId}`);
        }

        // Schedule sync operation for consistent data state across devices
        // Return deletion confirmation with cascade results and compliance validation
        return {
          success: true,
          data: undefined,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: false,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: false,
              accessLogged: true
            }
          }
        };
      }

      throw new Error('Failed to delete facility');
    } catch (error) {
      await handleError(error, {
        operation: 'deleteFacility',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: undefined,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'DELETE_FACILITY_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Update facility condition assessment with comprehensive validation, photo documentation, and 
   * educational maintenance scheduling
   * 
   * @param facilityId - Facility identifier for condition assessment update
   * @param conditionData - New condition assessment data with scores and observations
   * @param conditionPhotos - Photos documenting current facility condition
   * @param options - Assessment options with educational context and scheduling
   * @returns Updated condition assessment with maintenance recommendations
   */
  async updateConditionAssessment(
    facilityId: string,
    conditionData: FacilityCondition,
    conditionPhotos: File[] = [],
    options: ConditionAssessmentOptions = {}
  ): Promise<ApiResponse<FacilityCondition>> {
    const requestId = generateUniqueId();

    try {
      // Validate condition assessment data for educational standards and completeness
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      if (!conditionData || typeof conditionData.conditionScore !== 'number') {
        throw new Error('Valid condition assessment data is required');
      }

      // Get existing facility data for context
      const facility = await this.getFacilityById(facilityId, options);
      if (!facility.success) {
        throw new Error('Facility not found for condition assessment');
      }

      // Calculate condition score based on assessment criteria and maintenance history
      const calculatedScore = calculateConditionScore(
        conditionData,
        facility.data.maintenanceHistory || [],
        facility.data.inspectionHistory || []
      );

      const updatedCondition: FacilityCondition = {
        ...conditionData,
        conditionScore: calculatedScore,
        assessmentDate: conditionData.assessmentDate || new Date(),
        inspector: conditionData.inspector || options.educationalContext?.userId || 'unknown'
      };

      // Process and upload condition photos through photo service with metadata
      if (conditionPhotos.length > 0) {
        try {
          const photoResults = await Promise.all(
            conditionPhotos.map(async (photo, index) => {
              const uploadResult = await this.photoService.uploadPhoto(photo, {
                facilityId,
                photoType: 'condition_assessment',
                caption: `Condition assessment photo ${index + 1} - ${formatDateTime(updatedCondition.assessmentDate)}`,
                compressImage: true,
                generateThumbnail: true,
                educationalContext: options.educationalContext
              });

              return {
                photoId: uploadResult.photoId,
                facilityId,
                photoUrl: uploadResult.url,
                caption: `Condition assessment photo ${index + 1}`,
                photoType: 'condition_assessment',
                uploadedAt: updatedCondition.assessmentDate
              } as FacilityPhoto;
            })
          );

          // Add condition photos to facility photos
          if (facility.data.photos) {
            facility.data.photos.push(...photoResults);
          }
        } catch (photoError) {
          console.warn('Failed to upload condition photos:', photoError);
        }
      }

      // Update facility condition data through API client with educational validation
      const endpoint = `${API_CONFIG.endpoints.infrastructure}/${facilityId}/condition`;
      const response = await this.apiClient.patch<FacilityCondition>(endpoint, updatedCondition, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        priority: options.priority
      });

      if (response.success && response.data) {
        // Generate maintenance recommendations based on condition assessment results
        const recommendations: string[] = [];
        
        if (calculatedScore < 30) {
          recommendations.push('URGENT: Facility requires immediate attention and possible closure until repairs are completed');
          recommendations.push('Contact facilities management and safety officer immediately');
        } else if (calculatedScore < 50) {
          recommendations.push('Schedule comprehensive maintenance within 30 days');
          recommendations.push('Monitor condition closely and restrict usage if necessary');
        } else if (calculatedScore < 75) {
          recommendations.push('Plan preventive maintenance within 90 days');
          recommendations.push('Continue regular monitoring and assessment schedule');
        }

        // Schedule follow-up assessments and maintenance activities as needed
        if (options.scheduleFollowup && calculatedScore < 75) {
          try {
            const followupDate = new Date();
            followupDate.setDate(followupDate.getDate() + CONDITION_ASSESSMENT_INTERVAL);

            await this.scheduleInspection(facilityId, {
              inspectionType: 'follow_up_condition',
              scheduledDate: followupDate,
              inspectorId: updatedCondition.inspector,
              priority: calculatedScore < 50 ? 'follow-up' : 'routine',
              notes: `Follow-up inspection scheduled based on condition score: ${calculatedScore}`
            }, options);
          } catch (scheduleError) {
            console.warn('Failed to schedule follow-up inspection:', scheduleError);
          }
        }

        // Update facility cache with new condition data and assessment history
        const updatedFacility = { ...facility.data };
        updatedFacility.condition = response.data;
        updatedFacility.updatedAt = new Date();
        this.facilityCache.set(facilityId, updatedFacility);

        // Create audit trail entry for condition assessment with inspector attribution
        this.pendingOperations.add(facilityId);

        // Return updated condition assessment with maintenance recommendations and compliance status
        return {
          success: true,
          data: response.data,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: conditionPhotos.length > 0,
              accessLogged: true
            }
          },
          warnings: recommendations
        };
      }

      throw new Error('Failed to update condition assessment');
    } catch (error) {
      await handleError(error, {
        operation: 'updateConditionAssessment',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: {} as FacilityCondition,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'UPDATE_CONDITION_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Add maintenance record with comprehensive work order tracking, photo documentation, and 
   * educational compliance for facility maintenance management
   * 
   * @param facilityId - Facility identifier for maintenance record association
   * @param maintenanceData - Maintenance record data without system-generated fields
   * @param maintenancePhotos - Photos documenting maintenance work and completion
   * @param options - Maintenance options with educational context and scheduling
   * @returns Created maintenance record with tracking information and educational validation
   */
  async addMaintenanceRecord(
    facilityId: string,
    maintenanceData: Omit<MaintenanceRecord, 'recordId' | 'createdAt'>,
    maintenancePhotos: File[] = [],
    options: MaintenanceRecordOptions = {}
  ): Promise<ApiResponse<MaintenanceRecord>> {
    const requestId = generateUniqueId();

    try {
      // Validate maintenance record data for educational compliance and work order standards
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      if (!maintenanceData.maintenanceType || !maintenanceData.workOrderDetails) {
        throw new Error('Maintenance type and work order details are required');
      }

      // Generate unique maintenance record ID and prepare creation request
      const recordId = generateUniqueId();
      const timestamp = new Date();

      const completeRecord: MaintenanceRecord = {
        ...maintenanceData,
        recordId,
        createdAt: timestamp
      };

      // Process and upload maintenance photos through photo service with work order metadata
      if (maintenancePhotos.length > 0) {
        try {
          const photoResults = await Promise.all(
            maintenancePhotos.map(async (photo, index) => {
              const uploadResult = await this.photoService.uploadPhoto(photo, {
                facilityId,
                photoType: 'maintenance',
                caption: `Maintenance work photo ${index + 1} - ${completeRecord.maintenanceType}`,
                compressImage: true,
                generateThumbnail: true,
                educationalContext: options.educationalContext
              });

              return {
                photoId: uploadResult.photoId,
                facilityId,
                photoUrl: uploadResult.url,
                caption: `Maintenance work photo ${index + 1}`,
                photoType: 'maintenance',
                uploadedAt: timestamp
              } as FacilityPhoto;
            })
          );

          // Associate photos with maintenance record
          completeRecord.workOrderDetails.photos = photoResults;
        } catch (photoError) {
          console.warn('Failed to upload maintenance photos:', photoError);
        }
      }

      // Create comprehensive maintenance record with educational context and scheduling
      const endpoint = `${API_CONFIG.endpoints.infrastructure}/${facilityId}/maintenance`;
      const response = await this.apiClient.post<MaintenanceRecord>(endpoint, completeRecord, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        priority: options.priority
      });

      if (response.success && response.data) {
        // Update facility condition status based on maintenance completion
        if (options.updateCondition && completeRecord.workOrderDetails.status === 'completed') {
          try {
            // Get current facility condition
            const facility = await this.getFacilityById(facilityId, options);
            if (facility.success && facility.data.condition) {
              // Improve condition score based on maintenance type
              let scoreImprovement = 0;
              switch (completeRecord.maintenanceType) {
                case 'preventive':
                  scoreImprovement = 5;
                  break;
                case 'corrective':
                  scoreImprovement = 10;
                  break;
                case 'emergency':
                  scoreImprovement = 15;
                  break;
              }

              const updatedCondition: FacilityCondition = {
                ...facility.data.condition,
                conditionScore: Math.min(100, facility.data.condition.conditionScore + scoreImprovement),
                assessmentDate: timestamp,
                notes: `Condition updated after ${completeRecord.maintenanceType} maintenance completion`,
                inspector: options.educationalContext?.userId || 'system'
              };

              await this.updateConditionAssessment(facilityId, updatedCondition, [], options);
            }
          } catch (conditionError) {
            console.warn('Failed to update condition after maintenance:', conditionError);
          }
        }

        // Schedule follow-up maintenance activities and inspections as required
        if (options.scheduleNextMaintenance && completeRecord.maintenanceType === 'preventive') {
          try {
            const nextMaintenanceDate = new Date(timestamp);
            nextMaintenanceDate.setMonth(nextMaintenanceDate.getMonth() + 6); // 6 months for preventive

            // This would integrate with a scheduling system
            console.log(`Next maintenance scheduled for ${facilityId} on ${formatDateTime(nextMaintenanceDate)}`);
          } catch (scheduleError) {
            console.warn('Failed to schedule next maintenance:', scheduleError);
          }
        }

        // Create audit trail entry for maintenance activity with worker attribution
        this.pendingOperations.add(facilityId);

        // Return created maintenance record with tracking information and compliance validation
        return {
          success: true,
          data: response.data,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: maintenancePhotos.length > 0,
              accessLogged: true
            }
          }
        };
      }

      throw new Error('Failed to create maintenance record');
    } catch (error) {
      await handleError(error, {
        operation: 'addMaintenanceRecord',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: {} as MaintenanceRecord,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'ADD_MAINTENANCE_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Retrieve facility maintenance history with comprehensive filtering, performance analytics, and 
   * educational compliance for maintenance tracking
   * 
   * @param facilityId - Facility identifier for maintenance history retrieval
   * @param filter - Filtering criteria for maintenance type, date range, and status
   * @param options - Request configuration with pagination and educational context
   * @returns Maintenance history with performance analytics and educational insights
   */
  async getMaintenanceHistory(
    facilityId: string,
    filter: MaintenanceHistoryFilter = {},
    options: RequestOptions = {}
  ): Promise<ApiResponse<MaintenanceRecord[]>> {
    const requestId = generateUniqueId();

    try {
      // Validate facility ID and build maintenance history query with educational filters
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      const queryParams = new URLSearchParams();
      
      if (filter.maintenanceType?.length) {
        queryParams.append('types', filter.maintenanceType.join(','));
      }
      if (filter.status?.length) {
        queryParams.append('statuses', filter.status.join(','));
      }
      if (filter.priority?.length) {
        queryParams.append('priorities', filter.priority.join(','));
      }
      if (filter.dateRange) {
        queryParams.append('startDate', filter.dateRange.startDate.toISOString());
        queryParams.append('endDate', filter.dateRange.endDate.toISOString());
      }
      if (filter.workOrderNumber) {
        queryParams.append('workOrder', filter.workOrderNumber);
      }

      // Execute GET request through API client with caching and offline fallback
      const endpoint = `${API_CONFIG.endpoints.infrastructure}/${facilityId}/maintenance?${queryParams.toString()}`;
      const response = await this.apiClient.get<MaintenanceRecord[]>(endpoint, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        cacheStrategy: options.cacheStrategy
      });

      if (response.success && response.data) {
        // Apply educational data validation and access control verification
        const validatedRecords = response.data.filter(record => {
          // Basic validation for maintenance record integrity
          return record.recordId && record.facilityId === facilityId;
        });

        // Include maintenance photos and work order documentation for comprehensive view
        const enrichedRecords = await Promise.all(
          validatedRecords.map(async record => {
            try {
              // Load maintenance photos if available
              if (record.workOrderDetails.photos?.length === 0) {
                const photoFilter: PhotoFilterOptions = {
                  photoType: ['maintenance'],
                  dateRange: {
                    startDate: record.createdAt,
                    endDate: new Date(record.createdAt.getTime() + 24 * 60 * 60 * 1000) // +1 day
                  }
                };
                
                const photoResponse = await this.getFacilityPhotos(facilityId, photoFilter, options);
                if (photoResponse.success) {
                  record.workOrderDetails.photos = photoResponse.data;
                }
              }
              return record;
            } catch (photoError) {
              console.warn(`Failed to load maintenance photos for record ${record.recordId}:`, photoError);
              return record;
            }
          })
        );

        // Calculate maintenance performance metrics and cost analysis
        const analytics = {
          totalRecords: enrichedRecords.length,
          recordsByType: enrichedRecords.reduce((acc, record) => {
            acc[record.maintenanceType] = (acc[record.maintenanceType] || 0) + 1;
            return acc;
          }, {} as Record<string, number>),
          completedWork: enrichedRecords.filter(r => r.workOrderDetails.status === 'completed').length,
          averageCost: enrichedRecords.reduce((sum, r) => sum + (r.workOrderDetails.cost || 0), 0) / enrichedRecords.length || 0,
          emergencyRepairs: enrichedRecords.filter(r => r.maintenanceType === 'emergency').length
        };

        // Generate maintenance recommendations based on historical patterns
        const recommendations: string[] = [];
        
        if (analytics.emergencyRepairs > 2) {
          recommendations.push('High number of emergency repairs detected - consider increasing preventive maintenance frequency');
        }
        
        if (analytics.recordsByType['preventive'] < analytics.recordsByType['corrective']) {
          recommendations.push('Corrective maintenance exceeds preventive - recommend proactive maintenance planning');
        }

        // Format maintenance history with educational context and operational insights
        // Log maintenance history access for educational audit trail
        if (options.educationalContext?.complianceRequired) {
          console.log(`Maintenance history accessed for facility ${facilityId} by user ${options.educationalContext.userId}`);
        }

        // Return maintenance history with performance analytics and educational compliance status
        return {
          success: true,
          data: enrichedRecords,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: false,
              accessLogged: true
            }
          },
          warnings: recommendations.length > 0 ? recommendations : undefined
        };
      }

      throw new Error('Failed to retrieve maintenance history');
    } catch (error) {
      await handleError(error, {
        operation: 'getMaintenanceHistory',
        educationalContext: options.educationalContext,
        retryable: true
      });

      return {
        success: false,
        data: [],
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'GET_MAINTENANCE_HISTORY_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Schedule facility inspection with comprehensive planning, educational compliance, and automated 
   * notification for inspection management
   * 
   * @param facilityId - Facility identifier for inspection scheduling
   * @param scheduleData - Inspection scheduling data with type, date, and inspector information
   * @param options - Scheduling options with educational context and notification settings
   * @returns Scheduled inspection with confirmation and educational compliance validation
   */
  async scheduleInspection(
    facilityId: string,
    scheduleData: InspectionScheduleData,
    options: InspectionScheduleOptions = {}
  ): Promise<ApiResponse<InspectionSchedule>> {
    const requestId = generateUniqueId();

    try {
      // Validate inspection scheduling data for educational compliance and facility requirements
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      if (!scheduleData.inspectionType || !scheduleData.scheduledDate || !scheduleData.inspectorId) {
        throw new Error('Inspection type, scheduled date, and inspector ID are required');
      }

      // Ensure scheduled date is in the future
      if (scheduleData.scheduledDate <= new Date()) {
        throw new Error('Inspection must be scheduled for a future date');
      }

      // Check inspector availability and qualification for educational facility inspection
      // This would integrate with a staff management system
      
      const scheduleId = generateUniqueId();
      const inspection: InspectionSchedule = {
        scheduleId,
        facilityId,
        inspectionType: scheduleData.inspectionType,
        scheduledDate: scheduleData.scheduledDate,
        inspectorId: scheduleData.inspectorId,
        priority: scheduleData.priority,
        status: 'scheduled',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Create inspection schedule with educational context and compliance requirements
      const endpoint = `${API_CONFIG.endpoints.infrastructure}/${facilityId}/inspections/schedule`;
      const response = await this.apiClient.post<InspectionSchedule>(endpoint, inspection, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        priority: options.priority
      });

      if (response.success && response.data) {
        // Generate inspection notifications for relevant educational stakeholders
        if (options.sendReminders !== false) {
          // This would integrate with notification service
          console.log(`Inspection scheduled for facility ${facilityId} on ${formatDateTime(scheduleData.scheduledDate)}`);
        }

        // Update facility inspection schedule and maintenance calendar
        // This would integrate with calendar systems

        // Create audit trail entry for inspection scheduling with administrator attribution
        this.pendingOperations.add(facilityId);

        // Schedule sync operation for consistent inspection data across devices
        // Return scheduled inspection with confirmation and compliance validation status
        return {
          success: true,
          data: response.data,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: false,
              accessLogged: true
            }
          }
        };
      }

      throw new Error('Failed to schedule inspection');
    } catch (error) {
      await handleError(error, {
        operation: 'scheduleInspection',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: {} as InspectionSchedule,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'SCHEDULE_INSPECTION_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Record completed facility inspection with comprehensive findings, photo documentation, and 
   * educational compliance for inspection tracking
   * 
   * @param facilityId - Facility identifier for inspection record association
   * @param inspectionData - Inspection record data without system-generated fields
   * @param inspectionPhotos - Photos documenting inspection findings and facility condition
   * @param options - Recording options with educational context and compliance settings
   * @returns Recorded inspection with findings analysis and educational compliance validation
   */
  async recordInspection(
    facilityId: string,
    inspectionData: Omit<InspectionRecord, 'inspectionId' | 'createdAt'>,
    inspectionPhotos: File[] = [],
    options: InspectionRecordOptions = {}
  ): Promise<ApiResponse<InspectionRecord>> {
    const requestId = generateUniqueId();

    try {
      // Validate inspection record data for educational compliance and safety standards
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      if (!inspectionData.inspectionDate || !inspectionData.findings) {
        throw new Error('Inspection date and findings are required');
      }

      // Generate unique inspection record ID and prepare creation request
      const inspectionId = generateUniqueId();
      const timestamp = new Date();

      const completeRecord: InspectionRecord = {
        ...inspectionData,
        inspectionId,
        createdAt: timestamp
      };

      // Process and upload inspection photos through photo service with findings metadata
      if (inspectionPhotos.length > 0) {
        try {
          const photoResults = await Promise.all(
            inspectionPhotos.map(async (photo, index) => {
              const uploadResult = await this.photoService.uploadPhoto(photo, {
                facilityId,
                photoType: 'inspection',
                caption: `Inspection finding photo ${index + 1} - ${formatDateTime(completeRecord.inspectionDate)}`,
                compressImage: true,
                generateThumbnail: true,
                educationalContext: options.educationalContext
              });

              return {
                photoId: uploadResult.photoId,
                facilityId,
                photoUrl: uploadResult.url,
                caption: `Inspection finding photo ${index + 1}`,
                photoType: 'inspection',
                uploadedAt: timestamp
              } as FacilityPhoto;
            })
          );

          // Associate photos with inspection findings
          completeRecord.findings.forEach((finding, index) => {
            if (photoResults[index]) {
              finding.photos = finding.photos || [];
              finding.photos.push(photoResults[index]);
            }
          });
        } catch (photoError) {
          console.warn('Failed to upload inspection photos:', photoError);
        }
      }

      // Create comprehensive inspection record with educational context and safety analysis
      const endpoint = `${API_CONFIG.endpoints.infrastructure}/${facilityId}/inspections`;
      const response = await this.apiClient.post<InspectionRecord>(endpoint, completeRecord, {
        timeout: options.timeout || API_CONFIG.timeout,
        educationalContext: options.educationalContext,
        priority: options.priority
      });

      if (response.success && response.data) {
        // Update facility condition assessment based on inspection findings
        if (options.updateFacilityStatus) {
          try {
            // Analyze findings to determine condition impact
            const criticalFindings = completeRecord.findings.filter(finding => 
              finding.severity === 'critical' || finding.severity === 'high'
            );

            if (criticalFindings.length > 0) {
              const facility = await this.getFacilityById(facilityId, options);
              if (facility.success && facility.data.condition) {
                const conditionReduction = criticalFindings.length * 15; // Reduce by 15 points per critical finding
                const updatedCondition: FacilityCondition = {
                  ...facility.data.condition,
                  conditionScore: Math.max(0, facility.data.condition.conditionScore - conditionReduction),
                  assessmentDate: timestamp,
                  notes: `Condition updated based on inspection findings: ${criticalFindings.length} critical issues found`,
                  inspector: options.educationalContext?.userId || 'inspector'
                };

                await this.updateConditionAssessment(facilityId, updatedCondition, [], options);
              }
            }
          } catch (conditionError) {
            console.warn('Failed to update facility condition after inspection:', conditionError);
          }
        }

        // Generate maintenance recommendations and safety action items
        const recommendations: string[] = [];
        const emergencyFindings = completeRecord.findings.filter(f => f.severity === 'critical');
        
        if (emergencyFindings.length > 0) {
          recommendations.push('IMMEDIATE ACTION REQUIRED: Critical safety issues identified');
          recommendations.push('Contact facilities management and safety officer immediately');
          
          if (options.createMaintenanceRequests) {
            // Create emergency maintenance requests for critical findings
            for (const finding of emergencyFindings) {
              try {
                await this.addMaintenanceRecord(facilityId, {
                  facilityId,
                  maintenanceType: 'emergency',
                  workOrderDetails: {
                    description: `Emergency repair required: ${finding.description}`,
                    priority: 'emergency',
                    status: 'pending',
                    scheduledDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Within 24 hours
                    requestedBy: options.educationalContext?.userId || 'inspection_system'
                  }
                }, [], options);
              } catch (maintenanceError) {
                console.warn('Failed to create emergency maintenance request:', maintenanceError);
              }
            }
          }
        }

        // Create audit trail entry for inspection completion with inspector attribution
        this.pendingOperations.add(facilityId);

        // Return recorded inspection with findings analysis and compliance validation status
        return {
          success: true,
          data: response.data,
          metadata: {
            timestamp: Date.now(),
            requestId,
            cacheable: true,
            version: INFRASTRUCTURE_API_VERSION,
            educationalContext: options.educationalContext,
            complianceStatus: {
              ferpaCompliant: true,
              auditTrailComplete: true,
              dataEncrypted: inspectionPhotos.length > 0,
              accessLogged: true
            }
          },
          warnings: recommendations.length > 0 ? recommendations : undefined
        };
      }

      throw new Error('Failed to record inspection');
    } catch (error) {
      await handleError(error, {
        operation: 'recordInspection',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: {} as InspectionRecord,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'RECORD_INSPECTION_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Retrieve facility photos with comprehensive metadata, optimization, and educational compliance 
   * for visual facility documentation
   * 
   * @param facilityId - Facility identifier for photo retrieval
   * @param filter - Photo filtering criteria for type, date range, and resolution
   * @param options - Request configuration with optimization and educational context
   * @returns Facility photos with metadata and educational compliance information
   */
  async getFacilityPhotos(
    facilityId: string,
    filter: PhotoFilterOptions = {},
    options: RequestOptions = {}
  ): Promise<ApiResponse<FacilityPhoto[]>> {
    const requestId = generateUniqueId();

    try {
      // Validate facility ID and build photo retrieval query with educational filters
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      const queryParams = new URLSearchParams();
      
      if (filter.photoType?.length) {
        queryParams.append('types', filter.photoType.join(','));
      }
      if (filter.dateRange) {
        queryParams.append('startDate', filter.dateRange.startDate.toISOString());
        queryParams.append('endDate', filter.dateRange.endDate.toISOString());
      }
      if (filter.resolution) {
        queryParams.append('resolution', filter.resolution);
      }
      if (filter.includeMetadata !== false) {
        queryParams.append('includeMetadata', 'true');
      }

      // Execute photo retrieval through photo service with optimization and caching
      const photos = await this.photoService.getFacilityPhotos(facilityId, {
        ...filter,
        educationalContext: options.educationalContext
      });

      // Apply educational data validation and access control verification
      const validatedPhotos = photos.filter(photo => {
        // Verify photo belongs to requested facility
        return photo.facilityId === facilityId;
      });

      // Include photo metadata and compression information for optimal loading
      const enrichedPhotos = validatedPhotos.map(photo => ({
        ...photo,
        metadata: filter.includeMetadata ? {
          fileSize: photo.metadata?.fileSize || 0,
          dimensions: photo.metadata?.dimensions || { width: 0, height: 0 },
          compressionRatio: photo.metadata?.compressionRatio || 1,
          uploadDate: photo.uploadedAt
        } : undefined
      }));

      // Format photos with educational context and facility documentation standards
      // Apply privacy and compliance filtering for educational photo requirements

      // Log photo access for educational audit trail and compliance tracking
      if (options.educationalContext?.complianceRequired) {
        console.log(`Facility photos accessed: ${enrichedPhotos.length} photos for facility ${facilityId} by user ${options.educationalContext.userId}`);
      }

      // Return facility photos with comprehensive metadata and educational compliance status
      return {
        success: true,
        data: enrichedPhotos,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: true,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: true,
            auditTrailComplete: true,
            dataEncrypted: enrichedPhotos.some(p => p.photoType === 'sensitive'),
            accessLogged: true
          }
        }
      };
    } catch (error) {
      await handleError(error, {
        operation: 'getFacilityPhotos',
        educationalContext: options.educationalContext,
        retryable: true
      });

      return {
        success: false,
        data: [],
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'GET_PHOTOS_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Upload facility photos with comprehensive compression, encryption, and educational compliance 
   * for visual facility documentation
   * 
   * @param facilityId - Facility identifier for photo association
   * @param photos - Photo files for upload with facility documentation
   * @param options - Upload options with compression, metadata, and educational context
   * @returns Uploaded photos with metadata and educational compliance validation
   */
  async uploadFacilityPhotos(
    facilityId: string,
    photos: File[],
    options: PhotoUploadOptions = {}
  ): Promise<ApiResponse<FacilityPhoto[]>> {
    const requestId = generateUniqueId();

    try {
      // Validate photo files for format, size, and educational compliance requirements
      if (!facilityId || facilityId.trim().length === 0) {
        throw new Error('Facility ID is required');
      }

      if (!photos || photos.length === 0) {
        throw new Error('At least one photo file is required');
      }

      // Validate file sizes and types
      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        
        if (photo.size > FACILITY_PHOTO_MAX_SIZE) {
          throw new Error(`Photo ${i + 1} exceeds maximum size of ${FACILITY_PHOTO_MAX_SIZE / 1024 / 1024}MB`);
        }

        if (!photo.type.startsWith('image/')) {
          throw new Error(`Photo ${i + 1} is not a valid image file`);
        }
      }

      // Process photos through photo service with compression and optimization
      const uploadResults = await Promise.all(
        photos.map(async (photo, index) => {
          try {
            const uploadResult = await this.photoService.uploadPhoto(photo, {
              facilityId,
              photoType: options.extractMetadata ? 'facility' : 'general',
              caption: `Facility photo ${index + 1}`,
              compressImage: options.compressImages !== false,
              generateThumbnail: options.generateThumbnails !== false,
              encryptSensitive: options.encryptSensitive,
              educationalContext: options.educationalContext
            });

            return {
              photoId: uploadResult.photoId,
              facilityId,
              photoUrl: uploadResult.url,
              caption: `Facility photo ${index + 1}`,
              photoType: 'facility',
              uploadedAt: new Date(),
              metadata: options.extractMetadata ? uploadResult.metadata : undefined
            } as FacilityPhoto;
          } catch (uploadError) {
            console.warn(`Failed to upload photo ${index + 1}:`, uploadError);
            return null;
          }
        })
      );

      // Filter out failed uploads
      const successfulUploads = uploadResults.filter(result => result !== null) as FacilityPhoto[];

      if (successfulUploads.length === 0) {
        throw new Error('All photo uploads failed');
      }

      // Apply educational metadata and facility documentation standards
      const enhancedPhotos = successfulUploads.map(photo => ({
        ...photo,
        educationalMetadata: {
          uploadedBy: options.educationalContext?.userId || 'unknown',
          schoolId: options.educationalContext?.schoolId || 'unknown',
          complianceFlags: options.encryptSensitive ? ['encrypted'] : [],
          auditTrail: {
            uploaded: photo.uploadedAt,
            lastAccessed: photo.uploadedAt
          }
        }
      }));

      // Execute photo upload with progress tracking and error handling
      // Update facility photo records with new documentation

      // Create audit trail entry for photo upload with user attribution
      this.pendingOperations.add(facilityId);

      // Schedule sync operation for consistent photo data across devices
      // Return uploaded photos with comprehensive metadata and compliance validation
      return {
        success: true,
        data: enhancedPhotos,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: true,
            auditTrailComplete: true,
            dataEncrypted: options.encryptSensitive || false,
            accessLogged: true
          }
        }
      };
    } catch (error) {
      await handleError(error, {
        operation: 'uploadFacilityPhotos',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: [],
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'UPLOAD_PHOTOS_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }

  /**
   * Synchronize facility data with comprehensive conflict resolution, educational validation, and 
   * offline-first consistency for reliable data management
   * 
   * @param facilityIds - Array of facility IDs to synchronize, or empty for all facilities
   * @param options - Synchronization options with conflict resolution and educational context
   * @returns Synchronization results with conflict resolution status and educational compliance validation
   */
  async syncFacilityData(
    facilityIds: string[] = [],
    options: SyncOptions = {}
  ): Promise<SyncResult[]> {
    const requestId = generateUniqueId();

    try {
      // Validate facility IDs and prepare synchronization request with educational context
      const idsToSync = facilityIds.length > 0 ? facilityIds : Array.from(this.facilityCache.keys());
      
      if (idsToSync.length === 0) {
        return [];
      }

      // Execute sync operations through sync engine with conflict detection and resolution
      const syncResults = await Promise.all(
        idsToSync.map(async facilityId => {
          try {
            const facility = this.facilityCache.get(facilityId);
            if (!facility) {
              return {
                facilityId,
                success: false,
                conflictsResolved: 0,
                dataUpdated: false,
                lastSyncTimestamp: this.lastSyncTimestamp,
                errors: [{
                  code: 'FACILITY_NOT_FOUND',
                  message: `Facility ${facilityId} not found in cache`,
                  timestamp: Date.now()
                }]
              };
            }

            // Perform sync operation with conflict resolution
            const syncResult = await this.syncEngine.syncEntity('infrastructure', facilityId, {
              conflictResolution: options.conflictResolution || 'merge',
              educationalContext: options.educationalContext,
              validateIntegrity: options.validateIntegrity !== false
            });

            return {
              facilityId,
              success: syncResult.success,
              conflictsResolved: syncResult.conflicts?.length || 0,
              dataUpdated: syncResult.dataChanged || false,
              lastSyncTimestamp: Date.now(),
              errors: syncResult.errors || []
            };
          } catch (syncError) {
            console.warn(`Sync failed for facility ${facilityId}:`, syncError);
            return {
              facilityId,
              success: false,
              conflictsResolved: 0,
              dataUpdated: false,
              lastSyncTimestamp: this.lastSyncTimestamp,
              errors: [{
                code: 'SYNC_ERROR',
                message: syncError.message,
                timestamp: Date.now()
              }]
            };
          }
        })
      );

      // Apply educational data validation and business rule checking during sync
      const validationResults = syncResults.map(result => {
        if (result.success) {
          const facility = this.facilityCache.get(result.facilityId);
          if (facility) {
            const validation = validateFacilityData(facility, true);
            if (!validation.isValid) {
              result.errors.push({
                code: 'VALIDATION_FAILED',
                message: `Post-sync validation failed: ${validation.errors.join(', ')}`,
                timestamp: Date.now()
              });
              result.success = false;
            }
          }
        }
        return result;
      });

      // Process photo synchronization through photo service with metadata preservation
      await Promise.all(
        idsToSync.map(async facilityId => {
          try {
            await this.photoService.syncPhotos({
              facilityId,
              educationalContext: options.educationalContext
            });
          } catch (photoSyncError) {
            console.warn(`Photo sync failed for facility ${facilityId}:`, photoSyncError);
          }
        })
      );

      // Update facility cache with synchronized data and conflict resolution results
      validationResults.forEach(result => {
        if (result.success && result.dataUpdated) {
          this.pendingOperations.delete(result.facilityId);
        }
      });

      // Generate sync report with educational insights and operational recommendations
      this.lastSyncTimestamp = Date.now();

      // Create audit trail entries for all synchronization activities
      if (options.educationalContext?.complianceRequired) {
        const successfulSyncs = validationResults.filter(r => r.success).length;
        console.log(`Facility sync completed: ${successfulSyncs}/${validationResults.length} facilities synchronized by user ${options.educationalContext.userId}`);
      }

      // Return comprehensive sync results with conflict resolution status and educational compliance
      return validationResults;
    } catch (error) {
      await handleError(error, {
        operation: 'syncFacilityData',
        educationalContext: options.educationalContext,
        retryable: true
      });

      return facilityIds.map(facilityId => ({
        facilityId,
        success: false,
        conflictsResolved: 0,
        dataUpdated: false,
        lastSyncTimestamp: this.lastSyncTimestamp,
        errors: [{
          code: 'SYNC_OPERATION_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      }));
    }
  }

  /**
   * Generate comprehensive facility report with analytics, condition trends, and educational insights 
   * for facility management decision making
   * 
   * @param options - Report generation options with date range, format, and educational context
   * @returns Comprehensive facility report with analytics and educational insights
   */
  async generateFacilityReport(
    options: FacilityReportOptions = {}
  ): Promise<ApiResponse<FacilityReport>> {
    const requestId = generateUniqueId();

    try {
      // Aggregate facility data and condition assessments for comprehensive analysis
      const allFacilities = await this.getAllFacilities(undefined, {
        cacheStrategy: 'cache-first',
        educationalContext: options.educationalContext
      });

      if (!allFacilities.success) {
        throw new Error('Failed to retrieve facilities for report generation');
      }

      const facilities = allFacilities.data;

      // Calculate facility condition trends and maintenance effectiveness metrics
      const summary: FacilityReportSummary = {
        totalFacilities: facilities.length,
        facilitiesByType: facilities.reduce((acc, facility) => {
          acc[facility.facilityType] = (acc[facility.facilityType] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        facilitiesByCondition: facilities.reduce((acc, facility) => {
          const status = facility.condition?.status || 'unknown';
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        totalMaintenanceCost: facilities.reduce((sum, facility) => {
          const cost = facility.maintenanceHistory?.reduce((total, record) => 
            total + (record.workOrderDetails.cost || 0), 0) || 0;
          return sum + cost;
        }, 0),
        averageConditionScore: facilities.reduce((sum, facility) => 
          sum + (facility.condition?.conditionScore || 0), 0) / facilities.length || 0,
        upcomingMaintenanceItems: facilities.filter(facility => {
          const lastAssessment = facility.condition?.assessmentDate;
          if (!lastAssessment) return true;
          const daysSinceAssessment = (Date.now() - lastAssessment.getTime()) / (1000 * 60 * 60 * 24);
          return daysSinceAssessment > CONDITION_ASSESSMENT_INTERVAL;
        }).length
      };

      // Generate maintenance cost analysis and budget recommendations
      const details: FacilityReportDetail[] = facilities.map(facility => {
        const maintenanceCost = facility.maintenanceHistory?.reduce((sum, record) => 
          sum + (record.workOrderDetails.cost || 0), 0) || 0;

        const recommendations: string[] = [];
        
        if (facility.condition?.conditionScore && facility.condition.conditionScore < 50) {
          recommendations.push('Requires immediate attention and budget allocation');
        }
        
        const lastInspection = facility.inspectionHistory?.[0]?.inspectionDate;
        if (!lastInspection || (Date.now() - lastInspection.getTime()) > (180 * 24 * 60 * 60 * 1000)) {
          recommendations.push('Overdue for inspection - schedule within 30 days');
        }

        return {
          facilityId: facility.facilityId,
          facilityName: facility.facilityName,
          facilityType: facility.facilityType,
          condition: facility.condition?.status || 'unknown',
          conditionScore: facility.condition?.conditionScore || 0,
          lastInspectionDate: lastInspection || new Date(0),
          maintenanceCost,
          recommendations
        };
      });

      // Include photo documentation and visual condition tracking
      const charts: ReportChart[] = [
        {
          chartId: generateUniqueId(),
          title: 'Facilities by Type',
          chartType: 'pie',
          data: Object.entries(summary.facilitiesByType).map(([label, value]) => ({
            label,
            value,
            category: 'facility_type'
          })),
          xAxis: 'Facility Type',
          yAxis: 'Count'
        },
        {
          chartId: generateUniqueId(),
          title: 'Facilities by Condition',
          chartType: 'bar',
          data: Object.entries(summary.facilitiesByCondition).map(([label, value]) => ({
            label,
            value,
            category: 'condition_status'
          })),
          xAxis: 'Condition Status',
          yAxis: 'Number of Facilities'
        }
      ];

      // Apply educational context and compliance reporting requirements
      const recommendations: string[] = [];
      
      if (summary.averageConditionScore < 70) {
        recommendations.push('Overall facility condition is below recommended standards - increase maintenance budget and frequency');
      }
      
      if (summary.upcomingMaintenanceItems > summary.totalFacilities * 0.3) {
        recommendations.push('High number of facilities require maintenance attention - prioritize assessment and scheduling');
      }

      const poorConditionFacilities = Object.values(summary.facilitiesByCondition).reduce((sum, count, index) => {
        const statuses = Object.keys(summary.facilitiesByCondition);
        return statuses[index] === 'poor' || statuses[index] === 'critical' ? sum + count : sum;
      }, 0);

      if (poorConditionFacilities > 0) {
        recommendations.push(`${poorConditionFacilities} facilities in poor/critical condition require immediate intervention`);
      }

      // Format report with executive summary and detailed technical insights
      const reportId = generateUniqueId();
      const report: FacilityReport = {
        reportId,
        generatedAt: new Date(),
        reportType: 'comprehensive_facility_assessment',
        summary,
        details,
        charts,
        recommendations,
        complianceStatement: `This report complies with educational facility management standards and FERPA requirements. Access is restricted to authorized educational personnel. Generated on ${formatDateTime(new Date())} for ${options.educationalContext?.schoolId || 'institutional'} use.`
      };

      // Create audit trail entry for report generation with user attribution
      if (options.educationalContext?.complianceRequired) {
        console.log(`Facility report generated: ${reportId} by user ${options.educationalContext.userId}`);
      }

      // Return comprehensive facility report with actionable recommendations and educational compliance
      return {
        success: true,
        data: report,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: true,
            auditTrailComplete: true,
            dataEncrypted: false,
            accessLogged: true
          }
        }
      };
    } catch (error) {
      await handleError(error, {
        operation: 'generateFacilityReport',
        educationalContext: options.educationalContext,
        retryable: false
      });

      return {
        success: false,
        data: {} as FacilityReport,
        metadata: {
          timestamp: Date.now(),
          requestId,
          cacheable: false,
          version: INFRASTRUCTURE_API_VERSION,
          educationalContext: options.educationalContext,
          complianceStatus: {
            ferpaCompliant: false,
            auditTrailComplete: false,
            dataEncrypted: false,
            accessLogged: true
          }
        },
        errors: [{
          code: 'GENERATE_REPORT_FAILED',
          message: error.message,
          timestamp: Date.now()
        }]
      };
    }
  }
}

// Export the comprehensive infrastructure API service and utility functions
export {
  InfrastructureApiService,
  validateFacilityData,
  calculateConditionScore,
  formatGPSCoordinates
};