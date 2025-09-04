/**
 * Comprehensive Settings Panel Component for School Management System PWA
 * 
 * Primary settings interface hub serving as the centralized access point for all system settings
 * including user preferences, theme customization, notifications, security, offline configuration,
 * data management, and system information. Implements WCAG 2.1 AA accessibility standards,
 * role-based access control, educational context awareness, and offline-first functionality.
 * 
 * Features:
 * - Role-based settings access control (District Admin, Principal, Teacher, Supply Officer)
 * - Educational context awareness with FERPA/COPPA compliance
 * - Offline-first functionality with sync preferences and cache management
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - PWA-optimized with tabbed navigation for optimal user experience
 * - Comprehensive settings validation and persistence
 * - Real-time sync status indicators and offline capabilities
 * - Educational design system with contextual theming
 * 
 * @fileoverview Comprehensive settings panel with educational context awareness
 * @version 1.0.0
 * @author School Management System Development Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  memo
} from 'react';
import clsx from 'clsx'; // ^2.0.0

// Internal component imports for comprehensive settings interface
import { TabNavigation } from '../common/Navigation/TabNavigation';
import { Card } from '../common/Cards/Card';
import { UserPreferences } from './UserPreferences';
import { ThemeSettings } from './ThemeSettings';
import { NotificationSettings } from './NotificationSettings';
import { SecuritySettings } from './SecuritySettings';
import { OfflineSettings } from './OfflineSettings';
import { DataManagement } from './DataManagement';
import { SystemInformation } from './SystemInformation';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Toast } from '../common/Notifications/Toast';

// Hook imports for context and state management
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Type and constant imports
import { UserRole } from '../../types/auth';
import { SettingsIcon } from '../../assets/icons';
import type {
  TabItem,
  EducationalContext,
  ThemeSettings as ThemeConfig,
  NotificationSettings as NotificationConfig,
  OfflineSettings as OfflineConfig,
  SecurityUpdateResult,
  ExportResult,
  DiagnosticReport
} from '../../types/index';

// Utility imports for error handling and persistence
import { handleError } from '../../utils/errorHandling';
import { 
  getFromLocalStorage, 
  setToLocalStorage 
} from '../../utils/localStorage';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Settings panel global constants
const SETTINGS_PANEL_DISPLAY_NAME = 'EducationalSettingsPanel';
const DEFAULT_ACTIVE_TAB = 'preferences';
const SETTINGS_PERSISTENCE_KEY = 'educational_settings_panel_state';
const TAB_TRANSITION_DURATION = 300;
const SETTINGS_AUTO_SAVE_DELAY = 500;

// Educational settings tabs configuration with role-based access control
const SETTINGS_TABS: TabItem[] = [
  {
    id: 'preferences',
    label: 'User Preferences',
    icon: '👤',
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    requiredPermissions: [],
    educationalContext: {
      description: 'Personal preferences and user customization options',
      helpText: 'Configure language, display settings, and personal preferences'
    },
    offlineCapable: true,
    isActive: false,
    href: '#preferences',
    ariaLabel: 'User preferences settings'
  },
  {
    id: 'theme',
    label: 'Theme & Display',
    icon: '🎨',
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    requiredPermissions: [],
    educationalContext: {
      description: 'Visual theme and accessibility customization',
      helpText: 'Adjust colors, contrast, font size, and accessibility options'
    },
    offlineCapable: true,
    isActive: false,
    href: '#theme',
    ariaLabel: 'Theme and display settings'
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: '🔔',
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    requiredPermissions: [],
    educationalContext: {
      description: 'Communication and alert preferences',
      helpText: 'Configure email, SMS, and push notification preferences'
    },
    offlineCapable: false,
    isActive: false,
    href: '#notifications',
    ariaLabel: 'Notification settings'
  },
  {
    id: 'security',
    label: 'Security',
    icon: '🔐',
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    requiredPermissions: ['settings:security:view'],
    educationalContext: {
      description: 'Security settings and privacy controls',
      helpText: 'Manage passwords, two-factor authentication, and privacy settings'
    },
    offlineCapable: false,
    isActive: false,
    href: '#security',
    ariaLabel: 'Security settings'
  },
  {
    id: 'offline',
    label: 'Offline & Sync',
    icon: '📱',
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    requiredPermissions: [],
    educationalContext: {
      description: 'PWA offline behavior and synchronization',
      helpText: 'Configure offline capabilities, sync preferences, and cache management'
    },
    offlineCapable: true,
    isActive: false,
    href: '#offline',
    ariaLabel: 'Offline and synchronization settings'
  },
  {
    id: 'data',
    label: 'Data Management',
    icon: '💾',
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    requiredPermissions: ['settings:data:manage'],
    educationalContext: {
      description: 'Data export, import, and storage management',
      helpText: 'Manage data exports, imports, and storage usage with FERPA compliance'
    },
    offlineCapable: true,
    isActive: false,
    href: '#data',
    ariaLabel: 'Data management settings'
  },
  {
    id: 'system',
    label: 'System Information',
    icon: '⚙️',
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    requiredPermissions: ['settings:system:view'],
    educationalContext: {
      description: 'System health, diagnostics, and technical information',
      helpText: 'View system status, performance metrics, and diagnostic information'
    },
    offlineCapable: true,
    isActive: false,
    href: '#system',
    ariaLabel: 'System information and diagnostics'
  }
];

// =============================================================================
// INTERFACES AND TYPES
// =============================================================================

/**
 * Settings panel configuration interface with educational context
 */
export interface SettingsPanelConfig {
  availableTabs: TabItem[];
  defaultActiveTab: string;
  userPermissions: string[];
  educationalContext: EducationalContext;
  complianceRequirements: string[];
  accessibilityConfig: {
    enableScreenReader: boolean;
    highContrast: boolean;
    reducedMotion: boolean;
    keyboardNavigation: boolean;
  };
}

/**
 * Settings change result interface with validation and compliance tracking
 */
export interface SettingsChangeResult {
  success: boolean;
  validationErrors: Array<{
    field: string;
    message: string;
    code: string;
  }>;
  complianceStatus: 'COMPLIANT' | 'WARNING' | 'VIOLATION';
  auditTrailEntry: {
    timestamp: number;
    userId: string;
    action: string;
    category: string;
    oldValue: unknown;
    newValue: unknown;
  };
  affectedSettings: string[];
}

/**
 * Settings access validation result interface
 */
export interface SettingsAccessResult {
  hasAccess: boolean;
  permissions: string[];
  complianceStatus: 'COMPLIANT' | 'WARNING' | 'VIOLATION';
  accessReason: string;
  alternatives: string[];
}

/**
 * Comprehensive props interface for SettingsPanel component
 */
export interface SettingsPanelProps {
  /** Optional CSS class name for component styling */
  className?: string;
  /** Initial tab to activate when component mounts */
  initialTab?: string;
  /** Callback for settings changes with comprehensive context */
  onSettingsChange?: (category: string, key: string, value: unknown) => void;
  /** Show advanced options based on user role and permissions */
  showAdvancedOptions?: boolean;
  /** Educational context for customization and compliance */
  educationalContext?: EducationalContext;
  /** Compliance mode for FERPA/COPPA enforcement */
  complianceMode?: 'strict' | 'standard' | 'relaxed';
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Initialize settings panel with role-based configuration, educational context awareness,
 * and accessibility setup for optimal user experience
 * 
 * @param userRole - Current user's educational role for settings access control
 * @param context - Educational environment context for appropriate settings configuration
 * @returns Configuration object with available tabs, permissions, and educational customizations
 */
function initializeSettingsPanel(
  userRole: UserRole,
  context: EducationalContext
): SettingsPanelConfig {
  try {
    // Filter available tabs based on user role and permissions
    const availableTabs = SETTINGS_TABS.filter(tab => {
      return tab.requiredRoles.includes(userRole);
    });

    // Set the first available tab as active
    if (availableTabs.length > 0) {
      availableTabs[0].isActive = true;
    }

    // Determine user permissions based on role
    let userPermissions: string[] = [];
    switch (userRole) {
      case UserRole.DISTRICT_ADMIN:
        userPermissions = ['*']; // Full access
        break;
      case UserRole.PRINCIPAL:
        userPermissions = [
          'settings:security:view',
          'settings:data:manage',
          'settings:system:view'
        ];
        break;
      case UserRole.TEACHER:
        userPermissions = ['settings:basic:manage'];
        break;
      case UserRole.SUPPLY_OFFICER:
        userPermissions = ['settings:basic:manage'];
        break;
      default:
        userPermissions = [];
    }

    // Determine compliance requirements based on context
    const complianceRequirements: string[] = ['FERPA'];
    if (context.hasMinors) {
      complianceRequirements.push('COPPA');
    }

    // Configure accessibility settings
    const accessibilityConfig = {
      enableScreenReader: true,
      highContrast: false,
      reducedMotion: false,
      keyboardNavigation: true
    };

    return {
      availableTabs,
      defaultActiveTab: availableTabs[0]?.id || DEFAULT_ACTIVE_TAB,
      userPermissions,
      educationalContext: context,
      complianceRequirements,
      accessibilityConfig
    };
  } catch (error) {
    handleError(error as Error, {
      context: 'initializeSettingsPanel',
      severity: 'medium'
    });

    // Return minimal configuration as fallback
    return {
      availableTabs: SETTINGS_TABS.filter(tab => tab.id === 'preferences'),
      defaultActiveTab: 'preferences',
      userPermissions: [],
      educationalContext: context,
      complianceRequirements: ['FERPA'],
      accessibilityConfig: {
        enableScreenReader: true,
        highContrast: false,
        reducedMotion: false,
        keyboardNavigation: true
      }
    };
  }
}

/**
 * Handle settings tab changes with permission validation, state persistence,
 * and educational compliance tracking
 * 
 * @param tabId - Identifier of the settings tab being activated
 * @param tabItem - Complete tab item object with educational metadata and permissions
 * @param userRole - Current user role for permission validation
 * @param hasPermission - Permission checking function
 * @returns Promise resolving when tab change is complete with state persistence
 */
async function handleTabChange(
  tabId: string,
  tabItem: TabItem,
  userRole: UserRole,
  hasPermission: (permission: string) => boolean
): Promise<void> {
  try {
    // Validate user permission to access selected settings tab
    const hasTabAccess = tabItem.requiredRoles.includes(userRole) &&
      (tabItem.requiredPermissions.length === 0 ||
       tabItem.requiredPermissions.every(permission => hasPermission(permission)));

    if (!hasTabAccess) {
      throw new Error(`Access denied to settings tab: ${tabId}`);
    }

    // Save current settings panel state for session continuity
    const panelState = {
      activeTab: tabId,
      timestamp: Date.now(),
      userRole: userRole
    };

    await setToLocalStorage(SETTINGS_PERSISTENCE_KEY, panelState);

    // Track settings navigation for educational compliance audit trail
    console.debug('Settings tab changed:', {
      tabId,
      userRole,
      timestamp: Date.now(),
      hasPermissions: tabItem.requiredPermissions.every(p => hasPermission(p))
    });
  } catch (error) {
    await handleError(error as Error, {
      context: 'handleTabChange',
      severity: 'medium'
    });
    throw error;
  }
}

/**
 * Centralized settings change handler with validation, persistence,
 * and educational compliance logging
 * 
 * @param settingCategory - Category of setting being changed (theme, notifications, security, etc.)
 * @param settingKey - Specific setting key being modified
 * @param newValue - New setting value with type safety and validation
 * @param context - Additional context for change validation and compliance
 * @returns Result of settings change with validation status and educational compliance
 */
async function handleSettingsChange(
  settingCategory: string,
  settingKey: string,
  newValue: unknown,
  context: {
    userRole: UserRole;
    educationalContext: EducationalContext;
    complianceMode: 'strict' | 'standard' | 'relaxed';
  }
): Promise<SettingsChangeResult> {
  try {
    // Validate educational compliance for sensitive settings
    const complianceStatus = validateEducationalCompliance(
      settingCategory,
      settingKey,
      newValue,
      context
    );

    // Create audit trail entry for educational compliance
    const auditTrailEntry = {
      timestamp: Date.now(),
      userId: context.userRole, // In real implementation, this would be actual user ID
      action: 'SETTING_CHANGE',
      category: settingCategory,
      oldValue: null, // Would be retrieved from current settings
      newValue: newValue
    };

    // Persist setting change with appropriate storage method
    const storageKey = `settings_${settingCategory}_${settingKey}`;
    await setToLocalStorage(storageKey, {
      value: newValue,
      timestamp: Date.now(),
      userRole: context.userRole
    });

    return {
      success: true,
      validationErrors: [],
      complianceStatus,
      auditTrailEntry,
      affectedSettings: [`${settingCategory}.${settingKey}`]
    };
  } catch (error) {
    await handleError(error as Error, {
      context: 'handleSettingsChange',
      severity: 'high'
    });

    return {
      success: false,
      validationErrors: [{
        field: `${settingCategory}.${settingKey}`,
        message: error instanceof Error ? error.message : 'Unknown error',
        code: 'SETTING_CHANGE_ERROR'
      }],
      complianceStatus: 'VIOLATION',
      auditTrailEntry: {
        timestamp: Date.now(),
        userId: context.userRole,
        action: 'SETTING_CHANGE_ERROR',
        category: settingCategory,
        oldValue: null,
        newValue: newValue
      },
      affectedSettings: [`${settingCategory}.${settingKey}`]
    };
  }
}

/**
 * Validate educational compliance for settings changes
 */
function validateEducationalCompliance(
  category: string,
  key: string,
  value: unknown,
  context: {
    educationalContext: EducationalContext;
    complianceMode: 'strict' | 'standard' | 'relaxed';
  }
): 'COMPLIANT' | 'WARNING' | 'VIOLATION' {
  // Basic compliance validation logic
  if (context.complianceMode === 'strict') {
    // Strict FERPA/COPPA compliance checking
    if (category === 'data' && key.includes('export')) {
      return 'WARNING'; // Data exports require special handling
    }
  }

  return 'COMPLIANT';
}

// =============================================================================
// MAIN SETTINGS PANEL COMPONENT
// =============================================================================

/**
 * Comprehensive Settings Panel Component providing centralized access to all educational
 * system settings with role-based access control, PWA functionality, and accessibility compliance
 */
export const SettingsPanel = memo<SettingsPanelProps>(({
  className,
  initialTab,
  onSettingsChange,
  showAdvancedOptions = false,
  educationalContext,
  complianceMode = 'standard'
}) => {
  // Hook integrations for comprehensive state management
  const { user, hasRole, hasPermission } = useAuth();
  const { currentTheme, isDarkMode } = useTheme();
  const { isOffline, syncStatus, offlineCapabilities } = useOfflineStatus();

  // Local state management for settings panel
  const [isLoading, setIsLoading] = useState(true);
  const [activeTabId, setActiveTabId] = useState(initialTab || DEFAULT_ACTIVE_TAB);
  const [config, setConfig] = useState<SettingsPanelConfig | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'warning' | 'info'>('info');

  // Refs for performance optimization
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize settings panel configuration
  useEffect(() => {
    const initializePanel = async () => {
      try {
        setIsLoading(true);

        // Determine educational context
        const context: EducationalContext = educationalContext || {
          institutionType: 'elementary',
          hasMinors: true,
          dataClassification: 'confidential'
        };

        // Initialize panel configuration with user role
        const panelConfig = initializeSettingsPanel(user?.role || UserRole.TEACHER, context);

        // Try to restore previous active tab
        const savedState = await getFromLocalStorage(SETTINGS_PERSISTENCE_KEY);
        if (savedState?.activeTab && panelConfig.availableTabs.some(tab => tab.id === savedState.activeTab)) {
          setActiveTabId(savedState.activeTab);
          
          // Update tab active states
          panelConfig.availableTabs.forEach(tab => {
            tab.isActive = tab.id === savedState.activeTab;
          });
        }

        setConfig(panelConfig);
      } catch (error) {
        await handleError(error as Error, {
          context: 'SettingsPanel.initialize',
          severity: 'medium'
        });
        
        // Set minimal fallback configuration
        setConfig({
          availableTabs: SETTINGS_TABS.filter(tab => tab.id === 'preferences'),
          defaultActiveTab: 'preferences',
          userPermissions: [],
          educationalContext: educationalContext || { institutionType: 'elementary' },
          complianceRequirements: ['FERPA'],
          accessibilityConfig: {
            enableScreenReader: true,
            highContrast: false,
            reducedMotion: false,
            keyboardNavigation: true
          }
        });
      } finally {
        setIsLoading(false);
      }
    };

    initializePanel();
  }, [user, educationalContext, initialTab]);

  // Handle tab change with validation and persistence
  const handleTabChangeCallback = useCallback(async (tabId: string, tabItem: TabItem) => {
    try {
      await handleTabChange(tabId, tabItem, user?.role || UserRole.TEACHER, hasPermission);
      
      setActiveTabId(tabId);
      
      // Update tab active states
      if (config) {
        const updatedTabs = config.availableTabs.map(tab => ({
          ...tab,
          isActive: tab.id === tabId
        }));
        
        setConfig({
          ...config,
          availableTabs: updatedTabs
        });
      }

      // Show success feedback
      setToastMessage(`Switched to ${tabItem.label} settings`);
      setToastType('success');
    } catch (error) {
      await handleError(error as Error, {
        context: 'SettingsPanel.handleTabChange',
        severity: 'medium'
      });
      
      setToastMessage('Failed to switch settings tab');
      setToastType('error');
    }
  }, [user?.role, hasPermission, config]);

  // Centralized settings change handler
  const handleSettingsChangeCallback = useCallback(async (
    category: string, 
    key: string, 
    value: unknown
  ) => {
    try {
      // Debounce auto-save
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }

      autoSaveTimeoutRef.current = setTimeout(async () => {
        const result = await handleSettingsChange(category, key, value, {
          userRole: user?.role || UserRole.TEACHER,
          educationalContext: config?.educationalContext || { institutionType: 'elementary' },
          complianceMode
        });

        if (result.success) {
          setToastMessage(`${category} settings updated successfully`);
          setToastType('success');
        } else {
          setToastMessage(`Failed to update ${category} settings`);
          setToastType('error');
        }

        // Notify parent component
        onSettingsChange?.(category, key, value);
      }, SETTINGS_AUTO_SAVE_DELAY);
    } catch (error) {
      await handleError(error as Error, {
        context: 'SettingsPanel.handleSettingsChange',
        severity: 'high'
      });
      
      setToastMessage('Settings change failed');
      setToastType('error');
    }
  }, [user?.role, config, complianceMode, onSettingsChange]);

  // Render active settings tab content
  const renderTabContent = useMemo(() => {
    if (!config) return null;

    const commonProps = {
      educationalContext: config.educationalContext,
      showAdvancedOptions: showAdvancedOptions && (user?.role === UserRole.DISTRICT_ADMIN || user?.role === UserRole.PRINCIPAL),
      onSettingsChange: handleSettingsChangeCallback
    };

    switch (activeTabId) {
      case 'preferences':
        return (
          <UserPreferences
            {...commonProps}
            onPreferenceChange={handleSettingsChangeCallback}
          />
        );
        
      case 'theme':
        return (
          <ThemeSettings
            {...commonProps}
            onThemeChange={(theme: Partial<ThemeConfig>) => 
              handleSettingsChangeCallback('theme', 'settings', theme)
            }
          />
        );
        
      case 'notifications':
        return (
          <NotificationSettings
            {...commonProps}
            onSettingsChange={(settings: Partial<NotificationConfig>) => 
              handleSettingsChangeCallback('notifications', 'config', settings)
            }
            userRole={user?.role || UserRole.TEACHER}
          />
        );
        
      case 'security':
        return (
          <SecuritySettings
            {...commonProps}
            onSecurityUpdate={(result: SecurityUpdateResult) => {
              if (result.success) {
                setToastMessage('Security settings updated successfully');
                setToastType('success');
              } else {
                setToastMessage('Security update failed');
                setToastType('error');
              }
            }}
          />
        );
        
      case 'offline':
        return (
          <OfflineSettings
            {...commonProps}
            onSettingsUpdate={(settings: Partial<OfflineConfig>) => 
              handleSettingsChangeCallback('offline', 'config', settings)
            }
            showCacheManagement={hasPermission('settings:cache:manage')}
          />
        );
        
      case 'data':
        return (
          <DataManagement
            {...commonProps}
            onExportComplete={(result: ExportResult) => {
              if (result.success) {
                setToastMessage(`Data exported successfully: ${result.filename}`);
                setToastType('success');
              } else {
                setToastMessage('Data export failed');
                setToastType('error');
              }
            }}
          />
        );
        
      case 'system':
        return (
          <SystemInformation
            {...commonProps}
            onDiagnosticExport={(report: DiagnosticReport) => {
              setToastMessage(`Diagnostic report generated: ${report.reportId}`);
              setToastType('info');
            }}
            showAdvancedMetrics={user?.role === UserRole.DISTRICT_ADMIN}
          />
        );
        
      default:
        return (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">
              Settings tab not found. Please select a valid tab.
            </p>
          </div>
        );
    }
  }, [activeTabId, config, showAdvancedOptions, user?.role, hasPermission, handleSettingsChangeCallback]);

  // Generate component CSS classes
  const settingsPanelClasses = clsx(
    'settings-panel',
    'w-full',
    'h-full',
    'flex',
    'flex-col',
    'bg-white',
    'dark:bg-gray-900',
    'transition-colors',
    'duration-300',
    {
      'high-contrast': currentTheme.highContrast,
      'reduced-motion': currentTheme.reducedMotion,
      'offline-mode': isOffline
    },
    className
  );

  // Show loading state during initialization
  if (isLoading || !config) {
    return (
      <Card
        className={settingsPanelClasses}
        variant="default"
        size="full"
        isLoading={true}
        accessibilityLabel="Settings panel loading"
        testId="settings-panel-loading"
      >
        <div className="flex flex-col items-center justify-center py-12">
          <LoadingSpinner
            size="lg"
            variant="circular"
            educationalContext="general_loading"
            userRole={user?.role}
            announceToScreenReader={true}
            ariaLabel="Loading settings panel configuration"
          />
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
            Loading settings panel...
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div 
      className={settingsPanelClasses}
      role="main"
      aria-label="Educational Settings Panel"
      data-testid="settings-panel"
    >
      {/* Settings Panel Header */}
      <header className="settings-panel-header px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <SettingsIcon 
              className="w-6 h-6 text-blue-600 dark:text-blue-400"
              aria-hidden="true"
            />
            <div>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                Settings
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Configure your educational system preferences
              </p>
            </div>
          </div>
          
          {/* Status indicators */}
          <div className="flex items-center space-x-2">
            {isOffline && (
              <div className="flex items-center space-x-1 px-2 py-1 bg-orange-100 dark:bg-orange-900 rounded text-xs text-orange-800 dark:text-orange-200">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                <span>Offline</span>
              </div>
            )}
            
            {syncStatus === 'syncing' && (
              <div className="flex items-center space-x-1 px-2 py-1 bg-blue-100 dark:bg-blue-900 rounded text-xs text-blue-800 dark:text-blue-200">
                <LoadingSpinner size="xs" />
                <span>Syncing</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Settings Navigation Tabs */}
      <nav className="settings-panel-nav px-6 py-2 border-b border-gray-200 dark:border-gray-700">
        <TabNavigation
          tabs={config.availableTabs}
          activeTabId={activeTabId}
          onTabChange={handleTabChangeCallback}
          variant="horizontal"
          size="medium"
          className="w-full"
          educationalContext={config.educationalContext}
          accessibilityConfig={{
            enableKeyboardNavigation: config.accessibilityConfig.keyboardNavigation,
            announceTabChanges: config.accessibilityConfig.enableScreenReader
          }}
        />
      </nav>

      {/* Main Settings Content Area */}
      <main className="settings-panel-content flex-1 p-6 overflow-auto">
        <Card
          variant="default"
          size="full"
          className="min-h-full"
          educationalContext={config.educationalContext}
          accessibilityLabel={`${config.availableTabs.find(tab => tab.id === activeTabId)?.label} settings content`}
        >
          {renderTabContent}
        </Card>
      </main>

      {/* Toast Notifications */}
      {toastMessage && (
        <Toast
          notification={{
            notificationId: `settings-toast-${Date.now()}`,
            type: 'ADMINISTRATIVE_NOTICE' as any,
            priority: 'NORMAL' as any,
            content: {
              title: 'Settings Update',
              message: toastMessage
            },
            metadata: {
              timestamp: Date.now()
            }
          }}
          variant={toastType}
          autoDelete={true}
          timeout={4000}
          position="top-right"
          educationalContext={{
            schoolLevel: 'elementary',
            userRole: (user?.role || UserRole.TEACHER) as any,
            workflowContext: 'general',
            urgencyLevel: 'routine',
            requiresAcknowledgment: false,
            complianceLevel: 'basic',
            offlineCapable: true
          }}
          onDismiss={() => setToastMessage(null)}
        />
      )}
    </div>
  );
});

// Set display name for debugging and development tools
SettingsPanel.displayName = SETTINGS_PANEL_DISPLAY_NAME;

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  SettingsPanelProps,
  SettingsPanelConfig,
  SettingsChangeResult,
  SettingsAccessResult
};

export {
  SETTINGS_TABS,
  initializeSettingsPanel,
  handleTabChange,
  handleSettingsChange
};

export default SettingsPanel;