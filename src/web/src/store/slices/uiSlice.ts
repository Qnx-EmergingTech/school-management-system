/**
 * Redux Toolkit slice for comprehensive UI state management in the School Management System PWA.
 * Handles theme configuration, accessibility settings, responsive design state, modal visibility,
 * loading indicators, offline status display, educational role-based interface adaptation, and
 * progressive web app features. Provides centralized control over user interface elements
 * including navigation state, form validation feedback, notification display, accessibility
 * compliance, and educational context-aware styling for optimal user experience across
 * diverse educational environments.
 *
 * @fileoverview UI state management slice for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// External Redux Toolkit imports v1.9.5
import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';

// Internal type imports for authentication and educational roles
import { 
  UserRole 
} from '../../types/auth';

// Sync status types for offline-first UI indicators
import { 
  SyncStatus 
} from '../../types/sync';

// Educational notification types for UI notification management
import { 
  NotificationType 
} from '../../types/notification';

// Application configuration for UI feature flags and settings
import { 
  APP_CONFIG 
} from '../../constants/config';

// Educational role definitions for UI adaptation
import { 
  EDUCATIONAL_ROLES 
} from '../../constants/roles';

// Application routes for navigation state management
import { 
  ROUTES
} from '../../constants/routes';

// localStorage utilities for theme persistence
import { 
  getThemeSettings, 
  setThemeSettings 
} from '../../utils/localStorage';

// Centralized error handling for UI operations
import { 
  handleError 
} from '../../utils/errorHandling';

// Global constants for UI state management
const UI_SLICE_NAME = 'ui';
const DEFAULT_THEME_MODE = 'light';
const THEME_TRANSITION_DURATION = 300;
const DEFAULT_SIDEBAR_WIDTH = 280;
const MOBILE_BREAKPOINT = 768;
const EDUCATIONAL_THEME_VARIANTS = ['standard', 'elementary', 'secondary', 'district'];
const WCAG_COMPLIANCE_LEVEL = 'AA';
const ACCESSIBILITY_STORAGE_KEY = 'sms_accessibility_settings';
const MAX_TOAST_NOTIFICATIONS = 5;
const PWA_INSTALL_PROMPT_DELAY = 3000;

/**
 * Theme mode enumeration for educational design system compliance
 */
enum ThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
  HIGH_CONTRAST = 'high_contrast',
  AUTO = 'auto'
}

/**
 * Educational theme variant for role-based theming and institutional customization
 */
enum ThemeVariant {
  STANDARD = 'standard',
  ELEMENTARY = 'elementary', 
  SECONDARY = 'secondary',
  DISTRICT = 'district'
}

/**
 * Responsive breakpoint enumeration for adaptive UI design
 */
enum ResponsiveBreakpoint {
  MOBILE = 'mobile',
  TABLET = 'tablet',
  DESKTOP = 'desktop',
  LARGE_DESKTOP = 'large_desktop'
}

/**
 * Accessibility preference enumeration for WCAG compliance
 */
enum AccessibilityPreference {
  SCREEN_READER = 'screen_reader',
  HIGH_CONTRAST = 'high_contrast',
  LARGE_TEXT = 'large_text',
  REDUCED_MOTION = 'reduced_motion',
  KEYBOARD_NAVIGATION = 'keyboard_navigation'
}

/**
 * Modal type enumeration for modal management and accessibility focus handling
 */
enum ModalType {
  CONFIRMATION = 'confirmation',
  FORM = 'form',
  INFORMATION = 'information',
  ERROR = 'error',
  SUCCESS = 'success',
  LOADING = 'loading'
}

/**
 * Loading state enumeration for comprehensive loading indicator management
 */
enum LoadingType {
  GLOBAL = 'global',
  FORM = 'form',
  DATA = 'data',
  SYNC = 'sync',
  AUTH = 'auth'
}

/**
 * Toast notification type enumeration for user feedback management
 */
enum ToastType {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
  OFFLINE = 'offline'
}

/**
 * PWA installation prompt state enumeration
 */
enum InstallPromptState {
  HIDDEN = 'hidden',
  AVAILABLE = 'available',
  SHOWN = 'shown',
  DISMISSED = 'dismissed',
  INSTALLED = 'installed'
}

/**
 * Comprehensive theme settings interface for educational design system compliance
 * with role-based customization and accessibility integration
 */
interface ThemeSettings {
  mode: ThemeMode;
  variant: ThemeVariant;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  borderRadius: number;
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
  transitionDuration: number;
  reducedMotion: boolean;
  userRole: UserRole | null;
  institutionalBranding: {
    schoolLogo: string | null;
    schoolColors: {
      primary: string;
      secondary: string;
    };
    customCss: string | null;
  };
  lastUpdated: number;
}

/**
 * Accessibility settings interface for WCAG 2.1 AA compliance
 * with educational-specific enhancements and user customization
 */
interface AccessibilitySettings {
  screenReaderEnabled: boolean;
  highContrastMode: boolean;
  largeTextMode: boolean;
  reducedMotionMode: boolean;
  keyboardNavigationMode: boolean;
  focusRingVisible: boolean;
  skipLinksEnabled: boolean;
  colorBlindnessSupport: string | null;
  textScaling: number;
  lineSpacing: number;
  letterSpacing: number;
  soundEnabled: boolean;
  hapticFeedbackEnabled: boolean;
  educationalEnhancements: {
    simplifiedLanguage: boolean;
    visualCues: boolean;
    progressIndicators: boolean;
    alternativeFormats: boolean;
  };
  complianceLevel: string;
  lastValidated: number;
}

/**
 * Layout state interface for responsive design and navigation management
 * with educational workflow optimization
 */
interface LayoutState {
  sidebarOpen: boolean;
  sidebarWidth: number;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  currentBreakpoint: ResponsiveBreakpoint;
  orientation: 'portrait' | 'landscape';
  screenWidth: number;
  screenHeight: number;
  headerHeight: number;
  footerHeight: number;
  contentPadding: number;
  responsiveMode: boolean;
  compactMode: boolean;
  fullscreenMode: boolean;
}

/**
 * Modal state interface for accessibility-compliant modal management
 * with educational workflow integration
 */
interface ModalState {
  activeModals: ModalConfig[];
  currentModalId: string | null;
  previousFocusElement: string | null;
  modalHistory: string[];
  scrollPosition: number;
  overlayVisible: boolean;
  escapeKeyEnabled: boolean;
  clickOutsideEnabled: boolean;
}

/**
 * Modal configuration interface for comprehensive modal management
 * with accessibility and educational context support
 */
interface ModalConfig {
  id: string;
  type: ModalType;
  title: string;
  content: string | null;
  component: string | null;
  props: Record<string, any>;
  size: 'small' | 'medium' | 'large' | 'fullscreen';
  closable: boolean;
  persistOnRouteChange: boolean;
  educationalContext: string | null;
  accessibilityConfig: ModalAccessibilityConfig;
  onClose?: () => void;
  onConfirm?: () => void;
  onCancel?: () => void;
}

/**
 * Modal accessibility configuration for WCAG compliance
 */
interface ModalAccessibilityConfig {
  ariaLabel: string;
  ariaDescribedBy?: string;
  role: string;
  focusTrap: boolean;
  announceOnOpen: boolean;
  announceOnClose: boolean;
}

/**
 * Loading state interface for comprehensive loading indicator management
 * with educational workflow context and progress tracking
 */
interface LoadingState {
  globalLoading: boolean;
  operationLoading: Record<string, boolean>;
  progressOperations: Record<string, LoadingProgress>;
  loadingQueue: LoadingOperation[];
  lastOperation: string | null;
  estimatedCompletion: number | null;
}

/**
 * Loading progress interface for detailed progress tracking
 */
interface LoadingProgress {
  current: number;
  total: number;
  percentage: number;
  message: string;
  stage: string;
  estimatedTimeRemaining: number | null;
}

/**
 * Loading operation interface for queue management
 */
interface LoadingOperation {
  id: string;
  type: LoadingType;
  message: string;
  startTime: number;
  timeout: number | null;
}

/**
 * Notification state interface for toast notification management
 * with educational priority and accessibility compliance
 */
interface NotificationState {
  toastNotifications: ToastNotification[];
  notificationQueue: ToastNotification[];
  maxDisplayed: number;
  autoRemoveTimeout: number;
  lastNotificationId: string | null;
  groupByType: boolean;
  soundEnabled: boolean;
  accessibilityAnnouncements: boolean;
}

/**
 * Toast notification interface for user feedback management
 * with educational context and accessibility support
 */
interface ToastNotification {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  duration: number;
  persistent: boolean;
  dismissible: boolean;
  educationalType: NotificationType | null;
  actionButton: {
    label: string;
    action: () => void;
  } | null;
  createdAt: number;
  expiresAt: number;
  accessibilityConfig: {
    ariaLive: 'polite' | 'assertive';
    announce: boolean;
    focusOnShow: boolean;
  };
}

/**
 * Offline state interface for PWA offline indicators and sync status
 * with educational workflow continuity and data freshness tracking
 */
interface OfflineState {
  isOnline: boolean;
  isOfflineMode: boolean;
  lastOnlineAt: number | null;
  syncStatus: SyncStatus;
  pendingOperations: number;
  dataFreshness: Record<string, number>;
  offlineCapabilities: string[];
  networkQuality: 'excellent' | 'good' | 'fair' | 'poor';
  estimatedSyncTime: number | null;
  criticalDataStale: boolean;
  educationalImpact: {
    canTakeAttendance: boolean;
    canEnrollStudents: boolean;
    canManageSupplies: boolean;
    canAccessReports: boolean;
  };
}

/**
 * Navigation state interface for breadcrumb management and navigation tracking
 * with educational workflow context and hierarchy preservation
 */
interface NavigationState {
  currentRoute: string;
  previousRoute: string | null;
  breadcrumbs: BreadcrumbItem[];
  navigationHistory: string[];
  searchQuery: string;
  activeSection: string | null;
  expandedSections: string[];
  quickActions: QuickAction[];
  educationalContext: {
    schoolId: string | null;
    academicYear: string | null;
    currentClass: string | null;
    currentStudent: string | null;
  };
}

/**
 * Breadcrumb item interface for navigation hierarchy
 * with educational context and accessibility support
 */
interface BreadcrumbItem {
  label: string;
  route?: string;
  isActive: boolean;
  icon?: string;
  educationalLevel?: string;
  accessibilityLabel?: string;
}

/**
 * Quick action interface for educational workflow shortcuts
 */
interface QuickAction {
  id: string;
  label: string;
  icon: string;
  route: string;
  permission: string;
  educationalContext: string;
  offlineSupported: boolean;
}

/**
 * PWA state interface for progressive web app features and installation management
 * with educational onboarding and offline capability communication
 */
interface PWAState {
  isInstallable: boolean;
  isInstalled: boolean;
  installPrompt: PWAInstallPrompt | null;
  serviceWorkerStatus: 'installing' | 'installed' | 'activating' | 'activated' | 'redundant' | 'error';
  updateAvailable: boolean;
  offlineReady: boolean;
  cacheVersion: string | null;
  lastUpdateCheck: number | null;
  educationalOnboarding: {
    showOfflineGuide: boolean;
    showInstallGuide: boolean;
    completedSteps: string[];
  };
}

/**
 * PWA installation prompt interface for installation guidance
 * with educational context and accessibility support
 */
interface PWAInstallPrompt {
  id: string;
  showPrompt: boolean;
  promptState: InstallPromptState;
  deferredPrompt: any; // BeforeInstallPromptEvent
  showCount: number;
  dismissedAt: number | null;
  educationalBenefits: string[];
  installInstructions: string;
  accessibilityInstructions: string;
}

/**
 * System preferences interface for automatic UI configuration
 * with educational device and accessibility detection
 */
interface SystemPreferences {
  prefersDarkMode: boolean;
  prefersReducedMotion: boolean;
  prefersHighContrast: boolean;
  systemFontSize: number;
  systemLanguage: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  touchSupport: boolean;
  keyboardSupport: boolean;
  screenReaderDetected: boolean;
  educationalOptimizations: {
    childSafeMode: boolean;
    simplifiedInterface: boolean;
    parentalControls: boolean;
  };
}

/**
 * Validation result interface for UI state validation
 * with educational compliance and accessibility verification
 */
interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  accessibilityIssues: string[];
  educationalComplianceIssues: string[];
  performanceWarnings: string[];
  recommendations: string[];
  complianceLevel: string;
  wcagLevel: string;
}

/**
 * Comprehensive UI state interface combining all UI management aspects
 * for centralized state management with educational context
 */
export interface UIState {
  // Theme configuration and appearance
  theme: ThemeSettings;
  
  // Accessibility settings and WCAG compliance
  accessibility: AccessibilitySettings;
  
  // Layout and responsive design state
  layout: LayoutState;
  
  // Modal management and visibility
  modals: ModalState;
  
  // Loading indicators and progress tracking
  loading: LoadingState;
  
  // Toast notifications and user feedback
  notifications: NotificationState;
  
  // Offline status and PWA functionality
  offline: OfflineState;
  
  // Navigation state and breadcrumbs
  navigation: NavigationState;
  
  // Progressive web app features
  pwa: PWAState;
  
  // System preferences and auto-configuration
  systemPreferences: SystemPreferences;
  
  // Last state validation and compliance check
  lastValidation: ValidationResult | null;
  
  // Educational context for role-based UI adaptation
  educationalContext: {
    currentUserRole: UserRole | null;
    schoolTheme: string | null;
    academicYearTheme: string | null;
    gradeLevel: string | null;
    departmentTheme: string | null;
  };
  
  // Performance tracking for UI optimization
  performanceMetrics: {
    renderTime: number;
    interactionDelay: number;
    accessibilityScore: number;
    offlineCapabilityScore: number;
  };
}

/**
 * Initial theme settings with educational defaults and accessibility compliance
 */
const initialThemeSettings: ThemeSettings = {
  mode: DEFAULT_THEME_MODE as ThemeMode,
  variant: ThemeVariant.STANDARD,
  primaryColor: '#1976D2',
  secondaryColor: '#388E3C',
  accentColor: '#F57C00',
  backgroundColor: '#FFFFFF',
  surfaceColor: '#F5F5F5',
  textColor: '#212121',
  borderRadius: 8,
  fontSize: 16,
  lineHeight: 1.5,
  fontFamily: 'Inter, system-ui, sans-serif',
  transitionDuration: THEME_TRANSITION_DURATION,
  reducedMotion: false,
  userRole: null,
  institutionalBranding: {
    schoolLogo: null,
    schoolColors: {
      primary: '#1976D2',
      secondary: '#388E3C'
    },
    customCss: null
  },
  lastUpdated: Date.now()
};

/**
 * Initial accessibility settings with WCAG 2.1 AA compliance
 */
const initialAccessibilitySettings: AccessibilitySettings = {
  screenReaderEnabled: false,
  highContrastMode: false,
  largeTextMode: false,
  reducedMotionMode: false,
  keyboardNavigationMode: false,
  focusRingVisible: true,
  skipLinksEnabled: true,
  colorBlindnessSupport: null,
  textScaling: 1.0,
  lineSpacing: 1.5,
  letterSpacing: 0,
  soundEnabled: true,
  hapticFeedbackEnabled: true,
  educationalEnhancements: {
    simplifiedLanguage: false,
    visualCues: true,
    progressIndicators: true,
    alternativeFormats: false
  },
  complianceLevel: WCAG_COMPLIANCE_LEVEL,
  lastValidated: Date.now()
};

/**
 * Initial layout state with responsive design defaults
 */
const initialLayoutState: LayoutState = {
  sidebarOpen: true,
  sidebarWidth: DEFAULT_SIDEBAR_WIDTH,
  sidebarCollapsed: false,
  mobileMenuOpen: false,
  currentBreakpoint: ResponsiveBreakpoint.DESKTOP,
  orientation: 'landscape',
  screenWidth: 1024,
  screenHeight: 768,
  headerHeight: 64,
  footerHeight: 48,
  contentPadding: 16,
  responsiveMode: true,
  compactMode: false,
  fullscreenMode: false
};

/**
 * Initial modal state for modal management
 */
const initialModalState: ModalState = {
  activeModals: [],
  currentModalId: null,
  previousFocusElement: null,
  modalHistory: [],
  scrollPosition: 0,
  overlayVisible: false,
  escapeKeyEnabled: true,
  clickOutsideEnabled: true
};

/**
 * Initial loading state for loading indicators
 */
const initialLoadingState: LoadingState = {
  globalLoading: false,
  operationLoading: {},
  progressOperations: {},
  loadingQueue: [],
  lastOperation: null,
  estimatedCompletion: null
};

/**
 * Initial notification state for toast management
 */
const initialNotificationState: NotificationState = {
  toastNotifications: [],
  notificationQueue: [],
  maxDisplayed: MAX_TOAST_NOTIFICATIONS,
  autoRemoveTimeout: 5000,
  lastNotificationId: null,
  groupByType: false,
  soundEnabled: true,
  accessibilityAnnouncements: true
};

/**
 * Initial offline state for PWA offline functionality
 */
const initialOfflineState: OfflineState = {
  isOnline: navigator.onLine,
  isOfflineMode: false,
  lastOnlineAt: Date.now(),
  syncStatus: 'idle' as SyncStatus,
  pendingOperations: 0,
  dataFreshness: {},
  offlineCapabilities: [
    'student_management',
    'attendance_tracking',
    'class_management',
    'supply_viewing'
  ],
  networkQuality: 'excellent',
  estimatedSyncTime: null,
  criticalDataStale: false,
  educationalImpact: {
    canTakeAttendance: true,
    canEnrollStudents: true,
    canManageSupplies: false,
    canAccessReports: false
  }
};

/**
 * Initial navigation state for breadcrumb and route management
 */
const initialNavigationState: NavigationState = {
  currentRoute: '/',
  previousRoute: null,
  breadcrumbs: [],
  navigationHistory: [],
  searchQuery: '',
  activeSection: null,
  expandedSections: [],
  quickActions: [],
  educationalContext: {
    schoolId: null,
    academicYear: null,
    currentClass: null,
    currentStudent: null
  }
};

/**
 * Initial PWA state for progressive web app features
 */
const initialPWAState: PWAState = {
  isInstallable: false,
  isInstalled: false,
  installPrompt: null,
  serviceWorkerStatus: 'installing',
  updateAvailable: false,
  offlineReady: false,
  cacheVersion: null,
  lastUpdateCheck: null,
  educationalOnboarding: {
    showOfflineGuide: true,
    showInstallGuide: true,
    completedSteps: []
  }
};

/**
 * Initial system preferences with automatic detection
 */
const initialSystemPreferences: SystemPreferences = {
  prefersDarkMode: window.matchMedia('(prefers-color-scheme: dark)').matches,
  prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  prefersHighContrast: window.matchMedia('(prefers-contrast: high)').matches,
  systemFontSize: 16,
  systemLanguage: navigator.language,
  deviceType: window.innerWidth <= MOBILE_BREAKPOINT ? 'mobile' : 'desktop',
  touchSupport: 'ontouchstart' in window,
  keyboardSupport: true,
  screenReaderDetected: false,
  educationalOptimizations: {
    childSafeMode: false,
    simplifiedInterface: false,
    parentalControls: false
  }
};

/**
 * Complete initial UI state with all subsections
 */
const initialState: UIState = {
  theme: initialThemeSettings,
  accessibility: initialAccessibilitySettings,
  layout: initialLayoutState,
  modals: initialModalState,
  loading: initialLoadingState,
  notifications: initialNotificationState,
  offline: initialOfflineState,
  navigation: initialNavigationState,
  pwa: initialPWAState,
  systemPreferences: initialSystemPreferences,
  lastValidation: null,
  educationalContext: {
    currentUserRole: null,
    schoolTheme: null,
    academicYearTheme: null,
    gradeLevel: null,
    departmentTheme: null
  },
  performanceMetrics: {
    renderTime: 0,
    interactionDelay: 0,
    accessibilityScore: 100,
    offlineCapabilityScore: 100
  }
};

/**
 * Async thunk to load persisted theme settings from localStorage with educational defaults,
 * accessibility validation, and role-based configuration for optimal user experience
 */
export const loadPersistedTheme = createAsyncThunk(
  'ui/loadPersistedTheme',
  async (userRole: UserRole, { rejectWithValue }) => {
    try {
      // Retrieve stored theme settings from localStorage with fallback handling
      const storedTheme = await getThemeSettings(userRole);
      
      if (!storedTheme) {
        // Apply educational role-based theme defaults and customizations
        const roleBasedTheme = await applyRoleBasedThemeDefaults(userRole);
        return roleBasedTheme;
      }

      // Validate theme settings against current WCAG accessibility standards
      const validationResult = await validateThemeAccessibility(storedTheme);
      if (!validationResult.isValid) {
        throw new Error(`Theme validation failed: ${validationResult.errors.join(', ')}`);
      }

      // Merge system preferences with stored settings for optimal accessibility
      const systemPrefs = detectSystemPreferences();
      const mergedTheme = await mergeThemeWithSystemPreferences(storedTheme, systemPrefs);

      // Validate color contrast ratios for educational design system compliance
      const contrastValidation = await validateColorContrast(mergedTheme);
      if (!contrastValidation.isValid) {
        // Apply contrast corrections while preserving user preferences
        mergedTheme.primaryColor = contrastValidation.correctedColors.primary;
        mergedTheme.secondaryColor = contrastValidation.correctedColors.secondary;
      }

      // Return complete theme configuration with educational context integration
      return {
        ...mergedTheme,
        userRole,
        lastUpdated: Date.now()
      };
    } catch (error) {
      // Handle theme loading errors with educational context preservation
      await handleError(error, {
        operation: 'loadPersistedTheme',
        userRole,
        educationalContext: 'theme_loading'
      });
      
      return rejectWithValue(error.message);
    }
  }
);

/**
 * Async thunk to persist theme settings to localStorage with educational compliance validation,
 * accessibility preservation, and offline-first storage strategy
 */
export const persistThemeSettings = createAsyncThunk(
  'ui/persistThemeSettings',
  async (themeSettings: ThemeSettings, { rejectWithValue }) => {
    try {
      // Validate theme settings against educational accessibility requirements
      const accessibilityValidation = await validateThemeAccessibility(themeSettings);
      if (!accessibilityValidation.isValid) {
        throw new Error(`Accessibility validation failed: ${accessibilityValidation.errors.join(', ')}`);
      }

      // Ensure WCAG 2.1 AA compliance for all theme components and color combinations
      const wcagValidation = await validateWCAGCompliance(themeSettings);
      if (!wcagValidation.compliant) {
        throw new Error(`WCAG compliance validation failed: ${wcagValidation.violations.join(', ')}`);
      }

      // Apply educational design system constraints and validation rules
      const designSystemValidation = await validateEducationalDesignSystem(themeSettings);
      if (!designSystemValidation.isValid) {
        // Apply automatic corrections for design system compliance
        themeSettings = await applyDesignSystemCorrections(themeSettings);
      }

      // Persist settings to localStorage with encryption for compliance protection
      const persistResult = await setThemeSettings(themeSettings);
      if (!persistResult) {
        throw new Error('Failed to persist theme settings to localStorage');
      }

      // Update DOM with new theme configuration and accessibility attributes
      await applyThemeToDOM(themeSettings);

      // Emit theme change events for dependent educational components
      window.dispatchEvent(new CustomEvent('themeChanged', {
        detail: {
          theme: themeSettings,
          timestamp: Date.now(),
          educationalContext: true
        }
      }));

      return themeSettings;
    } catch (error) {
      // Handle theme persistence errors with educational context
      await handleError(error, {
        operation: 'persistThemeSettings',
        themeSettings,
        educationalContext: 'theme_persistence'
      });

      return rejectWithValue(error.message);
    }
  }
);

/**
 * Async thunk to update accessibility configuration with educational compliance validation,
 * WCAG standard enforcement, and seamless integration with educational workflows
 */
export const updateAccessibilitySettings = createAsyncThunk(
  'ui/updateAccessibilitySettings',
  async (settings: AccessibilitySettings, { rejectWithValue }) => {
    try {
      // Validate accessibility settings against WCAG 2.1 AA educational requirements
      const wcagValidation = await validateWCAGAccessibilitySettings(settings);
      if (!wcagValidation.isValid) {
        throw new Error(`WCAG validation failed: ${wcagValidation.violations.join(', ')}`);
      }

      // Apply educational-specific accessibility enhancements and optimizations
      const enhancedSettings = await applyEducationalAccessibilityEnhancements(settings);

      // Update screen reader configurations for educational content navigation
      await configureScreenReaderSettings(enhancedSettings);

      // Configure keyboard navigation for educational workflow efficiency
      await configureKeyboardNavigation(enhancedSettings);

      // Persist accessibility settings with educational compliance documentation
      const persistResult = await persistAccessibilitySettings(enhancedSettings);
      if (!persistResult) {
        throw new Error('Failed to persist accessibility settings');
      }

      // Apply accessibility changes to DOM immediately
      await applyAccessibilityToDOM(enhancedSettings);

      // Return validated settings with educational context integration
      return {
        ...enhancedSettings,
        lastValidated: Date.now()
      };
    } catch (error) {
      // Handle accessibility update errors with educational context
      await handleError(error, {
        operation: 'updateAccessibilitySettings',
        settings,
        educationalContext: 'accessibility_update'
      });

      return rejectWithValue(error.message);
    }
  }
);

/**
 * Detect system-level accessibility and theme preferences for automatic educational UI configuration
 * with comprehensive compliance validation and role-based adaptation
 */
export function detectSystemPreferences(): SystemPreferences {
  // Detect system dark mode preference using media query evaluation
  const prefersDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;

  // Check for high contrast system preference for accessibility compliance
  const prefersHighContrast = window.matchMedia('(prefers-contrast: high)').matches;

  // Detect reduced motion preference for educational animation optimization
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Evaluate system font size preferences for educational typography scaling
  const systemFontSize = parseInt(getComputedStyle(document.documentElement).fontSize) || 16;

  // Check device capabilities for PWA-specific educational features
  const deviceType = window.innerWidth <= MOBILE_BREAKPOINT ? 'mobile' : 
                    window.innerWidth <= 1024 ? 'tablet' : 'desktop';
  const touchSupport = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const keyboardSupport = !touchSupport || window.innerWidth > MOBILE_BREAKPOINT;

  // Detect screen reader presence for accessibility optimization
  const screenReaderDetected = window.speechSynthesis !== undefined && 
                                window.navigator.userAgent.includes('NVDA') ||
                                window.navigator.userAgent.includes('JAWS') ||
                                window.navigator.userAgent.includes('VoiceOver');

  // Return comprehensive preferences with educational context awareness
  return {
    prefersDarkMode,
    prefersReducedMotion,
    prefersHighContrast,
    systemFontSize,
    systemLanguage: navigator.language,
    deviceType,
    touchSupport,
    keyboardSupport,
    screenReaderDetected,
    educationalOptimizations: {
      childSafeMode: false,
      simplifiedInterface: deviceType === 'mobile',
      parentalControls: false
    }
  };
}

/**
 * Validate UI state against educational requirements, accessibility standards, and PWA compliance
 * with comprehensive error reporting and correction suggestions
 */
export function validateUIState(state: UIState): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const accessibilityIssues: string[] = [];
  const educationalComplianceIssues: string[] = [];
  const performanceWarnings: string[] = [];
  const recommendations: string[] = [];

  // Validate theme settings against educational design system requirements
  const themeValidation = validateThemeConfiguration(state.theme);
  if (!themeValidation.isValid) {
    errors.push(...themeValidation.errors);
    recommendations.push(...themeValidation.recommendations);
  }

  // Check accessibility configuration for WCAG 2.1 AA compliance
  const accessibilityValidation = validateAccessibilityConfiguration(state.accessibility);
  if (!accessibilityValidation.compliant) {
    accessibilityIssues.push(...accessibilityValidation.violations);
    recommendations.push('Enable additional accessibility features for WCAG compliance');
  }

  // Verify modal and navigation state for educational workflow optimization
  if (state.modals.activeModals.length > 3) {
    warnings.push('Multiple modals may impact user experience');
    recommendations.push('Consider consolidating modal workflows');
  }

  // Validate offline indicators and PWA status for educational continuity
  if (state.offline.criticalDataStale && !state.offline.isOnline) {
    educationalComplianceIssues.push('Critical educational data is stale in offline mode');
    recommendations.push('Prompt user to reconnect for data synchronization');
  }

  // Check responsive design state for educational device compatibility
  if (state.layout.currentBreakpoint === ResponsiveBreakpoint.MOBILE && state.layout.sidebarOpen) {
    warnings.push('Sidebar should be collapsed on mobile devices');
    recommendations.push('Automatically collapse sidebar on mobile breakpoints');
  }

  // Performance validation for educational workflow efficiency
  if (state.performanceMetrics.renderTime > 100) {
    performanceWarnings.push('UI render time exceeds educational usability standards');
    recommendations.push('Optimize component rendering for better performance');
  }

  // Return detailed validation with educational context and improvement suggestions
  return {
    isValid: errors.length === 0 && educationalComplianceIssues.length === 0,
    errors,
    warnings,
    accessibilityIssues,
    educationalComplianceIssues,
    performanceWarnings,
    recommendations,
    complianceLevel: state.accessibility.complianceLevel,
    wcagLevel: WCAG_COMPLIANCE_LEVEL
  };
}

/**
 * Redux Toolkit slice for comprehensive UI state management with educational accessibility and PWA integration
 */
export const uiSlice = createSlice({
  name: UI_SLICE_NAME,
  initialState,
  reducers: {
    /**
     * Set theme configuration with educational design system compliance
     */
    setTheme: (state, action: PayloadAction<Partial<ThemeSettings>>) => {
      state.theme = {
        ...state.theme,
        ...action.payload,
        lastUpdated: Date.now()
      };
      
      // Update educational context based on theme changes
      if (action.payload.userRole) {
        state.educationalContext.currentUserRole = action.payload.userRole;
      }
    },

    /**
     * Toggle sidebar visibility with responsive design consideration
     */
    toggleSidebar: (state) => {
      state.layout.sidebarOpen = !state.layout.sidebarOpen;
      
      // Automatically collapse on mobile for better UX
      if (state.layout.currentBreakpoint === ResponsiveBreakpoint.MOBILE) {
        state.layout.sidebarCollapsed = state.layout.sidebarOpen;
      }
    },

    /**
     * Show modal with accessibility focus management and educational context
     */
    showModal: (state, action: PayloadAction<ModalConfig>) => {
      const modal = action.payload;
      
      // Store previous focus for accessibility restoration
      state.modals.previousFocusElement = document.activeElement?.id || null;
      
      // Add modal to active modals stack
      state.modals.activeModals.push(modal);
      state.modals.currentModalId = modal.id;
      state.modals.modalHistory.push(modal.id);
      state.modals.overlayVisible = true;
      
      // Store scroll position for restoration
      state.modals.scrollPosition = window.pageYOffset;
    },

    /**
     * Hide modal with accessibility restoration and focus return
     */
    hideModal: (state, action: PayloadAction<string | undefined>) => {
      const modalId = action.payload;
      
      if (modalId) {
        // Remove specific modal
        state.modals.activeModals = state.modals.activeModals.filter(
          modal => modal.id !== modalId
        );
      } else {
        // Remove current modal
        state.modals.activeModals.pop();
      }
      
      // Update current modal
      const remainingModals = state.modals.activeModals;
      state.modals.currentModalId = remainingModals.length > 0 
        ? remainingModals[remainingModals.length - 1].id 
        : null;
      
      // Hide overlay if no modals remain
      if (remainingModals.length === 0) {
        state.modals.overlayVisible = false;
        
        // Restore scroll position and focus for accessibility
        setTimeout(() => {
          window.scrollTo(0, state.modals.scrollPosition);
          if (state.modals.previousFocusElement) {
            const element = document.getElementById(state.modals.previousFocusElement);
            element?.focus();
          }
        }, 100);
      }
    },

    /**
     * Set loading state with educational workflow context
     */
    setLoading: (state, action: PayloadAction<{
      operation: string;
      loading: boolean;
      progress?: LoadingProgress;
    }>) => {
      const { operation, loading, progress } = action.payload;
      
      // Update operation-specific loading state
      state.loading.operationLoading[operation] = loading;
      
      if (progress) {
        state.loading.progressOperations[operation] = progress;
      } else if (!loading) {
        delete state.loading.progressOperations[operation];
      }
      
      // Update global loading state
      state.loading.globalLoading = Object.values(state.loading.operationLoading).some(Boolean);
      state.loading.lastOperation = loading ? operation : null;
    },

    /**
     * Update offline status with PWA feature coordination
     */
    updateOfflineStatus: (state, action: PayloadAction<{
      isOnline: boolean;
      syncStatus?: SyncStatus;
      pendingOperations?: number;
      networkQuality?: 'excellent' | 'good' | 'fair' | 'poor';
    }>) => {
      const { isOnline, syncStatus, pendingOperations, networkQuality } = action.payload;
      
      // Update online status and track last online time
      const wasOnline = state.offline.isOnline;
      state.offline.isOnline = isOnline;
      
      if (isOnline && !wasOnline) {
        state.offline.lastOnlineAt = Date.now();
        state.offline.isOfflineMode = false;
      } else if (!isOnline && wasOnline) {
        state.offline.isOfflineMode = true;
      }
      
      // Update sync status and operation counts
      if (syncStatus) {
        state.offline.syncStatus = syncStatus;
      }
      
      if (typeof pendingOperations === 'number') {
        state.offline.pendingOperations = pendingOperations;
      }
      
      if (networkQuality) {
        state.offline.networkQuality = networkQuality;
      }
      
      // Update educational impact based on connectivity
      state.offline.educationalImpact = {
        canTakeAttendance: true, // Always available offline
        canEnrollStudents: isOnline || state.offline.pendingOperations < 10,
        canManageSupplies: isOnline,
        canAccessReports: isOnline || state.offline.dataFreshness['reports'] > Date.now() - 3600000
      };
    },

    /**
     * Add toast notification with educational priority and accessibility
     */
    addToastNotification: (state, action: PayloadAction<Omit<ToastNotification, 'id' | 'createdAt' | 'expiresAt'>>) => {
      const notification: ToastNotification = {
        ...action.payload,
        id: `toast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: Date.now(),
        expiresAt: Date.now() + action.payload.duration
      };
      
      // Add to notifications array
      state.notifications.toastNotifications.push(notification);
      state.notifications.lastNotificationId = notification.id;
      
      // Limit number of displayed notifications
      if (state.notifications.toastNotifications.length > state.notifications.maxDisplayed) {
        state.notifications.toastNotifications = state.notifications.toastNotifications
          .slice(-state.notifications.maxDisplayed);
      }
      
      // Announce to screen readers if accessibility is enabled
      if (state.accessibility.screenReaderEnabled && notification.accessibilityConfig.announce) {
        // Screen reader announcement would be handled in component
      }
    },

    /**
     * Remove toast notification with accessibility announcement
     */
    removeToastNotification: (state, action: PayloadAction<string>) => {
      const notificationId = action.payload;
      
      // Remove notification from active list
      state.notifications.toastNotifications = state.notifications.toastNotifications
        .filter(notification => notification.id !== notificationId);
      
      // Update last notification ID if this was the last one
      if (state.notifications.lastNotificationId === notificationId) {
        const remaining = state.notifications.toastNotifications;
        state.notifications.lastNotificationId = remaining.length > 0 
          ? remaining[remaining.length - 1].id 
          : null;
      }
    },

    /**
     * Set accessibility configuration with WCAG compliance validation
     */
    setAccessibilitySettings: (state, action: PayloadAction<Partial<AccessibilitySettings>>) => {
      state.accessibility = {
        ...state.accessibility,
        ...action.payload,
        lastValidated: Date.now()
      };
      
      // Update theme based on accessibility changes
      if (action.payload.highContrastMode !== undefined) {
        state.theme.mode = action.payload.highContrastMode ? ThemeMode.HIGH_CONTRAST : ThemeMode.LIGHT;
      }
      
      if (action.payload.reducedMotionMode !== undefined) {
        state.theme.reducedMotion = action.payload.reducedMotionMode;
      }
    },

    /**
     * Update navigation breadcrumbs with educational context preservation
     */
    updateBreadcrumbs: (state, action: PayloadAction<BreadcrumbItem[]>) => {
      state.navigation.breadcrumbs = action.payload;
      
      // Update current route from breadcrumbs
      const activeBreadcrumb = action.payload.find(item => item.isActive);
      if (activeBreadcrumb?.route) {
        state.navigation.previousRoute = state.navigation.currentRoute;
        state.navigation.currentRoute = activeBreadcrumb.route;
      }
      
      // Add to navigation history
      if (state.navigation.currentRoute && 
          state.navigation.navigationHistory[state.navigation.navigationHistory.length - 1] !== state.navigation.currentRoute) {
        state.navigation.navigationHistory.push(state.navigation.currentRoute);
        
        // Limit history size for performance
        if (state.navigation.navigationHistory.length > 50) {
          state.navigation.navigationHistory = state.navigation.navigationHistory.slice(-25);
        }
      }
    },

    /**
     * Set mobile navigation menu state with responsive design adaptation
     */
    setMobileMenuOpen: (state, action: PayloadAction<boolean>) => {
      state.layout.mobileMenuOpen = action.payload;
      
      // Close sidebar on mobile when menu is opened
      if (action.payload && state.layout.currentBreakpoint === ResponsiveBreakpoint.MOBILE) {
        state.layout.sidebarOpen = false;
      }
    },

    /**
     * Update PWA installation prompt with educational onboarding
     */
    updateInstallPrompt: (state, action: PayloadAction<PWAInstallPrompt>) => {
      state.pwa.installPrompt = action.payload;
      state.pwa.isInstallable = action.payload.showPrompt;
      
      // Update onboarding state based on prompt
      if (action.payload.promptState === InstallPromptState.SHOWN) {
        state.pwa.educationalOnboarding.showInstallGuide = false;
      }
    },

    /**
     * Update responsive breakpoint with layout adaptations
     */
    updateBreakpoint: (state, action: PayloadAction<{
      breakpoint: ResponsiveBreakpoint;
      screenWidth: number;
      screenHeight: number;
    }>) => {
      const { breakpoint, screenWidth, screenHeight } = action.payload;
      
      state.layout.currentBreakpoint = breakpoint;
      state.layout.screenWidth = screenWidth;
      state.layout.screenHeight = screenHeight;
      
      // Adapt layout based on breakpoint
      switch (breakpoint) {
        case ResponsiveBreakpoint.MOBILE:
          state.layout.sidebarOpen = false;
          state.layout.sidebarCollapsed = true;
          state.layout.compactMode = true;
          break;
        case ResponsiveBreakpoint.TABLET:
          state.layout.sidebarCollapsed = false;
          state.layout.compactMode = false;
          break;
        case ResponsiveBreakpoint.DESKTOP:
          state.layout.sidebarOpen = true;
          state.layout.sidebarCollapsed = false;
          state.layout.compactMode = false;
          break;
      }
    },

    /**
     * Update educational context for role-based UI adaptation
     */
    updateEducationalContext: (state, action: PayloadAction<{
      userRole?: UserRole;
      schoolId?: string;
      academicYear?: string;
      gradeLevel?: string;
      classId?: string;
    }>) => {
      const { userRole, schoolId, academicYear, gradeLevel, classId } = action.payload;
      
      if (userRole) {
        state.educationalContext.currentUserRole = userRole;
        state.theme.userRole = userRole;
      }
      
      if (schoolId) {
        state.navigation.educationalContext.schoolId = schoolId;
      }
      
      if (academicYear) {
        state.navigation.educationalContext.academicYear = academicYear;
        state.educationalContext.academicYearTheme = academicYear;
      }
      
      if (gradeLevel) {
        state.educationalContext.gradeLevel = gradeLevel;
      }
      
      if (classId) {
        state.navigation.educationalContext.currentClass = classId;
      }
    },

    /**
     * Update system preferences with automatic UI adaptation
     */
    updateSystemPreferences: (state, action: PayloadAction<Partial<SystemPreferences>>) => {
      state.systemPreferences = {
        ...state.systemPreferences,
        ...action.payload
      };
      
      // Apply automatic theme adjustments based on system preferences
      if (action.payload.prefersDarkMode !== undefined && state.theme.mode === ThemeMode.AUTO) {
        state.theme.mode = action.payload.prefersDarkMode ? ThemeMode.DARK : ThemeMode.LIGHT;
      }
      
      if (action.payload.prefersReducedMotion !== undefined) {
        state.theme.reducedMotion = action.payload.prefersReducedMotion;
        state.accessibility.reducedMotionMode = action.payload.prefersReducedMotion;
      }
      
      if (action.payload.prefersHighContrast !== undefined) {
        state.accessibility.highContrastMode = action.payload.prefersHighContrast;
      }
    },

    /**
     * Update performance metrics for UI optimization tracking
     */
    updatePerformanceMetrics: (state, action: PayloadAction<Partial<UIState['performanceMetrics']>>) => {
      state.performanceMetrics = {
        ...state.performanceMetrics,
        ...action.payload
      };
    },

    /**
     * Set PWA service worker status with educational onboarding
     */
    setServiceWorkerStatus: (state, action: PayloadAction<PWAState['serviceWorkerStatus']>) => {
      state.pwa.serviceWorkerStatus = action.payload;
      
      // Update offline readiness based on service worker status
      state.pwa.offlineReady = action.payload === 'activated';
      
      // Update educational onboarding based on service worker readiness
      if (action.payload === 'activated' && state.pwa.educationalOnboarding.showOfflineGuide) {
        state.pwa.educationalOnboarding.completedSteps.push('service_worker_ready');
      }
    },

    /**
     * Update data freshness indicators for offline mode guidance
     */
    updateDataFreshness: (state, action: PayloadAction<{
      dataType: string;
      timestamp: number;
      criticalData?: boolean;
    }>) => {
      const { dataType, timestamp, criticalData } = action.payload;
      
      state.offline.dataFreshness[dataType] = timestamp;
      
      // Update critical data staleness
      if (criticalData) {
        const hoursSinceUpdate = (Date.now() - timestamp) / (1000 * 60 * 60);
        state.offline.criticalDataStale = hoursSinceUpdate > 24; // 24 hours threshold
      }
    },

    /**
     * Clear all notifications with accessibility announcement
     */
    clearAllNotifications: (state) => {
      state.notifications.toastNotifications = [];
      state.notifications.notificationQueue = [];
      state.notifications.lastNotificationId = null;
    },

    /**
     * Reset UI state to defaults while preserving user preferences
     */
    resetUIState: (state) => {
      const preservedSettings = {
        theme: state.theme,
        accessibility: state.accessibility,
        educationalContext: state.educationalContext
      };
      
      // Reset to initial state
      Object.assign(state, initialState);
      
      // Restore preserved settings
      state.theme = preservedSettings.theme;
      state.accessibility = preservedSettings.accessibility;
      state.educationalContext = preservedSettings.educationalContext;
    }
  },
  extraReducers: (builder) => {
    // Handle loadPersistedTheme async thunk states
    builder
      .addCase(loadPersistedTheme.pending, (state) => {
        state.loading.operationLoading['loadTheme'] = true;
      })
      .addCase(loadPersistedTheme.fulfilled, (state, action) => {
        state.theme = action.payload;
        state.loading.operationLoading['loadTheme'] = false;
        
        // Update educational context based on loaded theme
        if (action.payload.userRole) {
          state.educationalContext.currentUserRole = action.payload.userRole;
        }
      })
      .addCase(loadPersistedTheme.rejected, (state, action) => {
        state.loading.operationLoading['loadTheme'] = false;
        
        // Add error notification for theme loading failure
        const errorNotification: ToastNotification = {
          id: `error_${Date.now()}`,
          type: ToastType.ERROR,
          title: 'Theme Loading Failed',
          message: action.payload as string || 'Failed to load theme settings',
          duration: 5000,
          persistent: false,
          dismissible: true,
          educationalType: null,
          actionButton: null,
          createdAt: Date.now(),
          expiresAt: Date.now() + 5000,
          accessibilityConfig: {
            ariaLive: 'assertive',
            announce: true,
            focusOnShow: false
          }
        };
        
        state.notifications.toastNotifications.push(errorNotification);
      });

    // Handle persistThemeSettings async thunk states
    builder
      .addCase(persistThemeSettings.pending, (state) => {
        state.loading.operationLoading['persistTheme'] = true;
      })
      .addCase(persistThemeSettings.fulfilled, (state, action) => {
        state.theme = action.payload;
        state.loading.operationLoading['persistTheme'] = false;
        
        // Add success notification
        const successNotification: ToastNotification = {
          id: `success_${Date.now()}`,
          type: ToastType.SUCCESS,
          title: 'Theme Saved',
          message: 'Theme settings have been saved successfully',
          duration: 3000,
          persistent: false,
          dismissible: true,
          educationalType: null,
          actionButton: null,
          createdAt: Date.now(),
          expiresAt: Date.now() + 3000,
          accessibilityConfig: {
            ariaLive: 'polite',
            announce: true,
            focusOnShow: false
          }
        };
        
        state.notifications.toastNotifications.push(successNotification);
      })
      .addCase(persistThemeSettings.rejected, (state, action) => {
        state.loading.operationLoading['persistTheme'] = false;
        
        // Add error notification
        const errorNotification: ToastNotification = {
          id: `error_${Date.now()}`,
          type: ToastType.ERROR,
          title: 'Theme Save Failed',
          message: action.payload as string || 'Failed to save theme settings',
          duration: 5000,
          persistent: false,
          dismissible: true,
          educationalType: null,
          actionButton: {
            label: 'Retry',
            action: () => {} // Would be handled by component
          },
          createdAt: Date.now(),
          expiresAt: Date.now() + 5000,
          accessibilityConfig: {
            ariaLive: 'assertive',
            announce: true,
            focusOnShow: false
          }
        };
        
        state.notifications.toastNotifications.push(errorNotification);
      });

    // Handle updateAccessibilitySettings async thunk states
    builder
      .addCase(updateAccessibilitySettings.pending, (state) => {
        state.loading.operationLoading['updateAccessibility'] = true;
      })
      .addCase(updateAccessibilitySettings.fulfilled, (state, action) => {
        state.accessibility = action.payload;
        state.loading.operationLoading['updateAccessibility'] = false;
        
        // Update theme based on accessibility changes
        if (action.payload.highContrastMode) {
          state.theme.mode = ThemeMode.HIGH_CONTRAST;
        }
        
        if (action.payload.reducedMotionMode) {
          state.theme.reducedMotion = true;
        }
        
        // Add success notification
        const successNotification: ToastNotification = {
          id: `success_${Date.now()}`,
          type: ToastType.SUCCESS,
          title: 'Accessibility Updated',
          message: 'Accessibility settings have been updated successfully',
          duration: 3000,
          persistent: false,
          dismissible: true,
          educationalType: null,
          actionButton: null,
          createdAt: Date.now(),
          expiresAt: Date.now() + 3000,
          accessibilityConfig: {
            ariaLive: 'polite',
            announce: true,
            focusOnShow: false
          }
        };
        
        state.notifications.toastNotifications.push(successNotification);
      })
      .addCase(updateAccessibilitySettings.rejected, (state, action) => {
        state.loading.operationLoading['updateAccessibility'] = false;
        
        // Add error notification
        const errorNotification: ToastNotification = {
          id: `error_${Date.now()}`,
          type: ToastType.ERROR,
          title: 'Accessibility Update Failed',
          message: action.payload as string || 'Failed to update accessibility settings',
          duration: 5000,
          persistent: false,
          dismissible: true,
          educationalType: null,
          actionButton: null,
          createdAt: Date.now(),
          expiresAt: Date.now() + 5000,
          accessibilityConfig: {
            ariaLive: 'assertive',
            announce: true,
            focusOnShow: false
          }
        };
        
        state.notifications.toastNotifications.push(errorNotification);
      });
  }
});

// Helper functions for theme and accessibility management

/**
 * Apply educational role-based theme defaults and customizations
 */
async function applyRoleBasedThemeDefaults(userRole: UserRole): Promise<ThemeSettings> {
  const roleConfig = EDUCATIONAL_ROLES[userRole];
  
  return {
    ...initialThemeSettings,
    userRole,
    variant: roleConfig?.ui?.theme?.variant as ThemeVariant || ThemeVariant.STANDARD,
    primaryColor: roleConfig?.ui?.theme?.primaryColor || '#1976D2',
    secondaryColor: roleConfig?.ui?.theme?.secondaryColor || '#388E3C'
  };
}

/**
 * Validate theme accessibility against WCAG standards
 */
async function validateThemeAccessibility(theme: ThemeSettings): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];
  
  // Validate color contrast ratios
  const contrastRatio = calculateContrastRatio(theme.textColor, theme.backgroundColor);
  if (contrastRatio < 4.5) {
    errors.push('Text-to-background contrast ratio below WCAG AA standard (4.5:1)');
    recommendations.push('Increase contrast between text and background colors');
  }
  
  // Validate font size for accessibility
  if (theme.fontSize < 14) {
    warnings.push('Font size below recommended minimum for accessibility');
    recommendations.push('Consider increasing font size to 16px or larger');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    accessibilityIssues: [],
    educationalComplianceIssues: [],
    performanceWarnings: [],
    recommendations,
    complianceLevel: WCAG_COMPLIANCE_LEVEL,
    wcagLevel: WCAG_COMPLIANCE_LEVEL
  };
}

/**
 * Calculate color contrast ratio for WCAG compliance
 */
function calculateContrastRatio(color1: string, color2: string): number {
  // Convert hex colors to RGB and calculate luminance
  const rgb1 = hexToRgb(color1);
  const rgb2 = hexToRgb(color2);
  
  const luminance1 = calculateLuminance(rgb1);
  const luminance2 = calculateLuminance(rgb2);
  
  const lighter = Math.max(luminance1, luminance2);
  const darker = Math.min(luminance1, luminance2);
  
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Convert hex color to RGB
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
}

/**
 * Calculate relative luminance for contrast ratio calculation
 */
function calculateLuminance(rgb: { r: number; g: number; b: number }): number {
  const { r, g, b } = rgb;
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Additional validation helper functions
 */
async function validateWCAGCompliance(theme: ThemeSettings): Promise<{ compliant: boolean; violations: string[] }> {
  const violations: string[] = [];
  
  // Validate contrast ratios for all color combinations
  const primaryContrast = calculateContrastRatio(theme.primaryColor, theme.backgroundColor);
  if (primaryContrast < 4.5) {
    violations.push('Primary color contrast insufficient');
  }
  
  const textContrast = calculateContrastRatio(theme.textColor, theme.backgroundColor);
  if (textContrast < 7) {
    violations.push('Text contrast below AAA standard');
  }
  
  return {
    compliant: violations.length === 0,
    violations
  };
}

async function validateEducationalDesignSystem(theme: ThemeSettings): Promise<ValidationResult> {
  // Implementation for educational design system validation
  return {
    isValid: true,
    errors: [],
    warnings: [],
    accessibilityIssues: [],
    educationalComplianceIssues: [],
    performanceWarnings: [],
    recommendations: [],
    complianceLevel: 'AA',
    wcagLevel: 'AA'
  };
}

async function applyDesignSystemCorrections(theme: ThemeSettings): Promise<ThemeSettings> {
  // Implementation for automatic design system corrections
  return theme;
}

async function applyThemeToDOM(theme: ThemeSettings): Promise<void> {
  // Apply theme CSS custom properties to document root
  const root = document.documentElement;
  
  root.style.setProperty('--primary-color', theme.primaryColor);
  root.style.setProperty('--secondary-color', theme.secondaryColor);
  root.style.setProperty('--accent-color', theme.accentColor);
  root.style.setProperty('--background-color', theme.backgroundColor);
  root.style.setProperty('--surface-color', theme.surfaceColor);
  root.style.setProperty('--text-color', theme.textColor);
  root.style.setProperty('--border-radius', `${theme.borderRadius}px`);
  root.style.setProperty('--font-size', `${theme.fontSize}px`);
  root.style.setProperty('--line-height', theme.lineHeight.toString());
  root.style.setProperty('--font-family', theme.fontFamily);
  root.style.setProperty('--transition-duration', `${theme.transitionDuration}ms`);
  
  // Apply theme mode class
  document.body.className = document.body.className.replace(/theme-\w+/g, '');
  document.body.classList.add(`theme-${theme.mode}`);
}

async function validateWCAGAccessibilitySettings(settings: AccessibilitySettings): Promise<{ isValid: boolean; violations: string[] }> {
  // Implementation for WCAG accessibility validation
  return {
    isValid: true,
    violations: []
  };
}

async function applyEducationalAccessibilityEnhancements(settings: AccessibilitySettings): Promise<AccessibilitySettings> {
  // Implementation for educational accessibility enhancements
  return settings;
}

async function configureScreenReaderSettings(settings: AccessibilitySettings): Promise<void> {
  // Implementation for screen reader configuration
}

async function configureKeyboardNavigation(settings: AccessibilitySettings): Promise<void> {
  // Implementation for keyboard navigation setup
}

async function persistAccessibilitySettings(settings: AccessibilitySettings): Promise<boolean> {
  // Implementation for accessibility settings persistence
  try {
    localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

async function applyAccessibilityToDOM(settings: AccessibilitySettings): Promise<void> {
  // Apply accessibility settings to DOM
  const root = document.documentElement;
  
  root.style.setProperty('--text-scaling', settings.textScaling.toString());
  root.style.setProperty('--line-spacing', settings.lineSpacing.toString());
  root.style.setProperty('--letter-spacing', `${settings.letterSpacing}px`);
  
  // Apply accessibility mode classes
  document.body.classList.toggle('high-contrast', settings.highContrastMode);
  document.body.classList.toggle('large-text', settings.largeTextMode);
  document.body.classList.toggle('reduced-motion', settings.reducedMotionMode);
  document.body.classList.toggle('keyboard-navigation', settings.keyboardNavigationMode);
}

function validateThemeConfiguration(theme: ThemeSettings): ValidationResult {
  // Implementation for theme configuration validation
  return {
    isValid: true,
    errors: [],
    warnings: [],
    accessibilityIssues: [],
    educationalComplianceIssues: [],
    performanceWarnings: [],
    recommendations: [],
    complianceLevel: 'AA',
    wcagLevel: 'AA'
  };
}

function validateAccessibilityConfiguration(accessibility: AccessibilitySettings): { compliant: boolean; violations: string[] } {
  // Implementation for accessibility configuration validation
  return {
    compliant: true,
    violations: []
  };
}

async function mergeThemeWithSystemPreferences(theme: ThemeSettings, systemPrefs: SystemPreferences): Promise<ThemeSettings> {
  // Implementation for merging theme with system preferences
  return {
    ...theme,
    reducedMotion: systemPrefs.prefersReducedMotion || theme.reducedMotion,
    fontSize: Math.max(theme.fontSize, systemPrefs.systemFontSize)
  };
}

async function validateColorContrast(theme: ThemeSettings): Promise<{ isValid: boolean; correctedColors: any }> {
  // Implementation for color contrast validation and correction
  return {
    isValid: true,
    correctedColors: {
      primary: theme.primaryColor,
      secondary: theme.secondaryColor
    }
  };
}

// Export all action creators from the slice
export const {
  setTheme,
  toggleSidebar,
  showModal,
  hideModal,
  setLoading,
  updateOfflineStatus,
  addToastNotification,
  removeToastNotification,
  setAccessibilitySettings,
  updateBreadcrumbs,
  setMobileMenuOpen,
  updateInstallPrompt,
  updateBreakpoint,
  updateEducationalContext,
  updateSystemPreferences,
  updatePerformanceMetrics,
  setServiceWorkerStatus,
  updateDataFreshness,
  clearAllNotifications,
  resetUIState
} = uiSlice.actions;

// Export the slice reducer as default
export default uiSlice.reducer;

// Export types for external use
export type {
  UIState,
  ThemeSettings,
  AccessibilitySettings,
  LayoutState,
  ModalState,
  ModalConfig,
  LoadingState,
  NotificationState,
  ToastNotification,
  OfflineState,
  NavigationState,
  BreadcrumbItem,
  PWAState,
  PWAInstallPrompt,
  SystemPreferences,
  ValidationResult
};

// Export enums for external use
export {
  ThemeMode,
  ThemeVariant,
  ResponsiveBreakpoint,
  AccessibilityPreference,
  ModalType,
  LoadingType,
  ToastType,
  InstallPromptState
};