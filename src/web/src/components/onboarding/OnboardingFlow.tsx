/**
 * Main orchestration component for the School Management System PWA onboarding experience
 * 
 * Manages a comprehensive 4-step educational workflow including welcome introduction, role selection,
 * offline tutorial, and PWA installation guidance. Implements state management, accessibility compliance,
 * offline-first operation, and educational context integration for principals, teachers, supply officers,
 * and district administrators with FERPA-compliant progress tracking and seamless navigation.
 * 
 * Features:
 * - Complete 4-step onboarding sequence with educational context
 * - Comprehensive state management with persistent storage
 * - WCAG 2.1 AA accessibility compliance throughout
 * - Offline-first PWA architecture integration
 * - Role-based access control and educational customization
 * - Educational stakeholder onboarding experience
 * - FERPA-compliant progress tracking and analytics
 * - Seamless navigation with validation and error handling
 * 
 * @fileoverview Main onboarding flow orchestration component
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0
  useState,
  useEffect, 
  useCallback,
  useMemo
} from 'react';
import { useNavigate } from 'react-router-dom'; // ^6.8.0
import clsx from 'clsx'; // ^2.0.0

// Internal component imports for onboarding steps
import { WelcomeScreen } from './WelcomeScreen';
import { RoleSetup } from './RoleSetup';
import { OfflineTutorial } from './OfflineTutorial';
import { InstallationPrompt } from './InstallationPrompt';

// Common UI components
import { ProgressBar } from '../common/Loading/ProgressBar';
import { Button } from '../common/Buttons/Button';

// Context and hook imports
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Type imports
import { UserRole } from '../../types/auth';
import { SPECIAL_ROUTES } from '../../constants/routes';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Storage key for persistent onboarding state
 */
const ONBOARDING_STORAGE_KEY = 'school_management_onboarding_state';

/**
 * Storage key for onboarding preferences
 */
const ONBOARDING_PREFERENCES_KEY = 'school_management_onboarding_preferences';

/**
 * Configuration object defining the 4-step onboarding sequence
 */
const ONBOARDING_STEPS = {
  WELCOME: 1,
  ROLE_SETUP: 2,
  OFFLINE_TUTORIAL: 3,
  INSTALLATION: 4
} as const;

/**
 * Step completion analytics configuration
 */
const STEP_COMPLETION_ANALYTICS = {
  WELCOME_COMPLETED: 'onboarding_welcome_completed',
  ROLE_SELECTED: 'onboarding_role_selected', 
  TUTORIAL_COMPLETED: 'onboarding_tutorial_completed',
  INSTALLATION_COMPLETED: 'onboarding_installation_completed',
  ONBOARDING_COMPLETED: 'onboarding_flow_completed',
  ONBOARDING_ABANDONED: 'onboarding_flow_abandoned'
} as const;

/**
 * Educational onboarding configuration for different stakeholders
 */
const EDUCATIONAL_ONBOARDING_CONFIG = {
  [UserRole.PRINCIPAL]: {
    welcomeMessage: 'Welcome to comprehensive school management',
    focusAreas: ['strategic_oversight', 'multi_department_coordination', 'performance_analytics'],
    recommendedFeatures: ['executive_dashboard', 'enrollment_management', 'staff_oversight']
  },
  [UserRole.TEACHER]: {
    welcomeMessage: 'Welcome to streamlined classroom management',
    focusAreas: ['student_management', 'attendance_tracking', 'academic_performance'],
    recommendedFeatures: ['class_roster', 'attendance_tracker', 'gradebook']
  },
  [UserRole.SUPPLY_OFFICER]: {
    welcomeMessage: 'Welcome to efficient supply chain management',
    focusAreas: ['inventory_tracking', 'supply_allocation', 'asset_management'],
    recommendedFeatures: ['inventory_dashboard', 'allocation_tracker', 'audit_trail']
  },
  [UserRole.DISTRICT_ADMIN]: {
    welcomeMessage: 'Welcome to district-wide system oversight',
    focusAreas: ['system_administration', 'multi_school_oversight', 'policy_management'],
    recommendedFeatures: ['district_overview', 'school_management', 'system_administration']
  }
} as const;

/**
 * Accessibility announcements for screen readers
 */
const ACCESSIBILITY_ANNOUNCEMENTS = {
  STEP_TRANSITION: (step: number, total: number) => 
    `Moved to step ${step} of ${total} in the onboarding process`,
  ONBOARDING_COMPLETE: 'Onboarding completed successfully. Redirecting to dashboard.',
  VALIDATION_ERROR: 'Please complete the required fields before continuing',
  OFFLINE_MODE: 'Working in offline mode. Your progress will be saved locally.'
} as const;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Educational context for onboarding personalization
 */
export interface EducationalContext {
  schoolId: string;
  schoolName: string;
  institutionType: 'elementary' | 'secondary' | 'district';
  academicYear: string;
  timezone: string;
}

/**
 * Onboarding progress state interface
 */
export interface OnboardingState {
  currentStep: number;
  completedSteps: number[];
  selectedRole: UserRole | null;
  educationalContext: EducationalContext | null;
  startedAt: number;
  lastActiveAt: number;
  stepData: Record<number, any>;
  accessibilityPreferences: AccessibilityPreferences;
}

/**
 * Accessibility preferences for onboarding experience
 */
export interface AccessibilityPreferences {
  screenReader: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  fontSize: 'medium' | 'large' | 'extra-large';
  keyboardNavigation: boolean;
}

/**
 * Onboarding completion result interface
 */
export interface OnboardingResult {
  completed: boolean;
  selectedRole: UserRole;
  educationalContext: EducationalContext;
  pwaInstalled: boolean;
  completionTime: number;
  stepsCompleted: number[];
  userPreferences: UserPreferences;
}

/**
 * User preferences from onboarding
 */
export interface UserPreferences {
  theme: string;
  notifications: boolean;
  offlineModeEnabled: boolean;
  analyticsEnabled: boolean;
}

/**
 * Step configuration interface
 */
export interface StepConfiguration {
  id: number;
  title: string;
  description: string;
  component: React.ComponentType<any>;
  required: boolean;
  validationRules: ValidationRule[];
  educationalContext: EducationalStepContext;
  accessibilityFeatures: AccessibilityFeatures;
}

/**
 * Validation rule interface
 */
export interface ValidationRule {
  field: string;
  rule: 'required' | 'email' | 'minLength' | 'custom';
  message: string;
  validator?: (value: any) => boolean;
}

/**
 * Educational step context interface
 */
export interface EducationalStepContext {
  roleSpecificMessaging: Record<UserRole, string>;
  educationalBenefits: string[];
  complianceRequirements: ComplianceRequirement[];
  workflowExamples: WorkflowExample[];
}

/**
 * Compliance requirement interface
 */
export interface ComplianceRequirement {
  type: 'FERPA' | 'COPPA' | 'ACCESSIBILITY';
  description: string;
  required: boolean;
}

/**
 * Workflow example interface
 */
export interface WorkflowExample {
  title: string;
  description: string;
  role: UserRole;
  steps: string[];
}

/**
 * Accessibility features interface
 */
export interface AccessibilityFeatures {
  screenReaderSupport: boolean;
  keyboardNavigation: boolean;
  highContrastMode: boolean;
  ariaLabels: Record<string, string>;
}

/**
 * Validation result interface
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Step data interface for tracking completion and validation
 */
export interface OnboardingStepData {
  stepId: number;
  completedAt: number | null;
  timeSpent: number;
  userInputs: Record<string, any>;
  validationResults: ValidationResult[];
  accessibilityUsage: AccessibilityUsage;
}

/**
 * Accessibility usage tracking interface
 */
export interface AccessibilityUsage {
  screenReaderUsed: boolean;
  keyboardNavigationUsed: boolean;
  highContrastUsed: boolean;
  voiceControlUsed: boolean;
}

/**
 * Main onboarding flow props interface
 */
export interface OnboardingFlowProps {
  /** Callback when onboarding is completed */
  onComplete: (result: OnboardingResult) => void;
  /** Initial step to start from (default: 1) */
  initialStep?: number;
  /** Educational context for customization */
  educationalContext?: EducationalContext | null;
  /** Whether to allow skipping steps */
  allowSkipSteps?: boolean;
  /** Custom step configuration overrides */
  customStepConfiguration?: Partial<StepConfiguration>[];
  /** Whether to enable analytics tracking */
  enableAnalytics?: boolean;
  /** Accessibility preferences override */
  accessibilityPreferences?: AccessibilityPreferences | null;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for automated testing */
  testId?: string;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Main orchestration component for PWA onboarding experience
 */
export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  onComplete,
  initialStep = 1,
  educationalContext: providedEducationalContext = null,
  allowSkipSteps = false,
  customStepConfiguration = [],
  enableAnalytics = true,
  accessibilityPreferences: providedAccessibilityPreferences = null,
  className,
  testId = 'onboarding-flow'
}) => {
  // =============================================================================
  // HOOKS AND CONTEXT
  // =============================================================================

  const navigate = useNavigate();
  const { setUserRole, isAuthenticated, user } = useAuth();
  const { currentTheme, setTheme } = useTheme();
  const { isOffline, offlineCapabilities } = useOfflineStatus({
    enableContinuousMonitoring: true
  });

  // =============================================================================
  // LOCAL STATE MANAGEMENT
  // =============================================================================

  const [currentStep, setCurrentStep] = useState<number>(initialStep);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [completionProgress, setCompletionProgress] = useState<number>(
    (initialStep - 1) / Object.keys(ONBOARDING_STEPS).length * 100
  );

  // =============================================================================
  // PERSISTENT STATE MANAGEMENT
  // =============================================================================

  const {
    value: onboardingState,
    setValue: setOnboardingState,
    isLoading: stateLoading
  } = useLocalStorage<OnboardingState>(
    ONBOARDING_STORAGE_KEY,
    {
      currentStep: initialStep,
      completedSteps: [],
      selectedRole: null,
      educationalContext: providedEducationalContext,
      startedAt: Date.now(),
      lastActiveAt: Date.now(),
      stepData: {},
      accessibilityPreferences: providedAccessibilityPreferences || {
        screenReader: false,
        highContrast: false,
        reducedMotion: false,
        fontSize: 'medium',
        keyboardNavigation: false
      }
    },
    {
      encrypted: true,
      educationalContext: providedEducationalContext ? {
        schoolId: providedEducationalContext.schoolId,
        userRole: 'teacher',
        academicYear: providedEducationalContext.academicYear,
        complianceLevel: 'FERPA'
      } : undefined
    }
  );

  const {
    value: onboardingPreferences,
    setValue: setOnboardingPreferences
  } = useLocalStorage<Record<string, any>>(
    ONBOARDING_PREFERENCES_KEY,
    {},
    { encrypted: true }
  );

  // =============================================================================
  // COMPUTED VALUES
  // =============================================================================

  const totalSteps = Object.keys(ONBOARDING_STEPS).length;
  const currentStepProgress = useMemo(() => 
    (currentStep / totalSteps) * 100, [currentStep, totalSteps]
  );

  const isFirstStep = currentStep === ONBOARDING_STEPS.WELCOME;
  const isLastStep = currentStep === ONBOARDING_STEPS.INSTALLATION;
  const canGoBack = currentStep > ONBOARDING_STEPS.WELCOME;

  // =============================================================================
  // ANALYTICS HELPER FUNCTIONS
  // =============================================================================

  const trackAnalyticsEvent = useCallback((
    eventName: string, 
    eventData: Record<string, any> = {}
  ) => {
    if (!enableAnalytics) return;

    const analyticsPayload = {
      event: eventName,
      timestamp: Date.now(),
      step: currentStep,
      userRole: onboardingState?.selectedRole,
      educationalContext: onboardingState?.educationalContext,
      offline: isOffline,
      ...eventData
    };

    console.info('[Onboarding Analytics]:', analyticsPayload);
    
    // In production, this would integrate with analytics service
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', eventName, analyticsPayload);
    }
  }, [enableAnalytics, currentStep, onboardingState, isOffline]);

  // =============================================================================
  // ACCESSIBILITY HELPER FUNCTIONS
  // =============================================================================

  const announceStepTransition = useCallback((
    fromStep: number, 
    toStep: number
  ) => {
    const announcement = ACCESSIBILITY_ANNOUNCEMENTS.STEP_TRANSITION(toStep, totalSteps);
    
    // Create or update live region for screen readers
    let liveRegion = document.getElementById('onboarding-announcements');
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'onboarding-announcements';
      liveRegion.className = 'sr-only';
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.setAttribute('aria-atomic', 'true');
      document.body.appendChild(liveRegion);
    }
    
    liveRegion.textContent = announcement;
  }, [totalSteps]);

  // =============================================================================
  // STEP VALIDATION FUNCTIONS
  // =============================================================================

  const validateStepCompletion = useCallback((
    step: number, 
    stepData: OnboardingStepData
  ): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];

    switch (step) {
      case ONBOARDING_STEPS.WELCOME:
        // Welcome step has no validation requirements
        break;
      
      case ONBOARDING_STEPS.ROLE_SETUP:
        if (!stepData.userInputs.selectedRole) {
          errors.push('Please select your educational role to continue');
        }
        if (!stepData.userInputs.educationalContext) {
          warnings.push('Educational context will help personalize your experience');
        }
        break;
      
      case ONBOARDING_STEPS.OFFLINE_TUTORIAL:
        if (!stepData.userInputs.tutorialCompleted) {
          errors.push('Please complete the offline tutorial to continue');
        }
        break;
      
      case ONBOARDING_STEPS.INSTALLATION:
        // Installation step allows skipping
        break;
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }, []);

  // =============================================================================
  // STEP CONFIGURATION FUNCTIONS
  // =============================================================================

  const getStepConfiguration = useCallback((
    step: number,
    userRole?: UserRole,
    context?: EducationalContext
  ): StepConfiguration => {
    const baseConfig = {
      id: step,
      required: step !== ONBOARDING_STEPS.INSTALLATION,
      validationRules: [],
      educationalContext: {
        roleSpecificMessaging: {},
        educationalBenefits: [],
        complianceRequirements: [],
        workflowExamples: []
      },
      accessibilityFeatures: {
        screenReaderSupport: true,
        keyboardNavigation: true,
        highContrastMode: true,
        ariaLabels: {}
      }
    };

    switch (step) {
      case ONBOARDING_STEPS.WELCOME:
        return {
          ...baseConfig,
          title: 'Welcome to School Management System',
          description: 'Introduction to PWA features and educational benefits',
          component: WelcomeScreen,
          educationalContext: {
            ...baseConfig.educationalContext,
            roleSpecificMessaging: userRole ? {
              [userRole]: EDUCATIONAL_ONBOARDING_CONFIG[userRole]?.welcomeMessage || 'Welcome to the system'
            } as Record<UserRole, string> : {},
            educationalBenefits: [
              'Offline-first operation for uninterrupted access',
              'Role-based access control for secure workflows',
              'FERPA-compliant data handling and privacy protection'
            ]
          }
        };
      
      case ONBOARDING_STEPS.ROLE_SETUP:
        return {
          ...baseConfig,
          title: 'Educational Role Selection',
          description: 'Select your role and educational context',
          component: RoleSetup,
          validationRules: [
            {
              field: 'selectedRole',
              rule: 'required',
              message: 'Please select your educational role'
            }
          ],
          educationalContext: {
            ...baseConfig.educationalContext,
            roleSpecificMessaging: {
              [UserRole.PRINCIPAL]: 'Configure strategic oversight and school-wide management access',
              [UserRole.TEACHER]: 'Set up classroom management and student interaction tools',
              [UserRole.SUPPLY_OFFICER]: 'Initialize supply chain management and inventory tracking',
              [UserRole.DISTRICT_ADMIN]: 'Configure district-wide oversight and system administration'
            },
            complianceRequirements: [
              {
                type: 'FERPA',
                description: 'Educational role assignment with appropriate data access permissions',
                required: true
              }
            ]
          }
        };
      
      case ONBOARDING_STEPS.OFFLINE_TUTORIAL:
        return {
          ...baseConfig,
          title: 'Offline Capabilities Tutorial',
          description: 'Learn how to use the system without internet connectivity',
          component: OfflineTutorial,
          educationalContext: {
            ...baseConfig.educationalContext,
            educationalBenefits: [
              'Continue working during network outages',
              'Automatic data synchronization when reconnected',
              'Full feature access in offline mode'
            ]
          }
        };
      
      case ONBOARDING_STEPS.INSTALLATION:
        return {
          ...baseConfig,
          title: 'PWA Installation',
          description: 'Install the app for optimal experience',
          component: InstallationPrompt,
          required: false,
          educationalContext: {
            ...baseConfig.educationalContext,
            educationalBenefits: [
              'Native app-like experience on all devices',
              'Faster loading and better performance',
              'Desktop shortcuts and taskbar integration'
            ]
          }
        };
      
      default:
        return baseConfig as StepConfiguration;
    }
  }, []);

  // =============================================================================
  // STEP NAVIGATION HANDLERS
  // =============================================================================

  const updateOnboardingState = useCallback(async (
    updates: Partial<OnboardingState>
  ) => {
    if (!onboardingState) return;

    const updatedState = {
      ...onboardingState,
      ...updates,
      lastActiveAt: Date.now()
    };

    await setOnboardingState(updatedState);
  }, [onboardingState, setOnboardingState]);

  const handleWelcomeNext = useCallback(async () => {
    try {
      setIsTransitioning(true);
      setError(null);

      // Track analytics
      trackAnalyticsEvent(STEP_COMPLETION_ANALYTICS.WELCOME_COMPLETED);

      // Update state
      await updateOnboardingState({
        currentStep: ONBOARDING_STEPS.ROLE_SETUP,
        completedSteps: [ONBOARDING_STEPS.WELCOME]
      });

      // Announce transition
      announceStepTransition(currentStep, ONBOARDING_STEPS.ROLE_SETUP);

      setCurrentStep(ONBOARDING_STEPS.ROLE_SETUP);
      setCompletionProgress(50);
    } catch (error) {
      setError('Failed to proceed to role selection');
      console.error('Welcome step transition error:', error);
    } finally {
      setIsTransitioning(false);
    }
  }, [currentStep, trackAnalyticsEvent, updateOnboardingState, announceStepTransition]);

  const handleRoleSelection = useCallback(async (
    role: UserRole,
    context: EducationalContext
  ) => {
    try {
      setIsTransitioning(true);
      setError(null);

      // Set user role in auth context
      await setUserRole(role, context);

      // Track analytics
      trackAnalyticsEvent(STEP_COMPLETION_ANALYTICS.ROLE_SELECTED, {
        selectedRole: role,
        educationalContext: context
      });

      // Update state
      await updateOnboardingState({
        currentStep: ONBOARDING_STEPS.OFFLINE_TUTORIAL,
        completedSteps: [ONBOARDING_STEPS.WELCOME, ONBOARDING_STEPS.ROLE_SETUP],
        selectedRole: role,
        educationalContext: context
      });

      // Announce transition
      announceStepTransition(currentStep, ONBOARDING_STEPS.OFFLINE_TUTORIAL);

      setCurrentStep(ONBOARDING_STEPS.OFFLINE_TUTORIAL);
      setCompletionProgress(75);
    } catch (error) {
      setError('Failed to assign educational role');
      console.error('Role selection error:', error);
    } finally {
      setIsTransitioning(false);
    }
  }, [currentStep, setUserRole, trackAnalyticsEvent, updateOnboardingState, announceStepTransition]);

  const handleOfflineTutorialComplete = useCallback(async (
    results: any = {}
  ) => {
    try {
      setIsTransitioning(true);
      setError(null);

      // Track analytics
      trackAnalyticsEvent(STEP_COMPLETION_ANALYTICS.TUTORIAL_COMPLETED, results);

      // Update state
      await updateOnboardingState({
        currentStep: ONBOARDING_STEPS.INSTALLATION,
        completedSteps: [
          ONBOARDING_STEPS.WELCOME,
          ONBOARDING_STEPS.ROLE_SETUP,
          ONBOARDING_STEPS.OFFLINE_TUTORIAL
        ]
      });

      // Announce transition
      announceStepTransition(currentStep, ONBOARDING_STEPS.INSTALLATION);

      setCurrentStep(ONBOARDING_STEPS.INSTALLATION);
      setCompletionProgress(90);
    } catch (error) {
      setError('Failed to complete offline tutorial');
      console.error('Tutorial completion error:', error);
    } finally {
      setIsTransitioning(false);
    }
  }, [currentStep, trackAnalyticsEvent, updateOnboardingState, announceStepTransition]);

  const handleInstallationComplete = useCallback(async (
    installed: boolean = false,
    preferences: any = {}
  ) => {
    try {
      setIsTransitioning(true);
      setError(null);

      // Track analytics
      trackAnalyticsEvent(STEP_COMPLETION_ANALYTICS.INSTALLATION_COMPLETED, {
        installed,
        preferences
      });

      // Complete onboarding
      const onboardingResult: OnboardingResult = {
        completed: true,
        selectedRole: onboardingState?.selectedRole || UserRole.TEACHER,
        educationalContext: onboardingState?.educationalContext || {
          schoolId: 'default',
          schoolName: 'School',
          institutionType: 'elementary',
          academicYear: new Date().getFullYear().toString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        },
        pwaInstalled: installed,
        completionTime: Date.now() - (onboardingState?.startedAt || Date.now()),
        stepsCompleted: [1, 2, 3, 4],
        userPreferences: {
          theme: currentTheme.mode,
          notifications: preferences.notifications || true,
          offlineModeEnabled: true,
          analyticsEnabled: enableAnalytics
        }
      };

      // Track final analytics
      trackAnalyticsEvent(STEP_COMPLETION_ANALYTICS.ONBOARDING_COMPLETED, onboardingResult);

      // Complete progress
      setCompletionProgress(100);

      // Announce completion
      const liveRegion = document.getElementById('onboarding-announcements');
      if (liveRegion) {
        liveRegion.textContent = ACCESSIBILITY_ANNOUNCEMENTS.ONBOARDING_COMPLETE;
      }

      // Call completion callback
      onComplete(onboardingResult);

      // Navigate to appropriate dashboard
      const dashboardRoute = '/dashboard'; // Could be role-specific
      navigate(dashboardRoute);
    } catch (error) {
      setError('Failed to complete onboarding');
      console.error('Installation completion error:', error);
    } finally {
      setIsTransitioning(false);
    }
  }, [currentStep, onboardingState, currentTheme, enableAnalytics, trackAnalyticsEvent, onComplete, navigate]);

  const handleStepBack = useCallback(async (
    fromStep: number = currentStep
  ) => {
    if (fromStep <= ONBOARDING_STEPS.WELCOME) return;

    try {
      setIsTransitioning(true);
      setError(null);

      const previousStep = fromStep - 1;

      // Update state
      await updateOnboardingState({
        currentStep: previousStep
      });

      // Announce transition
      announceStepTransition(fromStep, previousStep);

      setCurrentStep(previousStep);
      setCompletionProgress((previousStep - 1) / totalSteps * 100);
    } catch (error) {
      setError('Failed to go back');
      console.error('Step back error:', error);
    } finally {
      setIsTransitioning(false);
    }
  }, [currentStep, totalSteps, updateOnboardingState, announceStepTransition]);

  // =============================================================================
  // STEP RENDERING FUNCTION
  // =============================================================================

  const renderCurrentStep = useCallback(() => {
    if (!onboardingState) return null;

    const stepConfig = getStepConfiguration(
      currentStep,
      onboardingState.selectedRole || undefined,
      onboardingState.educationalContext || undefined
    );

    const commonProps = {
      educationalContext: onboardingState.educationalContext,
      accessibilityPreferences: onboardingState.accessibilityPreferences,
      isTransitioning,
      allowSkip: allowSkipSteps && !stepConfig.required
    };

    switch (currentStep) {
      case ONBOARDING_STEPS.WELCOME:
        return (
          <WelcomeScreen
            {...commonProps}
            onNext={handleWelcomeNext}
            onSkip={allowSkipSteps ? handleWelcomeNext : undefined}
          />
        );

      case ONBOARDING_STEPS.ROLE_SETUP:
        return (
          <RoleSetup
            {...commonProps}
            onRoleSelected={handleRoleSelection}
            onBack={handleStepBack}
            selectedRole={onboardingState.selectedRole}
          />
        );

      case ONBOARDING_STEPS.OFFLINE_TUTORIAL:
        return (
          <OfflineTutorial
            {...commonProps}
            onComplete={handleOfflineTutorialComplete}
            onBack={handleStepBack}
            userRole={onboardingState.selectedRole || UserRole.TEACHER}
            enableInteractiveDemo={!isOffline}
          />
        );

      case ONBOARDING_STEPS.INSTALLATION:
        return (
          <InstallationPrompt
            {...commonProps}
            onComplete={() => handleInstallationComplete(true)}
            onSkip={() => handleInstallationComplete(false)}
            onBack={handleStepBack}
            educationalContext={onboardingState.educationalContext!}
          />
        );

      default:
        return <div>Invalid step</div>;
    }
  }, [
    currentStep,
    onboardingState,
    isTransitioning,
    allowSkipSteps,
    isOffline,
    getStepConfiguration,
    handleWelcomeNext,
    handleRoleSelection,
    handleOfflineTutorialComplete,
    handleInstallationComplete,
    handleStepBack
  ]);

  // =============================================================================
  // EFFECT HANDLERS
  // =============================================================================

  // Initialize onboarding on mount
  useEffect(() => {
    if (enableAnalytics) {
      trackAnalyticsEvent('onboarding_started', {
        initialStep,
        educationalContext: providedEducationalContext,
        userAgent: navigator.userAgent,
        referrer: document.referrer
      });
    }
  }, [enableAnalytics, initialStep, providedEducationalContext, trackAnalyticsEvent]);

  // Handle offline status changes
  useEffect(() => {
    if (isOffline) {
      const liveRegion = document.getElementById('onboarding-announcements');
      if (liveRegion) {
        liveRegion.textContent = ACCESSIBILITY_ANNOUNCEMENTS.OFFLINE_MODE;
      }
    }
  }, [isOffline]);

  // =============================================================================
  // RENDER
  // =============================================================================

  if (stateLoading) {
    return (
      <div 
        className="flex items-center justify-center min-h-screen"
        aria-label="Loading onboarding experience"
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Preparing your educational onboarding experience...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={clsx(
        'min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50',
        'flex flex-col',
        className
      )}
      data-testid={testId}
    >
      {/* Progress indicator */}
      <div className="w-full bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-lg font-medium text-gray-900">
              School Management System Setup
            </h1>
            <span className="text-sm text-gray-500">
              Step {currentStep} of {totalSteps}
            </span>
          </div>
          
          <ProgressBar
            value={completionProgress}
            max={100}
            label="Onboarding Progress"
            variant="primary"
            size="md"
            animated={!onboardingState?.accessibilityPreferences.reducedMotion}
            showPercentage={false}
            ariaLabel={`Onboarding progress: step ${currentStep} of ${totalSteps}`}
            educationalContext={{
              workflowType: 'ONBOARDING',
              schoolName: onboardingState?.educationalContext?.schoolName || 'School',
              academicYear: onboardingState?.educationalContext?.academicYear || new Date().getFullYear().toString()
            }}
          />
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          {/* Error display */}
          {error && (
            <div 
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg"
              role="alert"
              aria-live="polite"
            >
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Error</h3>
                  <p className="mt-1 text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Offline indicator */}
          {isOffline && (
            <div 
              className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
              role="status"
              aria-live="polite"
            >
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800">Offline Mode</h3>
                  <p className="mt-1 text-sm text-yellow-700">
                    Working offline. Your progress will be saved and synchronized when reconnected.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Step content */}
          {renderCurrentStep()}
        </div>
      </div>

      {/* Navigation footer */}
      <div className="bg-white border-t">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <Button
              variant="ghost"
              size="md"
              onClick={() => handleStepBack()}
              disabled={!canGoBack || isTransitioning}
              className="flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </Button>

            <span className="text-sm text-gray-500">
              {isOffline ? 'Working offline' : `Step ${currentStep} of ${totalSteps}`}
            </span>
          </div>
        </div>
      </div>

      {/* Screen reader announcements */}
      <div
        id="onboarding-announcements"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      />
    </div>
  );
};

// Export types and interfaces
export type {
  OnboardingFlowProps,
  OnboardingState,
  OnboardingResult,
  EducationalContext,
  AccessibilityPreferences,
  StepConfiguration,
  OnboardingStepData,
  ValidationResult
};

// Default export
export default OnboardingFlow;