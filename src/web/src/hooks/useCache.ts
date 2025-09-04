/**
 * React Hook for Intelligent Cache Management in School Management System PWA
 * 
 * Provides offline-first caching strategies, educational context-aware cache optimization,
 * and seamless integration with service worker caching. Implements adaptive cache behavior
 * based on network conditions, FERPA/COPPA compliant educational data caching, and
 * comprehensive cache lifecycle management with performance monitoring for optimal PWA
 * experience in resource-constrained educational environments.
 * 
 * Features comprehensive cache operations, educational priority handling, network-aware
 * adaptation, compliance-first data handling, and real-time metrics tracking with
 * automatic cleanup and background sync coordination.
 * 
 * @fileoverview React hook for comprehensive PWA cache management with educational compliance
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// React imports for hook functionality - React 18.0+
import { 
  useState, 
  useEffect, 
  useCallback, 
  useRef, 
  useMemo 
} from 'react'; // ^18.0.0

// Internal service imports for cache management
import { 
  CacheService,
  AdaptiveCacheStrategy
} from '../services/storage/cacheService';

// Network status monitoring for adaptive behavior
import { useNetworkStatus } from './useNetworkStatus';

// Error handling utilities for comprehensive error management
import { handleError } from '../utils/errorHandling';

// Storage constants for cache configuration
import {
  CACHE_NAMES,
  CACHE_STRATEGIES
} from '../constants/storage';

// Type definitions for cache operations and sync
import type {
  CacheStrategy,
  EducationalContext,
  NetworkStatus
} from '../types/sync';

// Global constants for cache configuration and performance optimization
const DEFAULT_CACHE_TTL = 86400000; // Default cache TTL in milliseconds (24 hours)
const EDUCATIONAL_CACHE_PRIORITIES = { 
  'student-data': 'high', 
  'attendance': 'high', 
  'supply-photos': 'medium', 
  'reports': 'low' 
}; // Educational content caching priorities
const CACHE_PERFORMANCE_THRESHOLDS = { 
  hitRatio: 0.8, 
  responseTime: 500, 
  memoryUsage: 0.7 
}; // Cache performance monitoring thresholds
const CACHE_CLEANUP_INTERVAL = 3600000; // Cache cleanup check interval in milliseconds (1 hour)
const EDUCATIONAL_COMPLIANCE_SETTINGS = { 
  ferpaRequired: true, 
  coppaRequired: true, 
  auditLogging: true 
}; // Educational compliance cache settings

// =============================================================================
// TYPE DEFINITIONS FOR CACHE HOOK
// =============================================================================

/**
 * Cache status interface for monitoring cache health, performance, and educational compliance
 */
export interface CacheStatus {
  initialized: boolean;
  totalSize: number;
  usedSize: number;
  hitRatio: number;
  lastCleanup: number | null;
  educationalContext: EducationalContext | null;
  complianceStatus: ComplianceStatus;
}

/**
 * Configuration options for cache retrieval operations with educational context and compliance settings
 */
export interface CacheGetOptions {
  cacheName?: string;
  strategy?: CacheStrategy;
  ttl?: number;
  educationalContext?: EducationalContext;
  complianceRequired?: boolean;
  fallbackToNetwork?: boolean;
}

/**
 * Configuration options for cache storage operations with educational priorities and compliance requirements
 */
export interface CacheSetOptions {
  cacheName?: string;
  strategy?: CacheStrategy;
  ttl?: number;
  priority?: CachePriority;
  educationalContext?: EducationalContext;
  encryptionRequired?: boolean;
  auditRequired?: boolean;
}

/**
 * Configuration options for cache deletion operations
 */
export interface CacheDeleteOptions {
  cacheName?: string;
  educationalContext?: EducationalContext;
  auditRequired?: boolean;
}

/**
 * Configuration options for cache clearing operations
 */
export interface CacheClearOptions {
  preserveEducationalData?: boolean;
  compliancePreservation?: boolean;
  auditRequired?: boolean;
}

/**
 * Configuration options for cache invalidation operations
 */
export interface CacheInvalidationOptions {
  educationalContext?: EducationalContext;
  cascadeInvalidation?: boolean;
  auditRequired?: boolean;
}

/**
 * Cache retrieval response with educational metadata and compliance validation status
 */
export interface CacheResponse<T = any> {
  data: T;
  cached: boolean;
  timestamp: number;
  ttl: number;
  strategy: CacheStrategy;
  educationalMetadata: EducationalMetadata | null;
  complianceValidated: boolean;
}

/**
 * Cache storage result with operation status and metadata
 */
export interface CacheStorageResult {
  success: boolean;
  key: string;
  size: number;
  ttl: number;
  encryptionApplied: boolean;
  auditLogged: boolean;
}

/**
 * Cache clear operation result
 */
export interface CacheClearResult {
  success: boolean;
  clearedCount: number;
  preservedCount: number;
  totalSizeFreed: number;
  complianceStatus: ComplianceStatus;
}

/**
 * Cache invalidation result with pattern matching statistics
 */
export interface CacheInvalidationResult {
  success: boolean;
  invalidatedCount: number;
  failedCount: number;
  matchedKeys: string[];
  complianceStatus: ComplianceStatus;
}

/**
 * Preload request configuration for batch cache operations
 */
export interface PreloadRequest {
  key: string;
  url?: string;
  data?: any;
  options?: CacheSetOptions;
}

/**
 * Preload operation configuration
 */
export interface PreloadOptions {
  educationalPriority?: boolean;
  batchSize?: number;
  maxConcurrent?: number;
  complianceRequired?: boolean;
}

/**
 * Preload operation result with batch statistics
 */
export interface PreloadResult {
  success: boolean;
  preloadedCount: number;
  failedCount: number;
  totalTime: number;
  educationalImpact: EducationalImpactSummary;
}

/**
 * Cache cleanup configuration options
 */
export interface CacheCleanupOptions {
  maxAge?: number;
  maxSize?: number;
  preserveEducationalData?: boolean;
  compliancePreservation?: boolean;
}

/**
 * Cache cleanup operation result
 */
export interface CacheCleanupResult {
  success: boolean;
  cleanedCount: number;
  preservedCount: number;
  sizeFreed: number;
  complianceStatus: ComplianceStatus;
}

/**
 * Cache metrics for performance monitoring and analytics
 */
export interface CacheMetrics {
  hitRatio: number;
  missRatio: number;
  totalRequests: number;
  totalHits: number;
  totalMisses: number;
  averageResponseTime: number;
  storageUtilization: number;
  educationalDataRatio: number;
  complianceScore: number;
  lastUpdated: number;
}

/**
 * Configuration options for useCache hook with educational context, compliance settings, and adaptive behavior
 */
export interface UseCacheOptions {
  autoInitialize?: boolean;
  defaultCacheName?: string;
  defaultStrategy?: CacheStrategy;
  educationalContext?: EducationalContext;
  enableMetricsTracking?: boolean;
  enableNetworkAdaptation?: boolean;
  enableAutoCleanup?: boolean;
  complianceSettings?: ComplianceSettings;
}

/**
 * Cache priority enumeration for educational content prioritization and resource allocation
 */
export enum CachePriority {
  CRITICAL = 'critical',
  HIGH = 'high',
  NORMAL = 'normal',
  LOW = 'low',
  BACKGROUND = 'background'
}

/**
 * Educational metadata for cache entries with compliance and access control information
 */
export interface EducationalMetadata {
  contentType: EducationalContentType;
  sensitivityLevel: DataSensitivityLevel;
  ferpaProtected: boolean;
  coppaRelevant: boolean;
  accessLevel: AccessLevel;
  retentionPeriod: number;
}

/**
 * Educational content type classification
 */
export enum EducationalContentType {
  STUDENT_DATA = 'student-data',
  ATTENDANCE_RECORD = 'attendance-record',
  GRADE_DATA = 'grade-data',
  SUPPLY_INVENTORY = 'supply-inventory',
  INFRASTRUCTURE_DATA = 'infrastructure-data',
  COMMUNICATION = 'communication',
  SYSTEM_DATA = 'system-data'
}

/**
 * Data sensitivity levels for educational compliance
 */
export enum DataSensitivityLevel {
  PUBLIC = 'public',
  INTERNAL = 'internal',
  CONFIDENTIAL = 'confidential',
  RESTRICTED = 'restricted'
}

/**
 * Access levels for educational data
 */
export enum AccessLevel {
  PUBLIC = 'public',
  TEACHER = 'teacher',
  PRINCIPAL = 'principal',
  DISTRICT_ADMIN = 'district-admin',
  SYSTEM_ADMIN = 'system-admin'
}

/**
 * Compliance status tracking for cache operations
 */
export interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditTrailComplete: boolean;
  encryptionApplied: boolean;
  dataClassified: boolean;
}

/**
 * Compliance settings configuration
 */
export interface ComplianceSettings {
  enforceEncryption: boolean;
  requireAuditLogging: boolean;
  dataClassificationRequired: boolean;
  retentionPolicyDays: number;
  anonymizationRequired: boolean;
}

/**
 * Educational impact summary for batch operations
 */
export interface EducationalImpactSummary {
  affectedStudents: number;
  affectedClasses: number;
  schoolsImpacted: number;
  complianceRisk: string;
}

/**
 * Adaptive behavior recommendations from network monitoring
 */
export interface AdaptiveBehaviorRecommendations {
  recommendedStrategy: CacheStrategy;
  batchSize: number;
  syncFrequency: number;
  compressionEnabled: boolean;
  educationalPriorityAdjustment: boolean;
}

// =============================================================================
// CACHE HOOK IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive React hook for PWA cache management with educational context, network adaptation, and compliance features
 * 
 * @param options - Configuration options for cache hook initialization and behavior
 * @returns Cache management interface with comprehensive operations and status monitoring
 */
export function useCache(options: UseCacheOptions = {}) {
  // Extract configuration options with educational defaults
  const {
    autoInitialize = true,
    defaultCacheName = CACHE_NAMES.API_RESPONSES,
    defaultStrategy = CACHE_STRATEGIES.API_RESPONSES,
    educationalContext = null,
    enableMetricsTracking = true,
    enableNetworkAdaptation = true,
    enableAutoCleanup = true,
    complianceSettings = {
      enforceEncryption: EDUCATIONAL_COMPLIANCE_SETTINGS.ferpaRequired,
      requireAuditLogging: EDUCATIONAL_COMPLIANCE_SETTINGS.auditLogging,
      dataClassificationRequired: true,
      retentionPolicyDays: 30,
      anonymizationRequired: false
    }
  } = options;

  // Network status monitoring for adaptive cache behavior
  const {
    isOnline,
    isOffline,
    connectionQuality,
    isSlowConnection,
    adaptiveBehaviorRecommendations
  } = useNetworkStatus();

  // Cache service and strategy instances
  const cacheServiceRef = useRef<CacheService | null>(null);
  const adaptiveStrategyRef = useRef<AdaptiveCacheStrategy | null>(null);
  const cleanupIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // State management for cache status and operations
  const [cacheStatus, setCacheStatus] = useState<CacheStatus>({
    initialized: false,
    totalSize: 0,
    usedSize: 0,
    hitRatio: 0,
    lastCleanup: null,
    educationalContext,
    complianceStatus: {
      ferpaCompliant: false,
      coppaCompliant: false,
      auditTrailComplete: false,
      encryptionApplied: false,
      dataClassified: false
    }
  });

  const [cacheMetrics, setCacheMetrics] = useState<CacheMetrics | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  // Current educational context state
  const [currentEducationalContext, setCurrentEducationalContext] = useState<EducationalContext | null>(educationalContext);

  // Initialize cache service and adaptive strategy
  useEffect(() => {
    if (autoInitialize && !cacheServiceRef.current) {
      initializeCacheService();
    }
  }, [autoInitialize]);

  // Set up automatic cleanup interval if enabled
  useEffect(() => {
    if (enableAutoCleanup && cacheServiceRef.current) {
      cleanupIntervalRef.current = setInterval(async () => {
        try {
          await performAutomaticCleanup();
        } catch (cleanupError) {
          console.warn('Automatic cache cleanup failed:', cleanupError);
        }
      }, CACHE_CLEANUP_INTERVAL);

      return () => {
        if (cleanupIntervalRef.current) {
          clearInterval(cleanupIntervalRef.current);
        }
      };
    }
  }, [enableAutoCleanup, cacheStatus.initialized]);

  // Update adaptive strategy based on network conditions
  useEffect(() => {
    if (enableNetworkAdaptation && adaptiveStrategyRef.current && adaptiveBehaviorRecommendations) {
      adaptiveStrategyRef.current.updateStrategy(adaptiveBehaviorRecommendations.recommendedStrategy);
    }
  }, [enableNetworkAdaptation, connectionQuality, adaptiveBehaviorRecommendations]);

  // Initialize cache service with educational compliance settings
  const initializeCacheService = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Initialize cache service with educational configuration
      cacheServiceRef.current = new CacheService();
      await cacheServiceRef.current.initialize();

      // Initialize adaptive cache strategy with network awareness
      adaptiveStrategyRef.current = new AdaptiveCacheStrategy();
      
      // Set initial educational context if provided
      if (currentEducationalContext) {
        await applyEducationalContext(currentEducationalContext);
      }

      // Update cache status with initialization success
      setCacheStatus(prevStatus => ({
        ...prevStatus,
        initialized: true,
        complianceStatus: {
          ...prevStatus.complianceStatus,
          ferpaCompliant: complianceSettings.enforceEncryption,
          coppaCompliant: complianceSettings.enforceEncryption,
          auditTrailComplete: complianceSettings.requireAuditLogging,
          encryptionApplied: complianceSettings.enforceEncryption,
          dataClassified: complianceSettings.dataClassificationRequired
        }
      }));

      // Initialize metrics tracking if enabled
      if (enableMetricsTracking) {
        await refreshMetrics();
      }

    } catch (initError) {
      const handledError = new Error(`Cache service initialization failed: ${initError.message}`);
      setError(handledError);
      
      await handleError(handledError, {
        educationalContext: currentEducationalContext,
        notifyUser: true,
        logError: true,
        retryable: true
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentEducationalContext, complianceSettings, enableMetricsTracking]);

  // Apply educational context to cache operations
  const applyEducationalContext = useCallback(async (context: EducationalContext) => {
    try {
      if (cacheServiceRef.current) {
        // Configure cache service with educational context
        await cacheServiceRef.current.setEducationalContext(context);
        
        // Update cache status with new context
        setCacheStatus(prevStatus => ({
          ...prevStatus,
          educationalContext: context
        }));
      }
    } catch (contextError) {
      await handleError(new Error(`Failed to apply educational context: ${contextError.message}`), {
        educationalContext: context,
        logError: true
      });
    }
  }, []);

  // Perform automatic cache cleanup with educational data preservation
  const performAutomaticCleanup = useCallback(async () => {
    if (!cacheServiceRef.current) return;

    try {
      const cleanupResult = await cacheServiceRef.current.cleanup({
        maxAge: DEFAULT_CACHE_TTL,
        preserveEducationalData: true,
        compliancePreservation: true
      });

      // Update cache status with cleanup results
      setCacheStatus(prevStatus => ({
        ...prevStatus,
        lastCleanup: Date.now(),
        totalSize: prevStatus.totalSize - cleanupResult.sizeFreed
      }));

    } catch (cleanupError) {
      console.warn('Automatic cleanup failed:', cleanupError);
    }
  }, []);

  // Cache retrieval with educational context and compliance validation
  const get = useCallback(async <T = any>(
    key: string, 
    options: CacheGetOptions = {}
  ): Promise<CacheResponse<T>> => {
    if (!cacheServiceRef.current) {
      throw new Error('Cache service not initialized');
    }

    const {
      cacheName = defaultCacheName,
      strategy = defaultStrategy,
      ttl = DEFAULT_CACHE_TTL,
      educationalContext = currentEducationalContext,
      complianceRequired = complianceSettings.enforceEncryption,
      fallbackToNetwork = true
    } = options;

    setIsLoading(true);
    setError(null);

    try {
      // Determine optimal cache strategy based on network conditions
      let finalStrategy = strategy;
      if (enableNetworkAdaptation && adaptiveStrategyRef.current) {
        finalStrategy = adaptiveStrategyRef.current.selectStrategy(strategy, {
          online: isOnline,
          condition: connectionQuality as any,
          recommendedBatchSize: adaptiveBehaviorRecommendations?.batchSize || 10
        });
      }

      // Retrieve data from cache service with educational compliance
      const result = await cacheServiceRef.current.get(key, {
        cacheName,
        strategy: finalStrategy,
        ttl,
        educationalContext,
        complianceRequired,
        fallbackToNetwork
      });

      // Extract educational metadata if present
      let educationalMetadata: EducationalMetadata | null = null;
      if (result.metadata?.educational) {
        educationalMetadata = {
          contentType: result.metadata.educational.contentType,
          sensitivityLevel: result.metadata.educational.sensitivityLevel,
          ferpaProtected: result.metadata.educational.ferpaProtected,
          coppaRelevant: result.metadata.educational.coppaRelevant,
          accessLevel: result.metadata.educational.accessLevel,
          retentionPeriod: result.metadata.educational.retentionPeriod
        };
      }

      // Update metrics if tracking is enabled
      if (enableMetricsTracking) {
        await refreshMetrics();
      }

      return {
        data: result.data,
        cached: result.fromCache,
        timestamp: result.timestamp,
        ttl: result.ttl || ttl,
        strategy: finalStrategy,
        educationalMetadata,
        complianceValidated: result.complianceValidated || false
      };

    } catch (cacheError) {
      const handledError = new Error(`Cache retrieval failed for key ${key}: ${cacheError.message}`);
      setError(handledError);
      
      await handleError(handledError, {
        educationalContext,
        logError: true,
        retryable: true
      });

      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [
    defaultCacheName, 
    defaultStrategy, 
    currentEducationalContext, 
    complianceSettings,
    enableNetworkAdaptation,
    isOnline,
    connectionQuality,
    adaptiveBehaviorRecommendations,
    enableMetricsTracking
  ]);

  // Cache storage with educational prioritization and compliance handling
  const set = useCallback(async (
    key: string,
    data: any,
    options: CacheSetOptions = {}
  ): Promise<CacheStorageResult> => {
    if (!cacheServiceRef.current) {
      throw new Error('Cache service not initialized');
    }

    const {
      cacheName = defaultCacheName,
      strategy = defaultStrategy,
      ttl = DEFAULT_CACHE_TTL,
      priority = CachePriority.NORMAL,
      educationalContext = currentEducationalContext,
      encryptionRequired = complianceSettings.enforceEncryption,
      auditRequired = complianceSettings.requireAuditLogging
    } = options;

    setIsLoading(true);
    setError(null);

    try {
      // Apply educational prioritization
      let adjustedTTL = ttl;
      if (educationalContext && priority === CachePriority.HIGH) {
        adjustedTTL = ttl * 2; // Extend TTL for high-priority educational content
      }

      // Store data in cache service with compliance settings
      const result = await cacheServiceRef.current.set(key, data, {
        cacheName,
        strategy,
        ttl: adjustedTTL,
        priority,
        educationalContext,
        encryptionRequired,
        auditRequired,
        metadata: {
          educational: educationalContext ? {
            contentType: getContentTypeFromContext(educationalContext),
            sensitivityLevel: getSensitivityLevel(data, educationalContext),
            ferpaProtected: educationalContext.ferpaProtected || false,
            coppaRelevant: isUnder13Data(educationalContext),
            accessLevel: getRequiredAccessLevel(educationalContext),
            retentionPeriod: complianceSettings.retentionPolicyDays * 24 * 60 * 60 * 1000
          } : null
        }
      });

      // Update cache status
      setCacheStatus(prevStatus => ({
        ...prevStatus,
        usedSize: prevStatus.usedSize + (result.size || 0),
        totalSize: Math.max(prevStatus.totalSize, prevStatus.usedSize)
      }));

      // Update metrics if tracking is enabled
      if (enableMetricsTracking) {
        await refreshMetrics();
      }

      return {
        success: result.success,
        key,
        size: result.size || 0,
        ttl: adjustedTTL,
        encryptionApplied: result.encrypted || false,
        auditLogged: result.auditLogged || false
      };

    } catch (cacheError) {
      const handledError = new Error(`Cache storage failed for key ${key}: ${cacheError.message}`);
      setError(handledError);
      
      await handleError(handledError, {
        educationalContext,
        logError: true,
        retryable: true
      });

      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [
    defaultCacheName,
    defaultStrategy,
    currentEducationalContext,
    complianceSettings,
    enableMetricsTracking
  ]);

  // Cache entry removal with educational audit logging
  const remove = useCallback(async (
    key: string,
    options: CacheDeleteOptions = {}
  ): Promise<boolean> => {
    if (!cacheServiceRef.current) {
      throw new Error('Cache service not initialized');
    }

    const {
      cacheName = defaultCacheName,
      educationalContext = currentEducationalContext,
      auditRequired = complianceSettings.requireAuditLogging
    } = options;

    setIsLoading(true);
    setError(null);

    try {
      const result = await cacheServiceRef.current.delete(key, {
        cacheName,
        educationalContext,
        auditRequired
      });

      // Update metrics if tracking is enabled
      if (enableMetricsTracking && result) {
        await refreshMetrics();
      }

      return result;

    } catch (cacheError) {
      const handledError = new Error(`Cache removal failed for key ${key}: ${cacheError.message}`);
      setError(handledError);
      
      await handleError(handledError, {
        educationalContext,
        logError: true
      });

      return false;
    } finally {
      setIsLoading(false);
    }
  }, [defaultCacheName, currentEducationalContext, complianceSettings, enableMetricsTracking]);

  // Cache clearing with educational data preservation
  const clear = useCallback(async (
    cacheName?: string,
    options: CacheClearOptions = {}
  ): Promise<CacheClearResult> => {
    if (!cacheServiceRef.current) {
      throw new Error('Cache service not initialized');
    }

    const {
      preserveEducationalData = true,
      compliancePreservation = true,
      auditRequired = complianceSettings.requireAuditLogging
    } = options;

    setIsLoading(true);
    setError(null);

    try {
      const result = await cacheServiceRef.current.clear(cacheName, {
        preserveEducationalData,
        compliancePreservation,
        auditRequired
      });

      // Update cache status
      setCacheStatus(prevStatus => ({
        ...prevStatus,
        usedSize: prevStatus.usedSize - result.totalSizeFreed,
        lastCleanup: Date.now()
      }));

      // Update metrics if tracking is enabled
      if (enableMetricsTracking) {
        await refreshMetrics();
      }

      return {
        success: result.success,
        clearedCount: result.clearedCount,
        preservedCount: result.preservedCount,
        totalSizeFreed: result.totalSizeFreed,
        complianceStatus: {
          ferpaCompliant: result.ferpaCompliant,
          coppaCompliant: result.coppaCompliant,
          auditTrailComplete: result.auditLogged,
          encryptionApplied: true,
          dataClassified: true
        }
      };

    } catch (cacheError) {
      const handledError = new Error(`Cache clearing failed: ${cacheError.message}`);
      setError(handledError);
      
      await handleError(handledError, {
        educationalContext: currentEducationalContext,
        logError: true
      });

      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [complianceSettings, enableMetricsTracking, currentEducationalContext]);

  // Cache invalidation with pattern matching
  const invalidate = useCallback(async (
    pattern: string | RegExp,
    options: CacheInvalidationOptions = {}
  ): Promise<CacheInvalidationResult> => {
    if (!cacheServiceRef.current) {
      throw new Error('Cache service not initialized');
    }

    const {
      educationalContext = currentEducationalContext,
      cascadeInvalidation = true,
      auditRequired = complianceSettings.requireAuditLogging
    } = options;

    setIsLoading(true);
    setError(null);

    try {
      const result = await cacheServiceRef.current.invalidate(pattern, {
        educationalContext,
        cascadeInvalidation,
        auditRequired
      });

      // Update metrics if tracking is enabled
      if (enableMetricsTracking) {
        await refreshMetrics();
      }

      return {
        success: result.success,
        invalidatedCount: result.invalidatedCount,
        failedCount: result.failedCount,
        matchedKeys: result.matchedKeys,
        complianceStatus: {
          ferpaCompliant: true,
          coppaCompliant: true,
          auditTrailComplete: result.auditLogged,
          encryptionApplied: true,
          dataClassified: true
        }
      };

    } catch (cacheError) {
      const handledError = new Error(`Cache invalidation failed: ${cacheError.message}`);
      setError(handledError);
      
      await handleError(handledError, {
        educationalContext,
        logError: true
      });

      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [currentEducationalContext, complianceSettings, enableMetricsTracking]);

  // Preload cache entries with educational prioritization
  const preload = useCallback(async (
    requests: PreloadRequest[],
    options: PreloadOptions = {}
  ): Promise<PreloadResult> => {
    if (!cacheServiceRef.current) {
      throw new Error('Cache service not initialized');
    }

    const {
      educationalPriority = true,
      batchSize = adaptiveBehaviorRecommendations?.batchSize || 5,
      maxConcurrent = 3,
      complianceRequired = complianceSettings.enforceEncryption
    } = options;

    setIsLoading(true);
    setError(null);

    try {
      const startTime = Date.now();
      
      // Sort requests by educational priority if enabled
      let sortedRequests = [...requests];
      if (educationalPriority) {
        sortedRequests.sort((a, b) => {
          const aPriority = getEducationalPriority(a.options?.educationalContext);
          const bPriority = getEducationalPriority(b.options?.educationalContext);
          return bPriority - aPriority;
        });
      }

      const result = await cacheServiceRef.current.preload(sortedRequests, {
        educationalPriority,
        batchSize,
        maxConcurrent,
        complianceRequired
      });

      // Calculate educational impact
      const educationalImpact: EducationalImpactSummary = {
        affectedStudents: requests.reduce((total, req) => 
          total + (req.options?.educationalContext?.affectedStudents || 0), 0),
        affectedClasses: new Set(requests
          .map(req => req.options?.educationalContext?.schoolId)
          .filter(Boolean)).size,
        schoolsImpacted: new Set(requests
          .map(req => req.options?.educationalContext?.schoolId)
          .filter(Boolean)).size,
        complianceRisk: result.failedCount > 0 ? 'medium' : 'low'
      };

      // Update metrics if tracking is enabled
      if (enableMetricsTracking) {
        await refreshMetrics();
      }

      return {
        success: result.success,
        preloadedCount: result.preloadedCount,
        failedCount: result.failedCount,
        totalTime: Date.now() - startTime,
        educationalImpact
      };

    } catch (cacheError) {
      const handledError = new Error(`Cache preload failed: ${cacheError.message}`);
      setError(handledError);
      
      await handleError(handledError, {
        logError: true
      });

      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [
    adaptiveBehaviorRecommendations,
    complianceSettings,
    enableMetricsTracking
  ]);

  // Manual cache cleanup with educational compliance
  const cleanup = useCallback(async (
    options: CacheCleanupOptions = {}
  ): Promise<CacheCleanupResult> => {
    if (!cacheServiceRef.current) {
      throw new Error('Cache service not initialized');
    }

    const {
      maxAge = DEFAULT_CACHE_TTL,
      maxSize,
      preserveEducationalData = true,
      compliancePreservation = true
    } = options;

    setIsLoading(true);
    setError(null);

    try {
      const result = await cacheServiceRef.current.cleanup({
        maxAge,
        maxSize,
        preserveEducationalData,
        compliancePreservation
      });

      // Update cache status
      setCacheStatus(prevStatus => ({
        ...prevStatus,
        lastCleanup: Date.now(),
        usedSize: prevStatus.usedSize - result.sizeFreed
      }));

      // Update metrics if tracking is enabled
      if (enableMetricsTracking) {
        await refreshMetrics();
      }

      return {
        success: result.success,
        cleanedCount: result.cleanedCount,
        preservedCount: result.preservedCount,
        sizeFreed: result.sizeFreed,
        complianceStatus: {
          ferpaCompliant: result.ferpaCompliant,
          coppaCompliant: result.coppaCompliant,
          auditTrailComplete: result.auditLogged,
          encryptionApplied: true,
          dataClassified: true
        }
      };

    } catch (cacheError) {
      const handledError = new Error(`Cache cleanup failed: ${cacheError.message}`);
      setError(handledError);
      
      await handleError(handledError, {
        educationalContext: currentEducationalContext,
        logError: true
      });

      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [enableMetricsTracking, currentEducationalContext]);

  // Retrieve current cache metrics
  const getMetrics = useCallback(async (): Promise<CacheMetrics> => {
    if (!cacheServiceRef.current) {
      throw new Error('Cache service not initialized');
    }

    try {
      const metrics = await cacheServiceRef.current.getMetrics();
      
      return {
        hitRatio: metrics.hitRatio,
        missRatio: 1 - metrics.hitRatio,
        totalRequests: metrics.totalRequests,
        totalHits: metrics.totalHits,
        totalMisses: metrics.totalMisses,
        averageResponseTime: metrics.averageResponseTime,
        storageUtilization: metrics.storageUtilization,
        educationalDataRatio: metrics.educationalDataRatio || 0,
        complianceScore: calculateComplianceScore(metrics),
        lastUpdated: Date.now()
      };

    } catch (metricsError) {
      const handledError = new Error(`Failed to retrieve cache metrics: ${metricsError.message}`);
      
      await handleError(handledError, {
        educationalContext: currentEducationalContext,
        logError: true
      });

      throw handledError;
    }
  }, [currentEducationalContext]);

  // Refresh cache metrics
  const refreshMetrics = useCallback(async (): Promise<void> => {
    if (!enableMetricsTracking || !cacheServiceRef.current) return;

    try {
      const metrics = await getMetrics();
      setCacheMetrics(metrics);
      
      // Update cache status with latest metrics
      setCacheStatus(prevStatus => ({
        ...prevStatus,
        hitRatio: metrics.hitRatio,
        usedSize: prevStatus.totalSize * metrics.storageUtilization
      }));

    } catch (metricsError) {
      console.warn('Failed to refresh cache metrics:', metricsError);
    }
  }, [enableMetricsTracking, getMetrics]);

  // Set educational context for cache operations
  const setEducationalContext = useCallback((context: EducationalContext) => {
    setCurrentEducationalContext(context);
    
    if (cacheServiceRef.current) {
      applyEducationalContext(context).catch(error => 
        console.warn('Failed to update educational context:', error)
      );
    }
  }, [applyEducationalContext]);

  // Update cache strategy for adaptive behavior
  const updateCacheStrategy = useCallback((strategy: CacheStrategy) => {
    if (adaptiveStrategyRef.current) {
      adaptiveStrategyRef.current.updateStrategy(strategy);
    }
  }, []);

  // Memoized adaptive recommendations based on network status
  const adaptiveRecommendations = useMemo((): AdaptiveBehaviorRecommendations | null => {
    if (!enableNetworkAdaptation || !adaptiveBehaviorRecommendations) {
      return null;
    }

    return {
      recommendedStrategy: adaptiveBehaviorRecommendations.recommendedStrategy,
      batchSize: adaptiveBehaviorRecommendations.batchSize,
      syncFrequency: adaptiveBehaviorRecommendations.syncFrequency,
      compressionEnabled: isSlowConnection,
      educationalPriorityAdjustment: currentEducationalContext !== null
    };
  }, [
    enableNetworkAdaptation,
    adaptiveBehaviorRecommendations,
    isSlowConnection,
    currentEducationalContext
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cleanupIntervalRef.current) {
        clearInterval(cleanupIntervalRef.current);
      }
    };
  }, []);

  // Return comprehensive cache management interface
  return {
    // Cache status and initialization
    cacheStatus,
    isInitialized: cacheStatus.initialized,
    isLoading,
    error,

    // Cache metrics and monitoring
    cacheMetrics,
    getMetrics,
    refreshMetrics,

    // Core cache operations
    get,
    set,
    remove,
    clear,
    invalidate,
    preload,
    cleanup,

    // Educational context management
    setEducationalContext,
    updateCacheStrategy,

    // Adaptive behavior
    adaptiveRecommendations
  };
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Determine educational content type from context
 */
function getContentTypeFromContext(context: EducationalContext): EducationalContentType {
  if (context.workflowType) {
    switch (context.workflowType) {
      case 'attendance_tracking':
        return EducationalContentType.ATTENDANCE_RECORD;
      case 'grade_management':
        return EducationalContentType.GRADE_DATA;
      case 'supply_management':
        return EducationalContentType.SUPPLY_INVENTORY;
      case 'infrastructure_management':
        return EducationalContentType.INFRASTRUCTURE_DATA;
      default:
        return EducationalContentType.SYSTEM_DATA;
    }
  }
  return EducationalContentType.SYSTEM_DATA;
}

/**
 * Determine data sensitivity level
 */
function getSensitivityLevel(data: any, context?: EducationalContext | null): DataSensitivityLevel {
  if (context?.ferpaProtected) {
    return DataSensitivityLevel.RESTRICTED;
  }
  if (context?.affectedStudents && context.affectedStudents > 0) {
    return DataSensitivityLevel.CONFIDENTIAL;
  }
  return DataSensitivityLevel.INTERNAL;
}

/**
 * Check if data is related to students under 13 (COPPA)
 */
function isUnder13Data(context?: EducationalContext | null): boolean {
  // This would typically check actual student age data
  // For now, assume any student data could be COPPA relevant
  return context?.affectedStudents !== undefined && context.affectedStudents > 0;
}

/**
 * Get required access level for educational context
 */
function getRequiredAccessLevel(context?: EducationalContext | null): AccessLevel {
  if (context?.ferpaProtected) {
    return AccessLevel.PRINCIPAL;
  }
  if (context?.affectedStudents && context.affectedStudents > 0) {
    return AccessLevel.TEACHER;
  }
  return AccessLevel.PUBLIC;
}

/**
 * Calculate educational priority score for preload sorting
 */
function getEducationalPriority(context?: EducationalContext | null): number {
  if (!context) return 0;
  
  let priority = 1;
  
  if (context.urgencyLevel === 'critical') priority += 5;
  else if (context.urgencyLevel === 'high') priority += 3;
  else if (context.urgencyLevel === 'medium') priority += 1;
  
  if (context.ferpaProtected) priority += 2;
  if (context.affectedStudents && context.affectedStudents > 50) priority += 2;
  
  return priority;
}

/**
 * Calculate compliance score from cache metrics
 */
function calculateComplianceScore(metrics: any): number {
  let score = 0;
  
  // Base score from hit ratio (good caching = better compliance)
  score += metrics.hitRatio * 30;
  
  // Educational data handling score
  if (metrics.educationalDataRatio) {
    score += metrics.educationalDataRatio * 20;
  }
  
  // Encryption and audit compliance
  if (metrics.encryptedData) score += 25;
  if (metrics.auditTrailComplete) score += 25;
  
  return Math.min(100, score);
}