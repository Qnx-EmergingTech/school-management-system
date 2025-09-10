/**
 * Barrel Export Module for School Management System PWA Onboarding Components
 * 
 * Provides centralized access to the complete 4-step educational onboarding experience
 * including Welcome Screen, Role Setup, Offline Tutorial, and Installation Prompt components.
 * Facilitates clean imports, type safety, and educational context consistency across the
 * application while supporting offline-first architecture and WCAG 2.1 AA accessibility compliance.
 * 
 * Features:
 * - Complete PWA onboarding component suite with educational context integration
 * - Type-safe exports for enhanced developer experience and compile-time validation
 * - Clean architecture support with centralized component access patterns
 * - Educational stakeholder customization for Principals, Teachers, Supply Officers, and District Administrators
 * - Offline-first PWA capabilities with comprehensive state management
 * - WCAG 2.1 AA accessibility compliance throughout all components
 * - FERPA and COPPA compliant educational data handling
 * - Comprehensive TypeScript interface consolidation for consistency
 * 
 * @fileoverview Centralized export hub for PWA onboarding components
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @architecture Offline-first PWA with educational context
 */

// =============================================================================
// GLOBAL CONSTANTS FOR ONBOARDING SYSTEM
// =============================================================================

/** Total number of onboarding components exported from this module */
export const ONBOARDING_COMPONENTS_COUNT = 5;

/** Number of steps in the complete onboarding flow */
export const ONBOARDING_STEP_COUNT = 4;

/** Version identifier for educational onboarding component compatibility */
export const EDUCATIONAL_ONBOARDING_VERSION = '1.0.0';

// =============================================================================
// STEP 1: WELCOME SCREEN COMPONENT AND TYPES
// =============================================================================

// Welcome Screen component - Step 1 of onboarding introducing PWA features and educational benefits
export {
  WelcomeScreen,
  default as WelcomeScreenDefault
} from './WelcomeScreen';

// Welcome Screen TypeScript interfaces for educational context and accessibility
export type {
  WelcomeScreenProps,
  WelcomeScreenPreferences,
  EducationalContext,
  AccessibilityPreferences,
  InstitutionalBranding,
  ComplianceRequirements,
  AccessibilitySettings
} from './WelcomeScreen';

// =============================================================================
// STEP 2: ROLE SETUP COMPONENT AND TYPES
// =============================================================================

// Role Setup component - Step 2 of onboarding providing educational role selection with RBAC integration
export {
  RoleSetup,
  default as RoleSetupDefault,
  ComplianceLevel
} from './RoleSetup';

// Role Setup TypeScript interfaces for educational context and permission preview
export type {
  RoleSetupProps,
  RolePreviewContent,
  StepProgress,
  DataAccessSummary
} from './RoleSetup';

// Enhanced educational context interface from RoleSetup (aliased to avoid conflicts)
export type {
  EducationalContext as RoleSetupEducationalContext
} from './RoleSetup';

// =============================================================================
// STEP 3: OFFLINE TUTORIAL COMPONENT AND TYPES
// =============================================================================

// Offline Tutorial component - Step 3 of onboarding providing interactive offline capability demonstration
export {
  OfflineTutorial,
  default as OfflineTutorialDefault
} from './OfflineTutorial';

// Offline Tutorial TypeScript interfaces for role-specific scenarios and interactive learning
export type {
  OfflineTutorialProps,
  TutorialStep,
  OfflineScenario,
  TutorialCompletionResult,
  InteractiveElement,
  TutorialProgressData
} from './OfflineTutorial';

// =============================================================================
// STEP 4: INSTALLATION PROMPT COMPONENT AND TYPES
// =============================================================================

// Installation Prompt component - Step 4 of onboarding providing PWA installation guidance
export {
  InstallationPrompt,
  default as InstallationPromptDefault,
  InstallationState
} from './InstallationPrompt';

// Installation Prompt TypeScript interfaces for platform-specific guidance and results
export type {
  InstallationPromptProps,
  InstallationResult,
  PlatformInfo
} from './InstallationPrompt';

// =============================================================================
// MAIN ORCHESTRATION: ONBOARDING FLOW COMPONENT AND TYPES
// =============================================================================

// OnboardingFlow component - Main orchestration component managing complete 4-step educational experience
export {
  OnboardingFlow,
  default as OnboardingFlowDefault
} from './OnboardingFlow';

// OnboardingFlow TypeScript interfaces for comprehensive state management and flow configuration
export type {
  OnboardingFlowProps,
  OnboardingState,
  OnboardingResult,
  StepConfiguration,
  OnboardingStepData,
  ValidationResult
} from './OnboardingFlow';

// Enhanced educational context interface from OnboardingFlow (aliased to avoid conflicts)
export type {
  EducationalContext as OnboardingEducationalContext,
  AccessibilityPreferences as OnboardingAccessibilityPreferences
} from './OnboardingFlow';

// =============================================================================
// CONSOLIDATED TYPE EXPORTS FOR SHARED INTERFACES
// =============================================================================

/**
 * Unified Educational Context interface consolidating all onboarding educational requirements
 * Provides consistent school-specific context across all onboarding components
 */
export interface UnifiedEducationalContext {
  /** Unique identifier for the educational institution */
  schoolId: string;
  /** Display name of the educational institution */
  schoolName: string;
  /** District identifier for multi-school systems (null for independent schools) */
  districtId?: string | null;
  /** Current academic year in YYYY-YYYY format */
  academicYear: string;
  /** Educational institution level classification */
  schoolLevel: 'elementary' | 'middle' | 'high' | 'district';
  /** Type of educational institution for specialized workflows */
  institutionType?: 'elementary' | 'middle' | 'high' | 'combined';
  /** Current user role within the educational context */
  userRole: import('../../types/auth').UserRole | null;
  /** Institutional branding configuration for personalized experience */
  institutionalBranding: InstitutionalBranding;
  /** Compliance requirements applicable to the educational institution */
  complianceRequirements: ComplianceRequirements;
  /** Timezone for the educational institution */
  timezone?: string;
}

/**
 * Unified Accessibility Preferences interface for consistent accessibility support
 * Ensures WCAG 2.1 AA compliance across all onboarding components
 */
export interface UnifiedAccessibilityPreferences {
  /** High contrast mode for visual accessibility */
  highContrast: boolean;
  /** Large text mode for vision accessibility */
  largeText: boolean;
  /** Reduced motion preference for vestibular accessibility */
  reducedMotion: boolean;
  /** Screen reader optimization mode */
  screenReaderOptimized: boolean;
  /** Keyboard navigation preference for motor accessibility */
  keyboardNavigationPreferred: boolean;
  /** Font size preference for visual accessibility */
  fontSize?: 'small' | 'medium' | 'large' | 'extra-large';
  /** Voice control support for hands-free accessibility */
  voiceControlEnabled?: boolean;
}

/**
 * Complete Onboarding Configuration interface for comprehensive system setup
 * Defines the complete configuration for educational onboarding experience
 */
export interface OnboardingConfiguration {
  /** Educational context for institutional customization */
  educationalContext: UnifiedEducationalContext;
  /** Accessibility preferences for inclusive design */
  accessibilityPreferences: UnifiedAccessibilityPreferences;
  /** Whether to enable analytics tracking throughout onboarding */
  enableAnalytics: boolean;
  /** Whether to allow skipping non-required onboarding steps */
  allowSkipSteps: boolean;
  /** Custom step configurations for institutional requirements */
  customStepConfiguration?: Partial<StepConfiguration>[];
  /** Initial step to begin onboarding experience */
  initialStep?: number;
  /** Auto-trigger installation prompt configuration */
  autoTriggerInstallation?: boolean;
}

/**
 * Comprehensive User Preferences interface collected during onboarding
 * Aggregates all user preferences from the complete onboarding flow
 */
export interface UserPreferences {
  /** Selected theme preference */
  theme: 'light' | 'dark' | 'auto';
  /** Notification preferences for educational communications */
  notifications: boolean;
  /** Offline mode enablement for PWA functionality */
  offlineModeEnabled: boolean;
  /** Analytics participation consent */
  analyticsEnabled: boolean;
  /** Language preference for multilingual support */
  language?: string;
  /** Welcome screen completion preferences */
  welcomePreferences?: WelcomeScreenPreferences;
  /** Accessibility configuration from onboarding */
  accessibilitySettings?: UnifiedAccessibilityPreferences;
}

/**
 * Interaction Metrics interface for comprehensive onboarding analytics
 * Tracks user engagement and educational effectiveness throughout onboarding
 */
export interface InteractionMetrics {
  /** Total number of user interactions during onboarding */
  totalInteractions: number;
  /** Number of network simulation toggles in offline tutorial */
  networkToggles: number;
  /** Number of capability demonstrations completed */
  demonstrationsCompleted: number;
  /** Number of help requests or support interactions */
  helpRequests: number;
  /** Time spent on each onboarding step */
  timePerStep: Record<number, number>;
  /** Accessibility feature usage tracking */
  accessibilityUsage: {
    screenReader: boolean;
    keyboardNavigation: boolean;
    highContrast: boolean;
    voiceControl: boolean;
  };
}

/**
 * Confidence Level enumeration for educational assessment and learning validation
 * Used throughout onboarding to assess user understanding and capability mastery
 */
export enum ConfidenceLevel {
  LOW = 'low',
  MEDIUM = 'medium', 
  HIGH = 'high',
  EXPERT = 'expert'
}

// =============================================================================
// UTILITY TYPE DEFINITIONS FOR COMPONENT INTEGRATION
// =============================================================================

/**
 * Component Reference type for dynamic component loading and integration
 * Enables flexible component composition and testing scenarios
 */
export type OnboardingComponentReference = 
  | typeof WelcomeScreen
  | typeof RoleSetup
  | typeof OfflineTutorial
  | typeof InstallationPrompt
  | typeof OnboardingFlow;

/**
 * Step Identifier type for type-safe step navigation and validation
 * Ensures compile-time validation of onboarding step references
 */
export type OnboardingStepId = 1 | 2 | 3 | 4;

/**
 * Educational Role Union type for comprehensive role-based customization
 * Centralizes all educational roles supported by the onboarding system
 */
export type SupportedEducationalRole = 
  | import('../../types/auth').UserRole.PRINCIPAL
  | import('../../types/auth').UserRole.TEACHER
  | import('../../types/auth').UserRole.SUPPLY_OFFICER
  | import('../../types/auth').UserRole.DISTRICT_ADMIN;

/**
 * Onboarding Event type for comprehensive event tracking and analytics
 * Defines all trackable events throughout the onboarding experience
 */
export type OnboardingEvent =
  | 'onboarding_started'
  | 'welcome_completed'
  | 'role_selected'
  | 'tutorial_completed'
  | 'installation_completed'
  | 'onboarding_completed'
  | 'onboarding_abandoned'
  | 'step_skipped'
  | 'validation_error'
  | 'accessibility_feature_used';

// =============================================================================
// ADVANCED UTILITY INTERFACES FOR ENTERPRISE INTEGRATION
// =============================================================================

/**
 * Educational Institution Profile interface for advanced institutional customization
 * Supports complex educational organization structures and requirements
 */
export interface EducationalInstitutionProfile {
  /** Institution unique identifier */
  institutionId: string;
  /** Official institution name */
  officialName: string;
  /** Institution display name for user interfaces */
  displayName: string;
  /** Institution type classification */
  type: 'elementary' | 'middle' | 'high' | 'k12' | 'district' | 'charter';
  /** Geographic location information */
  location: {
    address: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    timezone: string;
  };
  /** Academic calendar configuration */
  academicCalendar: {
    currentYear: string;
    startDate: string;
    endDate: string;
    terms: Array<{
      name: string;
      startDate: string;
      endDate: string;
    }>;
  };
  /** Institutional branding and customization */
  branding: InstitutionalBranding;
  /** Compliance and regulatory requirements */
  compliance: {
    ferpaRequired: boolean;
    coppaApplicable: boolean;
    stateRegulations: string[];
    localPolicies: string[];
  };
}

/**
 * Onboarding Completion Certificate interface for comprehensive completion tracking
 * Provides detailed completion verification and audit trail capabilities
 */
export interface OnboardingCompletionCertificate {
  /** Unique certificate identifier */
  certificateId: string;
  /** User identifier who completed onboarding */
  userId: string;
  /** Educational context at time of completion */
  educationalContext: UnifiedEducationalContext;
  /** Timestamp of onboarding completion */
  completedAt: number;
  /** Total time spent in onboarding process */
  totalTimeSpent: number;
  /** List of completed steps with timestamps */
  stepsCompleted: Array<{
    stepId: number;
    stepName: string;
    completedAt: number;
    timeSpent: number;
  }>;
  /** User preferences selected during onboarding */
  userPreferences: UserPreferences;
  /** Interaction metrics and engagement data */
  interactionMetrics: InteractionMetrics;
  /** PWA installation status */
  pwaInstalled: boolean;
  /** Selected educational role */
  selectedRole: SupportedEducationalRole;
  /** Confidence assessment results */
  confidenceAssessment: Record<string, ConfidenceLevel>;
  /** Digital signature for verification */
  digitalSignature: string;
  /** Version of onboarding system used */
  onboardingVersion: string;
}

// =============================================================================
// BARREL EXPORT SUMMARY AND METADATA
// =============================================================================

/**
 * Onboarding Module Metadata for system integration and version management
 * Provides comprehensive metadata about the onboarding system capabilities
 */
export const OnboardingModuleMetadata = {
  version: EDUCATIONAL_ONBOARDING_VERSION,
  componentCount: ONBOARDING_COMPONENTS_COUNT,
  stepCount: ONBOARDING_STEP_COUNT,
  supportedRoles: [
    'PRINCIPAL',
    'TEACHER', 
    'SUPPLY_OFFICER',
    'DISTRICT_ADMIN'
  ] as const,
  features: [
    'offline_first_architecture',
    'wcag_2_1_aa_compliance',
    'educational_context_integration',
    'role_based_customization',
    'ferpa_coppa_compliance',
    'pwa_installation_guidance',
    'interactive_tutorials',
    'comprehensive_analytics'
  ] as const,
  accessibility: {
    wcagLevel: '2.1 AA',
    screenReaderSupport: true,
    keyboardNavigation: true,
    highContrastMode: true,
    reducedMotion: true,
    voiceControl: true
  },
  compliance: {
    ferpa: true,
    coppa: true,
    gdpr: false,
    ccpa: false
  },
  browsers: {
    chrome: '>=88',
    firefox: '>=85',
    safari: '>=14',
    edge: '>=88'
  },
  devices: {
    mobile: true,
    tablet: true,
    desktop: true
  }
} as const;

/**
 * Export summary for comprehensive module documentation
 * Provides complete overview of all exported components and types
 */
export const ExportSummary = {
  components: {
    total: ONBOARDING_COMPONENTS_COUNT,
    list: [
      'WelcomeScreen',
      'RoleSetup',
      'OfflineTutorial', 
      'InstallationPrompt',
      'OnboardingFlow'
    ]
  },
  types: {
    componentProps: [
      'WelcomeScreenProps',
      'RoleSetupProps',
      'OfflineTutorialProps',
      'InstallationPromptProps',
      'OnboardingFlowProps'
    ],
    dataStructures: [
      'OnboardingState',
      'OnboardingResult',
      'EducationalContext',
      'AccessibilityPreferences',
      'UserPreferences',
      'InteractionMetrics'
    ],
    enumerations: [
      'InstallationState',
      'ComplianceLevel',
      'ConfidenceLevel'
    ]
  },
  constants: {
    ONBOARDING_COMPONENTS_COUNT,
    ONBOARDING_STEP_COUNT,
    EDUCATIONAL_ONBOARDING_VERSION
  }
} as const;

// =============================================================================
// DEFAULT EXPORT FOR CONVENIENCE
// =============================================================================

/**
 * Default export providing the main onboarding orchestration component
 * Enables clean import syntax: import OnboardingFlow from './components/onboarding'
 */
export { OnboardingFlow as default };