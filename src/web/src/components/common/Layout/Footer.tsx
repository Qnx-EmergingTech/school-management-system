import React, { useMemo, useCallback, useState, useEffect } from 'react'; // ^18.2.0 - React library for component creation and hooks
import { useMemo as ReactUseMemo, useCallback as ReactUseCallback } from 'react'; // ^18.2.0 - React memo for optimizing footer status computations and formatting, React callback memoization for footer event handlers and interactions
import classNames from 'classnames'; // ^2.3.0 - Conditional CSS class utility for responsive footer styling and theme application

// Internal context imports for theme and offline management
import { useTheme } from '../../../contexts/ThemeContext';
import { useOfflineContext } from '../../../contexts/OfflineContext';

// Utility imports for date/time formatting
import { formatRelativeTime, formatDateTime } from '../../../utils/dateTime';

// Configuration imports for application and educational settings
import { APP_CONFIG, EDUCATIONAL_CONFIG, BREAKPOINTS } from '../../../constants/config';

// Type definitions for sync operations and network conditions
import { SyncStatus, NetworkCondition } from '../../../types/sync';

// Icon components for sync and offline status indicators
import { SyncIcon, OfflineIcon } from '../../../assets/icons';

// =============================================================================
// GLOBAL CONSTANTS FOR FOOTER CONFIGURATION
// =============================================================================

/** Standard footer height in pixels for desktop view */
export const FOOTER_HEIGHT = 56;

/** Mobile footer height in pixels for touch optimization */
export const MOBILE_FOOTER_HEIGHT = 48;

/** Z-index for footer positioning below other content */
export const FOOTER_Z_INDEX = 100;

/** Update interval for sync status in milliseconds */
export const SYNC_STATUS_UPDATE_INTERVAL = 30000;

/** Duration to show compliance info tooltip */
export const COMPLIANCE_INFO_DISPLAY_DURATION = 10000;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Props interface for Footer component configuration and customization
 * Provides comprehensive configuration options for educational context
 */
export interface FooterProps {
  /** Additional CSS class names for styling customization */
  className?: string;
  /** Controls visibility of sync status indicator and information */
  showSyncStatus?: boolean;
  /** Controls display of compliance information including FERPA and COPPA notices */
  showComplianceInfo?: boolean;
  /** Controls display of application version and build information */
  showAppVersion?: boolean;
  /** Controls display of support contact information and help resources */
  showSupportInfo?: boolean;
  /** Enables compact mode for reduced footer height and minimal information display */
  compactMode?: boolean;
  /** Educational context information for role-based footer customization */
  educationalContext?: EducationalContext;
  /** Callback function triggered when sync status indicator is clicked */
  onSyncStatusClick?: () => void;
  /** Callback function triggered when compliance information is clicked */
  onComplianceClick?: (type: string) => void;
}

/**
 * Educational context interface for footer customization based on user role and school information
 */
export interface EducationalContext {
  /** Unique identifier for the educational institution */
  schoolId: string;
  /** Display name of the educational institution */
  schoolName: string;
  /** Current academic year for context-aware display */
  academicYear: string;
  /** User's role within the educational system */
  userRole: 'principal' | 'teacher' | 'supplyOfficer' | 'districtAdmin';
  /** Department or grade level for contextual information */
  department?: string;
  /** Emergency contact information for critical situations */
  emergencyContact?: string;
}

/**
 * Footer configuration interface with responsive layout and feature visibility controls
 */
export interface FooterConfig {
  /** Layout pattern for responsive footer adaptation */
  layout: FooterLayout;
  /** Controls visibility of sync status information */
  showSyncStatus: boolean;
  /** Controls visibility of network connectivity status */
  showNetworkStatus: boolean;
  /** Controls display of compliance information */
  showComplianceInfo: boolean;
  /** Controls display of application information */
  showAppInfo: boolean;
  /** Controls display of support contact information */
  showSupportInfo: boolean;
  /** Enables compact mode for space-constrained layouts */
  compactMode: boolean;
  /** Prioritizes emergency information display during emergency mode */
  emergencyPriority: boolean;
}

/**
 * Footer layout enumeration for responsive design patterns
 */
export type FooterLayout = 'single-row' | 'two-section' | 'multi-section';

/**
 * Sync status display interface with accessibility and visual information
 */
export interface SyncStatusDisplay {
  /** Human-readable sync status text */
  text: string;
  /** React component for sync status icon */
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  /** CSS color value for status indication */
  color: string;
  /** ARIA label for screen reader accessibility */
  ariaLabel: string;
  /** Tooltip text for additional information */
  tooltip: string;
  /** Indicates if the status element is interactive */
  actionable: boolean;
}

/**
 * Network status display interface with visual indicators and accessibility support
 */
export interface NetworkStatusDisplay {
  /** React component for network status indicator */
  indicator: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  /** Human-readable network status text */
  text: string;
  /** CSS color value for status indication */
  color: string;
  /** ARIA label for screen reader accessibility */
  ariaLabel: string;
  /** Tooltip text for additional network information */
  tooltip: string;
}

/**
 * Compliance notice interface with link handling and accessibility support
 */
export interface ComplianceNotice {
  /** Type identifier for the compliance notice */
  type: string;
  /** Display text for the compliance notice */
  text: string;
  /** URL or path for detailed compliance information */
  link: string;
  /** Indicates if the link opens in external browser */
  external: boolean;
  /** ARIA label for compliance notice accessibility */
  ariaLabel: string;
}

/**
 * Support information interface with contact details and help resources
 */
export interface SupportInfo {
  /** Primary email contact for technical support */
  contactEmail: string;
  /** Primary phone contact for urgent support */
  contactPhone: string;
  /** URL for comprehensive help documentation */
  helpUrl: string;
  /** Emergency contact information for critical situations */
  emergencyContact: string;
  /** Name of the educational institution for context */
  institutionName: string;
}

// =============================================================================
// HELPER FUNCTIONS FOR FOOTER FUNCTIONALITY
// =============================================================================

/**
 * Formats sync status for footer display with educational context and user-friendly messaging.
 * Provides appropriate status text, colors, and accessibility descriptions for sync indicators.
 * 
 * @param status - Current sync status from offline context
 * @param lastSyncTime - Timestamp of last successful sync
 * @param pendingCount - Number of pending sync operations
 * @returns Formatted sync status with text, color, icon, and accessibility information
 */
export const formatSyncStatus = (
  status: SyncStatus,
  lastSyncTime: number | null,
  pendingCount: number
): SyncStatusDisplay => {
  // Map sync status to user-friendly display text with educational context
  const statusMap: Record<SyncStatus, { text: string; color: string; icon: typeof SyncIcon; actionable: boolean }> = {
    idle: {
      text: lastSyncTime ? `Last sync: ${formatRelativeTime(lastSyncTime)}` : 'No sync yet',
      color: '#64748b', // Neutral gray for idle state
      icon: SyncIcon,
      actionable: true
    },
    pending: {
      text: `${pendingCount} changes pending sync`,
      color: '#f59e0b', // Warning orange for pending operations
      icon: SyncIcon,
      actionable: true
    },
    syncing: {
      text: 'Syncing educational data...',
      color: '#3b82f6', // Primary blue for active sync
      icon: SyncIcon,
      actionable: false
    },
    synced: {
      text: 'All educational data synchronized',
      color: '#10b981', // Success green for completed sync
      icon: SyncIcon,
      actionable: true
    },
    failed: {
      text: 'Sync failed - tap to retry',
      color: '#ef4444', // Error red for failed sync
      icon: SyncIcon,
      actionable: true
    },
    conflict: {
      text: 'Data conflicts need resolution',
      color: '#f59e0b', // Warning orange for conflicts
      icon: SyncIcon,
      actionable: true
    },
    paused: {
      text: 'Sync paused by user',
      color: '#6b7280', // Neutral gray for paused state
      icon: SyncIcon,
      actionable: true
    },
    cancelled: {
      text: 'Sync cancelled',
      color: '#6b7280', // Neutral gray for cancelled state
      icon: SyncIcon,
      actionable: true
    }
  };

  const statusInfo = statusMap[status];
  
  // Include pending operations count in status message if applicable
  const text = status === 'pending' && pendingCount > 0 
    ? `${pendingCount} educational records pending sync`
    : statusInfo.text;

  // Apply accessibility descriptions for screen reader support
  const ariaLabel = `Sync status: ${text}. ${statusInfo.actionable ? 'Click for details' : ''}`.trim();
  
  // Create comprehensive tooltip with additional context
  const tooltip = status === 'syncing' 
    ? 'Educational data is being synchronized with the cloud. Please wait...'
    : status === 'failed'
    ? 'Synchronization failed. Click to retry or check network connection.'
    : status === 'conflict'
    ? 'Some educational records have conflicts. Click to resolve.'
    : `Last successful sync: ${lastSyncTime ? formatDateTime(lastSyncTime) : 'Never'}`;

  return {
    text,
    icon: statusInfo.icon,
    color: statusInfo.color,
    ariaLabel,
    tooltip,
    actionable: statusInfo.actionable
  };
};

/**
 * Formats network condition for footer display with appropriate indicators and educational context messaging.
 * Provides network status visualization and connectivity information.
 * 
 * @param condition - Current network condition from offline context
 * @param isOffline - Offline status flag for accurate display
 * @returns Formatted network status with indicator, text, and styling information
 */
export const formatNetworkCondition = (
  condition: NetworkCondition,
  isOffline: boolean
): NetworkStatusDisplay => {
  // Override condition if explicitly offline
  const actualCondition = isOffline ? NetworkCondition.OFFLINE : condition;
  
  // Map network condition to appropriate display text and indicators
  const conditionMap: Record<NetworkCondition, { text: string; color: string; tooltip: string }> = {
    [NetworkCondition.EXCELLENT]: {
      text: 'Excellent connection',
      color: '#10b981', // Success green for excellent connection
      tooltip: 'High-speed connection available. All educational features enabled.'
    },
    [NetworkCondition.GOOD]: {
      text: 'Good connection',
      color: '#059669', // Darker green for good connection
      tooltip: 'Reliable connection for educational data sync and real-time features.'
    },
    [NetworkCondition.FAIR]: {
      text: 'Fair connection',
      color: '#f59e0b', // Warning orange for fair connection
      tooltip: 'Moderate connection speed. Some features may be limited.'
    },
    [NetworkCondition.POOR]: {
      text: 'Poor connection',
      color: '#dc2626', // Error red for poor connection
      tooltip: 'Slow connection detected. Consider using offline mode for better performance.'
    },
    [NetworkCondition.OFFLINE]: {
      text: 'Working offline',
      color: '#6b7280', // Neutral gray for offline status
      tooltip: 'No network connection. Educational data will sync when connection is restored.'
    }
  };

  const conditionInfo = conditionMap[actualCondition];
  
  // Select appropriate icon based on condition and offline state
  const indicator = isOffline || actualCondition === NetworkCondition.OFFLINE ? OfflineIcon : SyncIcon;
  
  // Apply accessibility descriptions for network status communication
  const ariaLabel = `Network status: ${conditionInfo.text}`;

  return {
    indicator,
    text: conditionInfo.text,
    color: conditionInfo.color,
    ariaLabel,
    tooltip: conditionInfo.tooltip
  };
};

/**
 * Generates compliance notices for footer display including FERPA, COPPA, and educational data protection information.
 * Provides regulatory compliance messaging and privacy policy references.
 * 
 * @param config - Educational configuration with compliance settings
 * @returns Array of compliance notices with text, links, and accessibility information
 */
export const getComplianceNotices = (config: typeof EDUCATIONAL_CONFIG): ComplianceNotice[] => {
  const notices: ComplianceNotice[] = [];

  // Extract FERPA compliance requirements and display text
  if (config.compliance.ferpaCompliance) {
    notices.push({
      type: 'ferpa',
      text: 'FERPA Compliant',
      link: '/compliance/ferpa',
      external: false,
      ariaLabel: 'Family Educational Rights and Privacy Act compliance information'
    });
  }

  // Include COPPA compliance information for child data protection
  if (config.compliance.coppaCompliance) {
    notices.push({
      type: 'coppa',
      text: 'COPPA Protected',
      link: '/compliance/coppa',
      external: false,
      ariaLabel: 'Children\'s Online Privacy Protection Act compliance information'
    });
  }

  // Add educational data privacy policy references and links
  notices.push({
    type: 'privacy',
    text: 'Privacy Policy',
    link: '/privacy',
    external: false,
    ariaLabel: 'Educational data privacy policy and practices'
  });

  // Include state-specific regulations if enabled
  if (config.compliance.stateRegulations.enabled) {
    notices.push({
      type: 'state',
      text: `${config.compliance.stateRegulations.state} Compliant`,
      link: `/compliance/state/${config.compliance.stateRegulations.state.toLowerCase()}`,
      external: false,
      ariaLabel: `${config.compliance.stateRegulations.state} state educational regulation compliance`
    });
  }

  return notices;
};

/**
 * Generates footer configuration based on screen size, theme, and educational context.
 * Determines which elements to display and how to layout footer content responsively.
 * 
 * @param screenWidth - Current screen width for responsive layout decisions
 * @param theme - Current theme settings for styling configuration
 * @param isEmergencyMode - Emergency mode flag for priority information display
 * @returns Configuration object with layout, visibility, and styling settings
 */
export const getFooterConfiguration = (
  screenWidth: number,
  theme: any,
  isEmergencyMode: boolean
): FooterConfig => {
  // Determine responsive layout based on screen width and breakpoints
  let layout: FooterLayout = 'multi-section';
  let compactMode = false;

  if (screenWidth <= BREAKPOINTS.mobile) {
    layout = 'single-row';
    compactMode = true;
  } else if (screenWidth <= BREAKPOINTS.tablet) {
    layout = 'two-section';
    compactMode = false;
  }

  // Configure element visibility based on available space and priority
  const baseConfig: FooterConfig = {
    layout,
    showSyncStatus: true,
    showNetworkStatus: !compactMode || isEmergencyMode,
    showComplianceInfo: !compactMode,
    showAppInfo: !compactMode,
    showSupportInfo: layout === 'multi-section',
    compactMode,
    emergencyPriority: isEmergencyMode
  };

  // Prioritize emergency information display if emergency mode active
  if (isEmergencyMode) {
    return {
      ...baseConfig,
      showSyncStatus: true,
      showNetworkStatus: true,
      showComplianceInfo: false,
      showAppInfo: false,
      showSupportInfo: true,
      emergencyPriority: true
    };
  }

  return baseConfig;
};

/**
 * Generates support information for footer display including contact details, help resources, and emergency support options.
 * Provides educational institution support context.
 * 
 * @param config - Educational configuration with support contact information
 * @returns Support information object with contact details and help resources
 */
export const generateSupportInformation = (config: typeof EDUCATIONAL_CONFIG): SupportInfo => {
  return {
    contactEmail: 'support@schoolmanagement.edu',
    contactPhone: '1-800-SCHOOL-1',
    helpUrl: '/help',
    emergencyContact: 'emergency@schoolmanagement.edu',
    institutionName: 'Educational Support Services'
  };
};

// =============================================================================
// MAIN FOOTER COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive footer component providing system status display, sync information, compliance notices,
 * and educational context awareness for the School Management System PWA. Implements responsive design
 * with mobile-first approach, offline-first status indicators, theme support, and accessibility compliance
 * for inclusive educational environments.
 * 
 * @param props - Component configuration including className overrides, visibility controls, and educational context settings
 * @returns Rendered footer component with system status, sync information, compliance notices, and responsive design
 */
export const Footer: React.FC<FooterProps> = ({
  className = '',
  showSyncStatus = true,
  showComplianceInfo = true,
  showAppVersion = true,
  showSupportInfo = false,
  compactMode = false,
  educationalContext,
  onSyncStatusClick,
  onComplianceClick
}) => {
  // ==========================================================================
  // HOOKS AND STATE MANAGEMENT
  // ==========================================================================

  // Extract theme settings and dark mode state from ThemeContext
  const { currentTheme, isDarkMode, isHighContrast } = useTheme();

  // Get offline status, sync information, and network condition from OfflineContext
  const {
    isOffline,
    syncStatus,
    lastSyncTime,
    pendingOperations,
    emergencyMode,
    networkCondition
  } = useOfflineContext();

  // Local state for footer configuration and responsive behavior
  const [screenWidth, setScreenWidth] = useState<number>(typeof window !== 'undefined' ? window.innerWidth : 1024);
  const [showComplianceTooltip, setShowComplianceTooltip] = useState<string | null>(null);

  // ==========================================================================
  // RESPONSIVE LAYOUT MANAGEMENT
  // ==========================================================================

  // Handle window resize for responsive footer adaptation
  useEffect(() => {
    const handleResize = () => {
      setScreenWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ==========================================================================
  // MEMOIZED CALCULATIONS AND FORMATTERS
  // ==========================================================================

  // Format last sync time using dateTime utilities for user-friendly display
  const formattedSyncStatus = useMemo(() => 
    formatSyncStatus(syncStatus, lastSyncTime, pendingOperations.length),
    [syncStatus, lastSyncTime, pendingOperations.length]
  );

  // Generate network condition display with appropriate styling and icons
  const networkStatus = useMemo(() => 
    formatNetworkCondition(networkCondition, isOffline),
    [networkCondition, isOffline]
  );

  // Setup compliance information display with FERPA and COPPA notices
  const complianceNotices = useMemo(() => 
    getComplianceNotices(EDUCATIONAL_CONFIG),
    []
  );

  // Generate footer configuration based on responsive requirements
  const footerConfig = useMemo(() => 
    getFooterConfiguration(screenWidth, currentTheme, emergencyMode),
    [screenWidth, currentTheme, emergencyMode]
  );

  // Generate support information for educational institution context
  const supportInfo = useMemo(() => 
    generateSupportInformation(EDUCATIONAL_CONFIG),
    []
  );

  // ==========================================================================
  // EVENT HANDLERS
  // ==========================================================================

  // Handle sync status indicator clicks with detailed sync information access
  const handleSyncIndicatorClick = useCallback(() => {
    if (formattedSyncStatus.actionable && onSyncStatusClick) {
      onSyncStatusClick();
    } else if (formattedSyncStatus.actionable) {
      // Default behavior: show sync status modal or trigger manual sync
      console.log('Sync status clicked:', syncStatus);
    }
  }, [formattedSyncStatus.actionable, onSyncStatusClick, syncStatus]);

  // Handle compliance information clicks with detailed modal or navigation
  const handleComplianceInfoClick = useCallback((complianceType: string) => {
    if (onComplianceClick) {
      onComplianceClick(complianceType);
    } else {
      // Default behavior: navigate to compliance information page
      console.log('Compliance info clicked:', complianceType);
    }
  }, [onComplianceClick]);

  // Handle compliance tooltip display with automatic hiding
  const handleComplianceHover = useCallback((type: string | null) => {
    setShowComplianceTooltip(type);
    
    if (type) {
      // Auto-hide tooltip after duration
      setTimeout(() => {
        setShowComplianceTooltip(null);
      }, COMPLIANCE_INFO_DISPLAY_DURATION);
    }
  }, []);

  // ==========================================================================
  // RESPONSIVE CSS CLASS GENERATION
  // ==========================================================================

  // Apply responsive layout based on screen size and device capabilities
  const footerClasses = classNames(
    // Base footer classes
    'w-full bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700',
    'transition-all duration-200 ease-in-out',
    'print:hidden', // Hide footer in print mode
    
    // Height classes based on responsive configuration
    {
      [`h-[${MOBILE_FOOTER_HEIGHT}px]`]: footerConfig.compactMode,
      [`h-[${FOOTER_HEIGHT}px]`]: !footerConfig.compactMode,
    },
    
    // Theme-based styling and high contrast mode support
    {
      'bg-gray-50 dark:bg-gray-800': isDarkMode,
      'border-gray-900 bg-white text-gray-900': isHighContrast,
    },
    
    // Emergency mode styling
    {
      'border-red-500 bg-red-50 dark:bg-red-900': emergencyMode,
    },
    
    // Z-index positioning
    `z-[${FOOTER_Z_INDEX}]`,
    
    // Additional custom classes
    className
  );

  // Content container classes for responsive layouts
  const contentClasses = classNames(
    'h-full mx-auto px-4 sm:px-6 lg:px-8',
    'flex items-center justify-between',
    {
      'max-w-7xl': footerConfig.layout === 'multi-section',
      'max-w-4xl': footerConfig.layout === 'two-section',
      'max-w-full': footerConfig.layout === 'single-row',
    }
  );

  // ==========================================================================
  // COMPONENT RENDERING HELPERS
  // ==========================================================================

  // Render sync status section with icon and text
  const renderSyncStatus = () => {
    if (!footerConfig.showSyncStatus) return null;

    const IconComponent = formattedSyncStatus.icon;

    return (
      <div
        className={classNames(
          'flex items-center space-x-2 cursor-pointer',
          'hover:opacity-75 transition-opacity duration-150',
          { 'cursor-default': !formattedSyncStatus.actionable }
        )}
        onClick={formattedSyncStatus.actionable ? handleSyncIndicatorClick : undefined}
        role={formattedSyncStatus.actionable ? 'button' : 'status'}
        tabIndex={formattedSyncStatus.actionable ? 0 : -1}
        aria-label={formattedSyncStatus.ariaLabel}
        title={formattedSyncStatus.tooltip}
        onKeyPress={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && formattedSyncStatus.actionable) {
            handleSyncIndicatorClick();
          }
        }}
      >
        <IconComponent
          className={classNames(
            'w-4 h-4 flex-shrink-0',
            { 'animate-spin': syncStatus === 'syncing' }
          )}
          style={{ color: formattedSyncStatus.color }}
          aria-hidden="true"
        />
        <span
          className={classNames(
            'text-sm font-medium truncate',
            { 'sr-only sm:not-sr-only': footerConfig.compactMode }
          )}
          style={{ color: formattedSyncStatus.color }}
        >
          {formattedSyncStatus.text}
        </span>
      </div>
    );
  };

  // Render network status indicator with condition-based styling
  const renderNetworkStatus = () => {
    if (!footerConfig.showNetworkStatus) return null;

    const IndicatorComponent = networkStatus.indicator;

    return (
      <div
        className="flex items-center space-x-2"
        role="status"
        aria-label={networkStatus.ariaLabel}
        title={networkStatus.tooltip}
      >
        <IndicatorComponent
          className="w-4 h-4 flex-shrink-0"
          style={{ color: networkStatus.color }}
          aria-hidden="true"
        />
        <span
          className={classNames(
            'text-sm truncate',
            { 'sr-only sm:not-sr-only': footerConfig.compactMode }
          )}
          style={{ color: networkStatus.color }}
        >
          {networkStatus.text}
        </span>
      </div>
    );
  };

  // Render application version and educational system information
  const renderAppInfo = () => {
    if (!footerConfig.showAppInfo && !showAppVersion) return null;

    return (
      <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
        <span>{APP_CONFIG.app.name}</span>
        <span className="hidden sm:inline">v{APP_CONFIG.app.version}</span>
        {educationalContext && (
          <span className="hidden md:inline">{educationalContext.schoolName}</span>
        )}
      </div>
    );
  };

  // Render compliance notices with FERPA and COPPA information
  const renderComplianceInfo = () => {
    if (!footerConfig.showComplianceInfo && !showComplianceInfo) return null;

    return (
      <div className="flex items-center space-x-3">
        {complianceNotices.map((notice) => (
          <button
            key={notice.type}
            className={classNames(
              'text-xs px-2 py-1 rounded-full',
              'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
              'hover:bg-blue-200 dark:hover:bg-blue-800',
              'transition-colors duration-150',
              'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50',
              { 'sr-only sm:not-sr-only': footerConfig.compactMode }
            )}
            onClick={() => handleComplianceInfoClick(notice.type)}
            onMouseEnter={() => handleComplianceHover(notice.type)}
            onMouseLeave={() => handleComplianceHover(null)}
            aria-label={notice.ariaLabel}
            title={notice.ariaLabel}
          >
            {notice.text}
          </button>
        ))}
        
        {/* Compliance tooltip */}
        {showComplianceTooltip && (
          <div
            className={classNames(
              'absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2',
              'bg-gray-900 text-white text-xs rounded-md px-3 py-2 shadow-lg',
              'max-w-xs z-10 pointer-events-none'
            )}
            role="tooltip"
          >
            Educational data protection and privacy compliance information
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
          </div>
        )}
      </div>
    );
  };

  // Render support information and emergency contacts
  const renderSupportInfo = () => {
    if (!footerConfig.showSupportInfo && !showSupportInfo) return null;

    return (
      <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
        <a
          href={`mailto:${supportInfo.contactEmail}`}
          className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-150"
          aria-label="Contact technical support via email"
        >
          Support
        </a>
        {emergencyMode && (
          <a
            href={`mailto:${supportInfo.emergencyContact}`}
            className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors duration-150 font-medium"
            aria-label="Contact emergency support"
          >
            Emergency
          </a>
        )}
        <a
          href={supportInfo.helpUrl}
          className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-150"
          aria-label="Access help documentation"
        >
          Help
        </a>
      </div>
    );
  };

  // ==========================================================================
  // MAIN COMPONENT RENDER
  // ==========================================================================

  return (
    <footer
      className={footerClasses}
      role="contentinfo"
      aria-label="School Management System footer with status information"
    >
      <div className={contentClasses}>
        {/* Left section: Sync and network status */}
        <div className="flex items-center space-x-4 min-w-0 flex-1">
          {renderSyncStatus()}
          {renderNetworkStatus()}
        </div>

        {/* Center section: Application and compliance info */}
        <div className="flex items-center space-x-4 min-w-0 flex-shrink-0">
          {renderAppInfo()}
          {renderComplianceInfo()}
        </div>

        {/* Right section: Support information */}
        <div className="flex items-center justify-end min-w-0 flex-1">
          {renderSupportInfo()}
        </div>
      </div>

      {/* Emergency mode indicator banner */}
      {emergencyMode && (
        <div
          className={classNames(
            'absolute top-0 left-0 right-0 h-1',
            'bg-red-500 animate-pulse'
          )}
          role="alert"
          aria-label="Emergency mode active"
        />
      )}
    </footer>
  );
};

// =============================================================================
// DEFAULT EXPORT
// =============================================================================

export default Footer;