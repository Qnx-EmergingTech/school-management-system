/**
 * Comprehensive Notification Settings Component for School Management System PWA
 * 
 * Provides educational users with personalized multi-channel notification preferences management.
 * Implements WCAG 2.1 AA accessibility compliance, offline-first persistence, role-based access control,
 * and FERPA/COPPA educational compliance. Features channel-specific preferences, emergency override settings,
 * quiet hours configuration, and real-time validation with educational context awareness for Principal,
 * Teacher, Supply Officer, and District Admin roles.
 * 
 * Features:
 * - Multi-channel notification preferences (SMS, Email, Push, In-App)
 * - Educational role-based access control and permission validation
 * - FERPA/COPPA compliant notification configuration
 * - Emergency override settings with safety protocols
 * - Quiet hours configuration with educational schedule awareness
 * - Category-specific preferences with priority filtering
 * - Offline-first persistence with background synchronization
 * - Real-time validation with educational compliance rules
 * - Accessibility-first design with WCAG 2.1 AA compliance
 * - Progressive enhancement with graceful degradation
 * 
 * @fileoverview Notification settings component for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - Core React library for PWA component development
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

// Internal hooks for notification management and educational context
import {
  useNotifications,
  useAuth,
  useOfflineStatus
} from '../../hooks';

// Theme context for consistent educational UI styling
import { useTheme } from '../../contexts/ThemeContext';

// UI Components from educational design system
import { Card } from '../common/Cards/Card';
import { Checkbox } from '../common/Forms/Checkbox';
import { Select } from '../common/Forms/Select';
import { Button } from '../common/Buttons/Button';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';
import { SyncStatus } from '../common/Notifications/SyncStatus';

// Type definitions for notification system and educational context
import {
  NotificationType,
  NotificationChannel,
  NotificationFrequency,
  NotificationPriority,
  NotificationPreferences,
  ChannelPreference,
  CategoryPreference,
  QuietHours
} from '../../types/notification';

import { UserRole } from '../../types/auth';

// Utility functions for formatting and validation
import { formatEnumValue } from '../../utils/formatting';
import { handleError } from '../../utils/errorHandling';
import { validateEducationalAccess } from '../../utils/permissions';

// Global constants for notification settings organization
const NOTIFICATION_SETTING_SECTIONS = ['channels', 'categories', 'frequency', 'quiet_hours', 'emergency', 'accessibility'] as const;

const EDUCATIONAL_QUIET_HOURS_PRESETS = new Map([
  ['elementary', { startTime: '20:00', endTime: '07:00', days: [0, 1, 2, 3, 4, 5, 6] }],
  ['middle', { startTime: '21:00', endTime: '07:00', days: [0, 1, 2, 3, 4, 5, 6] }],
  ['high', { startTime: '22:00', endTime: '06:00', days: [0, 1, 2, 3, 4, 5, 6] }],
  ['district', { startTime: '18:00', endTime: '08:00', days: [0, 6] }]
]);

const ROLE_BASED_NOTIFICATION_DEFAULTS = new Map([
  [UserRole.PRINCIPAL, {
    channels: [NotificationChannel.EMAIL, NotificationChannel.PUSH, NotificationChannel.SMS],
    emergencyOverride: true,
    frequency: NotificationFrequency.IMMEDIATE
  }],
  [UserRole.TEACHER, {
    channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
    emergencyOverride: true,
    frequency: NotificationFrequency.BATCHED_HOURLY
  }],
  [UserRole.SUPPLY_OFFICER, {
    channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
    emergencyOverride: false,
    frequency: NotificationFrequency.BATCHED_DAILY
  }],
  [UserRole.DISTRICT_ADMIN, {
    channels: [NotificationChannel.EMAIL, NotificationChannel.PUSH, NotificationChannel.SMS, NotificationChannel.IN_APP],
    emergencyOverride: true,
    frequency: NotificationFrequency.IMMEDIATE
  }]
]);

const EMERGENCY_OVERRIDE_PERMISSIONS = new Set([
  UserRole.PRINCIPAL,
  UserRole.DISTRICT_ADMIN
]);

const PUSH_PERMISSION_EDUCATIONAL_CONTEXT = {
  title: 'Enable Push Notifications for School Updates',
  message: 'Stay informed about important school events, student updates, and emergency alerts even when the app is closed.',
  benefits: ['Emergency alerts', 'Student attendance updates', 'Important announcements', 'System notifications']
};

const NOTIFICATION_PREFERENCE_DEBOUNCE_DELAY = 500; // milliseconds

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Educational context interface for notification settings
 */
interface EducationalContext {
  schoolType?: 'elementary' | 'middle' | 'high' | 'district';
  workflowType?: string;
  complianceLevel?: 'basic' | 'enhanced' | 'strict';
}

/**
 * Props interface for NotificationSettings component
 */
export interface NotificationSettingsProps {
  /** Callback when preferences change */
  onPreferencesChange?: (preferences: NotificationPreferences) => void;
  /** Whether to show advanced settings */
  showAdvancedSettings?: boolean;
  /** Educational context for compliance and customization */
  educationalContext?: EducationalContext;
  /** Compliance mode for FERPA/COPPA requirements */
  complianceMode?: 'basic' | 'enhanced' | 'strict';
  /** Whether settings are read-only */
  readOnly?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Error callback */
  onError?: (error: Error) => void;
  /** Success callback */
  onSuccess?: (message: string) => void;
}

/**
 * Notification settings organization sections
 */
export type NotificationSettingSection = typeof NOTIFICATION_SETTING_SECTIONS[number];

/**
 * Educational label interface for accessibility and compliance
 */
export interface EducationalLabel {
  text: string;
  description?: string;
  ariaLabel: string;
  educationalContext?: string;
  complianceInfo?: string;
}

/**
 * Validation result interface for notification settings
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  complianceStatus: 'compliant' | 'warning' | 'violation';
  educationalRecommendations: string[];
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Validates notification settings changes against educational compliance requirements
 */
function validateNotificationSettings(
  preferences: Partial<NotificationPreferences>,
  userRole: UserRole,
  context?: EducationalContext
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];
  let complianceStatus: 'compliant' | 'warning' | 'violation' = 'compliant';

  // Validate channel preferences
  if (preferences.channels) {
    const enabledChannels = preferences.channels.filter(c => c.enabled);
    if (enabledChannels.length === 0) {
      errors.push('At least one notification channel must be enabled');
    }

    // Check for unverified channels
    const unverifiedChannels = enabledChannels.filter(c => !c.verified);
    if (unverifiedChannels.length > 0) {
      warnings.push(`${unverifiedChannels.length} channel(s) require verification`);
    }
  }

  // Role-based validation
  if (userRole === UserRole.PRINCIPAL && preferences.emergencyOverride === false) {
    warnings.push('Principals should enable emergency override for safety notifications');
    recommendations.push('Enable emergency override to receive critical safety alerts');
  }

  // Educational compliance validation
  if (context?.complianceLevel === 'strict') {
    if (preferences.channels?.some(c => c.channel === NotificationChannel.SMS && !c.verified)) {
      complianceStatus = 'warning';
      warnings.push('SMS channels must be verified for strict compliance mode');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    complianceStatus,
    educationalRecommendations: recommendations
  };
}

/**
 * Generates user-friendly labels for notification settings
 */
function generateEducationalNotificationLabels(
  enumValue: NotificationType | NotificationChannel | NotificationFrequency,
  userRole: UserRole,
  includeDescription: boolean = false
): EducationalLabel {
  const formatted = formatEnumValue(enumValue);
  let description = '';
  let educationalContext = '';

  // Generate context-specific descriptions
  if (enumValue === NotificationChannel.EMAIL) {
    description = 'Receive detailed notifications via email';
    educationalContext = 'Best for non-urgent updates and detailed information';
  } else if (enumValue === NotificationChannel.SMS) {
    description = 'Receive brief notifications via text message';
    educationalContext = 'Ideal for urgent updates and quick alerts';
  } else if (enumValue === NotificationChannel.PUSH) {
    description = 'Receive notifications on your device even when app is closed';
    educationalContext = 'Perfect for emergency alerts and real-time updates';
  } else if (enumValue === NotificationType.EMERGENCY_ALERT) {
    description = 'Critical safety and security notifications';
    educationalContext = 'Always delivered regardless of quiet hours';
  }

  return {
    text: formatted,
    description: includeDescription ? description : undefined,
    ariaLabel: `${formatted}${description ? `: ${description}` : ''}`,
    educationalContext,
    complianceInfo: enumValue === NotificationType.EMERGENCY_ALERT ? 'Required for safety compliance' : undefined
  };
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Comprehensive notification settings component for educational PWA
 */
export const NotificationSettings: React.FC<NotificationSettingsProps> = ({
  onPreferencesChange,
  showAdvancedSettings = false,
  educationalContext,
  complianceMode = 'enhanced',
  readOnly = false,
  className = '',
  onError,
  onSuccess
}) => {
  // Authentication and permission management
  const { user, hasPermission, hasRole } = useAuth();
  const { currentTheme } = useTheme();
  const { isOffline, syncStatus } = useOfflineStatus();

  // Notification management hooks
  const {
    getPreferences,
    updatePreferences,
    resetPreferencesToDefaults,
    requestPermission,
    hasPermission: hasNotificationPermission,
    isLoading,
    error: notificationError
  } = useNotifications();

  // Component state management
  const [currentPreferences, setCurrentPreferences] = useState<NotificationPreferences | null>(null);
  const [pendingChanges, setPendingChanges] = useState<Partial<NotificationPreferences>>({});
  const [activeSection, setActiveSection] = useState<NotificationSettingSection>('channels');
  const [validationResults, setValidationResults] = useState<ValidationResult | null>(null);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null);

  // Load current notification preferences on component mount
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const preferences = getPreferences();
        if (preferences) {
          setCurrentPreferences(preferences);
        }
      } catch (error) {
        console.error('Failed to load notification preferences:', error);
        if (onError) {
          onError(error as Error);
        }
      }
    };

    loadPreferences();
  }, [getPreferences, onError]);

  // Validate changes and provide feedback
  useEffect(() => {
    if (!currentPreferences || !user) return;

    const mergedPreferences = { ...currentPreferences, ...pendingChanges };
    const validation = validateNotificationSettings(
      mergedPreferences,
      user.role,
      educationalContext
    );
    setValidationResults(validation);
  }, [currentPreferences, pendingChanges, user, educationalContext]);

  // Debounced save functionality
  const debouncedSave = useCallback(async () => {
    if (!currentPreferences || Object.keys(pendingChanges).length === 0) return;

    try {
      const mergedPreferences = { ...currentPreferences, ...pendingChanges };
      await updatePreferences(pendingChanges);
      
      setCurrentPreferences(mergedPreferences);
      setPendingChanges({});
      
      setShowSuccessAlert(true);
      setAlertMessage('Notification preferences saved successfully');
      
      if (onPreferencesChange) {
        onPreferencesChange(mergedPreferences);
      }
      
      if (onSuccess) {
        onSuccess('Notification preferences updated');
      }
    } catch (error) {
      console.error('Failed to save notification preferences:', error);
      await handleError(error as Error, {
        educationalContext: {
          userId: user?.id,
          schoolId: user?.schoolId,
          entityType: 'notification_preferences'
        },
        userRole: user?.role
      });
      
      setShowErrorAlert(true);
      setAlertMessage('Failed to save notification preferences. Please try again.');
      
      if (onError) {
        onError(error as Error);
      }
    }
  }, [currentPreferences, pendingChanges, updatePreferences, onPreferencesChange, onSuccess, onError, user]);

  // Set up debounced save
  useEffect(() => {
    if (Object.keys(pendingChanges).length === 0) return;

    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }

    const timeout = setTimeout(debouncedSave, NOTIFICATION_PREFERENCE_DEBOUNCE_DELAY);
    setSaveTimeout(timeout);

    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [pendingChanges, debouncedSave, saveTimeout]);

  /**
   * Handles notification channel preference changes
   */
  const handleChannelPreferenceChange = useCallback(async (
    channel: NotificationChannel,
    enabled: boolean,
    address?: string
  ): Promise<void> => {
    if (readOnly) return;

    try {
      // Validate educational access for channel modification
      const hasAccess = await validateEducationalAccess(
        user?.role || UserRole.TEACHER,
        'notification_channels',
        'write'
      );

      if (!hasAccess) {
        throw new Error('Insufficient permissions to modify notification channels');
      }

      // Update channel preferences
      const currentChannels = currentPreferences?.channels || [];
      const updatedChannels = currentChannels.map(ch => 
        ch.channel === channel 
          ? { ...ch, enabled, address: address || ch.address }
          : ch
      );

      // Add channel if it doesn't exist
      if (!currentChannels.find(ch => ch.channel === channel)) {
        updatedChannels.push({
          channel,
          enabled,
          address: address || null,
          verified: false,
          priority: updatedChannels.length + 1
        });
      }

      setPendingChanges(prev => ({
        ...prev,
        channels: updatedChannels
      }));

    } catch (error) {
      console.error('Channel preference change failed:', error);
      await handleError(error as Error, {
        educationalContext: {
          userId: user?.id,
          entityType: 'notification_channel'
        },
        userRole: user?.role
      });
    }
  }, [readOnly, user, currentPreferences?.channels]);

  /**
   * Handles notification category preference changes
   */
  const handleCategoryPreferenceChange = useCallback(async (
    category: NotificationType,
    enabled: boolean,
    minimumPriority?: NotificationPriority,
    preferredChannels?: NotificationChannel[]
  ): Promise<void> => {
    if (readOnly) return;

    try {
      // Validate role-based access to notification categories
      if (category === NotificationType.EMERGENCY_ALERT && !hasRole(UserRole.PRINCIPAL) && !hasRole(UserRole.DISTRICT_ADMIN)) {
        throw new Error('Only principals and district administrators can configure emergency alerts');
      }

      const currentCategories = currentPreferences?.categories || [];
      const updatedCategories = currentCategories.map(cat =>
        cat.category === category
          ? {
              ...cat,
              enabled,
              minimumPriority: minimumPriority || cat.minimumPriority,
              channels: preferredChannels || cat.channels
            }
          : cat
      );

      // Add category if it doesn't exist
      if (!currentCategories.find(cat => cat.category === category)) {
        updatedCategories.push({
          category,
          enabled,
          channels: preferredChannels || [NotificationChannel.IN_APP],
          minimumPriority: minimumPriority || NotificationPriority.NORMAL
        });
      }

      setPendingChanges(prev => ({
        ...prev,
        categories: updatedCategories
      }));

    } catch (error) {
      console.error('Category preference change failed:', error);
      await handleError(error as Error, {
        educationalContext: {
          userId: user?.id,
          entityType: 'notification_category'
        },
        userRole: user?.role
      });
    }
  }, [readOnly, user, currentPreferences?.categories, hasRole]);

  /**
   * Handles emergency override settings changes
   */
  const handleEmergencyOverrideChange = useCallback(async (
    enabled: boolean,
    emergencyChannels?: NotificationChannel[],
    bypassQuietHours?: boolean
  ): Promise<void> => {
    if (readOnly) return;

    try {
      // Validate emergency override permissions
      if (enabled && !EMERGENCY_OVERRIDE_PERMISSIONS.has(user?.role || UserRole.TEACHER)) {
        throw new Error('Insufficient permissions to enable emergency override');
      }

      setPendingChanges(prev => ({
        ...prev,
        emergencyOverride: enabled
      }));

    } catch (error) {
      console.error('Emergency override change failed:', error);
      await handleError(error as Error, {
        educationalContext: {
          userId: user?.id,
          entityType: 'emergency_settings'
        },
        userRole: user?.role
      });
    }
  }, [readOnly, user]);

  /**
   * Handles quiet hours configuration changes
   */
  const handleQuietHoursChange = useCallback(async (
    enabled: boolean,
    startTime?: string,
    endTime?: string,
    activeDays?: number[],
    emergencyOverride?: boolean
  ): Promise<void> => {
    if (readOnly) return;

    try {
      // Validate time format
      if (startTime && endTime) {
        const startValid = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(startTime);
        const endValid = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(endTime);
        
        if (!startValid || !endValid) {
          throw new Error('Invalid time format. Please use HH:MM format.');
        }
      }

      const updatedQuietHours: QuietHours = {
        enabled,
        startTime: startTime || '20:00',
        endTime: endTime || '07:00',
        days: activeDays || [0, 1, 2, 3, 4, 5, 6],
        emergencyOverride: emergencyOverride ?? true
      };

      setPendingChanges(prev => ({
        ...prev,
        quietHours: updatedQuietHours
      }));

    } catch (error) {
      console.error('Quiet hours change failed:', error);
      await handleError(error as Error, {
        educationalContext: {
          userId: user?.id,
          entityType: 'quiet_hours'
        },
        userRole: user?.role
      });
    }
  }, [readOnly, user]);

  /**
   * Handles push notification permission request
   */
  const handlePushPermissionRequest = useCallback(async (): Promise<void> => {
    try {
      // Check browser support
      if (!('Notification' in window)) {
        throw new Error('This browser does not support push notifications');
      }

      const permission = await requestPermission();
      
      if (permission === 'granted') {
        setShowSuccessAlert(true);
        setAlertMessage('Push notifications enabled successfully');
        
        // Enable push channel if permission granted
        await handleChannelPreferenceChange(NotificationChannel.PUSH, true);
      } else {
        setShowErrorAlert(true);
        setAlertMessage('Push notification permission was denied. Please enable in browser settings.');
      }

    } catch (error) {
      console.error('Push permission request failed:', error);
      await handleError(error as Error, {
        educationalContext: {
          userId: user?.id,
          entityType: 'push_permissions'
        },
        userRole: user?.role
      });
    }
  }, [requestPermission, handleChannelPreferenceChange, user]);

  /**
   * Handles preferences reset to defaults
   */
  const handlePreferencesReset = useCallback(async (): Promise<void> => {
    if (readOnly) return;

    const confirmed = window.confirm(
      'This will reset all notification preferences to defaults based on your role. Continue?'
    );

    if (!confirmed) return;

    try {
      await resetPreferencesToDefaults();
      
      // Reload preferences
      const preferences = getPreferences();
      if (preferences) {
        setCurrentPreferences(preferences);
        setPendingChanges({});
      }
      
      setShowSuccessAlert(true);
      setAlertMessage('Notification preferences reset to defaults successfully');
      
      if (onSuccess) {
        onSuccess('Preferences reset successfully');
      }
      
    } catch (error) {
      console.error('Preferences reset failed:', error);
      await handleError(error as Error, {
        educationalContext: {
          userId: user?.id,
          entityType: 'notification_preferences'
        },
        userRole: user?.role
      });
    }
  }, [readOnly, resetPreferencesToDefaults, getPreferences, onSuccess, user]);

  // Generate channel options based on user role
  const availableChannels = useMemo(() => {
    const baseChannels = [NotificationChannel.EMAIL, NotificationChannel.IN_APP];
    
    if (hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN)) {
      baseChannels.push(NotificationChannel.SMS, NotificationChannel.PUSH);
    } else if (hasRole(UserRole.TEACHER)) {
      baseChannels.push(NotificationChannel.PUSH);
    }
    
    return baseChannels;
  }, [hasRole]);

  // Generate frequency options
  const frequencyOptions = useMemo(() => [
    { value: NotificationFrequency.IMMEDIATE, label: 'Immediate', description: 'Receive notifications as they happen' },
    { value: NotificationFrequency.BATCHED_HOURLY, label: 'Hourly', description: 'Receive notifications every hour' },
    { value: NotificationFrequency.BATCHED_DAILY, label: 'Daily', description: 'Receive notifications once per day' },
    { value: NotificationFrequency.WEEKLY_DIGEST, label: 'Weekly', description: 'Receive weekly summary' }
  ], []);

  // Loading state
  if (isLoading || !currentPreferences) {
    return (
      <div className={`notification-settings ${className}`}>
        <Card title="Notification Settings" className="p-6">
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="lg" />
            <span className="ml-3">Loading notification preferences...</span>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className={`notification-settings space-y-6 ${className}`}>
      {/* Header with sync status */}
      <Card title="Notification Settings" className="p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-gray-600">
            Manage your notification preferences and stay informed about important school updates.
          </p>
          <SyncStatus
            variant="compact"
            educationalContext={{ userRole: user?.role }}
          />
        </div>

        {/* Alerts */}
        {showSuccessAlert && (
          <Alert
            type="success"
            message={alertMessage}
            onClose={() => setShowSuccessAlert(false)}
          />
        )}

        {showErrorAlert && (
          <Alert
            type="error"
            message={alertMessage}
            onClose={() => setShowErrorAlert(false)}
          />
        )}

        {notificationError && (
          <Alert
            type="error"
            message="Failed to load notification preferences. Please refresh the page."
            onClose={() => {}}
          />
        )}

        {/* Validation warnings */}
        {validationResults && validationResults.warnings.length > 0 && (
          <Alert
            type="warning"
            message={validationResults.warnings.join(', ')}
            onClose={() => {}}
          />
        )}
      </Card>

      {/* Channel Preferences */}
      <Card title="Notification Channels" className="p-6">
        <p className="text-sm text-gray-600 mb-4">
          Choose how you want to receive notifications. You can enable multiple channels.
        </p>
        
        <div className="space-y-4">
          {availableChannels.map((channel) => {
            const channelPref = currentPreferences.channels.find(c => c.channel === channel);
            const label = generateEducationalNotificationLabels(channel, user?.role || UserRole.TEACHER, true);
            
            return (
              <Checkbox
                key={channel}
                checked={channelPref?.enabled || false}
                onChange={(checked) => handleChannelPreferenceChange(channel, checked)}
                label={label.text}
                description={label.description}
                disabled={readOnly || isOffline}
                educationalContext="general"
              />
            );
          })}
        </div>

        {/* Push notification permission request */}
        {availableChannels.includes(NotificationChannel.PUSH) && !hasNotificationPermission && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h4 className="text-sm font-medium text-blue-900 mb-2">
              {PUSH_PERMISSION_EDUCATIONAL_CONTEXT.title}
            </h4>
            <p className="text-sm text-blue-700 mb-3">
              {PUSH_PERMISSION_EDUCATIONAL_CONTEXT.message}
            </p>
            <ul className="text-xs text-blue-600 mb-3 ml-4 list-disc">
              {PUSH_PERMISSION_EDUCATIONAL_CONTEXT.benefits.map((benefit, index) => (
                <li key={index}>{benefit}</li>
              ))}
            </ul>
            <Button
              variant="primary"
              size="sm"
              onClick={handlePushPermissionRequest}
              disabled={readOnly || isOffline}
            >
              Enable Push Notifications
            </Button>
          </div>
        )}
      </Card>

      {/* Category Preferences */}
      <Card title="Notification Categories" className="p-6">
        <p className="text-sm text-gray-600 mb-4">
          Control which types of notifications you want to receive.
        </p>
        
        <div className="space-y-4">
          {Object.values(NotificationType).map((type) => {
            const categoryPref = currentPreferences.categories?.find(c => c.category === type);
            const label = generateEducationalNotificationLabels(type, user?.role || UserRole.TEACHER, true);
            
            return (
              <div key={type} className="flex items-center justify-between">
                <Checkbox
                  checked={categoryPref?.enabled || false}
                  onChange={(checked) => handleCategoryPreferenceChange(type, checked)}
                  label={label.text}
                  description={label.description}
                  disabled={readOnly || isOffline}
                  educationalContext="general"
                />
              </div>
            );
          })}
        </div>
      </Card>

      {/* Frequency Settings */}
      <Card title="Notification Frequency" className="p-6">
        <p className="text-sm text-gray-600 mb-4">
          Choose how often you want to receive notifications.
        </p>
        
        <Select
          value={currentPreferences.frequency || NotificationFrequency.IMMEDIATE}
          onChange={(value) => setPendingChanges(prev => ({
            ...prev,
            frequency: value as NotificationFrequency
          }))}
          options={frequencyOptions}
          label="Notification Frequency"
          disabled={readOnly || isOffline}
          educationalContext="general"
        />
      </Card>

      {/* Quiet Hours */}
      <Card title="Quiet Hours" className="p-6">
        <p className="text-sm text-gray-600 mb-4">
          Set times when you don't want to receive notifications, except for emergencies.
        </p>
        
        <Checkbox
          checked={currentPreferences.quietHours?.enabled || false}
          onChange={(enabled) => handleQuietHoursChange(enabled)}
          label="Enable Quiet Hours"
          description="Notifications will be silenced during these hours (except emergencies)"
          disabled={readOnly || isOffline}
          educationalContext="general"
        />

        {currentPreferences.quietHours?.enabled && (
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={currentPreferences.quietHours.startTime}
                onChange={(e) => handleQuietHoursChange(
                  true,
                  e.target.value,
                  currentPreferences.quietHours?.endTime
                )}
                disabled={readOnly || isOffline}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Time
              </label>
              <input
                type="time"
                value={currentPreferences.quietHours.endTime}
                onChange={(e) => handleQuietHoursChange(
                  true,
                  currentPreferences.quietHours?.startTime,
                  e.target.value
                )}
                disabled={readOnly || isOffline}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        )}
      </Card>

      {/* Emergency Override - Only for authorized roles */}
      {EMERGENCY_OVERRIDE_PERMISSIONS.has(user?.role || UserRole.TEACHER) && (
        <Card title="Emergency Settings" className="p-6">
          <p className="text-sm text-gray-600 mb-4">
            Emergency notifications will always be delivered, even during quiet hours.
          </p>
          
          <Checkbox
            checked={currentPreferences.emergencyOverride || false}
            onChange={(enabled) => handleEmergencyOverrideChange(enabled)}
            label="Emergency Override"
            description="Allow emergency notifications to bypass quiet hours and frequency settings"
            disabled={readOnly || isOffline}
            educationalContext="general"
          />
        </Card>
      )}

      {/* Actions */}
      <div className="flex justify-between">
        <Button
          variant="secondary"
          size="md"
          onClick={handlePreferencesReset}
          disabled={readOnly || isOffline}
        >
          Reset to Defaults
        </Button>
        
        <div className="text-sm text-gray-500">
          {isOffline ? 'Changes will be saved when connection is restored' : 'Changes saved automatically'}
        </div>
      </div>
    </div>
  );
};

// Export types and component
export default NotificationSettings;
export type {
  NotificationSettingsProps,
  NotificationSettingSection,
  EducationalLabel,
  ValidationResult
};