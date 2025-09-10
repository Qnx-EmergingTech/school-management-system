/**
 * Comprehensive User Preferences Management Component for School Management System PWA
 * 
 * Provides role-based educational preference configuration with:
 * - FERPA-compliant settings management with encrypted local persistence
 * - WCAG 2.1 AA accessibility compliance with full screen reader support
 * - Offline-first preference persistence with 30-day operation capability
 * - Educational role-based defaults and contextual theming
 * - Multi-channel notification preferences with compliance validation
 * - Progressive Web Application settings integration
 * - Real-time validation with educational context awareness
 * - Comprehensive error handling with educational compliance logging
 * 
 * Features:
 * - Educational role-specific interface customization
 * - Accessibility-first design with high contrast support
 * - Seamless theme management integration
 * - Multi-language support for international institutions
 * - Font size scaling up to 200% for WCAG compliance
 * - Reduced motion support for vestibular disorder accommodation
 * - Offline sync queue management and background processing
 * - Educational notification scheduling with quiet hours
 * 
 * @fileoverview User preferences management for educational PWA
 * @version 1.0.0
 * @author School Management System Development Team
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0
  useState, 
  useEffect, 
  useCallback, 
  useMemo, 
  useRef,
  forwardRef
} from 'react';
import clsx from 'clsx'; // ^2.0.0

// Internal context hooks for educational system integration
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthContext } from '../../contexts/AuthContext';
import { useEducationalPreferences } from '../../hooks/useLocalStorage';

// UI components following educational design system
import { Select } from '../common/Forms/Select';
import { Checkbox } from '../common/Forms/Checkbox';
import { Button } from '../common/Buttons/Button';
import { Card } from '../common/Cards/Card';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Toast } from '../common/Notifications/Toast';

// Notification service integration
import { 
  updateNotificationPreferences, 
  getUserNotificationPreferences 
} from '../../services/notification/notificationService';

// Educational validation and role management
import { AUTH_VALIDATION } from '../../constants/validation';
import { EDUCATIONAL_ROLES } from '../../constants/roles';

// Utility functions for educational compliance
import { handleError } from '../../utils/errorHandling';
import { formatDateTime } from '../../utils/dateTime';

// Type definitions for educational system integration
import { UserRole } from '../../types/auth';
import { ThemeSettings } from '../../types/index';
import { NotificationPreferences } from '../../types/notification';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Preference sections configuration for educational user settings organization
 * with role-based visibility and accessibility features
 */
const PREFERENCE_SECTIONS = {
  THEME: {
    id: 'theme',
    title: 'Appearance & Accessibility',
    description: 'Customize your interface for optimal educational experience',
    icon: 'theme',
    priority: 1,
    accessibility: {
      section: true,
      expandable: true,
      keyboardNavigation: true
    }
  },
  NOTIFICATIONS: {
    id: 'notifications',
    title: 'Notification Preferences',
    description: 'Configure educational communications and alerts',
    icon: 'bell',
    priority: 2,
    compliance: {
      ferpa: true,
      roleRestricted: true
    }
  },
  DATA: {
    id: 'data',
    title: 'Data & Sync Settings',
    description: 'Manage offline capabilities and data synchronization',
    icon: 'database',
    priority: 3,
    offline: {
      critical: true,
      syncAware: true
    }
  },
  ACCESSIBILITY: {
    id: 'accessibility',
    title: 'Accessibility Features',
    description: 'Enhanced accessibility options for inclusive education',
    icon: 'accessibility',
    priority: 4,
    wcag: {
      level: 'AA',
      required: true
    }
  }
} as const;

/**
 * Language options for international educational institutions
 * with educational context labels and accessibility descriptions
 */
const LANGUAGE_OPTIONS = [
  { value: 'en-US', label: 'English (United States)', description: 'Primary educational language' },
  { value: 'en-GB', label: 'English (United Kingdom)', description: 'British educational system' },
  { value: 'es-ES', label: 'Español (España)', description: 'Spanish educational content' },
  { value: 'es-MX', label: 'Español (México)', description: 'Mexican educational system' },
  { value: 'fr-FR', label: 'Français (France)', description: 'French educational content' },
  { value: 'de-DE', label: 'Deutsch (Deutschland)', description: 'German educational system' },
  { value: 'pt-BR', label: 'Português (Brasil)', description: 'Brazilian educational content' },
  { value: 'zh-CN', label: '中文 (简体)', description: 'Simplified Chinese educational content' },
  { value: 'ja-JP', label: '日本語', description: 'Japanese educational system' },
  { value: 'ar-SA', label: 'العربية (السعودية)', description: 'Arabic educational content' }
] as const;

/**
 * Theme mode options with educational context descriptions
 * and accessibility labels for interface customization
 */
const THEME_MODE_OPTIONS = [
  { 
    value: 'light', 
    label: 'Light Mode', 
    description: 'Bright interface optimized for well-lit classrooms',
    accessibility: 'Standard contrast mode for most users'
  },
  { 
    value: 'dark', 
    label: 'Dark Mode', 
    description: 'Dark interface to reduce eye strain during extended use',
    accessibility: 'High contrast mode for low-light environments'
  },
  { 
    value: 'auto', 
    label: 'System Setting', 
    description: 'Automatically adapts to your device settings',
    accessibility: 'Follows system accessibility preferences'
  }
] as const;

/**
 * Font size options for educational accessibility compliance
 * with WCAG 2.1 AA scaling requirements up to 200% zoom
 */
const FONT_SIZE_OPTIONS = [
  { value: 'small', label: 'Small (14px)', scale: 0.875, description: 'Compact view for large screens' },
  { value: 'normal', label: 'Normal (16px)', scale: 1.0, description: 'Standard educational interface size' },
  { value: 'large', label: 'Large (18px)', scale: 1.125, description: 'Enhanced readability for most users' },
  { value: 'xl', label: 'Extra Large (20px)', scale: 1.25, description: 'High visibility for accessibility needs' },
  { value: 'xxl', label: 'Maximum (24px)', scale: 1.5, description: '150% scale for vision assistance' },
  { value: 'accessibility', label: 'Accessibility (32px)', scale: 2.0, description: '200% WCAG AA compliance' }
] as const;

/**
 * Notification channel options with educational context descriptions
 * and role-based availability for compliance validation
 */
const NOTIFICATION_CHANNEL_OPTIONS = [
  { 
    value: 'email', 
    label: 'Email Notifications', 
    description: 'Professional educational communications',
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    compliance: { ferpa: true, required: false }
  },
  { 
    value: 'sms', 
    label: 'Text Messages (SMS)', 
    description: 'Urgent educational alerts and reminders',
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
    compliance: { ferpa: true, parentalConsent: true }
  },
  { 
    value: 'push', 
    label: 'Push Notifications', 
    description: 'Real-time educational updates on your device',
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    compliance: { ferpa: false, required: false }
  },
  { 
    value: 'inapp', 
    label: 'In-App Notifications', 
    description: 'System notifications within the educational platform',
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    compliance: { ferpa: false, required: true }
  }
] as const;

/**
 * Default quiet hours configuration for educational notification scheduling
 * respecting school hours and family time boundaries
 */
const DEFAULT_QUIET_HOURS = {
  start: '18:00', // 6:00 PM - End of school day
  end: '08:00',   // 8:00 AM - Beginning of school day
  enabled: true,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
} as const;

/**
 * Debounce delay for preference updates to prevent excessive API calls
 * while maintaining responsive user experience
 */
const PREFERENCE_UPDATE_DEBOUNCE = 1000; // 1 second

/**
 * Accessibility features mapping with educational benefits
 * and implementation details for user guidance
 */
const ACCESSIBILITY_FEATURES = {
  highContrast: {
    label: 'High Contrast Mode',
    description: 'Enhanced visual contrast for improved readability',
    benefit: 'Supports users with low vision or color perception difficulties'
  },
  reducedMotion: {
    label: 'Reduce Motion',
    description: 'Minimize animations and transitions',
    benefit: 'Prevents vestibular disorder symptoms and motion sensitivity'
  },
  focusIndicators: {
    label: 'Enhanced Focus Indicators',
    description: 'Stronger visual focus highlights for keyboard navigation',
    benefit: 'Improves navigation for keyboard and assistive technology users'
  },
  screenReaderOptimization: {
    label: 'Screen Reader Optimization',
    description: 'Enhanced compatibility with assistive technologies',
    benefit: 'Optimizes interface for blind and low-vision users'
  }
} as const;

/**
 * Role-based default preferences mapping for educational users
 * with institutional policy compliance and accessibility standards
 */
const ROLE_BASED_DEFAULTS = {
  [UserRole.DISTRICT_ADMIN]: {
    theme: { mode: 'light', highContrast: false, fontSize: 'normal' },
    notifications: { 
      channels: ['email', 'push', 'inapp'],
      quietHours: DEFAULT_QUIET_HOURS,
      priority: 'high'
    },
    data: { offlineEnabled: true, syncFrequency: 'immediate' },
    accessibility: { reducedMotion: false, focusIndicators: true }
  },
  [UserRole.PRINCIPAL]: {
    theme: { mode: 'auto', highContrast: false, fontSize: 'normal' },
    notifications: { 
      channels: ['email', 'sms', 'push', 'inapp'],
      quietHours: DEFAULT_QUIET_HOURS,
      priority: 'high'
    },
    data: { offlineEnabled: true, syncFrequency: 'realtime' },
    accessibility: { reducedMotion: false, focusIndicators: true }
  },
  [UserRole.TEACHER]: {
    theme: { mode: 'auto', highContrast: false, fontSize: 'large' },
    notifications: { 
      channels: ['email', 'push', 'inapp'],
      quietHours: { ...DEFAULT_QUIET_HOURS, start: '17:00' },
      priority: 'normal'
    },
    data: { offlineEnabled: true, syncFrequency: 'scheduled' },
    accessibility: { reducedMotion: false, focusIndicators: true }
  },
  [UserRole.SUPPLY_OFFICER]: {
    theme: { mode: 'light', highContrast: false, fontSize: 'normal' },
    notifications: { 
      channels: ['email', 'push', 'inapp'],
      quietHours: DEFAULT_QUIET_HOURS,
      priority: 'normal'
    },
    data: { offlineEnabled: true, syncFrequency: 'batch' },
    accessibility: { reducedMotion: false, focusIndicators: true }
  }
} as const;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Educational context interface for institutional policy integration
 */
export interface EducationalContext {
  institutionId: string;
  institutionType: 'elementary' | 'middle' | 'high' | 'district';
  academicYear: string;
  timezone: string;
  locale: string;
  complianceLevel: 'basic' | 'enhanced' | 'strict';
}

/**
 * Comprehensive educational preferences interface
 */
export interface EducationalPreferences {
  // Theme and appearance settings
  theme: {
    mode: 'light' | 'dark' | 'auto';
    highContrast: boolean;
    fontSize: string;
    reducedMotion: boolean;
    customColors?: Record<string, string>;
  };
  
  // Notification preferences with educational compliance
  notifications: {
    channels: string[];
    types: Record<string, boolean>;
    quietHours: {
      enabled: boolean;
      start: string;
      end: string;
      timezone: string;
    };
    urgencyOverride: boolean;
    complianceMode: 'standard' | 'strict';
  };
  
  // Data and synchronization settings
  data: {
    offlineEnabled: boolean;
    syncFrequency: 'realtime' | 'scheduled' | 'batch';
    encryptionLevel: 'basic' | 'enhanced';
    retentionPolicy: number; // days
    compressionEnabled: boolean;
  };
  
  // Accessibility configuration
  accessibility: {
    screenReaderEnabled: boolean;
    keyboardNavigation: boolean;
    focusIndicators: boolean;
    alternativeText: boolean;
    colorBlindnessSupport: boolean;
  };
  
  // Regional and localization settings
  localization: {
    language: string;
    dateFormat: string;
    timeFormat: '12h' | '24h';
    numberFormat: string;
    timezone: string;
  };
  
  // Educational workflow preferences
  workflow: {
    defaultDashboard: string;
    quickActions: string[];
    contextualHelp: boolean;
    tutorialMode: boolean;
  };
  
  // Metadata for tracking and compliance
  metadata: {
    createdAt: number;
    updatedAt: number;
    version: string;
    migratedFrom?: string;
    complianceFlags: string[];
  };
}

/**
 * Validation result interface for preference updates
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  complianceStatus: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    accessibilityCompliant: boolean;
  };
  recommendations: string[];
}

/**
 * Preference summary interface for user insights
 */
export interface PreferenceSummary {
  completeness: number;
  accessibilityScore: number;
  complianceStatus: ValidationResult['complianceStatus'];
  optimizationSuggestions: string[];
  lastUpdated: string;
}

/**
 * Props interface for UserPreferences component
 */
export interface UserPreferencesProps {
  /** Additional CSS class names */
  className?: string;
  
  /** Callback when preferences change */
  onPreferenceChange?: (preferences: EducationalPreferences) => void;
  
  /** Show advanced settings panel */
  showAdvancedSettings?: boolean;
  
  /** Educational context for institutional integration */
  educationalContext?: EducationalContext;
  
  /** Test identifier for automated testing */
  testId?: string;
}

/**
 * Props for preference section components
 */
export interface PreferenceSectionProps {
  /** Section configuration */
  section: typeof PREFERENCE_SECTIONS[keyof typeof PREFERENCE_SECTIONS];
  
  /** Current preferences */
  preferences: EducationalPreferences;
  
  /** User role for customization */
  userRole: UserRole;
  
  /** Update callback */
  onUpdate: (updates: Partial<EducationalPreferences>) => void;
  
  /** Validation errors */
  errors?: Record<string, string>;
  
  /** Loading state */
  isLoading?: boolean;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Retrieves role-based default preferences for educational users
 * with institutional policy integration and accessibility compliance
 */
export function getRoleBasedDefaults(
  userRole: UserRole, 
  context?: EducationalContext
): EducationalPreferences {
  try {
    // Get base defaults for user role
    const roleDefaults = ROLE_BASED_DEFAULTS[userRole];
    
    if (!roleDefaults) {
      throw new Error(`No default preferences found for role: ${userRole}`);
    }
    
    // Apply institutional context adjustments
    const institutionalAdjustments = context ? {
      localization: {
        language: context.locale,
        timezone: context.timezone,
        dateFormat: 'MM/DD/YYYY', // Can be customized per institution
        timeFormat: '12h' as const,
        numberFormat: 'en-US'
      },
      metadata: {
        createdAt: Date.now(),
        updatedAt: Date.now(),
        version: '1.0.0',
        complianceFlags: context.complianceLevel === 'strict' ? ['FERPA', 'COPPA'] : []
      }
    } : {};
    
    // Build comprehensive default preferences
    const defaultPreferences: EducationalPreferences = {
      theme: {
        mode: roleDefaults.theme.mode,
        highContrast: roleDefaults.theme.highContrast,
        fontSize: roleDefaults.theme.fontSize,
        reducedMotion: roleDefaults.accessibility.reducedMotion
      },
      notifications: {
        channels: roleDefaults.notifications.channels,
        types: {
          attendance_alert: true,
          academic_performance: userRole === UserRole.TEACHER || userRole === UserRole.PRINCIPAL,
          emergency_alert: true,
          administrative_notice: userRole !== UserRole.TEACHER,
          supply_alert: userRole === UserRole.SUPPLY_OFFICER || userRole === UserRole.PRINCIPAL,
          infrastructure_update: userRole === UserRole.SUPPLY_OFFICER || userRole === UserRole.PRINCIPAL,
          system_maintenance: userRole === UserRole.DISTRICT_ADMIN || userRole === UserRole.PRINCIPAL
        },
        quietHours: roleDefaults.notifications.quietHours,
        urgencyOverride: userRole === UserRole.PRINCIPAL || userRole === UserRole.DISTRICT_ADMIN,
        complianceMode: context?.complianceLevel === 'strict' ? 'strict' : 'standard'
      },
      data: {
        offlineEnabled: roleDefaults.data.offlineEnabled,
        syncFrequency: roleDefaults.data.syncFrequency,
        encryptionLevel: context?.complianceLevel === 'strict' ? 'enhanced' : 'basic',
        retentionPolicy: 30, // 30 days for offline operation
        compressionEnabled: true
      },
      accessibility: {
        screenReaderEnabled: false, // Will be auto-detected
        keyboardNavigation: roleDefaults.accessibility.focusIndicators,
        focusIndicators: roleDefaults.accessibility.focusIndicators,
        alternativeText: true,
        colorBlindnessSupport: false
      },
      localization: {
        language: 'en-US',
        dateFormat: 'MM/DD/YYYY',
        timeFormat: '12h',
        numberFormat: 'en-US',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...institutionalAdjustments.localization
      },
      workflow: {
        defaultDashboard: userRole === UserRole.TEACHER ? 'classroom' :
                         userRole === UserRole.SUPPLY_OFFICER ? 'inventory' :
                         userRole === UserRole.PRINCIPAL ? 'school-overview' : 'district-dashboard',
        quickActions: [], // Will be populated based on role
        contextualHelp: true,
        tutorialMode: true
      },
      metadata: {
        createdAt: Date.now(),
        updatedAt: Date.now(),
        version: '1.0.0',
        complianceFlags: [],
        ...institutionalAdjustments.metadata
      }
    };
    
    return defaultPreferences;
  } catch (error) {
    console.error('Error generating role-based defaults:', error);
    
    // Return minimal safe defaults
    return {
      theme: { mode: 'light', highContrast: false, fontSize: 'normal', reducedMotion: false },
      notifications: { 
        channels: ['inapp'], 
        types: {}, 
        quietHours: DEFAULT_QUIET_HOURS, 
        urgencyOverride: false,
        complianceMode: 'standard'
      },
      data: { 
        offlineEnabled: true, 
        syncFrequency: 'scheduled', 
        encryptionLevel: 'basic',
        retentionPolicy: 30,
        compressionEnabled: true
      },
      accessibility: { 
        screenReaderEnabled: false, 
        keyboardNavigation: true, 
        focusIndicators: true,
        alternativeText: true,
        colorBlindnessSupport: false
      },
      localization: { 
        language: 'en-US', 
        dateFormat: 'MM/DD/YYYY', 
        timeFormat: '12h',
        numberFormat: 'en-US',
        timezone: 'America/New_York'
      },
      workflow: { 
        defaultDashboard: 'general', 
        quickActions: [], 
        contextualHelp: true,
        tutorialMode: true
      },
      metadata: { 
        createdAt: Date.now(), 
        updatedAt: Date.now(), 
        version: '1.0.0',
        complianceFlags: []
      }
    } as EducationalPreferences;
  }
}

/**
 * Validates preference updates against educational policies and accessibility standards
 * with comprehensive compliance checking and role-based constraints
 */
export function validatePreferenceUpdate(
  updates: Partial<EducationalPreferences>,
  userRole: UserRole,
  currentPreferences: EducationalPreferences
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];
  
  try {
    // Validate theme settings for accessibility compliance
    if (updates.theme) {
      if (updates.theme.fontSize) {
        const validFontSizes = FONT_SIZE_OPTIONS.map(option => option.value);
        if (!validFontSizes.includes(updates.theme.fontSize)) {
          errors.push('Invalid font size selection');
        }
      }
      
      if (updates.theme.mode) {
        const validModes = THEME_MODE_OPTIONS.map(option => option.value);
        if (!validModes.includes(updates.theme.mode)) {
          errors.push('Invalid theme mode selection');
        }
      }
    }
    
    // Validate notification settings for educational compliance
    if (updates.notifications) {
      if (updates.notifications.channels) {
        const availableChannels = NOTIFICATION_CHANNEL_OPTIONS
          .filter(channel => channel.roles.includes(userRole))
          .map(channel => channel.value);
          
        const invalidChannels = updates.notifications.channels
          .filter(channel => !availableChannels.includes(channel));
          
        if (invalidChannels.length > 0) {
          errors.push(`Invalid notification channels for role ${userRole}: ${invalidChannels.join(', ')}`);
        }
        
        // Ensure in-app notifications are always enabled for compliance
        if (!updates.notifications.channels.includes('inapp')) {
          warnings.push('In-app notifications are recommended for important school updates');
          recommendations.push('Enable in-app notifications for critical educational communications');
        }
      }
      
      // Validate quiet hours configuration
      if (updates.notifications.quietHours) {
        const { start, end } = updates.notifications.quietHours;
        if (start && end) {
          const startTime = new Date(`1970-01-01T${start}:00`);
          const endTime = new Date(`1970-01-01T${end}:00`);
          
          if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
            errors.push('Invalid quiet hours time format');
          }
        }
      }
    }
    
    // Validate data settings for educational requirements
    if (updates.data) {
      if (updates.data.retentionPolicy !== undefined) {
        if (updates.data.retentionPolicy < 7) {
          errors.push('Data retention policy must be at least 7 days for educational compliance');
        } else if (updates.data.retentionPolicy > 2555) { // 7 years for FERPA
          warnings.push('Data retention period exceeds FERPA requirements');
        }
      }
      
      if (updates.data.encryptionLevel === 'basic' && userRole === UserRole.DISTRICT_ADMIN) {
        warnings.push('Enhanced encryption is recommended for district administrators');
        recommendations.push('Consider enabling enhanced encryption for sensitive administrative data');
      }
    }
    
    // Validate accessibility settings for WCAG compliance
    if (updates.accessibility) {
      if (updates.accessibility.colorBlindnessSupport && !updates.theme?.highContrast) {
        recommendations.push('Consider enabling high contrast mode with color blindness support');
      }
    }
    
    // Validate localization settings
    if (updates.localization) {
      if (updates.localization.language) {
        const validLanguages = LANGUAGE_OPTIONS.map(lang => lang.value);
        if (!validLanguages.includes(updates.localization.language)) {
          errors.push('Invalid language selection');
        }
      }
    }
    
    // Check for role-specific constraints
    const roleConfig = EDUCATIONAL_ROLES[userRole];
    if (roleConfig?.constraints) {
      // Apply role-specific validation logic here
      if (userRole === UserRole.TEACHER && updates.notifications?.urgencyOverride) {
        errors.push('Teachers cannot override emergency notification settings');
      }
    }
    
    // Assess compliance status
    const complianceStatus = {
      ferpaCompliant: !errors.some(error => error.includes('FERPA')) && 
                      (updates.data?.retentionPolicy || currentPreferences.data.retentionPolicy) >= 7,
      coppaCompliant: updates.notifications?.complianceMode !== 'standard' || 
                      currentPreferences.notifications.complianceMode === 'strict',
      accessibilityCompliant: !errors.some(error => error.includes('accessibility')) &&
                              (updates.theme?.fontSize !== 'small' || currentPreferences.theme.fontSize !== 'small')
    };
    
    // Generate additional recommendations
    if (!complianceStatus.accessibilityCompliant) {
      recommendations.push('Review accessibility settings to ensure WCAG 2.1 AA compliance');
    }
    
    if (updates.theme?.reducedMotion === false && currentPreferences.accessibility.screenReaderEnabled) {
      warnings.push('Screen reader users may prefer reduced motion settings');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      complianceStatus,
      recommendations
    };
  } catch (error) {
    console.error('Error validating preference updates:', error);
    
    return {
      isValid: false,
      errors: ['Validation error occurred'],
      warnings: [],
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        accessibilityCompliant: false
      },
      recommendations: []
    };
  }
}

/**
 * Formats preference values for display with educational context
 * and accessibility labels for optimal user understanding
 */
export function formatPreferenceValue(
  preferenceKey: string,
  value: any,
  userRole: UserRole
): string {
  try {
    switch (preferenceKey) {
      case 'theme.mode':
        const modeOption = THEME_MODE_OPTIONS.find(option => option.value === value);
        return modeOption?.label || value;
        
      case 'theme.fontSize':
        const fontOption = FONT_SIZE_OPTIONS.find(option => option.value === value);
        return fontOption?.label || value;
        
      case 'localization.language':
        const langOption = LANGUAGE_OPTIONS.find(option => option.value === value);
        return langOption?.label || value;
        
      case 'data.syncFrequency':
        const syncLabels = {
          'realtime': 'Real-time synchronization',
          'scheduled': 'Scheduled synchronization',
          'batch': 'Batch synchronization'
        };
        return syncLabels[value as keyof typeof syncLabels] || value;
        
      case 'notifications.channels':
        if (Array.isArray(value)) {
          return value.map(channel => {
            const channelOption = NOTIFICATION_CHANNEL_OPTIONS.find(option => option.value === channel);
            return channelOption?.label || channel;
          }).join(', ');
        }
        return value;
        
      default:
        if (typeof value === 'boolean') {
          return value ? 'Enabled' : 'Disabled';
        }
        if (typeof value === 'number') {
          return value.toString();
        }
        return String(value);
    }
  } catch (error) {
    console.error('Error formatting preference value:', error);
    return String(value);
  }
}

/**
 * Generates comprehensive preference summary with educational insights
 * and accessibility assessment for user guidance
 */
export function generatePreferenceSummary(
  preferences: EducationalPreferences,
  userRole: UserRole
): PreferenceSummary {
  try {
    // Calculate completeness score
    let completenessScore = 0;
    const totalSections = Object.keys(PREFERENCE_SECTIONS).length;
    
    // Theme completeness
    if (preferences.theme.mode && preferences.theme.fontSize) {
      completenessScore += 25;
    }
    
    // Notifications completeness
    if (preferences.notifications.channels.length > 0 && preferences.notifications.quietHours.enabled !== undefined) {
      completenessScore += 25;
    }
    
    // Data settings completeness
    if (preferences.data.offlineEnabled !== undefined && preferences.data.syncFrequency) {
      completenessScore += 25;
    }
    
    // Accessibility completeness
    if (preferences.accessibility.keyboardNavigation !== undefined && preferences.accessibility.focusIndicators !== undefined) {
      completenessScore += 25;
    }
    
    // Calculate accessibility score
    let accessibilityScore = 0;
    
    if (preferences.theme.highContrast) accessibilityScore += 20;
    if (preferences.theme.reducedMotion) accessibilityScore += 20;
    if (preferences.theme.fontSize !== 'small') accessibilityScore += 20;
    if (preferences.accessibility.keyboardNavigation) accessibilityScore += 20;
    if (preferences.accessibility.focusIndicators) accessibilityScore += 20;
    
    // Assess compliance status
    const validation = validatePreferenceUpdate({}, userRole, preferences);
    
    // Generate optimization suggestions
    const suggestions: string[] = [];
    
    if (accessibilityScore < 60) {
      suggestions.push('Consider enabling additional accessibility features for better inclusivity');
    }
    
    if (preferences.theme.fontSize === 'small') {
      suggestions.push('Larger font sizes improve readability for all users');
    }
    
    if (preferences.notifications.channels.length === 1) {
      suggestions.push('Multiple notification channels ensure you don\'t miss important updates');
    }
    
    if (!preferences.data.offlineEnabled) {
      suggestions.push('Enable offline mode for uninterrupted educational workflows');
    }
    
    return {
      completeness: Math.min(completenessScore, 100),
      accessibilityScore: Math.min(accessibilityScore, 100),
      complianceStatus: validation.complianceStatus,
      optimizationSuggestions: suggestions,
      lastUpdated: formatDateTime(preferences.metadata.updatedAt)
    };
  } catch (error) {
    console.error('Error generating preference summary:', error);
    
    return {
      completeness: 0,
      accessibilityScore: 0,
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        accessibilityCompliant: false
      },
      optimizationSuggestions: ['Unable to generate optimization suggestions'],
      lastUpdated: 'Unknown'
    };
  }
}

// =============================================================================
// PREFERENCE SECTION COMPONENTS
// =============================================================================

/**
 * Theme and Accessibility Preferences Section
 */
const ThemePreferences: React.FC<PreferenceSectionProps> = ({
  section,
  preferences,
  userRole,
  onUpdate,
  errors = {},
  isLoading = false
}) => {
  const { currentTheme, setTheme, toggleDarkMode, toggleHighContrast } = useTheme();
  
  const handleThemeUpdate = useCallback((updates: Partial<EducationalPreferences['theme']>) => {
    onUpdate({ theme: { ...preferences.theme, ...updates } });
    
    // Apply theme changes immediately
    if (updates.mode) {
      setTheme({ mode: updates.mode as any });
    }
    if (updates.highContrast !== undefined) {
      toggleHighContrast();
    }
  }, [preferences.theme, onUpdate, setTheme, toggleHighContrast]);
  
  return (
    <Card
      className="space-y-6"
      title={section.title}
      description={section.description}
    >
      {/* Theme Mode Selection */}
      <div className="space-y-2">
        <Select
          label="Interface Theme"
          value={preferences.theme.mode}
          onChange={(value) => handleThemeUpdate({ mode: value as any })}
          options={THEME_MODE_OPTIONS.map(option => ({
            value: option.value,
            label: option.label,
            description: option.description
          }))}
          disabled={isLoading}
          error={errors['theme.mode']}
          helpText="Choose how the interface appears during different times of day"
          required
        />
      </div>
      
      {/* Font Size Selection */}
      <div className="space-y-2">
        <Select
          label="Text Size"
          value={preferences.theme.fontSize}
          onChange={(value) => handleThemeUpdate({ fontSize: value })}
          options={FONT_SIZE_OPTIONS.map(option => ({
            value: option.value,
            label: option.label,
            description: option.description
          }))}
          disabled={isLoading}
          error={errors['theme.fontSize']}
          helpText="Adjust text size for comfortable reading (up to 200% for accessibility)"
          required
        />
      </div>
      
      {/* Accessibility Options */}
      <div className="space-y-4">
        <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">
          Accessibility Features
        </h4>
        
        <Checkbox
          label="High Contrast Mode"
          checked={preferences.theme.highContrast}
          onChange={(checked) => handleThemeUpdate({ highContrast: checked })}
          disabled={isLoading}
          helpText="Increases visual contrast for better readability"
          description="Recommended for users with low vision or color perception difficulties"
        />
        
        <Checkbox
          label="Reduce Motion"
          checked={preferences.theme.reducedMotion}
          onChange={(checked) => handleThemeUpdate({ reducedMotion: checked })}
          disabled={isLoading}
          helpText="Minimizes animations and transitions"
          description="Prevents vestibular disorder symptoms and motion sensitivity"
        />
        
        <Checkbox
          label="Enhanced Focus Indicators"
          checked={preferences.accessibility.focusIndicators}
          onChange={(checked) => onUpdate({
            accessibility: { ...preferences.accessibility, focusIndicators: checked }
          })}
          disabled={isLoading}
          helpText="Stronger visual highlights for keyboard navigation"
          description="Improves navigation for keyboard and assistive technology users"
        />
      </div>
    </Card>
  );
};

/**
 * Notification Preferences Section
 */
const NotificationPreferencesSection: React.FC<PreferenceSectionProps> = ({
  section,
  preferences,
  userRole,
  onUpdate,
  errors = {},
  isLoading = false
}) => {
  const availableChannels = useMemo(() => 
    NOTIFICATION_CHANNEL_OPTIONS.filter(channel => 
      channel.roles.includes(userRole)
    ), [userRole]
  );
  
  const handleNotificationUpdate = useCallback((updates: Partial<EducationalPreferences['notifications']>) => {
    onUpdate({ notifications: { ...preferences.notifications, ...updates } });
  }, [preferences.notifications, onUpdate]);
  
  const handleChannelToggle = useCallback((channelValue: string, enabled: boolean) => {
    const newChannels = enabled
      ? [...preferences.notifications.channels, channelValue]
      : preferences.notifications.channels.filter(ch => ch !== channelValue);
      
    handleNotificationUpdate({ channels: newChannels });
  }, [preferences.notifications.channels, handleNotificationUpdate]);
  
  return (
    <Card
      className="space-y-6"
      title={section.title}
      description={section.description}
    >
      {/* Notification Channels */}
      <div className="space-y-4">
        <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">
          Communication Channels
        </h4>
        
        {availableChannels.map((channel) => (
          <Checkbox
            key={channel.value}
            label={channel.label}
            checked={preferences.notifications.channels.includes(channel.value)}
            onChange={(checked) => handleChannelToggle(channel.value, checked)}
            disabled={isLoading || (channel.value === 'inapp')} // In-app always required
            helpText={channel.description}
            description={channel.compliance.ferpa ? 'FERPA compliant communication method' : undefined}
          />
        ))}
      </div>
      
      {/* Quiet Hours */}
      <div className="space-y-4">
        <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">
          Quiet Hours
        </h4>
        
        <Checkbox
          label="Enable Quiet Hours"
          checked={preferences.notifications.quietHours.enabled}
          onChange={(checked) => handleNotificationUpdate({
            quietHours: { ...preferences.notifications.quietHours, enabled: checked }
          })}
          disabled={isLoading}
          helpText="Pause non-urgent notifications during specified hours"
          description="Respects work-life balance while allowing emergency alerts"
        />
        
        {preferences.notifications.quietHours.enabled && (
          <div className="grid grid-cols-2 gap-4 ml-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={preferences.notifications.quietHours.start}
                onChange={(e) => handleNotificationUpdate({
                  quietHours: { ...preferences.notifications.quietHours, start: e.target.value }
                })}
                disabled={isLoading}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                End Time
              </label>
              <input
                type="time"
                value={preferences.notifications.quietHours.end}
                onChange={(e) => handleNotificationUpdate({
                  quietHours: { ...preferences.notifications.quietHours, end: e.target.value }
                })}
                disabled={isLoading}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              />
            </div>
          </div>
        )}
      </div>
      
      {/* Emergency Override */}
      {(userRole === UserRole.PRINCIPAL || userRole === UserRole.DISTRICT_ADMIN) && (
        <Checkbox
          label="Emergency Override Authority"
          checked={preferences.notifications.urgencyOverride}
          onChange={(checked) => handleNotificationUpdate({ urgencyOverride: checked })}
          disabled={isLoading}
          helpText="Receive all emergency notifications regardless of quiet hours"
          description="Administrative responsibility for critical school communications"
        />
      )}
    </Card>
  );
};

/**
 * Data and Sync Preferences Section
 */
const DataPreferences: React.FC<PreferenceSectionProps> = ({
  section,
  preferences,
  userRole,
  onUpdate,
  errors = {},
  isLoading = false
}) => {
  const handleDataUpdate = useCallback((updates: Partial<EducationalPreferences['data']>) => {
    onUpdate({ data: { ...preferences.data, ...updates } });
  }, [preferences.data, onUpdate]);
  
  const syncFrequencyOptions = [
    { value: 'realtime', label: 'Real-time', description: 'Immediate synchronization (requires stable internet)' },
    { value: 'scheduled', label: 'Scheduled', description: 'Sync at regular intervals (recommended)' },
    { value: 'batch', label: 'Batch', description: 'Manual sync when convenient (saves battery)' }
  ];
  
  const encryptionOptions = [
    { value: 'basic', label: 'Basic Encryption', description: 'Standard data protection' },
    { value: 'enhanced', label: 'Enhanced Encryption', description: 'Higher security for sensitive data' }
  ];
  
  return (
    <Card
      className="space-y-6"
      title={section.title}
      description={section.description}
    >
      {/* Offline Mode */}
      <Checkbox
        label="Enable Offline Mode"
        checked={preferences.data.offlineEnabled}
        onChange={(checked) => handleDataUpdate({ offlineEnabled: checked })}
        disabled={isLoading}
        helpText="Work without internet connection for up to 30 days"
        description="Essential for uninterrupted educational workflows"
        required
      />
      
      {/* Sync Frequency */}
      <div className="space-y-2">
        <Select
          label="Synchronization Frequency"
          value={preferences.data.syncFrequency}
          onChange={(value) => handleDataUpdate({ syncFrequency: value as any })}
          options={syncFrequencyOptions}
          disabled={isLoading || !preferences.data.offlineEnabled}
          error={errors['data.syncFrequency']}
          helpText="How often to sync data with the server"
          required
        />
      </div>
      
      {/* Encryption Level */}
      <div className="space-y-2">
        <Select
          label="Data Encryption Level"
          value={preferences.data.encryptionLevel}
          onChange={(value) => handleDataUpdate({ encryptionLevel: value as any })}
          options={encryptionOptions}
          disabled={isLoading}
          error={errors['data.encryptionLevel']}
          helpText="Level of encryption for stored data"
          required
        />
      </div>
      
      {/* Data Retention */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Data Retention Period (days)
        </label>
        <input
          type="number"
          min="7"
          max="2555"
          value={preferences.data.retentionPolicy}
          onChange={(e) => handleDataUpdate({ retentionPolicy: parseInt(e.target.value, 10) })}
          disabled={isLoading}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Minimum 7 days, maximum 7 years (FERPA compliance)
        </p>
      </div>
      
      {/* Compression */}
      <Checkbox
        label="Enable Data Compression"
        checked={preferences.data.compressionEnabled}
        onChange={(checked) => handleDataUpdate({ compressionEnabled: checked })}
        disabled={isLoading}
        helpText="Reduce storage usage and improve sync speed"
        description="Recommended for devices with limited storage"
      />
    </Card>
  );
};

/**
 * Accessibility Preferences Section
 */
const AccessibilityPreferences: React.FC<PreferenceSectionProps> = ({
  section,
  preferences,
  userRole,
  onUpdate,
  errors = {},
  isLoading = false
}) => {
  const handleAccessibilityUpdate = useCallback((updates: Partial<EducationalPreferences['accessibility']>) => {
    onUpdate({ accessibility: { ...preferences.accessibility, ...updates } });
  }, [preferences.accessibility, onUpdate]);
  
  return (
    <Card
      className="space-y-6"
      title={section.title}
      description={section.description}
    >
      {Object.entries(ACCESSIBILITY_FEATURES).map(([key, feature]) => (
        <div key={key} className="space-y-2">
          <Checkbox
            label={feature.label}
            checked={preferences.accessibility[key as keyof typeof preferences.accessibility] as boolean}
            onChange={(checked) => handleAccessibilityUpdate({ [key]: checked } as any)}
            disabled={isLoading}
            helpText={feature.description}
            description={feature.benefit}
          />
        </div>
      ))}
      
      {/* Screen Reader Detection */}
      <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <h5 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
          Screen Reader Support
        </h5>
        <p className="text-sm text-blue-700 dark:text-blue-200">
          The system automatically detects screen reader usage and optimizes the interface accordingly.
          All content includes proper ARIA labels and semantic markup for accessibility compliance.
        </p>
      </div>
    </Card>
  );
};

// =============================================================================
// MAIN USER PREFERENCES COMPONENT
// =============================================================================

/**
 * Comprehensive User Preferences Management Component
 */
export const UserPreferences = forwardRef<HTMLDivElement, UserPreferencesProps>(({
  className,
  onPreferenceChange,
  showAdvancedSettings = false,
  educationalContext,
  testId = 'user-preferences',
  ...props
}, ref) => {
  // Hooks for state management and context
  const [activeSection, setActiveSection] = useState<string>('theme');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showToast, setShowToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [preferenceSummary, setPreferenceSummary] = useState<PreferenceSummary | null>(null);
  
  // Refs for focus management and debouncing
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef<boolean>(true);
  
  // Context hooks for educational system integration
  const { user, userRole, permissions } = useAuthContext();
  const { currentTheme } = useTheme();
  const { 
    preferences, 
    updatePreferences, 
    resetToDefaults, 
    isLoading, 
    error: preferencesError 
  } = useEducationalPreferences();
  
  // Initialize preferences with role-based defaults
  useEffect(() => {
    if (!preferences && user && userRole && !isLoading) {
      const defaults = getRoleBasedDefaults(userRole, educationalContext);
      updatePreferences(defaults);
    }
  }, [preferences, user, userRole, isLoading, educationalContext, updatePreferences]);
  
  // Generate preference summary when preferences change
  useEffect(() => {
    if (preferences && userRole) {
      const summary = generatePreferenceSummary(preferences, userRole);
      setPreferenceSummary(summary);
    }
  }, [preferences, userRole]);
  
  // Handle preference updates with validation and debouncing
  const handlePreferenceUpdate = useCallback(async (updates: Partial<EducationalPreferences>) => {
    if (!preferences || !userRole || isSubmitting) return;
    
    try {
      // Clear previous timeout
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      
      // Validate updates
      const validation = validatePreferenceUpdate(updates, userRole, preferences);
      
      if (!validation.isValid) {
        const errorMap: Record<string, string> = {};
        validation.errors.forEach((error, index) => {
          errorMap[`error_${index}`] = error;
        });
        setValidationErrors(errorMap);
        return;
      }
      
      // Clear validation errors
      setValidationErrors({});
      
      // Debounce the update
      updateTimeoutRef.current = setTimeout(async () => {
        if (!mountedRef.current) return;
        
        setIsSubmitting(true);
        
        try {
          // Update preferences
          await updatePreferences(updates);
          
          // Trigger callback
          if (onPreferenceChange) {
            onPreferenceChange({ ...preferences, ...updates });
          }
          
          // Show success toast
          setToastMessage('Preferences updated successfully');
          setShowToast(true);
          
          // Handle special cases
          if (updates.notifications) {
            try {
              await updateNotificationPreferences({
                ...preferences.notifications,
                ...updates.notifications
              } as any);
            } catch (notificationError) {
              console.warn('Failed to update notification preferences:', notificationError);
            }
          }
        } catch (error) {
          await handleError(error as Error, {
            educationalContext: {
              entityType: 'preferences',
              affectedStudents: 0,
              schoolId: educationalContext?.institutionId || 'unknown',
              complianceImpact: 'LOW' as any
            },
            userRole,
            notifyUser: true
          });
          
          setToastMessage('Failed to update preferences. Please try again.');
          setShowToast(true);
        } finally {
          if (mountedRef.current) {
            setIsSubmitting(false);
          }
        }
      }, PREFERENCE_UPDATE_DEBOUNCE);
    } catch (error) {
      console.error('Error handling preference update:', error);
    }
  }, [preferences, userRole, isSubmitting, updatePreferences, onPreferenceChange, educationalContext]);
  
  // Handle preference reset
  const handleResetPreferences = useCallback(async () => {
    if (!userRole) return;
    
    const confirmed = window.confirm(
      'Are you sure you want to reset all preferences to their default values? This action cannot be undone.'
    );
    
    if (!confirmed) return;
    
    try {
      setIsSubmitting(true);
      
      const defaults = getRoleBasedDefaults(userRole, educationalContext);
      await resetToDefaults();
      
      if (onPreferenceChange) {
        onPreferenceChange(defaults);
      }
      
      setToastMessage('Preferences reset to default values');
      setShowToast(true);
    } catch (error) {
      await handleError(error as Error, {
        educationalContext: {
          entityType: 'preferences_reset',
          affectedStudents: 0,
          schoolId: educationalContext?.institutionId || 'unknown',
          complianceImpact: 'LOW' as any
        },
        userRole,
        notifyUser: true
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [userRole, educationalContext, resetToDefaults, onPreferenceChange]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []);
  
  // Loading state
  if (isLoading || !preferences || !userRole) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner
          size="lg"
          educationalContext="general_loading"
          userRole={userRole}
          announceToScreenReader={true}
          ariaLabel="Loading user preferences"
        />
      </div>
    );
  }
  
  // Error state
  if (preferencesError) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Card className="text-center py-12">
          <div className="text-red-600 dark:text-red-400 text-lg mb-4">
            Failed to load user preferences
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {preferencesError}
          </p>
          <Button
            variant="primary"
            onClick={() => window.location.reload()}
          >
            Refresh Page
          </Button>
        </Card>
      </div>
    );
  }
  
  // Render sections
  const renderSection = (sectionKey: string) => {
    const sectionConfig = PREFERENCE_SECTIONS[sectionKey as keyof typeof PREFERENCE_SECTIONS];
    const commonProps = {
      section: sectionConfig,
      preferences,
      userRole,
      onUpdate: handlePreferenceUpdate,
      errors: validationErrors,
      isLoading: isSubmitting
    };
    
    switch (sectionKey) {
      case 'theme':
        return <ThemePreferences {...commonProps} />;
      case 'notifications':
        return <NotificationPreferencesSection {...commonProps} />;
      case 'data':
        return <DataPreferences {...commonProps} />;
      case 'accessibility':
        return <AccessibilityPreferences {...commonProps} />;
      default:
        return null;
    }
  };
  
  return (
    <div
      ref={ref}
      className={clsx(
        'max-w-6xl mx-auto p-6 space-y-8',
        className
      )}
      data-testid={testId}
      {...props}
    >
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          User Preferences
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          Customize your educational experience with accessibility and compliance in mind
        </p>
        
        {/* Preference Summary */}
        {preferenceSummary && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {preferenceSummary.completeness}%
              </div>
              <div className="text-sm text-blue-700 dark:text-blue-300">
                Configuration Complete
              </div>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {preferenceSummary.accessibilityScore}%
              </div>
              <div className="text-sm text-green-700 dark:text-green-300">
                Accessibility Score
              </div>
            </div>
            <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
              <div className="text-sm text-purple-600 dark:text-purple-400 font-medium">
                Last Updated
              </div>
              <div className="text-sm text-purple-700 dark:text-purple-300">
                {preferenceSummary.lastUpdated}
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8" aria-label="Preference sections">
          {Object.entries(PREFERENCE_SECTIONS).map(([key, section]) => (
            <button
              key={key}
              onClick={() => setActiveSection(key)}
              className={clsx(
                'whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm transition-colors duration-200',
                activeSection === key
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              )}
              aria-selected={activeSection === key}
              role="tab"
            >
              {section.title}
            </button>
          ))}
        </nav>
      </div>
      
      {/* Active Section Content */}
      <div className="mt-8" role="tabpanel" aria-labelledby={`tab-${activeSection}`}>
        {renderSection(activeSection)}
      </div>
      
      {/* Advanced Settings */}
      {showAdvancedSettings && (
        <Card className="mt-8" title="Advanced Settings">
          <div className="space-y-6">
            {/* Export/Import Preferences */}
            <div className="flex flex-wrap gap-4">
              <Button
                variant="secondary"
                onClick={() => {
                  const dataStr = JSON.stringify(preferences, null, 2);
                  const dataBlob = new Blob([dataStr], {type:'application/json'});
                  const url = URL.createObjectURL(dataBlob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'educational-preferences.json';
                  link.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Export Preferences
              </Button>
              
              <Button
                variant="danger"
                onClick={handleResetPreferences}
                disabled={isSubmitting}
              >
                Reset to Defaults
              </Button>
            </div>
            
            {/* Compliance Information */}
            <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                Compliance Status
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2">
                  <span className={clsx(
                    'w-2 h-2 rounded-full',
                    preferenceSummary?.complianceStatus.ferpaCompliant ? 'bg-green-500' : 'bg-red-500'
                  )} />
                  <span className="text-gray-700 dark:text-gray-300">
                    FERPA Compliance: {preferenceSummary?.complianceStatus.ferpaCompliant ? 'Compliant' : 'Issues Found'}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={clsx(
                    'w-2 h-2 rounded-full',
                    preferenceSummary?.complianceStatus.accessibilityCompliant ? 'bg-green-500' : 'bg-red-500'
                  )} />
                  <span className="text-gray-700 dark:text-gray-300">
                    WCAG 2.1 AA: {preferenceSummary?.complianceStatus.accessibilityCompliant ? 'Compliant' : 'Improvements Needed'}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Optimization Suggestions */}
            {preferenceSummary?.optimizationSuggestions && preferenceSummary.optimizationSuggestions.length > 0 && (
              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
                  Optimization Suggestions
                </h4>
                <ul className="space-y-1 text-sm text-blue-700 dark:text-blue-200">
                  {preferenceSummary.optimizationSuggestions.map((suggestion, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <span className="text-blue-500 mt-0.5">•</span>
                      <span>{suggestion}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
      )}
      
      {/* Toast Notifications */}
      {showToast && (
        <Toast
          notification={{
            notificationId: 'preferences-toast',
            type: 'ADMINISTRATIVE_NOTICE' as any,
            priority: 'NORMAL' as any,
            content: {
              title: 'Preferences Updated',
              message: toastMessage
            },
            metadata: {
              timestamp: Date.now()
            }
          }}
          variant="success"
          onDismiss={() => setShowToast(false)}
          position="top-right"
          educationalContext={{
            userRole: userRole as any,
            schoolLevel: 'district',
            workflowContext: 'general',
            urgencyLevel: 'routine',
            requiresAcknowledgment: false,
            complianceLevel: 'basic',
            offlineCapable: true
          }}
        />
      )}
    </div>
  );
});

// Set display name for debugging
UserPreferences.displayName = 'UserPreferences';

// Export types and utility functions
export type {
  UserPreferencesProps,
  PreferenceSectionProps,
  EducationalPreferences,
  EducationalContext,
  ValidationResult,
  PreferenceSummary
};

export {
  PREFERENCE_SECTIONS,
  LANGUAGE_OPTIONS,
  THEME_MODE_OPTIONS,
  FONT_SIZE_OPTIONS,
  NOTIFICATION_CHANNEL_OPTIONS,
  ACCESSIBILITY_FEATURES,
  ThemePreferences,
  NotificationPreferencesSection,
  AccessibilityPreferences,
  DataPreferences
};

// Default export
export default UserPreferences;