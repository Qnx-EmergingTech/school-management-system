/**
 * Welcome Screen Component for School Management System PWA Onboarding (Step 1/4)
 * 
 * Provides comprehensive introduction to educational stakeholders featuring PWA capabilities,
 * offline-first functionality, and educational benefits. Implements WCAG 2.1 AA accessibility
 * standards, role-based messaging, and seamless integration with educational workflow for
 * Principals, Teachers, Supply Officers, and District Administrators.
 * 
 * Features:
 * - Educational stakeholder welcome with role-specific messaging
 * - PWA feature introduction with offline capability demonstration
 * - WCAG 2.1 AA accessibility compliance with screen reader optimization
 * - Educational theme integration with institutional branding support
 * - Preference persistence for onboarding completion tracking
 * - Responsive design optimized for educational device usage
 * - Real-time offline status awareness and capability preview
 * - Analytics integration for educational adoption metrics
 * - 30-day offline operation education and demonstration
 * - Smooth onboarding flow transitions with progress tracking
 * 
 * @fileoverview Educational PWA welcome screen with accessibility and offline-first design
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal component imports for educational design system
import { Button } from '../common/Buttons/Button';
import { useTheme } from '../../contexts/ThemeContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Type definitions for educational authentication and preferences
import { UserRole } from '../../types/auth';

// Educational welcome screen illustration
import welcomeIllustration from '../../assets/images/onboarding-welcome.svg';

// =============================================================================
// CONSTANTS AND CONFIGURATION
// =============================================================================

// Welcome screen configuration with educational context
const WELCOME_SCREEN_CONFIG = {
  autoAdvanceDelay: 8000, // 8 seconds for auto-advance if enabled
  analyticsEventPrefix: 'welcome_screen',
  minimumViewTime: 3000, // Minimum 3 seconds before allowing skip
  maxOfflineCapabilityDemo: 30000, // 30 seconds demo of offline capabilities
  educationalFeatureHighlights: 5 // Number of key features to highlight
};

// Educational messaging for different stakeholder roles
const EDUCATIONAL_MESSAGING = {
  [UserRole.PRINCIPAL]: {
    headline: 'Welcome, Principal',
    subtitle: 'Comprehensive School Management at Your Fingertips',
    description: 'Streamline enrollment, oversee staff, monitor resources, and access analytics — even when offline. Your school management command center is now available 24/7.',
    benefits: [
      'Complete school oversight dashboard',
      'Staff and resource management tools',
      'Real-time analytics and reporting',
      '30-day offline operation capability'
    ]
  },
  [UserRole.TEACHER]: {
    headline: 'Welcome, Teacher',
    subtitle: 'Effortless Classroom Management Anywhere',
    description: 'Take attendance, track student progress, manage class rosters, and communicate with parents — all available offline when you need it most.',
    benefits: [
      'Digital attendance and grade tracking',
      'Student progress monitoring',
      'Parent communication tools',
      'Works without internet connection'
    ]
  },
  [UserRole.SUPPLY_OFFICER]: {
    headline: 'Welcome, Supply Officer',
    subtitle: 'Smart Inventory Management System',
    description: 'Track supplies, manage allocations, monitor usage, and maintain audit trails with photo documentation — fully functional offline.',
    benefits: [
      'Real-time inventory tracking',
      'Supply allocation management',
      'Photo-based condition reporting',
      'Complete offline functionality'
    ]
  },
  [UserRole.DISTRICT_ADMIN]: {
    headline: 'Welcome, District Administrator',
    subtitle: 'District-Wide Educational Excellence',
    description: 'Oversee multiple schools, manage district policies, analyze performance metrics, and coordinate resources across your entire district.',
    benefits: [
      'Multi-school oversight dashboard',
      'District-wide policy management',
      'Comprehensive analytics suite',
      'Centralized resource coordination'
    ]
  }
};

// PWA feature highlights with educational context
const PWA_FEATURE_HIGHLIGHTS = [
  {
    icon: '📱',
    title: 'Install Like an App',
    description: 'Add to your home screen for instant access',
    educationalBenefit: 'Quick access for daily school tasks'
  },
  {
    icon: '🔄',
    title: '30-Day Offline Operation',
    description: 'Full functionality without internet connection',
    educationalBenefit: 'Uninterrupted school management anywhere'
  },
  {
    icon: '⚡',
    title: 'Lightning Fast Performance',
    description: 'Optimized for educational device performance',
    educationalBenefit: 'Efficient workflows on any device'
  },
  {
    icon: '🔐',
    title: 'Secure & Private',
    description: 'FERPA-compliant data protection',
    educationalBenefit: 'Student data privacy guaranteed'
  },
  {
    icon: '♿',
    title: 'Fully Accessible',
    description: 'WCAG 2.1 AA compliant interface',
    educationalBenefit: 'Inclusive for all educational staff'
  }
];

// Accessibility announcements for screen readers
const ACCESSIBILITY_ANNOUNCEMENTS = {
  welcome: 'Welcome to the School Management System. This onboarding process will introduce you to the key features.',
  pwaIntroduction: 'This is a Progressive Web Application designed specifically for educational environments.',
  offlineCapabilities: 'The system works fully offline for up to 30 days without internet connection.',
  nextStep: 'Proceeding to role setup and permission configuration.',
  skipConfirmation: 'Welcome introduction skipped. Moving to role configuration.'
};

// Educational benefits specific to school management context
const EDUCATIONAL_BENEFITS = [
  'Designed specifically for educational environments',
  'Supports diverse school management workflows',
  'Optimized for teaching and administrative staff',
  'Integrates with educational compliance requirements',
  'Built for reliability in resource-constrained settings'
];

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Welcome screen preference interface for user customization
 */
export interface WelcomeScreenPreferences {
  hasSeenWelcome: boolean;
  preferSkipWelcome: boolean;
  welcomeCompletedAt: number;
  educationalRole: UserRole | null;
  accessibilitySettings: AccessibilitySettings;
}

/**
 * Educational context interface for school-specific customization
 */
export interface EducationalContext {
  schoolName: string;
  schoolLevel: 'elementary' | 'middle' | 'high' | 'district';
  academicYear: string;
  userRole: UserRole | null;
  institutionalBranding: InstitutionalBranding;
  complianceRequirements: ComplianceRequirements;
}

/**
 * Accessibility preferences interface for welcome screen customization
 */
export interface AccessibilityPreferences {
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  screenReaderOptimized: boolean;
  keyboardNavigationPreferred: boolean;
}

/**
 * Institutional branding interface for school customization
 */
export interface InstitutionalBranding {
  primaryColor: string;
  schoolLogo: string | null;
  schoolMascot: string | null;
  brandingTheme: string;
}

/**
 * Compliance requirements interface for educational standards
 */
export interface ComplianceRequirements {
  ferpaCompliance: boolean;
  coppaCompliance: boolean;
  stateRegulations: string[];
  auditRequirements: string[];
}

/**
 * Accessibility settings interface for welcome screen
 */
export interface AccessibilitySettings {
  announceNavigation: boolean;
  detailedDescriptions: boolean;
  keyboardShortcuts: boolean;
  focusManagement: boolean;
}

/**
 * Welcome screen props interface with educational customization
 */
export interface WelcomeScreenProps {
  onNext: () => void;
  onSkip?: () => void;
  educationalContext?: EducationalContext | null;
  showSkipOption?: boolean;
  customWelcomeMessage?: string;
  enableAnalytics?: boolean;
  accessibilityPreferences?: AccessibilityPreferences | null;
  className?: string;
  autoAdvance?: boolean;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Welcome Screen component for School Management System PWA onboarding
 * introducing educational stakeholders to offline-first capabilities
 */
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onNext,
  onSkip,
  educationalContext = null,
  showSkipOption = false,
  customWelcomeMessage,
  enableAnalytics = true,
  accessibilityPreferences = null,
  className,
  autoAdvance = false
}) => {
  // Access theme context for educational design system
  const { currentTheme, systemPreferences } = useTheme();

  // Access offline status for PWA demonstration
  const {
    isOffline,
    offlineCapabilities,
    offlineDurationHuman,
    canOperate,
    emergencyMode
  } = useOfflineStatus({
    enableContinuousMonitoring: true,
    enableNetworkQualityTracking: true,
    educationalContext: educationalContext ? {
      schoolId: educationalContext.schoolName.replace(/\s+/g, '_').toLowerCase(),
      userRole: (educationalContext.userRole || UserRole.TEACHER).toLowerCase() as any,
      academicYear: educationalContext.academicYear,
      classAssignments: [],
      permissions: []
    } : undefined
  });

  // Preference persistence for welcome screen completion
  const {
    value: welcomePreferences,
    setValue: setWelcomePreferences
  } = useLocalStorage<WelcomeScreenPreferences>('welcome_screen_preferences', {
    hasSeenWelcome: false,
    preferSkipWelcome: false,
    welcomeCompletedAt: 0,
    educationalRole: null,
    accessibilitySettings: {
      announceNavigation: true,
      detailedDescriptions: true,
      keyboardShortcuts: true,
      focusManagement: true
    }
  }, {
    encrypted: false,
    educationalContext: educationalContext ? {
      schoolId: educationalContext.schoolName,
      userRole: (educationalContext.userRole || UserRole.TEACHER).toLowerCase() as any,
      academicYear: educationalContext.academicYear,
      complianceLevel: 'GENERAL'
    } : undefined
  });

  // Local state management
  const [isInteracted, setIsInteracted] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [startTime] = useState<number>(Date.now());
  const [currentFeatureIndex, setCurrentFeatureIndex] = useState<number>(0);

  // Determine current educational role for messaging
  const currentRole = useMemo(() => {
    return educationalContext?.userRole || 
           welcomePreferences?.educationalRole || 
           UserRole.TEACHER;
  }, [educationalContext?.userRole, welcomePreferences?.educationalRole]);

  // Get role-specific messaging
  const roleMessaging = useMemo(() => {
    return EDUCATIONAL_MESSAGING[currentRole] || EDUCATIONAL_MESSAGING[UserRole.TEACHER];
  }, [currentRole]);

  // Memoize PWA capabilities for demonstration
  const pwaCapabilities = useMemo(() => {
    return {
      offlineOperation: canOperate,
      offlineDuration: offlineDurationHuman || '30 days',
      currentCapabilities: offlineCapabilities,
      emergencyMode: emergencyMode,
      installable: 'standalone' in window.navigator || 'serviceWorker' in navigator
    };
  }, [canOperate, offlineDurationHuman, offlineCapabilities, emergencyMode]);

  // Feature cycling for dynamic presentation
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFeatureIndex(prev => 
        (prev + 1) % PWA_FEATURE_HIGHLIGHTS.length
      );
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // Auto-advance functionality if enabled
  useEffect(() => {
    if (autoAdvance && !isInteracted) {
      const timer = setTimeout(() => {
        handleGetStarted();
      }, WELCOME_SCREEN_CONFIG.autoAdvanceDelay);

      return () => clearTimeout(timer);
    }
  }, [autoAdvance, isInteracted]);

  // Analytics tracking for educational metrics
  const trackEvent = useCallback((eventName: string, data: Record<string, any> = {}) => {
    if (!enableAnalytics) return;

    const eventData = {
      timestamp: Date.now(),
      educationalContext,
      sessionId: `welcome_${Date.now()}`,
      userRole: currentRole,
      offlineStatus: isOffline,
      ...data
    };

    // Log analytics event (would integrate with analytics service)
    console.info(`[Analytics] ${WELCOME_SCREEN_CONFIG.analyticsEventPrefix}_${eventName}`, eventData);
  }, [enableAnalytics, educationalContext, currentRole, isOffline]);

  // Track initial view
  useEffect(() => {
    trackEvent('viewed', {
      hasSeenBefore: welcomePreferences?.hasSeenWelcome || false,
      roleMessaging: roleMessaging.headline
    });
  }, [trackEvent, welcomePreferences?.hasSeenWelcome, roleMessaging.headline]);

  // Handle get started action with educational analytics
  const handleGetStarted = useCallback(async (event?: React.MouseEvent) => {
    try {
      setIsInteracted(true);
      setIsLoading(true);

      // Accessibility announcement
      if (accessibilityPreferences?.screenReaderOptimized !== false) {
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('class', 'sr-only');
        announcement.textContent = ACCESSIBILITY_ANNOUNCEMENTS.nextStep;
        document.body.appendChild(announcement);
        setTimeout(() => document.body.removeChild(announcement), 3000);
      }

      // Update preferences with completion status
      const updatedPreferences: WelcomeScreenPreferences = {
        ...welcomePreferences,
        hasSeenWelcome: true,
        welcomeCompletedAt: Date.now(),
        educationalRole: currentRole
      };
      await setWelcomePreferences(updatedPreferences);

      // Track completion analytics
      const viewDuration = Date.now() - startTime;
      trackEvent('get_started_clicked', {
        viewDuration,
        userRole: currentRole,
        interactionCount: 1,
        completionMethod: 'button_click'
      });

      // Navigate to next step
      onNext();
    } catch (error) {
      console.error('Error handling get started:', error);
      setIsLoading(false);
    }
  }, [
    accessibilityPreferences?.screenReaderOptimized,
    welcomePreferences,
    setWelcomePreferences,
    currentRole,
    startTime,
    trackEvent,
    onNext
  ]);

  // Handle skip functionality with analytics tracking
  const handleSkipWelcome = useCallback(async (event: React.MouseEvent) => {
    try {
      setIsInteracted(true);

      // Accessibility announcement
      if (accessibilityPreferences?.screenReaderOptimized !== false) {
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('class', 'sr-only');
        announcement.textContent = ACCESSIBILITY_ANNOUNCEMENTS.skipConfirmation;
        document.body.appendChild(announcement);
        setTimeout(() => document.body.removeChild(announcement), 3000);
      }

      // Update preferences with skip preference
      const updatedPreferences: WelcomeScreenPreferences = {
        ...welcomePreferences,
        hasSeenWelcome: true,
        preferSkipWelcome: true,
        welcomeCompletedAt: Date.now(),
        educationalRole: currentRole
      };
      await setWelcomePreferences(updatedPreferences);

      // Track skip analytics
      const viewDuration = Date.now() - startTime;
      trackEvent('screen_skipped', {
        skipReason: 'user_choice',
        viewDuration,
        previousVisits: welcomePreferences?.hasSeenWelcome ? 1 : 0
      });

      // Navigate or skip
      if (onSkip) {
        onSkip();
      } else {
        onNext();
      }
    } catch (error) {
      console.error('Error handling skip:', error);
    }
  }, [
    accessibilityPreferences?.screenReaderOptimized,
    welcomePreferences,
    setWelcomePreferences,
    currentRole,
    startTime,
    trackEvent,
    onSkip,
    onNext
  ]);

  // Render welcome content with educational context
  const renderWelcomeContent = useCallback(() => {
    const currentFeature = PWA_FEATURE_HIGHLIGHTS[currentFeatureIndex];

    return (
      <div className="text-center space-y-6">
        {/* Educational Welcome Illustration */}
        <div className="flex justify-center">
          <img
            src={welcomeIllustration}
            alt="School Management System Welcome Illustration"
            className="w-64 h-48 object-contain"
            loading="eager"
            decoding="sync"
          />
        </div>

        {/* Role-specific Headline */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-primary-600 sm:text-4xl">
            {customWelcomeMessage || roleMessaging.headline}
          </h1>
          <p className="text-xl text-secondary-600 font-medium">
            {roleMessaging.subtitle}
          </p>
        </div>

        {/* Educational Description */}
        <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
          {roleMessaging.description}
        </p>

        {/* PWA Feature Highlight */}
        <div className="bg-gradient-to-r from-primary-50 to-secondary-50 rounded-lg p-6 max-w-md mx-auto">
          <div className="flex items-center space-x-3">
            <span className="text-3xl" role="img" aria-label={currentFeature.title}>
              {currentFeature.icon}
            </span>
            <div className="text-left">
              <h3 className="font-semibold text-gray-900">{currentFeature.title}</h3>
              <p className="text-sm text-gray-600">{currentFeature.description}</p>
              <p className="text-xs text-primary-600 font-medium mt-1">
                {currentFeature.educationalBenefit}
              </p>
            </div>
          </div>
        </div>

        {/* Key Benefits List */}
        <div className="grid gap-3 max-w-lg mx-auto">
          {roleMessaging.benefits.map((benefit, index) => (
            <div key={index} className="flex items-center space-x-3">
              <span className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                <span className="w-2 h-2 bg-green-600 rounded-full" />
              </span>
              <span className="text-gray-700">{benefit}</span>
            </div>
          ))}
        </div>

        {/* Offline Status Demonstration */}
        {pwaCapabilities.offlineOperation && (
          <div className="bg-blue-50 rounded-lg p-4 max-w-md mx-auto border border-blue-200">
            <div className="flex items-center space-x-2 text-blue-700">
              <span className="text-lg">🔄</span>
              <span className="font-medium">
                {isOffline ? 'Currently Operating Offline' : 'Offline-Ready'}
              </span>
            </div>
            <p className="text-sm text-blue-600 mt-1">
              {isOffline 
                ? `Working offline for ${offlineDurationHuman}` 
                : 'Ready for up to 30 days offline operation'
              }
            </p>
          </div>
        )}
      </div>
    );
  }, [
    currentFeatureIndex,
    customWelcomeMessage,
    roleMessaging,
    pwaCapabilities,
    isOffline,
    offlineDurationHuman
  ]);

  // Render navigation controls with accessibility
  const renderNavigationControls = useCallback(() => {
    return (
      <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
        {/* Primary Get Started Button */}
        <Button
          variant="primary"
          size="lg"
          onClick={handleGetStarted}
          isLoading={isLoading}
          loadingText="Loading your dashboard..."
          className="px-8 py-4 text-lg font-semibold min-w-[200px]"
          ariaLabel="Get started with the School Management System"
          educationalContext={{
            resource: 'onboarding',
            operation: 'start',
            complianceRequired: true,
            auditTrail: true,
            resourceId: 'welcome_screen'
          }}
        >
          Get Started
        </Button>

        {/* Optional Skip Link */}
        {showSkipOption && (
          <button
            onClick={handleSkipWelcome}
            className="text-gray-500 hover:text-gray-700 underline text-sm font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 rounded px-2 py-1"
            aria-label="Skip welcome introduction and proceed to setup"
          >
            Skip Introduction
          </button>
        )}
      </div>
    );
  }, [handleGetStarted, handleSkipWelcome, isLoading, showSkipOption]);

  // Main component render
  return (
    <div
      className={clsx(
        'min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50',
        'flex flex-col justify-center items-center px-4 py-8',
        'motion-safe:animate-fade-in',
        systemPreferences.prefersReducedMotion && 'motion-reduce:animate-none',
        currentTheme.highContrast && 'high-contrast:bg-white high-contrast:border-2 high-contrast:border-black',
        className
      )}
      role="main"
      aria-labelledby="welcome-heading"
      aria-describedby="welcome-description"
    >
      {/* Screen Reader Announcements */}
      <div
        id="welcome-announcements"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {ACCESSIBILITY_ANNOUNCEMENTS.welcome}
      </div>

      {/* Main Content Container */}
      <div className="w-full max-w-4xl mx-auto">
        {/* Progress Indicator */}
        <div className="text-center mb-8">
          <span className="text-sm text-gray-500 font-medium">Step 1 of 4</span>
          <div className="mt-2 w-24 h-1 bg-gray-200 rounded-full mx-auto">
            <div className="w-1/4 h-1 bg-primary-600 rounded-full" />
          </div>
        </div>

        {/* Welcome Content */}
        <div className="space-y-8">
          {renderWelcomeContent()}
        </div>

        {/* Navigation Controls */}
        <div className="mt-12">
          {renderNavigationControls()}
        </div>

        {/* Educational Benefits Footer */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500 max-w-2xl mx-auto">
            {EDUCATIONAL_BENEFITS.join(' • ')}
          </p>
        </div>
      </div>

      {/* Hidden Accessibility Helpers */}
      <div className="sr-only">
        <div id="welcome-description">
          Progressive Web Application designed for educational excellence with offline capabilities
        </div>
        <div id="pwa-capabilities">
          {offlineCapabilities.join(', ')}
        </div>
      </div>
    </div>
  );
};

// Set display name for debugging
WelcomeScreen.displayName = 'WelcomeScreen';

// Export component and types
export default WelcomeScreen;
export type {
  WelcomeScreenProps,
  WelcomeScreenPreferences,
  EducationalContext,
  AccessibilityPreferences,
  InstitutionalBranding,
  ComplianceRequirements,
  AccessibilitySettings
};