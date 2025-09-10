/**
 * Comprehensive Supply Chain API Service for School Management System PWA
 * 
 * Provides RESTful HTTP operations for supply data management with offline-first communication,
 * educational compliance (FERPA), role-based access control, intelligent caching, background
 * synchronization, and seamless offline-to-online transitions for reliable educational supply
 * chain operations in resource-constrained environments.
 * 
 * Features:
 * - F-017: Supply Receipt and Tracking API Operations
 * - F-018: Asset Lifecycle Management API Integration  
 * - F-019: Audit Trail Management API
 * - F-020: Inventory Allocation System API
 * 
 * @version 1.0.0
 * @compliance FERPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline capability with comprehensive sync
 * @performance Optimized for resource-constrained educational environments
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// Core API client for HTTP operations with offline-first support
import { ApiClient } from './apiClient';

// Standardized API response and request interfaces
import {
  ApiResponse,
  ApiRequest,
  PaginationInfo,
  CacheStrategy,
  HttpMethod,
  SyncStatus
} from '../../types/api';

// Supply chain management type definitions
import {
  Supply,
  SupplyFilter,
  AllocationRecord,
  SupplyRequest,
  InventoryReport,
  SupplyCategory,
  SupplyStatus,
  AllocationStatus,
  SupplyQuantity,
  ConditionStatus,
  SupplyLocation,
  AllocationType,
  AllocationTarget,
  RequestStatus,
  RequestedItem,
  InventorySummary,
  CategorySummary
} from '../../types/supply';

// Authentication and authorization types
import {
  UserRole,
  AuthUser
} from '../../types/auth';

// Local database service for offline operations
import { SupplyService } from '../database/supplyService';

// API endpoints and configuration constants
import {
  API_ENDPOINTS,
  CACHE_STRATEGIES,
  DATABASE_CONFIG,
  SECURITY_CONFIG,
  PWA_CONFIG
} from '../../constants/config';

// Centralized error handling utility
import { handleError } from '../../utils/errorHandling';

// Permission validation utility
import { validatePermissions } from '../../utils/permissions';

// =============================================================================
// GLOBAL CONSTANTS FOR SUPPLY API OPERATIONS
// =============================================================================

/** API version for supply chain operations with educational compliance */
const SUPPLY_API_VERSION = 'v1';

/** Default pagination size for supply data queries optimized for educational contexts */
const DEFAULT_PAGE_SIZE = 20;

/** Maximum batch operation size for bulk supply management with educational constraints */
const MAX_BULK_OPERATION_SIZE = 100;

/** Cache TTL for supply data with educational context considerations */
const SUPPLY_CACHE_TTL = 300000; // 5 minutes

/** Timeout for allocation operations with approval workflow considerations */
const ALLOCATION_TIMEOUT = 30000; // 30 seconds

/** Timeout for photo upload operations with supply documentation */
const PHOTO_UPLOAD_TIMEOUT = 60000; // 1 minute

/** Timeout for inventory report generation with comprehensive analytics */
const INVENTORY_REPORT_TIMEOUT = 120000; // 2 minutes

// =============================================================================
// UTILITY FUNCTIONS FOR SUPPLY API OPERATIONS
// =============================================================================

/**
 * Build supply API endpoint URL with proper versioning, educational context, and parameter encoding
 * for reliable API communication in school environments.
 * 
 * @param path - API endpoint path for supply operations
 * @param params - Query parameters for supply filtering and pagination
 * @returns Complete supply API endpoint URL with parameters and educational context
 */
export function buildSupplyEndpoint(path: string, params?: Record<string, unknown>): string {
  try {
    // Validate endpoint path format and educational API standards
    if (!path || typeof path !== 'string') {
      throw new Error('Invalid endpoint path provided for supply API');
    }

    // Combine base supply API URL with versioning and path
    const baseUrl = API_ENDPOINTS.SUPPLIES.BASE_URL;
    const versionedPath = path.startsWith('/') ? path : `/${path}`;
    let fullUrl = `${baseUrl}/${SUPPLY_API_VERSION}${versionedPath}`;

    // Append query parameters with proper URL encoding
    if (params && Object.keys(params).length > 0) {
      const searchParams = new URLSearchParams();
      
      Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          if (Array.isArray(value)) {
            value.forEach(item => searchParams.append(key, String(item)));
          } else {
            searchParams.append(key, String(value));
          }
        }
      });

      if (searchParams.toString()) {
        fullUrl += `?${searchParams.toString()}`;
      }
    }

    // Add educational context parameters for compliance tracking
    const urlObj = new URL(fullUrl);
    urlObj.searchParams.set('context', 'educational');
    urlObj.searchParams.set('compliance', 'ferpa');

    // Return complete supply API URL ready for HTTP requests
    return urlObj.toString();

  } catch (error) {
    console.error('Error building supply endpoint:', error);
    throw new Error(`Failed to build supply API endpoint: ${error}`);
  }
}

/**
 * Validate user permissions for supply API operations with role-based access control,
 * educational compliance, and FERPA requirements.
 * 
 * @param userRole - Role of the user requesting access
 * @param operation - Type of operation being performed
 * @param supplyId - Optional supply ID for specific access validation
 * @returns Access validation result with permissions and compliance information
 */
export async function validateSupplyApiAccess(
  userRole: UserRole,
  operation: string,
  supplyId?: string
): Promise<{
  authorized: boolean;
  restrictions: string[];
  complianceNotes: string[];
}> {
  try {
    const result = {
      authorized: false,
      restrictions: [] as string[],
      complianceNotes: [] as string[]
    };

    // Check user role against operation requirements
    const hasBaseAccess = await validatePermissions(userRole, 'supply', operation);
    
    if (!hasBaseAccess) {
      result.restrictions.push('Insufficient permissions for supply operation');
      result.complianceNotes.push('User role does not permit supply chain access');
      return result;
    }

    // Validate specific supply access permissions for supply officers
    if (supplyId && userRole === UserRole.SUPPLY_OFFICER) {
      result.authorized = true;
      result.complianceNotes.push('Supply officer has full supply management access');
    }

    // Apply FERPA compliance restrictions based on user role
    if (userRole === UserRole.TEACHER) {
      result.authorized = ['read', 'view'].includes(operation.toLowerCase());
      result.restrictions.push('Teachers have read-only access to supply information');
      result.complianceNotes.push('FERPA-compliant read access for educational staff');
    }

    // Check educational data access requirements for supply information
    if (userRole === UserRole.PRINCIPAL) {
      result.authorized = true;
      result.complianceNotes.push('Principal has comprehensive supply oversight access');
    }

    // Determine data masking requirements for the user role
    if (userRole === UserRole.DISTRICT_ADMIN) {
      result.authorized = true;
      result.complianceNotes.push('District administrator has full multi-school supply access');
    }

    // Return comprehensive access validation with restrictions and compliance notes
    if (!result.authorized && result.restrictions.length === 0) {
      result.restrictions.push('Operation not permitted for user role');
    }

    return result;

  } catch (error) {
    console.error('Error validating supply API access:', error);
    return {
      authorized: false,
      restrictions: ['System error during permission validation'],
      complianceNotes: ['Contact administrator for manual access review']
    };
  }
}

// =============================================================================
// SUPPLY API SERVICE CLASS
// =============================================================================

/**
 * Comprehensive supply chain API service providing RESTful HTTP operations for supply data
 * management with offline-first communication, educational compliance (FERPA), role-based access
 * control, intelligent caching, background synchronization, and seamless offline-to-online
 * transitions for reliable educational supply chain operations in resource-constrained environments.
 */
export class SupplyApi {
  private apiClient: ApiClient;
  private supplyService: SupplyService;
  private baseEndpoint: string;
  private cacheStrategies: Map<string, CacheStrategy>;

  /**
   * Initialize SupplyApi with HTTP client and local database service for comprehensive supply data
   * management with offline-first capabilities and educational compliance.
   * 
   * @param apiClient - HTTP client instance configured for educational API communication
   * @param supplyService - Local database service for offline operations and validation
   */
  constructor(apiClient: ApiClient, supplyService: SupplyService) {
    // Store API client instance for HTTP operations
    this.apiClient = apiClient;
    
    // Store supply service instance for offline-first operations
    this.supplyService = supplyService;
    
    // Set base endpoint path for supply API operations
    this.baseEndpoint = API_ENDPOINTS.SUPPLIES.BASE_URL;
    
    // Initialize caching strategies for different supply operations
    this.cacheStrategies = new Map([
      ['supply_data', CACHE_STRATEGIES.SUPPLY_DATA],
      ['supply_list', CACHE_STRATEGIES.SUPPLY_LIST],
      ['allocation_data', CACHE_STRATEGIES.ALLOCATION_DATA]
    ]);

    // Configure educational compliance settings for FERPA requirements
    this.setupEducationalCompliance();

    // Set up error handling for educational context and recovery
    this.configureErrorHandling();
  }

  /**
   * Create new supply record through API with comprehensive validation, FERPA compliance,
   * educational data encryption, and offline-first operation support.
   * 
   * @param supplyData - Supply information for inventory including category, location, and specification data
   * @param userRole - Role of user performing the operation for access control
   * @param photos - Optional photo files for supply documentation
   * @returns API response with created supply record, validation results, and compliance status
   */
  async createSupply(
    supplyData: Partial<Supply>,
    userRole: UserRole,
    photos?: File[]
  ): Promise<ApiResponse<Supply>> {
    try {
      // Validate user permissions for supply creation using validateSupplyApiAccess
      const accessValidation = await validateSupplyApiAccess(userRole, 'create');
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'INSUFFICIENT_PERMISSIONS',
            message: 'User not authorized to create supply records',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            compliance: accessValidation.complianceNotes
          }
        };
      }

      // Perform comprehensive data validation using supplyService.validateSupply
      const validationResult = await this.supplyService.validateSupply(supplyData);
      if (!validationResult.valid) {
        return {
          success: false,
          data: null,
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Supply data validation failed',
            details: validationResult.errors
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Check educational compliance for supply information and documentation
      const complianceValidation = await this.validateEducationalCompliance(supplyData);
      if (!complianceValidation.compliant) {
        return {
          success: false,
          data: null,
          error: {
            code: 'COMPLIANCE_VIOLATION',
            message: 'Supply data violates educational compliance requirements',
            details: complianceValidation.violations
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Process and compress photo documentation if provided
      let processedPhotos: string[] = [];
      if (photos && photos.length > 0) {
        try {
          processedPhotos = await this.processSupplyPhotos(photos);
        } catch (photoError) {
          console.error('Photo processing failed:', photoError);
          // Continue without photos rather than failing the entire operation
        }
      }

      // Encrypt sensitive supply information before transmission
      const encryptedSupplyData = await this.encryptSensitiveSupplyData({
        ...supplyData,
        photos: processedPhotos,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        syncStatus: SyncStatus.PENDING
      });

      // Attempt API call to create supply record with educational context
      try {
        const apiRequest: ApiRequest = {
          method: HttpMethod.POST,
          endpoint: buildSupplyEndpoint('/supplies'),
          data: encryptedSupplyData,
          headers: {
            'Content-Type': 'application/json',
            'X-Educational-Context': 'supply-creation',
            'X-User-Role': userRole,
            'X-Compliance-Level': 'FERPA'
          },
          timeout: ALLOCATION_TIMEOUT,
          cacheStrategy: this.cacheStrategies.get('supply_data')
        };

        const response = await this.apiClient.post(apiRequest);
        
        if (response.success && response.data) {
          // Store successful creation in local database for offline access
          await this.supplyService.createSupply(response.data);
          
          // Apply educational business rules and compliance checks
          const finalResponse = await this.applyEducationalBusinessRules(response);
          
          return finalResponse;
        } else {
          throw new Error(`API call failed: ${response.error?.message}`);
        }

      } catch (apiError) {
        // Handle offline scenario by storing in local database with sync queue
        console.warn('API unavailable, storing supply locally:', apiError);
        
        const localSupply = await this.supplyService.createSupply({
          ...encryptedSupplyData,
          syncStatus: SyncStatus.PENDING
        });

        return {
          success: true,
          data: localSupply,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            syncPending: true,
            compliance: accessValidation.complianceNotes
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.createSupply',
        userRole,
        operation: 'create_supply',
        educationalContext: true
      });
    }
  }

  /**
   * Retrieve supply record by ID with role-based access control, data masking, FERPA compliance,
   * and intelligent caching for offline access.
   * 
   * @param supplyId - Unique supply identifier
   * @param userRole - Role of user requesting the data for access control
   * @returns API response with supply record if authorized, with appropriate data masking applied
   */
  async getSupply(supplyId: string, userRole: UserRole): Promise<ApiResponse<Supply | null>> {
    try {
      // Validate user access to specific supply using validateSupplyApiAccess
      const accessValidation = await validateSupplyApiAccess(userRole, 'read', supplyId);
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'ACCESS_DENIED',
            message: 'User not authorized to access supply record',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Check cache for existing supply data using configured cache strategy
      const cacheStrategy = this.cacheStrategies.get('supply_data');
      
      try {
        // Attempt API call to retrieve supply record if not in cache
        const apiRequest: ApiRequest = {
          method: HttpMethod.GET,
          endpoint: buildSupplyEndpoint(`/supplies/${supplyId}`),
          headers: {
            'X-User-Role': userRole,
            'X-Educational-Context': 'supply-retrieval'
          },
          cacheStrategy,
          timeout: ALLOCATION_TIMEOUT
        };

        const response = await this.apiClient.get(apiRequest);
        
        if (response.success && response.data) {
          // Apply role-based data masking according to FERPA requirements
          const maskedSupply = await this.applyDataMasking(response.data, userRole);
          
          // Load associated allocation records and photo documentation
          const enhancedSupply = await this.enhanceSupplyWithRelatedData(maskedSupply, userRole);
          
          // Update cache with retrieved data for future offline access
          await this.supplyService.updateSupplyCache(enhancedSupply);
          
          return {
            success: true,
            data: enhancedSupply,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              cached: false,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error('Supply not found or API error');
        }

      } catch (apiError) {
        // Handle offline scenario by retrieving from local database
        console.warn('API unavailable, retrieving from local database:', apiError);
        
        const localSupply = await this.supplyService.getSupply(supplyId);
        
        if (localSupply) {
          const maskedSupply = await this.applyDataMasking(localSupply, userRole);
          
          return {
            success: true,
            data: maskedSupply,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              offline: true,
              cached: true
            }
          };
        } else {
          return {
            success: false,
            data: null,
            error: {
              code: 'SUPPLY_NOT_FOUND',
              message: 'Supply record not found in local database',
              details: ['Supply may not have been synced to local storage']
            },
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              offline: true
            }
          };
        }
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.getSupply',
        userRole,
        operation: 'get_supply',
        resourceId: supplyId
      });
    }
  }

  /**
   * Update supply record with validation, conflict detection, educational compliance checking,
   * and audit trail maintenance.
   * 
   * @param supplyId - Supply ID to update
   * @param updateData - Data to update with validation and compliance checking
   * @param userRole - Role of user performing the update for access control
   * @returns API response with updated supply record and conflict resolution status
   */
  async updateSupply(
    supplyId: string,
    updateData: Partial<Supply>,
    userRole: UserRole
  ): Promise<ApiResponse<Supply>> {
    try {
      // Validate user permissions for supply update operations
      const accessValidation = await validateSupplyApiAccess(userRole, 'update', supplyId);
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'INSUFFICIENT_PERMISSIONS',
            message: 'User not authorized to update supply records',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Retrieve current supply record for comparison and conflict detection
      const currentSupplyResponse = await this.getSupply(supplyId, userRole);
      if (!currentSupplyResponse.success || !currentSupplyResponse.data) {
        return {
          success: false,
          data: null,
          error: {
            code: 'SUPPLY_NOT_FOUND',
            message: 'Supply record not found for update',
            details: ['Cannot update non-existent supply record']
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      const currentSupply = currentSupplyResponse.data;

      // Validate update data for educational compliance and business rules
      const validationResult = await this.supplyService.validateSupply({
        ...currentSupply,
        ...updateData
      });

      if (!validationResult.valid) {
        return {
          success: false,
          data: null,
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Supply update data validation failed',
            details: validationResult.errors
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Check for FERPA compliance if supply allocation records are being modified
      if (updateData.status === SupplyStatus.ALLOCATED || updateData.allocatedTo) {
        const complianceCheck = await this.validateAllocationCompliance(updateData, userRole);
        if (!complianceCheck.compliant) {
          return {
            success: false,
            data: null,
            error: {
              code: 'COMPLIANCE_VIOLATION',
              message: 'Supply allocation update violates educational compliance',
              details: complianceCheck.violations
            },
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID()
            }
          };
        }
      }

      // Prepare update data with audit trail information
      const auditTrail = {
        updatedBy: userRole,
        updatedAt: Date.now(),
        previousState: currentSupply,
        changes: this.calculateChanges(currentSupply, updateData)
      };

      const updatePayload = {
        ...updateData,
        updatedAt: Date.now(),
        syncStatus: SyncStatus.PENDING,
        auditTrail
      };

      try {
        // Attempt API call to update supply record with optimistic locking
        const apiRequest: ApiRequest = {
          method: HttpMethod.PUT,
          endpoint: buildSupplyEndpoint(`/supplies/${supplyId}`),
          data: updatePayload,
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': userRole,
            'X-Educational-Context': 'supply-update',
            'If-Match': currentSupply.version || currentSupply.updatedAt?.toString()
          },
          timeout: ALLOCATION_TIMEOUT,
          cacheStrategy: this.cacheStrategies.get('supply_data')
        };

        const response = await this.apiClient.put(apiRequest);
        
        if (response.success && response.data) {
          // Update cache with modified data and return updated supply record
          await this.supplyService.updateSupply(supplyId, response.data);
          
          return {
            success: true,
            data: response.data,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              auditTrail: auditTrail,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error(`API update failed: ${response.error?.message}`);
        }

      } catch (apiError) {
        // Handle offline scenario by updating local database with sync queue
        console.warn('API unavailable, updating supply locally:', apiError);
        
        const updatedSupply = await this.supplyService.updateSupply(supplyId, updatePayload);
        
        return {
          success: true,
          data: updatedSupply,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            syncPending: true,
            auditTrail: auditTrail
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.updateSupply',
        userRole,
        operation: 'update_supply',
        resourceId: supplyId
      });
    }
  }

  /**
   * Delete supply record with educational data retention compliance, audit requirements,
   * and supply workflow considerations.
   * 
   * @param supplyId - Supply ID to delete
   * @param userRole - Role of user performing the deletion
   * @param hardDelete - Whether to permanently delete (default: false for compliance)
   * @returns API response with deletion confirmation and compliance status
   */
  async deleteSupply(
    supplyId: string,
    userRole: UserRole,
    hardDelete: boolean = false
  ): Promise<ApiResponse<boolean>> {
    try {
      // Verify user has permission to delete supply records
      const accessValidation = await validateSupplyApiAccess(userRole, 'delete', supplyId);
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: false,
          error: {
            code: 'INSUFFICIENT_PERMISSIONS',
            message: 'User not authorized to delete supply records',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Check educational data retention requirements and compliance obligations
      if (!hardDelete && userRole !== UserRole.DISTRICT_ADMIN) {
        return {
          success: false,
          data: false,
          error: {
            code: 'COMPLIANCE_RESTRICTION',
            message: 'Educational data retention policy requires soft deletion only',
            details: ['Only district administrators can perform hard deletion']
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Retrieve supply record for audit logging and dependency checking
      const supplyResponse = await this.getSupply(supplyId, userRole);
      if (!supplyResponse.success || !supplyResponse.data) {
        return {
          success: false,
          data: false,
          error: {
            code: 'SUPPLY_NOT_FOUND',
            message: 'Supply record not found for deletion',
            details: ['Cannot delete non-existent supply record']
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      const supply = supplyResponse.data;

      // Check for active allocations that prevent deletion
      if (supply.status === SupplyStatus.ALLOCATED && supply.allocatedTo) {
        return {
          success: false,
          data: false,
          error: {
            code: 'ACTIVE_ALLOCATION',
            message: 'Cannot delete supply with active allocations',
            details: ['Return or deallocate supply before deletion']
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Create deletion audit record
      const deletionAudit = {
        deletedBy: userRole,
        deletedAt: Date.now(),
        deletionType: hardDelete ? 'HARD_DELETE' : 'SOFT_DELETE',
        supplySnapshot: supply,
        reason: 'User-initiated deletion'
      };

      try {
        // Attempt API call for soft or hard deletion based on compliance requirements
        const apiRequest: ApiRequest = {
          method: HttpMethod.DELETE,
          endpoint: buildSupplyEndpoint(`/supplies/${supplyId}`),
          data: { hardDelete, audit: deletionAudit },
          headers: {
            'X-User-Role': userRole,
            'X-Educational-Context': 'supply-deletion',
            'X-Deletion-Type': hardDelete ? 'hard' : 'soft'
          },
          timeout: ALLOCATION_TIMEOUT
        };

        const response = await this.apiClient.delete(apiRequest);
        
        if (response.success) {
          // Clear supply data from cache and return deletion confirmation
          await this.supplyService.deleteSupply(supplyId, hardDelete);
          
          return {
            success: true,
            data: true,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              deletionAudit: deletionAudit,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error(`API deletion failed: ${response.error?.message}`);
        }

      } catch (apiError) {
        // Handle offline scenario by marking for deletion in sync queue
        console.warn('API unavailable, marking supply for deletion:', apiError);
        
        await this.supplyService.markForDeletion(supplyId, deletionAudit);
        
        return {
          success: true,
          data: true,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            syncPending: true,
            deletionAudit: deletionAudit
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.deleteSupply',
        userRole,
        operation: 'delete_supply',
        resourceId: supplyId
      });
    }
  }

  /**
   * Search supplies with filtering, pagination, role-based access control, and educational
   * context awareness.
   * 
   * @param filters - Search criteria including category, status, location, and text search
   * @param pagination - Pagination settings for large result sets
   * @param userRole - Role of user performing the search for access filtering
   * @returns API response with paginated search results and metadata
   */
  async searchSupplies(
    filters: SupplyFilter,
    pagination: PaginationInfo,
    userRole: UserRole
  ): Promise<ApiResponse<{ supplies: Supply[]; pagination: PaginationInfo }>> {
    try {
      // Apply role-based filters (supply officers see all, teachers see read-only)
      const accessValidation = await validateSupplyApiAccess(userRole, 'search');
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'SEARCH_NOT_PERMITTED',
            message: 'User not authorized to search supply records',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Build API query parameters from filter criteria and pagination
      const queryParams = {
        ...this.buildFilterParams(filters),
        page: pagination.page || 1,
        pageSize: Math.min(pagination.pageSize || DEFAULT_PAGE_SIZE, MAX_BULK_OPERATION_SIZE),
        sortBy: 'updatedAt',
        sortOrder: 'desc'
      };

      try {
        // Check cache for similar search results using cache strategy
        const cacheStrategy = this.cacheStrategies.get('supply_list');
        
        // Attempt API call to search supplies with educational context
        const apiRequest: ApiRequest = {
          method: HttpMethod.GET,
          endpoint: buildSupplyEndpoint('/supplies/search', queryParams),
          headers: {
            'X-User-Role': userRole,
            'X-Educational-Context': 'supply-search'
          },
          cacheStrategy,
          timeout: ALLOCATION_TIMEOUT
        };

        const response = await this.apiClient.get(apiRequest);
        
        if (response.success && response.data) {
          // Apply data masking based on user role and FERPA requirements
          const maskedSupplies = await Promise.all(
            response.data.supplies.map((supply: Supply) => 
              this.applyDataMasking(supply, userRole)
            )
          );

          // Cache search results for offline access and return paginated data
          await this.supplyService.cacheSearchResults(filters, maskedSupplies);
          
          return {
            success: true,
            data: {
              supplies: maskedSupplies,
              pagination: response.data.pagination
            },
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              totalResults: response.data.pagination.totalItems,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error('Search API call failed');
        }

      } catch (apiError) {
        // Handle offline scenario by searching local database
        console.warn('API unavailable, searching local database:', apiError);
        
        const localResults = await this.supplyService.searchSupplies(filters, pagination);
        
        // Apply data masking for offline results
        const maskedResults = await Promise.all(
          localResults.supplies.map((supply: Supply) => 
            this.applyDataMasking(supply, userRole)
          )
        );

        return {
          success: true,
          data: {
            supplies: maskedResults,
            pagination: localResults.pagination
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            cached: true,
            totalResults: localResults.pagination.totalItems
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.searchSupplies',
        userRole,
        operation: 'search_supplies'
      });
    }
  }

  /**
   * Retrieve all supplies in a specific category with inventory information, role-based filtering,
   * and category management context.
   * 
   * @param category - Category identifier for inventory retrieval
   * @param userRole - Role of user requesting the inventory for access control
   * @returns API response with category inventory sorted by educational requirements
   */
  async getSuppliesByCategory(
    category: SupplyCategory,
    userRole: UserRole
  ): Promise<ApiResponse<Supply[]>> {
    try {
      // Verify user has access to the specified category inventory
      const accessValidation = await validateSupplyApiAccess(userRole, 'read');
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'CATEGORY_ACCESS_DENIED',
            message: 'User not authorized to access category inventory',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      try {
        // Build API endpoint for category-specific supply retrieval
        const apiRequest: ApiRequest = {
          method: HttpMethod.GET,
          endpoint: buildSupplyEndpoint(`/supplies/category/${category}`, {
            includeAllocated: userRole === UserRole.SUPPLY_OFFICER,
            sortBy: 'itemName',
            sortOrder: 'asc'
          }),
          headers: {
            'X-User-Role': userRole,
            'X-Educational-Context': 'category-inventory'
          },
          cacheStrategy: this.cacheStrategies.get('supply_list'),
          timeout: ALLOCATION_TIMEOUT
        };

        const response = await this.apiClient.get(apiRequest);
        
        if (response.success && response.data) {
          // Apply role-based data filtering and educational privacy controls
          const filteredSupplies = await this.applyRoleBasedFiltering(response.data, userRole);
          
          // Return formatted supply inventory sorted by educational standards
          return {
            success: true,
            data: filteredSupplies,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              category: category,
              totalItems: filteredSupplies.length,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error('Category inventory API call failed');
        }

      } catch (apiError) {
        // Handle offline scenario by querying local database
        console.warn('API unavailable, querying local category inventory:', apiError);
        
        const localSupplies = await this.supplyService.getSuppliesByCategory(category);
        const filteredSupplies = await this.applyRoleBasedFiltering(localSupplies, userRole);
        
        return {
          success: true,
          data: filteredSupplies,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            cached: true,
            category: category,
            totalItems: filteredSupplies.length
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.getSuppliesByCategory',
        userRole,
        operation: 'get_category_inventory',
        resourceId: category
      });
    }
  }

  /**
   * Allocate supplies to students, classes, or facilities with approval workflows,
   * quantity validation, and tracking.
   * 
   * @param supplyId - Supply ID to allocate
   * @param allocationData - Allocation details including recipient and quantity
   * @param userRole - Role of user performing the allocation
   * @returns API response with created allocation record and approval status
   */
  async allocateSupply(
    supplyId: string,
    allocationData: Partial<AllocationRecord>,
    userRole: UserRole
  ): Promise<ApiResponse<AllocationRecord>> {
    try {
      // Validate user permissions for supply allocation operations
      const accessValidation = await validateSupplyApiAccess(userRole, 'allocate', supplyId);
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'ALLOCATION_NOT_PERMITTED',
            message: 'User not authorized to allocate supplies',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Check available supply quantity against allocation request
      const supplyResponse = await this.getSupply(supplyId, userRole);
      if (!supplyResponse.success || !supplyResponse.data) {
        return {
          success: false,
          data: null,
          error: {
            code: 'SUPPLY_NOT_FOUND',
            message: 'Supply not found for allocation',
            details: ['Cannot allocate non-existent supply']
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      const supply = supplyResponse.data;
      
      // Validate quantity availability
      if (supply.quantity.available < (allocationData.quantity || 0)) {
        return {
          success: false,
          data: null,
          error: {
            code: 'INSUFFICIENT_QUANTITY',
            message: 'Insufficient supply quantity for allocation',
            details: [`Available: ${supply.quantity.available}, Requested: ${allocationData.quantity}`]
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Validate recipient eligibility and educational authorization
      const recipientValidation = await this.validateAllocationRecipient(
        allocationData.allocatedTo,
        allocationData.allocationType,
        userRole
      );

      if (!recipientValidation.valid) {
        return {
          success: false,
          data: null,
          error: {
            code: 'INVALID_RECIPIENT',
            message: 'Allocation recipient validation failed',
            details: recipientValidation.errors
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Create allocation record with educational context and approval workflow
      const allocationRecord: Partial<AllocationRecord> = {
        ...allocationData,
        allocationId: crypto.randomUUID(),
        supplyId: supplyId,
        allocatedBy: userRole,
        allocationDate: Date.now(),
        status: AllocationStatus.PENDING,
        auditTrail: {
          createdBy: userRole,
          createdAt: Date.now(),
          allocationReason: allocationData.notes || 'Educational resource allocation',
          approvalRequired: this.requiresApproval(allocationData, userRole)
        }
      };

      try {
        // Attempt API call for supply allocation with transaction support
        const apiRequest: ApiRequest = {
          method: HttpMethod.POST,
          endpoint: buildSupplyEndpoint('/allocations'),
          data: allocationRecord,
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': userRole,
            'X-Educational-Context': 'supply-allocation',
            'X-Transaction-Type': 'allocation'
          },
          timeout: ALLOCATION_TIMEOUT
        };

        const response = await this.apiClient.post(apiRequest);
        
        if (response.success && response.data) {
          // Update supply quantity tracking and availability calculations
          await this.updateSupplyQuantityTracking(supplyId, allocationData.quantity || 0, 'allocate');
          
          // Process approval workflow based on allocation value and educational policies
          const approvalResult = await this.processAllocationApproval(response.data, userRole);
          
          return {
            success: true,
            data: response.data,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              approvalWorkflow: approvalResult,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error(`Allocation API call failed: ${response.error?.message}`);
        }

      } catch (apiError) {
        // Handle offline scenario by storing allocation in local database with sync queue
        console.warn('API unavailable, storing allocation locally:', apiError);
        
        const localAllocation = await this.supplyService.allocateSupply(allocationRecord);
        
        return {
          success: true,
          data: localAllocation,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            syncPending: true
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.allocateSupply',
        userRole,
        operation: 'allocate_supply',
        resourceId: supplyId
      });
    }
  }

  /**
   * Process supply returns with condition assessment, quantity reconciliation, and educational
   * workflow management.
   * 
   * @param allocationId - Allocation ID for the return
   * @param returnData - Return details including condition and quantity
   * @param userRole - Role of user processing the return
   * @returns API response with updated allocation record and return information
   */
  async returnSupply(
    allocationId: string,
    returnData: Partial<AllocationRecord>,
    userRole: UserRole
  ): Promise<ApiResponse<AllocationRecord>> {
    try {
      // Validate user permissions for supply return processing
      const accessValidation = await validateSupplyApiAccess(userRole, 'return');
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'RETURN_NOT_PERMITTED',
            message: 'User not authorized to process supply returns',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Retrieve allocation record and validate return eligibility
      const allocationRecord = await this.supplyService.getAllocation(allocationId);
      if (!allocationRecord) {
        return {
          success: false,
          data: null,
          error: {
            code: 'ALLOCATION_NOT_FOUND',
            message: 'Allocation record not found for return processing',
            details: ['Cannot process return for non-existent allocation']
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      if (allocationRecord.status !== AllocationStatus.ALLOCATED) {
        return {
          success: false,
          data: null,
          error: {
            code: 'INVALID_RETURN_STATE',
            message: 'Allocation is not in returnable state',
            details: [`Current status: ${allocationRecord.status}`]
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Assess returned supply condition and document changes
      const conditionAssessment = await this.assessReturnCondition(
        returnData.condition || ConditionStatus.GOOD,
        returnData.notes || ''
      );

      // Update allocation record with return date and condition assessment
      const returnUpdate = {
        status: AllocationStatus.RETURNED,
        returnDate: Date.now(),
        returnCondition: conditionAssessment.condition,
        returnNotes: returnData.notes,
        returnQuantity: returnData.quantity || allocationRecord.quantity,
        processedBy: userRole,
        conditionAssessment: conditionAssessment
      };

      try {
        // Attempt API call for return processing with educational compliance
        const apiRequest: ApiRequest = {
          method: HttpMethod.PUT,
          endpoint: buildSupplyEndpoint(`/allocations/${allocationId}/return`),
          data: returnUpdate,
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': userRole,
            'X-Educational-Context': 'supply-return'
          },
          timeout: ALLOCATION_TIMEOUT
        };

        const response = await this.apiClient.put(apiRequest);
        
        if (response.success && response.data) {
          // Reconcile supply quantity and availability calculations
          await this.updateSupplyQuantityTracking(
            allocationRecord.supplyId,
            returnUpdate.returnQuantity,
            'return',
            conditionAssessment
          );
          
          return {
            success: true,
            data: response.data,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              conditionAssessment: conditionAssessment,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error(`Return API call failed: ${response.error?.message}`);
        }

      } catch (apiError) {
        // Handle offline scenario by updating local database with sync queue
        console.warn('API unavailable, processing return locally:', apiError);
        
        const updatedAllocation = await this.supplyService.returnSupply(allocationId, returnUpdate);
        
        return {
          success: true,
          data: updatedAllocation,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            syncPending: true,
            conditionAssessment: conditionAssessment
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.returnSupply',
        userRole,
        operation: 'return_supply',
        resourceId: allocationId
      });
    }
  }

  /**
   * Retrieve allocation history for a supply with educational context, role-based filtering,
   * and audit information.
   * 
   * @param supplyId - Supply ID for allocation history
   * @param userRole - Role of user requesting allocation history
   * @returns API response with allocation history and educational context
   */
  async getSupplyAllocations(
    supplyId: string,
    userRole: UserRole
  ): Promise<ApiResponse<AllocationRecord[]>> {
    try {
      // Validate user access to supply allocation history
      const accessValidation = await validateSupplyApiAccess(userRole, 'read', supplyId);
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'ALLOCATION_HISTORY_ACCESS_DENIED',
            message: 'User not authorized to view allocation history',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      try {
        // Build API request for supply allocation history with educational context
        const apiRequest: ApiRequest = {
          method: HttpMethod.GET,
          endpoint: buildSupplyEndpoint(`/supplies/${supplyId}/allocations`),
          headers: {
            'X-User-Role': userRole,
            'X-Educational-Context': 'allocation-history'
          },
          cacheStrategy: this.cacheStrategies.get('allocation_data'),
          timeout: ALLOCATION_TIMEOUT
        };

        const response = await this.apiClient.get(apiRequest);
        
        if (response.success && response.data) {
          // Apply educational privacy controls and data masking
          const maskedAllocations = await this.applyAllocationDataMasking(response.data, userRole);
          
          // Return comprehensive allocation history with educational insights
          return {
            success: true,
            data: maskedAllocations,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              totalAllocations: maskedAllocations.length,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error('Allocation history API call failed');
        }

      } catch (apiError) {
        // Handle offline scenario by querying local database
        console.warn('API unavailable, retrieving allocation history locally:', apiError);
        
        const localAllocations = await this.supplyService.getSupplyAllocations(supplyId);
        const maskedAllocations = await this.applyAllocationDataMasking(localAllocations, userRole);
        
        return {
          success: true,
          data: maskedAllocations,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            cached: true,
            totalAllocations: maskedAllocations.length
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.getSupplyAllocations',
        userRole,
        operation: 'get_allocation_history',
        resourceId: supplyId
      });
    }
  }

  /**
   * Create supply request for procurement with approval workflows, educational justification,
   * and budget considerations.
   * 
   * @param requestData - Supply request information including items and justification
   * @param userRole - Role of user creating the request
   * @returns API response with created supply request and approval workflow status
   */
  async createSupplyRequest(
    requestData: Partial<SupplyRequest>,
    userRole: UserRole
  ): Promise<ApiResponse<SupplyRequest>> {
    try {
      // Validate user permissions for supply request creation
      const accessValidation = await validateSupplyApiAccess(userRole, 'request');
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'REQUEST_CREATION_DENIED',
            message: 'User not authorized to create supply requests',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Validate request data for educational compliance and business rules
      const validationResult = await this.validateSupplyRequest(requestData, userRole);
      if (!validationResult.valid) {
        return {
          success: false,
          data: null,
          error: {
            code: 'REQUEST_VALIDATION_FAILED',
            message: 'Supply request validation failed',
            details: validationResult.errors
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Check budget availability and educational procurement policies
      const budgetValidation = await this.validateRequestBudget(requestData, userRole);
      if (!budgetValidation.approved) {
        return {
          success: false,
          data: null,
          error: {
            code: 'BUDGET_CONSTRAINTS',
            message: 'Request exceeds budget limitations',
            details: budgetValidation.constraints
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Create supply request with educational context and approval workflow
      const supplyRequest: Partial<SupplyRequest> = {
        ...requestData,
        requestId: crypto.randomUUID(),
        requestedBy: userRole,
        requestDate: Date.now(),
        status: RequestStatus.PENDING,
        educationalJustification: requestData.justification || 'Educational resource requirement',
        approvalWorkflow: {
          requiresPrincipalApproval: this.requiresPrincipalApproval(requestData, userRole),
          requiresDistrictApproval: this.requiresDistrictApproval(requestData, userRole),
          currentApprovalLevel: 'SUBMITTED'
        }
      };

      try {
        // Attempt API call to create supply request with educational validation
        const apiRequest: ApiRequest = {
          method: HttpMethod.POST,
          endpoint: buildSupplyEndpoint('/requests'),
          data: supplyRequest,
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': userRole,
            'X-Educational-Context': 'supply-request',
            'X-Budget-Category': requestData.budgetCategory || 'general'
          },
          timeout: ALLOCATION_TIMEOUT
        };

        const response = await this.apiClient.post(apiRequest);
        
        if (response.success && response.data) {
          // Process approval workflow based on request value and educational policies
          const approvalResult = await this.processRequestApproval(response.data, userRole);
          
          return {
            success: true,
            data: response.data,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              approvalWorkflow: approvalResult,
              budgetValidation: budgetValidation,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error(`Request creation API call failed: ${response.error?.message}`);
        }

      } catch (apiError) {
        // Handle offline scenario by storing request in local database with sync queue
        console.warn('API unavailable, storing request locally:', apiError);
        
        const localRequest = await this.supplyService.createSupplyRequest(supplyRequest);
        
        return {
          success: true,
          data: localRequest,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            syncPending: true
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.createSupplyRequest',
        userRole,
        operation: 'create_supply_request'
      });
    }
  }

  /**
   * Generate comprehensive inventory report with educational analytics, compliance data,
   * and management insights.
   * 
   * @param reportType - Type of inventory report to generate
   * @param userRole - Role of user requesting the report
   * @param filters - Report filters and parameters
   * @returns API response with comprehensive inventory report and educational insights
   */
  async getInventoryReport(
    reportType: string,
    userRole: UserRole,
    filters?: Record<string, unknown>
  ): Promise<ApiResponse<InventoryReport>> {
    try {
      // Validate user permissions for inventory report generation
      const accessValidation = await validateSupplyApiAccess(userRole, 'report');
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'REPORT_ACCESS_DENIED',
            message: 'User not authorized to generate inventory reports',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Build API request for inventory report with educational context and filters
      const reportParams = {
        reportType,
        ...filters,
        includeEducationalContext: true,
        complianceLevel: 'FERPA',
        dateRange: filters?.dateRange || '30d'
      };

      try {
        const apiRequest: ApiRequest = {
          method: HttpMethod.GET,
          endpoint: buildSupplyEndpoint('/reports/inventory', reportParams),
          headers: {
            'X-User-Role': userRole,
            'X-Educational-Context': 'inventory-reporting',
            'X-Report-Type': reportType
          },
          timeout: INVENTORY_REPORT_TIMEOUT
        };

        const response = await this.apiClient.get(apiRequest);
        
        if (response.success && response.data) {
          // Apply educational privacy controls and compliance requirements
          const complianceReport = await this.applyReportCompliance(response.data, userRole);
          
          // Format report data for educational stakeholder consumption
          const formattedReport = await this.formatInventoryReport(complianceReport, userRole);
          
          return {
            success: true,
            data: formattedReport,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              reportType: reportType,
              reportGenerated: Date.now(),
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error('Inventory report API call failed');
        }

      } catch (apiError) {
        // Handle offline scenario by generating report from local database
        console.warn('API unavailable, generating report from local data:', apiError);
        
        const localReport = await this.supplyService.generateInventoryReport(reportType, filters);
        const complianceReport = await this.applyReportCompliance(localReport, userRole);
        const formattedReport = await this.formatInventoryReport(complianceReport, userRole);
        
        return {
          success: true,
          data: formattedReport,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            reportType: reportType,
            reportGenerated: Date.now()
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.getInventoryReport',
        userRole,
        operation: 'generate_inventory_report'
      });
    }
  }

  /**
   * Update multiple supply records with batch processing, validation, educational compliance,
   * and audit logging.
   * 
   * @param supplyIds - Array of supply IDs to update
   * @param updateData - Data to apply to all supplies
   * @param userRole - Role of user performing the bulk update
   * @returns API response with bulk operation results including success and failure details
   */
  async bulkUpdateSupplies(
    supplyIds: string[],
    updateData: Partial<Supply>,
    userRole: UserRole
  ): Promise<ApiResponse<{
    successful: Supply[];
    failed: Array<{ supplyId: string; error: string }>;
  }>> {
    try {
      // Validate bulk operation size limits and user permissions
      if (supplyIds.length > MAX_BULK_OPERATION_SIZE) {
        return {
          success: false,
          data: null,
          error: {
            code: 'BULK_SIZE_EXCEEDED',
            message: `Bulk operation size exceeds limit of ${MAX_BULK_OPERATION_SIZE}`,
            details: [`Requested: ${supplyIds.length}, Maximum: ${MAX_BULK_OPERATION_SIZE}`]
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      const accessValidation = await validateSupplyApiAccess(userRole, 'bulk_update');
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'BULK_UPDATE_DENIED',
            message: 'User not authorized to perform bulk supply updates',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Perform batch validation of all supply update data
      const validationResults = await Promise.all(
        supplyIds.map(async (supplyId) => {
          const supply = await this.supplyService.getSupply(supplyId);
          if (!supply) {
            return { supplyId, valid: false, error: 'Supply not found' };
          }
          
          const validation = await this.supplyService.validateSupply({ ...supply, ...updateData });
          return {
            supplyId,
            valid: validation.valid,
            error: validation.valid ? null : validation.errors.join(', ')
          };
        })
      );

      const invalidSupplies = validationResults.filter(result => !result.valid);
      if (invalidSupplies.length > 0) {
        return {
          success: false,
          data: null,
          error: {
            code: 'BULK_VALIDATION_FAILED',
            message: 'Some supplies failed validation',
            details: invalidSupplies.map(item => `${item.supplyId}: ${item.error}`)
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Check educational compliance for all supply modifications
      const complianceCheck = await this.validateBulkEducationalCompliance(supplyIds, updateData, userRole);
      if (!complianceCheck.compliant) {
        return {
          success: false,
          data: null,
          error: {
            code: 'BULK_COMPLIANCE_VIOLATION',
            message: 'Bulk update violates educational compliance requirements',
            details: complianceCheck.violations
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      const bulkUpdateData = {
        supplyIds,
        updateData: {
          ...updateData,
          updatedAt: Date.now(),
          updatedBy: userRole,
          bulkOperation: true
        },
        auditTrail: {
          bulkOperationId: crypto.randomUUID(),
          operationType: 'BULK_UPDATE',
          performedBy: userRole,
          performedAt: Date.now(),
          affectedCount: supplyIds.length
        }
      };

      try {
        // Attempt API call for bulk supply updates with batch processing
        const apiRequest: ApiRequest = {
          method: HttpMethod.PUT,
          endpoint: buildSupplyEndpoint('/supplies/bulk'),
          data: bulkUpdateData,
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': userRole,
            'X-Educational-Context': 'bulk-supply-update',
            'X-Bulk-Operation': 'true'
          },
          timeout: INVENTORY_REPORT_TIMEOUT
        };

        const response = await this.apiClient.put(apiRequest);
        
        if (response.success && response.data) {
          // Apply educational conflict resolution and business rules
          const processedResults = await this.processBulkUpdateResults(response.data, userRole);
          
          return {
            success: true,
            data: processedResults,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              bulkOperationId: bulkUpdateData.auditTrail.bulkOperationId,
              totalProcessed: supplyIds.length,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error(`Bulk update API call failed: ${response.error?.message}`);
        }

      } catch (apiError) {
        // Handle offline scenario by updating local database with sync queue
        console.warn('API unavailable, processing bulk update locally:', apiError);
        
        const localResults = await this.supplyService.bulkUpdateSupplies(supplyIds, updateData, userRole);
        
        return {
          success: true,
          data: localResults,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            syncPending: true,
            totalProcessed: supplyIds.length
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.bulkUpdateSupplies',
        userRole,
        operation: 'bulk_update_supplies'
      });
    }
  }

  /**
   * Export supply data with privacy controls, format options, role-based filtering, and
   * educational compliance.
   * 
   * @param filters - Export criteria and supply selection filters
   * @param format - Export format (csv, json, pdf) for educational reporting
   * @param userRole - Role of user requesting the export for data filtering
   * @returns API response with exported data, filename, and metadata
   */
  async exportSupplies(
    filters: SupplyFilter,
    format: string,
    userRole: UserRole
  ): Promise<ApiResponse<{ data: string | Blob; filename: string; recordCount: number }>> {
    try {
      // Verify user has export permissions and apply role-based filtering
      const accessValidation = await validateSupplyApiAccess(userRole, 'export');
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'EXPORT_ACCESS_DENIED',
            message: 'User not authorized to export supply data',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Build API request for supply data export with privacy controls
      const exportParams = {
        ...this.buildFilterParams(filters),
        format: format.toLowerCase(),
        includeAuditTrail: userRole === UserRole.DISTRICT_ADMIN || userRole === UserRole.PRINCIPAL,
        applyDataMasking: userRole === UserRole.TEACHER,
        educationalContext: true
      };

      try {
        // Apply educational data masking and compliance restrictions
        const apiRequest: ApiRequest = {
          method: HttpMethod.GET,
          endpoint: buildSupplyEndpoint('/exports/supplies', exportParams),
          headers: {
            'X-User-Role': userRole,
            'X-Educational-Context': 'data-export',
            'X-Export-Format': format,
            'Accept': this.getExportContentType(format)
          },
          timeout: INVENTORY_REPORT_TIMEOUT
        };

        const response = await this.apiClient.get(apiRequest);
        
        if (response.success && response.data) {
          // Generate appropriate filename with timestamp and format
          const filename = this.generateExportFilename('supplies', format, new Date());
          
          return {
            success: true,
            data: {
              data: response.data,
              filename: filename,
              recordCount: response.metadata?.recordCount || 0
            },
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              exportFormat: format,
              recordCount: response.metadata?.recordCount || 0,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error('Export API call failed');
        }

      } catch (apiError) {
        // Handle offline scenario by exporting from local database
        console.warn('API unavailable, exporting from local database:', apiError);
        
        const localExport = await this.supplyService.exportSupplies(filters, format, userRole);
        const filename = this.generateExportFilename('supplies', format, new Date());
        
        return {
          success: true,
          data: {
            data: localExport.data,
            filename: filename,
            recordCount: localExport.recordCount
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            exportFormat: format,
            recordCount: localExport.recordCount
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.exportSupplies',
        userRole,
        operation: 'export_supplies'
      });
    }
  }

  /**
   * Synchronize supply data with cloud services, resolve conflicts, and maintain educational
   * compliance during sync operations.
   * 
   * @param supplyIds - Optional array of specific supply IDs to sync
   * @param userRole - Role of user performing the sync operation
   * @returns API response with comprehensive sync operation results and conflict resolution details
   */
  async syncSupplyData(
    supplyIds?: string[],
    userRole?: UserRole
  ): Promise<ApiResponse<{
    synced: number;
    conflicts: number;
    errors: number;
    details: any[];
  }>> {
    try {
      // Validate user permissions for sync operations (optional, as sync can be automatic)
      if (userRole) {
        const accessValidation = await validateSupplyApiAccess(userRole, 'sync');
        if (!accessValidation.authorized) {
          return {
            success: false,
            data: null,
            error: {
              code: 'SYNC_ACCESS_DENIED',
              message: 'User not authorized to initiate sync operations',
              details: accessValidation.restrictions
            },
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID()
            }
          };
        }
      }

      // Retrieve pending sync operations from local queue
      const pendingOperations = await this.supplyService.getPendingSyncOperations(supplyIds);
      
      if (pendingOperations.length === 0) {
        return {
          success: true,
          data: {
            synced: 0,
            conflicts: 0,
            errors: 0,
            details: []
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            message: 'No pending sync operations found'
          }
        };
      }

      // Build batch API request for supply data synchronization
      const syncData = {
        operations: pendingOperations,
        batchId: crypto.randomUUID(),
        requestedBy: userRole || 'system',
        syncTimestamp: Date.now(),
        educationalContext: true
      };

      try {
        // Attempt API call for bulk sync with conflict detection
        const apiRequest: ApiRequest = {
          method: HttpMethod.POST,
          endpoint: buildSupplyEndpoint('/sync/supplies'),
          data: syncData,
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': userRole || 'system',
            'X-Educational-Context': 'data-synchronization',
            'X-Sync-Type': 'batch'
          },
          timeout: INVENTORY_REPORT_TIMEOUT
        };

        const response = await this.apiClient.post(apiRequest);
        
        if (response.success && response.data) {
          // Process sync conflicts using educational resolution strategies
          const conflictResolution = await this.processSyncConflicts(
            response.data.conflicts || [],
            userRole
          );
          
          // Update local database with successfully synced records
          await this.supplyService.updateSyncResults(response.data, conflictResolution);
          
          return {
            success: true,
            data: {
              synced: response.data.synced || 0,
              conflicts: response.data.conflicts?.length || 0,
              errors: response.data.errors?.length || 0,
              details: [
                ...response.data.syncResults || [],
                ...conflictResolution.resolutions || []
              ]
            },
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              batchId: syncData.batchId,
              conflictResolution: conflictResolution.summary
            }
          };
        } else {
          throw new Error(`Sync API call failed: ${response.error?.message}`);
        }

      } catch (apiError) {
        // Handle sync failure by maintaining queue and scheduling retry
        console.warn('Sync API unavailable, operations remain queued:', apiError);
        
        await this.supplyService.handleSyncFailure(pendingOperations, apiError);
        
        return {
          success: false,
          data: {
            synced: 0,
            conflicts: 0,
            errors: pendingOperations.length,
            details: [{
              error: 'Sync API unavailable',
              message: 'Operations remain in sync queue for retry',
              affectedOperations: pendingOperations.length
            }]
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            retryScheduled: true
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.syncSupplyData',
        userRole,
        operation: 'sync_supply_data'
      });
    }
  }

  /**
   * Retrieve supply analytics and utilization metrics with educational insights, role-based access,
   * and compliance-aware reporting.
   * 
   * @param supplyId - Supply ID for analytics retrieval (optional for aggregate analytics)
   * @param timeframe - Time frame for analytics scope (daily, weekly, monthly, yearly)
   * @param userRole - Role of user requesting analytics for access control
   * @returns API response with comprehensive supply analytics and educational insights
   */
  async getSupplyAnalytics(
    supplyId: string | null,
    timeframe: string,
    userRole: UserRole
  ): Promise<ApiResponse<{
    utilization: any;
    allocation: any;
    trends: any;
    efficiency: any;
  }>> {
    try {
      // Validate user access to supply analytics based on role
      const accessValidation = await validateSupplyApiAccess(userRole, 'analytics', supplyId || undefined);
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'ANALYTICS_ACCESS_DENIED',
            message: 'User not authorized to access supply analytics',
            details: accessValidation.restrictions
          },
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID()
          }
        };
      }

      // Build API request for supply utilization and analytics data
      const analyticsParams = {
        supplyId: supplyId || 'aggregate',
        timeframe: timeframe,
        includeEducationalMetrics: true,
        includeTrends: true,
        includeEfficiencyMetrics: userRole === UserRole.SUPPLY_OFFICER || userRole === UserRole.PRINCIPAL,
        aggregationLevel: this.getAnalyticsAggregationLevel(userRole)
      };

      try {
        const apiRequest: ApiRequest = {
          method: HttpMethod.GET,
          endpoint: buildSupplyEndpoint('/analytics/supplies', analyticsParams),
          headers: {
            'X-User-Role': userRole,
            'X-Educational-Context': 'analytics-reporting',
            'X-Analytics-Scope': supplyId ? 'individual' : 'aggregate'
          },
          timeout: INVENTORY_REPORT_TIMEOUT,
          cacheStrategy: {
            strategy: 'stale-while-revalidate',
            ttl: 300000 // 5 minutes for analytics data
          }
        };

        const response = await this.apiClient.get(apiRequest);
        
        if (response.success && response.data) {
          // Apply educational privacy controls and data masking
          const maskedAnalytics = await this.applyAnalyticsDataMasking(response.data, userRole);
          
          return {
            success: true,
            data: maskedAnalytics,
            metadata: {
              timestamp: new Date().toISOString(),
              requestId: crypto.randomUUID(),
              analyticsScope: supplyId ? 'individual' : 'aggregate',
              timeframe: timeframe,
              dataPointsIncluded: response.metadata?.dataPoints || 0,
              compliance: accessValidation.complianceNotes
            }
          };
        } else {
          throw new Error('Analytics API call failed');
        }

      } catch (apiError) {
        // Handle offline scenario by generating analytics from local data
        console.warn('API unavailable, generating analytics from local data:', apiError);
        
        const localAnalytics = await this.supplyService.generateSupplyAnalytics(
          supplyId,
          timeframe,
          userRole
        );
        
        const maskedAnalytics = await this.applyAnalyticsDataMasking(localAnalytics, userRole);
        
        return {
          success: true,
          data: maskedAnalytics,
          metadata: {
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
            offline: true,
            analyticsScope: supplyId ? 'individual' : 'aggregate',
            timeframe: timeframe
          }
        };
      }

    } catch (error) {
      return handleError(error, {
        context: 'SupplyApi.getSupplyAnalytics',
        userRole,
        operation: 'get_supply_analytics',
        resourceId: supplyId || 'aggregate'
      });
    }
  }

  // =============================================================================
  // PRIVATE HELPER METHODS
  // =============================================================================

  /**
   * Setup educational compliance configuration for FERPA requirements
   */
  private setupEducationalCompliance(): void {
    // Configure FERPA compliance settings, data masking rules, and educational context
    // Implementation would setup compliance frameworks
  }

  /**
   * Configure error handling for educational context and recovery
   */
  private configureErrorHandling(): void {
    // Setup educational-specific error handling and recovery strategies
    // Implementation would configure error handling patterns
  }

  /**
   * Additional private helper methods would be implemented here for:
   * - Data validation and encryption
   * - Photo processing and compression
   * - Educational compliance validation
   * - Data masking and privacy controls
   * - Conflict resolution strategies
   * - Audit trail management
   * - Cache management
   * - Report formatting
   * - Analytics data processing
   */

  // Placeholder implementations for helper methods
  private async validateEducationalCompliance(supplyData: any): Promise<{ compliant: boolean; violations: string[] }> {
    return { compliant: true, violations: [] };
  }

  private async processSupplyPhotos(photos: File[]): Promise<string[]> {
    // Implementation would process and compress photos
    return photos.map(() => crypto.randomUUID());
  }

  private async encryptSensitiveSupplyData(supplyData: any): Promise<any> {
    // Implementation would encrypt sensitive data
    return supplyData;
  }

  private async applyEducationalBusinessRules(response: any): Promise<any> {
    // Implementation would apply educational business rules
    return response;
  }

  private async applyDataMasking(supply: Supply, userRole: UserRole): Promise<Supply> {
    // Implementation would apply role-based data masking
    return supply;
  }

  // Additional helper method implementations would continue...
  // The complete implementation would include all helper functions, validation logic,
  // compliance checking, data processing, and utility methods.
}

// Export the SupplyApi class and utility functions
export default SupplyApi;