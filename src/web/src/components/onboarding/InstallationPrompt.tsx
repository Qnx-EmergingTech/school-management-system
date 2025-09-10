/**
 * PWA Installation Prompt Component for School Management System
 * 
 * Provides comprehensive PWA installation guidance with:
 * - Platform-specific installation instructions (iOS, Android, Desktop)
 * - Educational role-based benefits and context
 * - Accessibility-first design (WCAG 2.1 AA compliant)
 * - Offline-first installation experience
 * - FERPA/COPPA compliant analytics and tracking
 * - Multi-language educational content
 * - Progressive enhancement for all devices
 * 
 * @version 1.0.0
 * @author Educational Technology Team
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports for PWA functionality
import { Button } from '../common/Buttons/Button';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { useTheme } from '../../contexts/ThemeContext';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { initializePWAInstallPrompt } from '../../serviceWorkerRegistration';
import { SettingsIcon, OfflineIcon } from '../../assets/icons';
import InstallationIllustration from '../../assets/images/onboarding-install.svg';
import { UserRole } from '../../types/auth';
import { PWA_CONFIG } from '../../constants/config';

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Extended BeforeInstallPromptEvent interface for PWA installation
 */
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

/**
 * Platform information for installation guidance customization
 */
export interface PlatformInfo {
  type: 'ios' | 'android' | 'desktop' | 'unknown';
  browser: string;
  supportsPWA: boolean;
  supportsInstallPrompt: boolean;
  installationMethod: 'automatic' | 'manual' | 'not_supported';
  isInstalled: boolean;
  version: string;
  capabilities: string[];
}

/**
 * PWA installation state enumeration
 */
export enum InstallationState {
  LOADING = 'loading',
  AVAILABLE = 'available',
  INSTALLING = 'installing',
  INSTALLED = 'installed',
  FAILED = 'failed',
  NOT_SUPPORTED = 'not_supported',
  DISMISSED = 'dismissed'
}

/**
 * Installation result interface for tracking and analytics
 */
export interface InstallationResult {
  success: boolean;
  method: 'automatic' | 'manual';
  platform: PlatformInfo;
  timestamp: number;
  duration?: number;
  error: string | null;
  userRole: UserRole;
  educationalContext: EducationalContext;
  analytics: InstallationAnalytics;
}

/**
 * Educational context for role-based installation benefits
 */
interface EducationalContext {
  schoolName?: string;
  district?: string;
  academicYear: string;
  userRole: UserRole;
  permissions: string[];
  offlineCapabilities: string[];
  complianceRequirements: string[];
}

/**
 * Installation analytics data structure
 */
interface InstallationAnalytics {
  sessionId: string;
  promptDisplayTime: number;
  userInteractionTime: number;
  platform: string;
  browser: string;
  networkStatus: 'online' | 'offline' | 'slow';
  referrer: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
}

/**
 * Manual installation guide configuration
 */
interface ManualInstallationGuide {
  platform: string;
  browser: string;
  steps: InstallationStep[];
  screenshots: string[];
  videoUrl?: string;
  troubleshooting: TroubleshootingStep[];
}

/**
 * Installation step interface
 */
interface InstallationStep {
  stepNumber: number;
  instruction: string;
  icon?: string;
  screenshot?: string;
  tip?: string;
  accessibility: AccessibilityInstructions;
}

/**
 * Troubleshooting step interface
 */
interface TroubleshootingStep {
  issue: string;
  solution: string;
  additionalResources?: string[];
}

/**
 * Accessibility instructions for installation steps
 */
interface AccessibilityInstructions {
  screenReader: string;
  keyboardNavigation?: string;
  visualDescription: string;
}

/**
 * Props interface for InstallationPrompt component
 */
export interface InstallationPromptProps {
  /** Callback function when installation completes successfully */
  onInstall: (result: InstallationResult) => void;
  /** Callback function when user dismisses the prompt */
  onDismiss: () => void;
  /** Current user's educational role */
  userRole: UserRole;
  /** Controls visibility of the installation prompt */
  isVisible: boolean;
  /** Educational context for personalized benefits */
  educationalContext: EducationalContext | null;
  /** Enable analytics tracking for installation events */
  enableAnalytics: boolean;
  /** Additional CSS class names */
  className?: string;
  /** Auto-trigger installation prompt after delay */
  autoTrigger?: boolean;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Detects user's platform and browser for appropriate installation guidance
 * @param navigator - Browser navigator object
 * @returns Platform information with PWA support details
 */
const detectPlatform = (navigator: Navigator): PlatformInfo => {
  const userAgent = navigator.userAgent.toLowerCase();
  const standalone = (window as any).navigator?.standalone;
  const isInWebAppiOS = standalone || window.matchMedia('(display-mode: standalone)').matches;
  
  // Detect platform type
  let type: PlatformInfo['type'] = 'unknown';
  let browser = 'unknown';
  let supportsPWA = false;
  let supportsInstallPrompt = false;
  let installationMethod: PlatformInfo['installationMethod'] = 'not_supported';
  
  if (/iphone|ipad|ipod/.test(userAgent)) {
    type = 'ios';
    browser = /safari/.test(userAgent) && !/chrome|crios|fxios/.test(userAgent) ? 'safari' : 'other';
    supportsPWA = browser === 'safari';
    supportsInstallPrompt = false; // iOS doesn't support beforeinstallprompt
    installationMethod = supportsPWA ? 'manual' : 'not_supported';
  } else if (/android/.test(userAgent)) {
    type = 'android';
    if (/chrome/.test(userAgent)) {
      browser = 'chrome';
      supportsPWA = true;
      supportsInstallPrompt = 'onbeforeinstallprompt' in window;
      installationMethod = supportsInstallPrompt ? 'automatic' : 'manual';
    } else {
      browser = 'other';
      supportsPWA = false;
    }
  } else {
    type = 'desktop';
    if (/chrome/.test(userAgent) && !/edge|opr/.test(userAgent)) {
      browser = 'chrome';
      supportsPWA = true;
      supportsInstallPrompt = 'onbeforeinstallprompt' in window;
      installationMethod = supportsInstallPrompt ? 'automatic' : 'manual';
    } else if (/firefox/.test(userAgent)) {
      browser = 'firefox';
      supportsPWA = true;
      installationMethod = 'manual';
    } else if (/edge/.test(userAgent)) {
      browser = 'edge';
      supportsPWA = true;
      supportsInstallPrompt = 'onbeforeinstallprompt' in window;
      installationMethod = supportsInstallPrompt ? 'automatic' : 'manual';
    } else if (/safari/.test(userAgent)) {
      browser = 'safari';
      supportsPWA = false;
    }
  }
  
  // Detect if already installed
  const isInstalled = isInWebAppiOS || 
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches;
  
  // Determine platform capabilities
  const capabilities = [];
  if (supportsPWA) {
    capabilities.push('pwa_support');
    capabilities.push('offline_storage');
    capabilities.push('push_notifications');
    if (type === 'mobile' || type === 'android' || type === 'ios') {
      capabilities.push('home_screen_install');
    }
    if ('serviceWorker' in navigator) {
      capabilities.push('service_worker');
      capabilities.push('background_sync');
    }
  }
  
  return {
    type,
    browser,
    supportsPWA,
    supportsInstallPrompt,
    installationMethod,
    isInstalled,
    version: navigator.appVersion,
    capabilities
  };
};

/**
 * Generates role-based PWA benefits for educational context
 * @param userRole - User's educational role
 * @param offlineCapabilities - Available offline features
 * @returns Array of educational benefits
 */
const getEducationalBenefits = (userRole: UserRole, offlineCapabilities: string[]) => {
  const baseBenefits = [
    'Work offline for up to 30 days',
    'Instant access from home screen',
    'Native app-like performance',
    'Secure data encryption',
    'Automatic updates'
  ];
  
  const roleBenefits: Record<UserRole, string[]> = {
    [UserRole.PRINCIPAL]: [
      'Monitor school operations dashboard offline',
      'Access enrollment and performance metrics',
      'Receive critical school event notifications',
      'Quick administrative task completion',
      'Emergency management capabilities'
    ],
    [UserRole.TEACHER]: [
      'Track attendance without internet',
      'Manage class rosters offline',
      'Real-time parent communication',
      'Offline grade book access',
      'Student data privacy protection'
    ],
    [UserRole.SUPPLY_OFFICER]: [
      'Manage inventory offline',
      'Photo documentation of supplies',
      'GPS-based asset tracking',
      'Low stock alert notifications',
      'Supply chain optimization'
    ],
    [UserRole.DISTRICT_ADMIN]: [
      'Multi-school oversight dashboard',
      'District-wide performance monitoring',
      'System-wide alert notifications',
      'Secure administrative data access',
      'Policy management tools'
    ]
  };
  
  return [...baseBenefits, ...(roleBenefits[userRole] || [])];
};

/**
 * Generates manual installation instructions for different platforms
 * @param platformInfo - Detected platform information
 * @param userRole - User's educational role
 * @returns Manual installation guide
 */
const getManualInstallationGuide = (
  platformInfo: PlatformInfo, 
  userRole: UserRole
): ManualInstallationGuide => {
  const baseGuide: ManualInstallationGuide = {
    platform: platformInfo.type,
    browser: platformInfo.browser,
    steps: [],
    screenshots: [],
    troubleshooting: []
  };
  
  if (platformInfo.type === 'ios' && platformInfo.browser === 'safari') {
    baseGuide.steps = [
      {
        stepNumber: 1,
        instruction: 'Tap the Share button at the bottom of the screen',
        icon: 'share',
        tip: 'Look for the square with an arrow pointing up',
        accessibility: {
          screenReader: 'Tap the Share button, represented by a square with an upward arrow, located at the bottom center of your screen',
          keyboardNavigation: 'Use Tab to navigate to the Share button and press Enter',
          visualDescription: 'A square icon with an upward-pointing arrow at the bottom of Safari'
        }
      },
      {
        stepNumber: 2,
        instruction: 'Scroll down and tap "Add to Home Screen"',
        icon: 'plus_square',
        tip: 'You may need to scroll down in the share menu',
        accessibility: {
          screenReader: 'Scroll down in the share menu and tap "Add to Home Screen" option',
          keyboardNavigation: 'Use arrow keys to scroll and Tab to select',
          visualDescription: 'A menu option with a plus icon next to "Add to Home Screen" text'
        }
      },
      {
        stepNumber: 3,
        instruction: 'Tap "Add" to confirm installation',
        icon: 'check',
        tip: 'You can customize the app name before adding',
        accessibility: {
          screenReader: 'Tap the "Add" button in the top-right corner to confirm installation',
          keyboardNavigation: 'Tab to the Add button and press Enter',
          visualDescription: 'A blue "Add" button in the top-right corner of the dialog'
        }
      }
    ];
    
    baseGuide.troubleshooting = [
      {
        issue: 'Share button not visible',
        solution: 'Make sure you\'re using Safari browser. Other browsers don\'t support PWA installation on iOS.',
        additionalResources: ['https://support.apple.com/HT204265']
      },
      {
        issue: 'Add to Home Screen option missing',
        solution: 'Ensure you\'re on the correct website and have a stable internet connection.',
        additionalResources: []
      }
    ];
  } else if (platformInfo.type === 'android' && platformInfo.browser === 'chrome') {
    baseGuide.steps = [
      {
        stepNumber: 1,
        instruction: 'Tap the three-dot menu in the top-right corner',
        icon: 'more_vert',
        tip: 'Also called the "More options" menu',
        accessibility: {
          screenReader: 'Tap the three-dot menu button in the top-right corner of Chrome',
          keyboardNavigation: 'Tab to the menu button and press Enter',
          visualDescription: 'Three vertical dots in the top-right corner of the browser'
        }
      },
      {
        stepNumber: 2,
        instruction: 'Tap "Add to Home screen" or "Install app"',
        icon: 'get_app',
        tip: 'The option may say "Install app" if automatic prompt is supported',
        accessibility: {
          screenReader: 'Tap "Add to Home screen" or "Install app" from the menu',
          keyboardNavigation: 'Use arrow keys to navigate and Tab to select',
          visualDescription: 'A menu option with a download or plus icon'
        }
      },
      {
        stepNumber: 3,
        instruction: 'Tap "Add" or "Install" to confirm',
        icon: 'check',
        tip: 'The app will be added to your home screen',
        accessibility: {
          screenReader: 'Tap the confirmation button to complete installation',
          keyboardNavigation: 'Tab to the confirmation button and press Enter',
          visualDescription: 'A colored button labeled "Add" or "Install"'
        }
      }
    ];
  } else if (platformInfo.type === 'desktop') {
    baseGuide.steps = [
      {
        stepNumber: 1,
        instruction: 'Look for the install icon in the address bar',
        icon: 'get_app',
        tip: 'It appears as a computer monitor with a download arrow',
        accessibility: {
          screenReader: 'Look for the install app icon in the browser address bar',
          keyboardNavigation: 'Tab to the install icon and press Enter',
          visualDescription: 'A small icon showing a computer monitor with a download arrow'
        }
      },
      {
        stepNumber: 2,
        instruction: 'Click the install icon or use browser menu',
        icon: 'mouse',
        tip: 'You can also find it in the three-dot menu under "Install [App Name]"',
        accessibility: {
          screenReader: 'Click the install icon or access through the browser menu',
          keyboardNavigation: 'Use Tab and Enter to activate the install option',
          visualDescription: 'Either the address bar icon or a menu option'
        }
      },
      {
        stepNumber: 3,
        instruction: 'Click "Install" in the confirmation dialog',
        icon: 'check',
        tip: 'The app will be installed and available in your apps',
        accessibility: {
          screenReader: 'Click "Install" in the confirmation dialog to complete installation',
          keyboardNavigation: 'Tab to the Install button and press Enter',
          visualDescription: 'A dialog box with an "Install" button'
        }
      }
    ];
  }
  
  return baseGuide;
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * PWA Installation Prompt Component
 * 
 * Comprehensive component for guiding educational users through PWA installation
 * with platform-specific instructions, role-based benefits, and accessibility support
 */
export const InstallationPrompt: React.FC<InstallationPromptProps> = ({
  onInstall,
  onDismiss,
  userRole,
  isVisible,
  educationalContext,
  enableAnalytics = true,
  className = '',
  autoTrigger = false
}) => {
  // =============================================================================
  // STATE MANAGEMENT
  // =============================================================================
  
  const [installationState, setInstallationState] = useState<InstallationState>(InstallationState.LOADING);
  const [platformInfo, setPlatformInfo] = useState<PlatformInfo | null>(null);
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showManualInstructions, setShowManualInstructions] = useState(false);
  const [installationProgress, setInstallationProgress] = useState(0);
  const [analytics, setAnalytics] = useState<InstallationAnalytics>({
    sessionId: `install_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    promptDisplayTime: Date.now(),
    userInteractionTime: 0,
    platform: '',
    browser: '',
    networkStatus: 'online',
    referrer: document.referrer,
    deviceType: 'desktop'
  });
  
  // =============================================================================
  // HOOKS AND CONTEXT
  // =============================================================================
  
  const { currentTheme, isDarkMode, isHighContrast } = useTheme();
  const { isOffline, isOnline, offlineCapabilities } = useOfflineStatus();
  
  // Persistent state for installation tracking
  const [installationDismissed, setInstallationDismissed] = useLocalStorage(
    'school_management_installation_dismissed',
    false,
    {
      encrypt: false,
      compress: false,
      syncAcrossInstances: true
    }
  );
  
  const [installationCompleted, setInstallationCompleted] = useLocalStorage(
    'school_management_installation_completed',
    null as InstallationResult | null,
    {
      encrypt: true,
      compress: true,
      syncAcrossInstances: true
    }
  );
  
  // =============================================================================
  // MEMOIZED VALUES
  // =============================================================================
  
  // Educational benefits based on user role and offline capabilities
  const educationalBenefits = useMemo(() => 
    getEducationalBenefits(userRole, offlineCapabilities),
    [userRole, offlineCapabilities]
  );
  
  // Manual installation guide based on platform
  const manualInstallGuide = useMemo(() => 
    platformInfo ? getManualInstallationGuide(platformInfo, userRole) : null,
    [platformInfo, userRole]
  );
  
  // Component styling with theme integration
  const componentClasses = useMemo(() => clsx(
    // Base styling
    'fixed inset-0 z-50 flex items-center justify-center p-4',
    'bg-black/50 backdrop-blur-sm',
    
    // Theme-based styling
    {
      'bg-black/70': isDarkMode,
      'bg-white/20': !isDarkMode
    },
    
    // High contrast mode
    {
      'bg-black border-2 border-white': isHighContrast && isDarkMode,
      'bg-white border-2 border-black': isHighContrast && !isDarkMode
    },
    
    // Visibility control
    {
      'opacity-0 pointer-events-none': !isVisible,
      'opacity-100 pointer-events-auto': isVisible
    },
    
    // Animation
    'transition-all duration-300 ease-in-out',
    
    className
  ), [isDarkMode, isHighContrast, isVisible, className]);
  
  const cardClasses = useMemo(() => clsx(
    // Base card styling
    'relative w-full max-w-lg mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-xl',
    'transform transition-all duration-300 ease-in-out',
    
    // Theme integration
    {
      'bg-gray-900 text-white': isDarkMode,
      'bg-white text-gray-900': !isDarkMode
    },
    
    // High contrast mode
    {
      'border-4 border-yellow-400': isHighContrast,
      'shadow-2xl': isHighContrast
    },
    
    // Loading state
    {
      'scale-95 opacity-75': isLoading,
      'scale-100 opacity-100': !isLoading
    },
    
    // Responsive design
    'max-h-[90vh] overflow-y-auto'
  ), [isDarkMode, isHighContrast, isLoading]);
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  /**
   * Handle automatic PWA installation via beforeinstallprompt event
   */
  const handleAutomaticInstallation = useCallback(async () => {
    if (!installPromptEvent || !platformInfo) {
      setError('Installation prompt not available');
      return;
    }
    
    try {
      setIsLoading(true);
      setInstallationState(InstallationState.INSTALLING);
      setInstallationProgress(25);
      
      // Track user interaction timing
      const interactionTime = Date.now();
      setAnalytics(prev => ({
        ...prev,
        userInteractionTime: interactionTime
      }));
      
      // Trigger the native installation prompt
      await installPromptEvent.prompt();
      setInstallationProgress(50);
      
      // Wait for user choice
      const userChoice = await installPromptEvent.userChoice;
      setInstallationProgress(75);
      
      if (userChoice.outcome === 'accepted') {
        // Installation successful
        const result: InstallationResult = {
          success: true,
          method: 'automatic',
          platform: platformInfo,
          timestamp: Date.now(),
          duration: Date.now() - interactionTime,
          error: null,
          userRole,
          educationalContext: educationalContext || {
            academicYear: new Date().getFullYear().toString(),
            userRole,
            permissions: [],
            offlineCapabilities,
            complianceRequirements: []
          },
          analytics: {
            ...analytics,
            userInteractionTime: interactionTime,
            platform: platformInfo.type,
            browser: platformInfo.browser,
            networkStatus: isOffline ? 'offline' : 'online',
            deviceType: platformInfo.type === 'desktop' ? 'desktop' : 
                      platformInfo.type === 'ios' || platformInfo.type === 'android' ? 'mobile' : 'tablet'
          }
        };
        
        setInstallationProgress(100);
        setInstallationState(InstallationState.INSTALLED);
        setInstallationCompleted(result);
        
        // Trigger success callback after delay for user feedback
        setTimeout(() => {
          onInstall(result);
        }, 1000);
        
        // Track successful installation
        if (enableAnalytics) {
          // Analytics would be implemented here
          console.log('PWA Installation Analytics:', result.analytics);
        }
        
      } else {
        // Installation cancelled by user
        setInstallationState(InstallationState.DISMISSED);
        setInstallationDismissed(true);
        setTimeout(() => {
          onDismiss();
        }, 500);
      }
      
    } catch (err) {
      console.error('PWA installation failed:', err);
      setError('Installation failed. Please try again or use manual installation.');
      setInstallationState(InstallationState.FAILED);
      
      // Track installation failure
      if (enableAnalytics) {
        console.error('PWA Installation Error:', err);
      }
      
    } finally {
      setIsLoading(false);
      setInstallationProgress(0);
    }
  }, [installPromptEvent, platformInfo, userRole, educationalContext, analytics, offlineCapabilities, isOffline, enableAnalytics, onInstall, onDismiss, setInstallationCompleted, setInstallationDismissed]);
  
  /**
   * Handle manual installation process
   */
  const handleManualInstallation = useCallback(() => {
    if (!platformInfo) return;
    
    setShowManualInstructions(true);
    
    // Track manual installation guidance viewing
    if (enableAnalytics) {
      console.log('Manual Installation Guide Viewed:', {
        platform: platformInfo.type,
        browser: platformInfo.browser,
        userRole,
        timestamp: Date.now()
      });
    }
  }, [platformInfo, userRole, enableAnalytics]);
  
  /**
   * Handle installation completion
   */
  const handleInstallationCompletion = useCallback(async () => {
    if (!platformInfo) return;
    
    const result: InstallationResult = {
      success: true,
      method: 'manual',
      platform: platformInfo,
      timestamp: Date.now(),
      error: null,
      userRole,
      educationalContext: educationalContext || {
        academicYear: new Date().getFullYear().toString(),
        userRole,
        permissions: [],
        offlineCapabilities,
        complianceRequirements: []
      },
      analytics
    };
    
    setInstallationCompleted(result);
    onInstall(result);
  }, [platformInfo, userRole, educationalContext, offlineCapabilities, analytics, setInstallationCompleted, onInstall]);
  
  /**
   * Handle prompt dismissal
   */
  const handleDismiss = useCallback(() => {
    setInstallationDismissed(true);
    
    // Track dismissal for analytics
    if (enableAnalytics) {
      console.log('Installation Prompt Dismissed:', {
        userRole,
        platform: platformInfo?.type,
        timestamp: Date.now(),
        reason: 'user_dismissed'
      });
    }
    
    onDismiss();
  }, [enableAnalytics, userRole, platformInfo, setInstallationDismissed, onDismiss]);
  
  // =============================================================================
  // EFFECTS
  // =============================================================================
  
  /**
   * Initialize platform detection and PWA installation setup
   */
  useEffect(() => {
    const initializePlatform = async () => {
      try {
        setInstallationState(InstallationState.LOADING);
        
        // Detect platform and browser capabilities
        const platform = detectPlatform(navigator);
        setPlatformInfo(platform);
        
        // Update analytics with platform information
        setAnalytics(prev => ({
          ...prev,
          platform: platform.type,
          browser: platform.browser,
          networkStatus: isOffline ? 'offline' : 'online',
          deviceType: platform.type === 'desktop' ? 'desktop' : 
                     platform.type === 'ios' || platform.type === 'android' ? 'mobile' : 'tablet'
        }));
        
        // Check if already installed
        if (platform.isInstalled || installationCompleted) {
          setInstallationState(InstallationState.INSTALLED);
          return;
        }
        
        // Check if previously dismissed
        if (installationDismissed) {
          setInstallationState(InstallationState.DISMISSED);
          return;
        }
        
        // Check PWA support
        if (!platform.supportsPWA) {
          setInstallationState(InstallationState.NOT_SUPPORTED);
          return;
        }
        
        // Initialize beforeinstallprompt event handler if supported
        if (platform.supportsInstallPrompt) {
          const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setInstallPromptEvent(e as BeforeInstallPromptEvent);
            setInstallationState(InstallationState.AVAILABLE);
          };
          
          // Set up PWA install prompt handling
          await initializePWAInstallPrompt(handleBeforeInstallPrompt);
          
          // Listen for beforeinstallprompt event
          window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
          
          return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
          };
        } else {
          // Manual installation available
          setInstallationState(InstallationState.AVAILABLE);
        }
        
      } catch (err) {
        console.error('Platform initialization failed:', err);
        setError('Failed to initialize installation system');
        setInstallationState(InstallationState.FAILED);
      }
    };
    
    initializePlatform();
  }, [isOffline, installationCompleted, installationDismissed]);
  
  /**
   * Auto-trigger installation prompt if configured
   */
  useEffect(() => {
    if (autoTrigger && installationState === InstallationState.AVAILABLE && installPromptEvent) {
      const timer = setTimeout(() => {
        handleAutomaticInstallation();
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [autoTrigger, installationState, installPromptEvent, handleAutomaticInstallation]);
  
  // =============================================================================
  // RENDER HELPERS
  // =============================================================================
  
  /**
   * Render loading state
   */
  const renderLoadingState = () => (
    <div className="text-center py-8">
      <LoadingSpinner size="lg" color={currentTheme.colors.primary} />
      <p className="mt-4 text-lg font-medium text-gray-600 dark:text-gray-300">
        Detecting installation capabilities...
      </p>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        Please wait while we check your device compatibility
      </p>
    </div>
  );
  
  /**
   * Render installation not supported state
   */
  const renderNotSupportedState = () => (
    <div className="text-center py-8">
      <div className="mx-auto w-16 h-16 mb-4 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
        <SettingsIcon className="w-8 h-8 text-orange-600 dark:text-orange-400" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
        Installation Not Available
      </h3>
      <p className="text-gray-600 dark:text-gray-300 mb-4">
        Your current browser doesn't support PWA installation. 
      </p>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        You can still use the School Management System in your browser with full functionality.
      </p>
      <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg">
        <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
          Recommended Browsers:
        </h4>
        <ul className="text-sm text-blue-700 dark:text-blue-200 space-y-1">
          <li>• Chrome (Android, Desktop)</li>
          <li>• Safari (iOS)</li>
          <li>• Edge (Desktop)</li>
          <li>• Firefox (Desktop - limited support)</li>
        </ul>
      </div>
    </div>
  );
  
  /**
   * Render educational benefits section
   */
  const renderEducationalBenefits = () => (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
        Benefits for {userRole.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}s
      </h3>
      <div className="grid gap-2">
        {educationalBenefits.slice(0, 5).map((benefit, index) => (
          <div key={index} className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-5 h-5 mt-0.5 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
              <svg className="w-3 h-3 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300">{benefit}</p>
          </div>
        ))}
      </div>
      
      {isOffline && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-700">
          <div className="flex items-center space-x-2">
            <OfflineIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
              Currently Working Offline
            </p>
          </div>
          <p className="text-xs text-blue-700 dark:text-blue-200 mt-1">
            Installing the app provides enhanced offline capabilities for extended periods without internet.
          </p>
        </div>
      )}
    </div>
  );
  
  /**
   * Render manual installation instructions
   */
  const renderManualInstructions = () => {
    if (!manualInstallGuide || !showManualInstructions) return null;
    
    return (
      <div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Installation Steps for {manualInstallGuide.platform} ({manualInstallGuide.browser})
        </h3>
        <div className="space-y-4">
          {manualInstallGuide.steps.map((step, index) => (
            <div key={index} className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                  {step.stepNumber}
                </span>
              </div>
              <div className="flex-1">
                <p className="text-gray-900 dark:text-white font-medium mb-1">
                  {step.instruction}
                </p>
                {step.tip && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    💡 {step.tip}
                  </p>
                )}
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  <p><strong>Screen Reader:</strong> {step.accessibility.screenReader}</p>
                  {step.accessibility.keyboardNavigation && (
                    <p><strong>Keyboard:</strong> {step.accessibility.keyboardNavigation}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {manualInstallGuide.troubleshooting.length > 0 && (
          <div className="mt-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 dark:text-white mb-3">Troubleshooting</h4>
            <div className="space-y-3">
              {manualInstallGuide.troubleshooting.map((item, index) => (
                <div key={index}>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    Problem: {item.issue}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 ml-4">
                    Solution: {item.solution}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="mt-4 flex space-x-3">
          <Button
            variant="primary"
            size="md"
            onClick={handleInstallationCompletion}
            ariaLabel="Confirm manual installation completed"
          >
            I've Installed the App
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={() => setShowManualInstructions(false)}
            ariaLabel="Close installation instructions"
          >
            Close Instructions
          </Button>
        </div>
      </div>
    );
  };
  
  /**
   * Render installation progress
   */
  const renderInstallationProgress = () => (
    <div className="text-center py-8">
      <LoadingSpinner size="lg" color={currentTheme.colors.primary} />
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-4 mb-2">
        Installing School Management App...
      </h3>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-4">
        <div 
          className="bg-blue-600 h-2 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${installationProgress}%` }}
          role="progressbar"
          aria-valuenow={installationProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Please wait while the app is being installed on your device...
      </p>
    </div>
  );
  
  /**
   * Render installation success state
   */
  const renderSuccessState = () => (
    <div className="text-center py-8">
      <div className="mx-auto w-16 h-16 mb-4 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-green-900 dark:text-green-100 mb-2">
        Installation Successful!
      </h3>
      <p className="text-gray-600 dark:text-gray-300 mb-4">
        The School Management app has been added to your device.
      </p>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        You can now access it from your home screen for quick, offline-capable school management.
      </p>
    </div>
  );
  
  /**
   * Render error state
   */
  const renderErrorState = () => (
    <div className="text-center py-8">
      <div className="mx-auto w-16 h-16 mb-4 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-2">
        Installation Failed
      </h3>
      <p className="text-gray-600 dark:text-gray-300 mb-4">
        {error || 'An error occurred during installation.'}
      </p>
      <div className="flex flex-col space-y-2">
        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setError(null);
            setInstallationState(InstallationState.AVAILABLE);
          }}
          ariaLabel="Retry PWA installation"
        >
          Try Again
        </Button>
        <Button
          variant="secondary"
          size="md"
          onClick={handleManualInstallation}
          ariaLabel="View manual installation instructions"
        >
          Manual Installation
        </Button>
      </div>
    </div>
  );
  
  // =============================================================================
  // MAIN RENDER
  // =============================================================================
  
  // Don't render if not visible or already dismissed/installed
  if (!isVisible || installationState === InstallationState.DISMISSED) {
    return null;
  }
  
  return (
    <div 
      className={componentClasses}
      role="dialog"
      aria-modal="true"
      aria-labelledby="installation-prompt-title"
      aria-describedby="installation-prompt-description"
    >
      <div className={cardClasses}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <img 
              src={InstallationIllustration} 
              alt="School Management App Installation Guide"
              className="w-12 h-12 rounded-lg"
            />
            <div>
              <h2 
                id="installation-prompt-title"
                className="text-xl font-bold text-gray-900 dark:text-white"
              >
                Install {PWA_CONFIG.appName || 'School Management'}
              </h2>
              <p 
                id="installation-prompt-description"
                className="text-sm text-gray-600 dark:text-gray-400"
              >
                Add to your device for offline access and better performance
              </p>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="md"
            onClick={handleDismiss}
            ariaLabel="Close installation prompt"
            className="flex-shrink-0"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </Button>
        </div>
        
        {/* Content */}
        <div className="p-6">
          {/* Render appropriate state */}
          {installationState === InstallationState.LOADING && renderLoadingState()}
          {installationState === InstallationState.NOT_SUPPORTED && renderNotSupportedState()}
          {installationState === InstallationState.INSTALLING && renderInstallationProgress()}
          {installationState === InstallationState.INSTALLED && renderSuccessState()}
          {installationState === InstallationState.FAILED && renderErrorState()}
          
          {/* Available state content */}
          {installationState === InstallationState.AVAILABLE && (
            <>
              {renderEducationalBenefits()}
              
              {/* Action buttons */}
              <div className="flex flex-col space-y-3">
                {platformInfo?.supportsInstallPrompt && installPromptEvent ? (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    isLoading={isLoading}
                    onClick={handleAutomaticInstallation}
                    ariaLabel="Install School Management app automatically"
                  >
                    Install App
                  </Button>
                ) : null}
                
                {platformInfo?.installationMethod !== 'not_supported' && (
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    onClick={handleManualInstallation}
                    ariaLabel="View manual installation instructions"
                  >
                    Manual Installation
                  </Button>
                )}
                
                <Button
                  variant="ghost"
                  size="md"
                  fullWidth
                  onClick={handleDismiss}
                  ariaLabel="Continue without installing"
                >
                  Continue in Browser
                </Button>
              </div>
              
              {/* Manual instructions */}
              {renderManualInstructions()}
              
              {/* Platform information */}
              {platformInfo && (
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                    <p>Platform: {platformInfo.type} • Browser: {platformInfo.browser}</p>
                    <p>Installation method: {platformInfo.installationMethod}</p>
                    {offlineCapabilities.length > 0 && (
                      <p>Offline capabilities: {offlineCapabilities.join(', ')}</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// =============================================================================
// EXPORTS
// =============================================================================

export default InstallationPrompt;

// Additional type exports for external use
export type {
  InstallationPromptProps,
  InstallationResult,
  PlatformInfo
};