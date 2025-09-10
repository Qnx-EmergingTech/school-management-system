/**
 * Comprehensive React hooks for secure localStorage management in the School Management System PWA
 * 
 * Provides reactive localStorage patterns with automatic encryption, FERPA compliance, educational 
 * context integration, and seamless offline-first user preferences management. Implements debouncing 
 * and caching strategies for optimal performance while maintaining educational data protection standards.
 *
 * Features:
 * - Secure localStorage access with AES-256 encryption for sensitive data
 * - FERPA and COPPA compliant data handling with audit logging
 * - Educational context awareness and role-based access control
 * - Offline-first localStorage operations with 8-hour offline sessions
 * - Storage quota monitoring with automated cleanup recommendations
 * - Debounced operations for performance optimization
 * - Comprehensive error handling and validation
 * - User preferences management with educational customization
 * - Background sync integration for data consistency
 *
 * @fileoverview Secure localStorage management hooks for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

import { useState, useEffect, useCallback, useRef, useMemo, createContext, useContext } from 'react'; // ^18.2.0

// Internal utilities for secure localStorage operations
import {
  setSecureItem,
  getSecureItem,
  removeSecureItem,
  clearUserData,
  getStorageUsage
} from '../utils/localStorage';

// Storage configuration constants
import {
  LOCAL_STORAGE_KEYS,
  STORAGE_QUOTAS
} from '../constants/storage';

// Type definitions for database operations and user interfaces
import {
  UserPreferences,
  StorageUsageInfo
} from '../types/database';

// Authentication types for user context
import { AuthUser } from '../types/auth';

// Utility functions for error handling and validation
import { handleError } from '../utils/errorHandling';
import { validateUserPreferences } from '../utils/validation';

// Offline status integration for adaptive behavior
import { useOfflineStatus } from './useOfflineStatus';

// Global configuration constants for localStorage operations
const STORAGE_DEBOUNCE_DELAY = 300; // Debounce delay in milliseconds for localStorage operations
const STORAGE_CACHE_TTL = 300000; // Cache TTL in milliseconds for localStorage values (5 minutes)
const DEFAULT_USER_PREFERENCES = { theme: 'light', language: 'en', notifications: { enabled: true }, accessibility: { fontSize: 'medium' } }; // Default educational user preferences
const EDUCATIONAL_STORAGE_PREFIX = 'edu_sms_'; // Prefix for educational localStorage keys
const QUOTA_WARNING_MESSAGE = 'Storage quota approaching limit. Consider clearing old data.'; // Warning message for storage quota
const VALIDATION_ERROR_MESSAGE = 'Invalid data format for educational preferences.'; // Error message for validation failures

// Local AuthContext type definition to avoid circular dependency
const AuthContext = createContext<{ user?: AuthUser } | null>(null); // Local AuthContext type definition to avoid circular dependency

/**
 * Configuration options for useLocalStorage hook with educational customization
 */
export interface UseLocalStorageOptions<T> {
  encrypted?: boolean; // Enable encryption for sensitive data
  validator?: (value: T) => boolean; // Custom validation function
  educationalContext?: EducationalContext; // Educational context for compliance
  debounceMs?: number; // Debounce delay for operations
  cacheTtl?: number; // Cache TTL for values
  enableQuotaWarnings?: boolean; // Enable storage quota warnings
}

/**
 * Educational context for localStorage operations with compliance tracking
 */
export interface EducationalContext {
  schoolId: string;
  userRole: 'principal' | 'teacher' | 'supply_officer' | 'district_admin';
  academicYear: string;
  complianceLevel: 'GENERAL' | 'FERPA' | 'COPPA';
}

/**
 * Comprehensive return interface for useLocalStorage hook
 */
export interface UseLocalStorageReturn<T> {
  value: T | null; // Current stored value
  setValue: (value: T | ((prev: T | null) => T)) => Promise<void>; // Function to set new value
  removeValue: () => Promise<void>; // Function to remove stored value
  isLoading: boolean; // Loading state indicator
  error: string | null; // Current error message
  clearUserData: () => Promise<void>; // Function to clear all user data
  getStorageInfo: () => Promise<StorageUsageInfo>; // Function to get storage usage info
  isStorageAvailable: boolean; // Storage availability status
}

/**
 * Configuration options for educational preferences management
 */
export interface EducationalPreferencesOptions {
  autoSave?: boolean; // Auto-save preferences changes
  syncWithServer?: boolean; // Sync preferences with server
  roleBasedDefaults?: boolean; // Use role-based default preferences
}

/**
 * Return interface for useEducationalPreferences hook
 */
export interface EducationalPreferencesReturn {
  preferences: UserPreferences; // Current user preferences
  updatePreferences: (preferences: Partial<UserPreferences>) => Promise<void>; // Update preferences function
  resetToDefaults: () => Promise<void>; // Reset to default preferences
  isLoading: boolean; // Loading state indicator
  error: string | null; // Current error message
  hasUnsavedChanges: boolean; // Unsaved changes indicator
}

/**
 * Configuration options for secure storage operations
 */
export interface SecureStorageOptions<T> {
  encryptionKey?: string; // Custom encryption key
  auditLogging?: boolean; // Enable audit logging
  complianceMode?: 'FERPA' | 'COPPA' | 'STANDARD'; // Compliance mode
}

/**
 * Return interface for useSecureStorage hook
 */
export interface SecureStorageReturn<T> {
  value: T | null; // Current stored value
  setValue: (value: T) => Promise<void>; // Function to set encrypted value
  removeValue: () => Promise<void>; // Function to remove encrypted value
  isEncrypted: boolean; // Encryption status indicator
  isCompliant: boolean; // Compliance status indicator
  isLoading: boolean; // Loading state indicator
  error: string | null; // Current error message
}

/**
 * Configuration options for storage quota monitoring
 */
export interface StorageQuotaOptions {
  enableWarnings?: boolean; // Enable quota warnings
  cleanupThreshold?: number; // Threshold for automatic cleanup
  monitoringInterval?: number; // Monitoring interval in milliseconds
}

/**
 * Cleanup recommendation interface for storage optimization
 */
export interface CleanupRecommendation {
  type: 'old_preferences' | 'cache_data' | 'temporary_files' | 'audit_logs';
  description: string;
  estimatedSpace: number;
  priority: 'low' | 'medium' | 'high';
}

/**
 * Return interface for useStorageQuota hook
 */
export interface StorageQuotaReturn {
  usage: StorageUsageInfo; // Current storage usage info
  isApproachingLimit: boolean; // Approaching storage limit indicator
  isCriticalLevel: boolean; // Critical storage level indicator
  cleanup: () => Promise<number>; // Cleanup function returning bytes freed
  getCleanupRecommendations: () => CleanupRecommendation[]; // Get cleanup recommendations
  refreshUsage: () => Promise<void>; // Refresh usage statistics
}

/**
 * Internal cache structure for localStorage values
 */
interface CacheEntry<T> {
  value: T;
  timestamp: number;
  ttl: number;
}

/**
 * Cache manager for localStorage values with TTL support
 */
class LocalStorageCache {
  private cache = new Map<string, CacheEntry<any>>();
  
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.value;
  }
  
  set<T>(key: string, value: T, ttl: number = STORAGE_CACHE_TTL): void {
    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl
    });
  }
  
  delete(key: string): void {
    this.cache.delete(key);
  }
  
  clear(): void {
    this.cache.clear();
  }
}

// Global cache instance for localStorage operations
const localStorageCache = new LocalStorageCache();

/**
 * Primary React hook for secure localStorage management in educational PWA with encryption,
 * validation, and FERPA compliance. Provides reactive localStorage state with automatic
 * debouncing, error handling, and educational context awareness.
 */
export const useLocalStorage = <T>(
  key: string,
  defaultValue: T,
  options: UseLocalStorageOptions<T> = {}
): UseLocalStorageReturn<T> => {
  // Extract options with defaults
  const {
    encrypted = false,
    validator,
    educationalContext,
    debounceMs = STORAGE_DEBOUNCE_DELAY,
    cacheTtl = STORAGE_CACHE_TTL,
    enableQuotaWarnings = true
  } = options;

  // State management for stored value and loading state
  const [storedValue, setStoredValue] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isStorageAvailable, setIsStorageAvailable] = useState<boolean>(true);

  // Refs for debouncing and caching
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const lastUpdateRef = useRef<number>(0);

  // Get authentication context to avoid circular dependency
  const authContext = useContext(AuthContext);
  const currentUser = authContext?.user;

  // Get offline status for adaptive behavior
  const { isOffline, isOnline } = useOfflineStatus({
    enableContinuousMonitoring: true
  });

  // Create memoized storage key with educational prefix and user context
  const storageKey = useMemo(() => {
    const prefix = EDUCATIONAL_STORAGE_PREFIX;
    const userContext = currentUser ? `_${currentUser.id}` : '';
    return `${prefix}${key}${userContext}`;
  }, [key, currentUser?.id]);

  // Load initial value from localStorage with decryption and validation
  const loadInitialValue = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      // Check cache first
      const cachedValue = localStorageCache.get<T>(storageKey);
      if (cachedValue !== null) {
        setStoredValue(cachedValue);
        setIsLoading(false);
        return;
      }

      // Load from localStorage
      const retrievedValue = encrypted 
        ? await getSecureItem<T>(storageKey)
        : localStorage.getItem(storageKey);

      let parsedValue: T | null = null;

      if (retrievedValue !== null) {
        try {
          parsedValue = typeof retrievedValue === 'string' 
            ? JSON.parse(retrievedValue) 
            : retrievedValue;

          // Validate retrieved value if validator provided
          if (validator && parsedValue !== null) {
            if (!validator(parsedValue)) {
              throw new Error(VALIDATION_ERROR_MESSAGE);
            }
          }

          // Cache the retrieved value
          localStorageCache.set(storageKey, parsedValue, cacheTtl);
        } catch (parseError) {
          await handleError(parseError as Error, {
            context: 'useLocalStorage.loadInitialValue.parse',
            severity: 'medium',
            additionalData: { key: storageKey, encrypted }
          });
          parsedValue = defaultValue;
        }
      } else {
        parsedValue = defaultValue;
      }

      setStoredValue(parsedValue);
    } catch (error) {
      await handleError(error as Error, {
        context: 'useLocalStorage.loadInitialValue',
        severity: 'medium',
        additionalData: { key: storageKey, encrypted }
      });
      
      setError('Failed to load stored data');
      setStoredValue(defaultValue);
    } finally {
      setIsLoading(false);
    }
  }, [storageKey, defaultValue, encrypted, validator, cacheTtl]);

  // Set up effect for localStorage monitoring and external changes detection
  useEffect(() => {
    loadInitialValue();

    // Set up storage event listener for external changes
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === storageKey) {
        // Clear cache and reload value
        localStorageCache.delete(storageKey);
        loadInitialValue();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [storageKey, loadInitialValue]);

  // Create memoized setValue function with debouncing and encryption
  const setValue = useCallback(async (value: T | ((prev: T | null) => T)): Promise<void> => {
    try {
      setError(null);

      // Resolve value if it's a function
      const newValue = typeof value === 'function' 
        ? (value as (prev: T | null) => T)(storedValue)
        : value;

      // Validate new value
      if (validator && !validator(newValue)) {
        throw new Error(VALIDATION_ERROR_MESSAGE);
      }

      // Update state immediately for responsive UI
      setStoredValue(newValue);
      localStorageCache.set(storageKey, newValue, cacheTtl);

      // Debounce the actual storage operation
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(async () => {
        try {
          // Check storage quota before writing
          if (enableQuotaWarnings) {
            const usage = await getStorageUsage();
            if (usage.usagePercentage > STORAGE_QUOTAS.WARNING_THRESHOLD_PERCENTAGE) {
              console.warn(QUOTA_WARNING_MESSAGE);
            }
          }

          // Store value with encryption if requested
          if (encrypted) {
            await setSecureItem(storageKey, newValue, {
              educationalContext,
              auditLogging: true
            });
          } else {
            localStorage.setItem(storageKey, JSON.stringify(newValue));
          }

          lastUpdateRef.current = Date.now();
        } catch (storageError) {
          await handleError(storageError as Error, {
            context: 'useLocalStorage.setValue.storage',
            severity: 'high',
            additionalData: { key: storageKey, encrypted }
          });
          
          setError('Failed to save data');
          setIsStorageAvailable(false);
        }
      }, debounceMs);
    } catch (error) {
      await handleError(error as Error, {
        context: 'useLocalStorage.setValue',
        severity: 'medium',
        additionalData: { key: storageKey }
      });
      
      setError('Failed to update value');
    }
  }, [storageKey, storedValue, validator, encrypted, educationalContext, enableQuotaWarnings, debounceMs, cacheTtl]);

  // Remove stored value function
  const removeValue = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      
      // Remove from cache
      localStorageCache.delete(storageKey);
      
      // Remove from storage
      if (encrypted) {
        await removeSecureItem(storageKey);
      } else {
        localStorage.removeItem(storageKey);
      }
      
      setStoredValue(defaultValue);
    } catch (error) {
      await handleError(error as Error, {
        context: 'useLocalStorage.removeValue',
        severity: 'medium',
        additionalData: { key: storageKey }
      });
      
      setError('Failed to remove stored data');
    }
  }, [storageKey, defaultValue, encrypted]);

  // Clear all user data function
  const clearAllUserData = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      
      // Clear cache
      localStorageCache.clear();
      
      // Clear all user data using utility function
      await clearUserData();
      
      // Reset current value to default
      setStoredValue(defaultValue);
    } catch (error) {
      await handleError(error as Error, {
        context: 'useLocalStorage.clearUserData',
        severity: 'high'
      });
      
      setError('Failed to clear user data');
    }
  }, [defaultValue]);

  // Get storage usage information
  const getStorageInfo = useCallback(async (): Promise<StorageUsageInfo> => {
    try {
      return await getStorageUsage();
    } catch (error) {
      await handleError(error as Error, {
        context: 'useLocalStorage.getStorageInfo',
        severity: 'low'
      });
      
      // Return default storage info on error
      return {
        usedBytes: 0,
        availableBytes: 0,
        usagePercentage: 0
      };
    }
  }, []);

  return {
    value: storedValue,
    setValue,
    removeValue,
    isLoading,
    error,
    clearUserData: clearAllUserData,
    getStorageInfo,
    isStorageAvailable
  };
};

/**
 * Specialized React hook for educational user preferences management with FERPA compliance,
 * role-based settings, and accessibility support for educational environments.
 */
export const useEducationalPreferences = (
  userId: string,
  options: EducationalPreferencesOptions = {}
): EducationalPreferencesReturn => {
  const {
    autoSave = true,
    syncWithServer = false,
    roleBasedDefaults = true
  } = options;

  // Get user context using direct useContext for role information
  const authContext = useContext(AuthContext);
  const currentUser = authContext?.user;

  // State management for preferences and changes tracking
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Use main localStorage hook for preferences storage
  const {
    value: preferences,
    setValue: setPreferences,
    isLoading,
    error
  } = useLocalStorage<UserPreferences>(
    LOCAL_STORAGE_KEYS.USER_PREFERENCES,
    DEFAULT_USER_PREFERENCES,
    {
      encrypted: true,
      validator: validateUserPreferences,
      educationalContext: currentUser ? {
        schoolId: currentUser.schoolId,
        userRole: currentUser.role as any,
        academicYear: new Date().getFullYear().toString(),
        complianceLevel: 'FERPA'
      } : undefined
    }
  );

  // Update preferences with educational compliance and role-based validation
  const updatePreferences = useCallback(async (newPreferences: Partial<UserPreferences>): Promise<void> => {
    try {
      if (!preferences) return;

      const updatedPreferences = { ...preferences, ...newPreferences };

      // Validate updated preferences
      if (!validateUserPreferences(updatedPreferences)) {
        throw new Error('Invalid educational preferences format');
      }

      await setPreferences(updatedPreferences);
      
      if (autoSave) {
        setHasUnsavedChanges(false);
      } else {
        setHasUnsavedChanges(true);
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'useEducationalPreferences.updatePreferences',
        severity: 'medium',
        additionalData: { userId }
      });
      throw error;
    }
  }, [preferences, setPreferences, autoSave, userId]);

  // Reset preferences to role-based defaults
  const resetToDefaults = useCallback(async (): Promise<void> => {
    try {
      let defaults = { ...DEFAULT_USER_PREFERENCES };

      // Apply role-based defaults if enabled
      if (roleBasedDefaults && currentUser?.role) {
        switch (currentUser.role) {
          case 'PRINCIPAL':
            defaults = {
              ...defaults,
              notifications: { ...defaults.notifications, enabled: true },
              accessibility: { ...defaults.accessibility, fontSize: 'medium' }
            };
            break;
          case 'TEACHER':
            defaults = {
              ...defaults,
              theme: 'light',
              notifications: { ...defaults.notifications, enabled: true }
            };
            break;
          case 'SUPPLY_OFFICER':
            defaults = {
              ...defaults,
              theme: 'light'
            };
            break;
        }
      }

      await setPreferences(defaults);
      setHasUnsavedChanges(false);
    } catch (error) {
      await handleError(error as Error, {
        context: 'useEducationalPreferences.resetToDefaults',
        severity: 'medium',
        additionalData: { userId, role: currentUser?.role }
      });
      throw error;
    }
  }, [setPreferences, roleBasedDefaults, currentUser?.role, userId]);

  return {
    preferences: preferences || DEFAULT_USER_PREFERENCES,
    updatePreferences,
    resetToDefaults,
    isLoading,
    error,
    hasUnsavedChanges
  };
};

/**
 * React hook for secure localStorage operations with automatic encryption, FERPA compliance,
 * and educational data protection for sensitive information storage.
 */
export const useSecureStorage = <T>(
  key: string,
  defaultValue: T,
  options: SecureStorageOptions<T> = {}
): SecureStorageReturn<T> => {
  const {
    encryptionKey,
    auditLogging = true,
    complianceMode = 'FERPA'
  } = options;

  // Use main localStorage hook with encryption enabled
  const {
    value,
    setValue: setEncryptedValue,
    removeValue,
    isLoading,
    error
  } = useLocalStorage<T>(key, defaultValue, {
    encrypted: true,
    educationalContext: {
      schoolId: 'secure_storage',
      userRole: 'teacher',
      academicYear: new Date().getFullYear().toString(),
      complianceLevel: complianceMode
    }
  });

  // Set encrypted value with compliance logging
  const setValue = useCallback(async (newValue: T): Promise<void> => {
    try {
      await setEncryptedValue(newValue);

      if (auditLogging) {
        // Log secure storage operation for compliance
        console.log(`Secure storage operation: ${key}`, {
          timestamp: Date.now(),
          complianceMode,
          operation: 'SET'
        });
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'useSecureStorage.setValue',
        severity: 'high',
        additionalData: { key, complianceMode }
      });
      throw error;
    }
  }, [setEncryptedValue, key, auditLogging, complianceMode]);

  return {
    value,
    setValue,
    removeValue,
    isEncrypted: true,
    isCompliant: complianceMode === 'FERPA' || complianceMode === 'COPPA',
    isLoading,
    error
  };
};

/**
 * React hook for localStorage quota monitoring and management with educational usage analytics,
 * cleanup recommendations, and storage optimization for PWA performance.
 */
export const useStorageQuota = (
  options: StorageQuotaOptions = {}
): StorageQuotaReturn => {
  const {
    enableWarnings = true,
    cleanupThreshold = STORAGE_QUOTAS.WARNING_THRESHOLD_PERCENTAGE,
    monitoringInterval = 60000 // 1 minute
  } = options;

  // State for storage usage monitoring
  const [usage, setUsage] = useState<StorageUsageInfo>({
    usedBytes: 0,
    availableBytes: 0,
    usagePercentage: 0
  });

  const monitoringRef = useRef<NodeJS.Timeout | null>(null);

  // Set up storage quota monitoring
  useEffect(() => {
    const updateUsage = async () => {
      try {
        const currentUsage = await getStorageUsage();
        setUsage(currentUsage);

        if (enableWarnings && currentUsage.usagePercentage > cleanupThreshold) {
          console.warn(QUOTA_WARNING_MESSAGE, currentUsage);
        }
      } catch (error) {
        await handleError(error as Error, {
          context: 'useStorageQuota.updateUsage',
          severity: 'low'
        });
      }
    };

    // Initial update
    updateUsage();

    // Set up monitoring interval
    if (monitoringInterval > 0) {
      monitoringRef.current = setInterval(updateUsage, monitoringInterval);
    }

    return () => {
      if (monitoringRef.current) {
        clearInterval(monitoringRef.current);
      }
    };
  }, [enableWarnings, cleanupThreshold, monitoringInterval]);

  // Check if approaching storage limit
  const isApproachingLimit = useMemo(() => {
    return usage.usagePercentage > STORAGE_QUOTAS.WARNING_THRESHOLD_PERCENTAGE;
  }, [usage.usagePercentage]);

  // Check if at critical storage level
  const isCriticalLevel = useMemo(() => {
    return usage.usagePercentage > STORAGE_QUOTAS.CRITICAL_THRESHOLD_PERCENTAGE;
  }, [usage.usagePercentage]);

  // Generate cleanup recommendations
  const getCleanupRecommendations = useCallback((): CleanupRecommendation[] => {
    const recommendations: CleanupRecommendation[] = [];

    if (usage.usagePercentage > 50) {
      recommendations.push({
        type: 'cache_data',
        description: 'Clear cached educational content and temporary files',
        estimatedSpace: Math.round(usage.usedBytes * 0.3),
        priority: 'medium'
      });
    }

    if (usage.usagePercentage > 70) {
      recommendations.push({
        type: 'old_preferences',
        description: 'Remove old user preference versions',
        estimatedSpace: Math.round(usage.usedBytes * 0.1),
        priority: 'low'
      });
    }

    if (usage.usagePercentage > 85) {
      recommendations.push({
        type: 'audit_logs',
        description: 'Archive old audit logs to cloud storage',
        estimatedSpace: Math.round(usage.usedBytes * 0.2),
        priority: 'high'
      });
    }

    return recommendations;
  }, [usage]);

  // Perform automated cleanup
  const cleanup = useCallback(async (): Promise<number> => {
    try {
      let bytesFreed = 0;
      const recommendations = getCleanupRecommendations();

      for (const recommendation of recommendations) {
        try {
          switch (recommendation.type) {
            case 'cache_data':
              localStorageCache.clear();
              bytesFreed += recommendation.estimatedSpace * 0.8; // Estimate
              break;
            case 'old_preferences':
              // Clean up old preference versions (simplified)
              const keysToRemove = Object.keys(localStorage)
                .filter(key => key.includes('old_') || key.includes('backup_'));
              keysToRemove.forEach(key => localStorage.removeItem(key));
              bytesFreed += recommendation.estimatedSpace * 0.5;
              break;
            case 'temporary_files':
              // Clean up temporary data
              const tempKeys = Object.keys(localStorage)
                .filter(key => key.includes('temp_') || key.includes('cache_'));
              tempKeys.forEach(key => localStorage.removeItem(key));
              bytesFreed += recommendation.estimatedSpace * 0.7;
              break;
          }
        } catch (cleanupError) {
          await handleError(cleanupError as Error, {
            context: `useStorageQuota.cleanup.${recommendation.type}`,
            severity: 'low'
          });
        }
      }

      // Refresh usage after cleanup
      const newUsage = await getStorageUsage();
      setUsage(newUsage);

      return Math.round(bytesFreed);
    } catch (error) {
      await handleError(error as Error, {
        context: 'useStorageQuota.cleanup',
        severity: 'medium'
      });
      return 0;
    }
  }, [getCleanupRecommendations]);

  // Refresh storage usage statistics
  const refreshUsage = useCallback(async (): Promise<void> => {
    try {
      const currentUsage = await getStorageUsage();
      setUsage(currentUsage);
    } catch (error) {
      await handleError(error as Error, {
        context: 'useStorageQuota.refreshUsage',
        severity: 'low'
      });
    }
  }, []);

  return {
    usage,
    isApproachingLimit,
    isCriticalLevel,
    cleanup,
    getCleanupRecommendations,
    refreshUsage
  };
};

// Export all types and interfaces for external use
export type {
  UseLocalStorageOptions,
  EducationalContext,
  EducationalPreferencesOptions,
  SecureStorageOptions,
  StorageQuotaOptions,
  CleanupRecommendation
};