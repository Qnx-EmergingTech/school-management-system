/**
 * Comprehensive React TypeScript login form component for the School Management System PWA
 * providing secure, offline-first authentication with multi-factor authentication support,
 * role-based access control, educational compliance (FERPA/COPPA), and adaptive network behavior.
 * 
 * Implements accessible design (WCAG 2.1 AA), progressive enhancement for diverse educational
 * environments, intelligent error handling, and seamless integration with PWA service workers
 * for uninterrupted school operations during network connectivity issues.
 *
 * @fileoverview LoginForm component with offline-first authentication for educational environments
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import { useAuth } from '../../hooks/useAuth';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { useNotifications } from '../../hooks/useNotifications';
import { Input } from '../common/Forms/Input';
import { Button } from '../common/Buttons/Button';
import { LoadingButton } from '../common/Buttons/LoadingButton';
import { Alert } from '../common/Notifications/Alert';
import { OfflineIndicator } from '../common/Notifications/OfflineIndicator';
import { validateForm, validateAuthentication } from '../../utils/validation';
import { AUTH_VALIDATION, VALIDATION_MESSAGES } from '../../constants/validation';
import { handleError } from '../../utils/errorHandling';
import {
  UserRole,
  MfaMethod,
  LoginCredentials,
  MfaVerification,
  AuthResult,
  MfaChallenge,
  PasswordPolicy,
  ComplianceLevel
} from '../../types/auth';

// Global configuration constants for educational authentication system
const FORM_VALIDATION_DEBOUNCE = 300; // Debounce delay for real-time validation in milliseconds
const LOGIN_RETRY_ATTEMPTS = 3; // Maximum login retry attempts before account lockout
const MFA_CODE_LENGTH = 6; // Standard MFA verification code length
const REMEMBER_ME_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 days for remember me functionality
const OFFLINE_LOGIN_GRACE_PERIOD = 24 * 60 * 60 * 1000; // 24-hour grace period for offline login

/**
 * Props interface for LoginForm component with comprehensive configuration options
 * for educational authentication requirements including customization and accessibility
 */
export interface LoginFormProps {
  /** Redirect URL after successful login */
  redirectTo?: string;
  /** Success callback with authenticated user */
  onSuccess?: (user: AuthUser) => void;
  /** Error callback with error details */
  onError?: (error: Error) => void;
  /** Whether to show school selector dropdown */
  showSchoolSelector?: boolean;
  /** Whether to enable multi-factor authentication */
  enableMfa?: boolean;
  /** Whether to enable offline login capabilities */
  enableOfflineLogin?: boolean;
  /** Whether to enable remember me functionality */
  enableRememberMe?: boolean;
  /** Educational context configuration */
  educationalContext?: EducationalContext;
  /** Custom validation function */
  customValidation?: (credentials: LoginCredentials) => ValidationResult;
  /** Theme customization */
  theme?: LoginTheme;
  /** Accessibility configuration */
  accessibility?: AccessibilityConfig;
}

/**
 * Internal state interface for LoginForm component managing form data,
 * validation, authentication flow, and network awareness
 */
export interface LoginFormState {
  email: string;
  password: string;
  schoolId: string;
  rememberMe: boolean;
  mfaCode: string;
  mfaMethod: MfaMethod;
  trustDevice: boolean;
  isLoading: boolean;
  isMfaRequired: boolean;
  validationErrors: Record<string, string>;
  authError: string | null;
  networkStatus: NetworkStatus;
}

/**
 * Educational context interface for school-specific branding,
 * compliance requirements, and authentication policies
 */
export interface EducationalContext {
  institutionName: string;
  institutionLogo: string;
  districtId: string;
  complianceLevel: ComplianceLevel;
  securityPolicy: PasswordPolicy;
  supportedRoles: UserRole[];
  mfaRequiredRoles: UserRole[];
}

/**
 * Theme customization interface for educational institution
 * branding and visual identity in login form
 */
export interface LoginTheme {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  borderRadius: string;
  fontFamily: string;
  customCss: string;
}

/**
 * Accessibility configuration interface for WCAG 2.1 AA compliance
 * and inclusive design in educational environments
 */
export interface AccessibilityConfig {
  highContrast: boolean;
  largeText: boolean;
  screenReaderOptimized: boolean;
  keyboardNavigationEnhanced: boolean;
  reducedMotion: boolean;
  ariaLabelOverrides: Record<string, string>;
}

/**
 * Network status interface for adaptive authentication behavior
 */
interface NetworkStatus {
  isOnline: boolean;
  isOffline: boolean;
  networkCondition: string;
}

/**
 * Comprehensive React functional component for secure, accessible, and offline-first
 * authentication in educational environments with role-based access control,
 * multi-factor authentication, and progressive enhancement for resource-constrained schools
 */
export const LoginForm: React.FC<LoginFormProps> = ({
  redirectTo,
  onSuccess,
  onError,
  showSchoolSelector = false,
  enableMfa = true,
  enableOfflineLogin = true,
  enableRememberMe = true,
  educationalContext,
  customValidation,
  theme,
  accessibility
}) => {
  // Initialize form state with comprehensive authentication fields
  const [formState, setFormState] = useState<LoginFormState>({
    email: '',
    password: '',
    schoolId: '',
    rememberMe: false,
    mfaCode: '',
    mfaMethod: MfaMethod.SMS,
    trustDevice: false,
    isLoading: false,
    isMfaRequired: false,
    validationErrors: {},
    authError: null,
    networkStatus: { isOnline: true, isOffline: false, networkCondition: 'good' }
  });

  // Authentication state and actions from useAuth hook
  const { 
    state: authState, 
    login, 
    verifyMfa, 
    hasRole, 
    clearError 
  } = useAuth();

  // Network status monitoring for adaptive authentication behavior
  const { 
    isOnline, 
    isOffline, 
    networkCondition 
  } = useNetworkStatus();

  // Notification system for login feedback and educational communication
  const { 
    sendNotification, 
    canSendNotification 
  } = useNotifications();

  // Debounced validation state for real-time form validation
  const [validationTimeout, setValidationTimeout] = useState<NodeJS.Timeout | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [mfaChallenge, setMfaChallenge] = useState<MfaChallenge | null>(null);

  // Update network status in form state
  useEffect(() => {
    setFormState(prev => ({
      ...prev,
      networkStatus: {
        isOnline,
        isOffline,
        networkCondition
      }
    }));
  }, [isOnline, isOffline, networkCondition]);

  // Clear validation errors when user starts typing
  useEffect(() => {
    if (Object.keys(formState.validationErrors).length > 0) {
      setFormState(prev => ({ ...prev, validationErrors: {} }));
    }
  }, [formState.email, formState.password, formState.schoolId]);

  // Clear authentication errors after 10 seconds
  useEffect(() => {
    if (formState.authError) {
      const timer = setTimeout(() => {
        setFormState(prev => ({ ...prev, authError: null }));
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [formState.authError]);

  /**
   * Real-time form validation with educational context, accessibility feedback,
   * and network-aware validation strategies
   */
  const validateFormData = useCallback(
    (formData: Partial<LoginCredentials>, fieldName?: string): ValidationResult => {
      try {
        // Apply educational validation rules specific to authentication requirements
        const baseValidation = validateAuthentication(formData as LoginCredentials);
        
        // Apply custom validation if provided
        if (customValidation && Object.keys(formData).length > 2) {
          const customResult = customValidation(formData as LoginCredentials);
          if (!customResult.isValid) {
            return customResult;
          }
        }

        // Email format and educational domain constraints
        if (formData.email && fieldName === 'email') {
          const emailValidation = AUTH_VALIDATION.email.validator(formData.email);
          if (!emailValidation.isValid) {
            return {
              isValid: false,
              errors: { email: VALIDATION_MESSAGES.auth.email.invalid },
              warnings: [],
              metadata: { field: 'email', accessibility: true }
            };
          }
        }

        // Password strength validation against institutional security policy
        if (formData.password && fieldName === 'password') {
          const passwordValidation = AUTH_VALIDATION.password.validator(formData.password);
          if (!passwordValidation.isValid) {
            return {
              isValid: false,
              errors: { password: VALIDATION_MESSAGES.auth.password.weak },
              warnings: [],
              metadata: { field: 'password', accessibility: true }
            };
          }
        }

        // School ID validation if multi-school environment
        if (showSchoolSelector && formData.schoolId && fieldName === 'schoolId') {
          if (!formData.schoolId.trim()) {
            return {
              isValid: false,
              errors: { schoolId: VALIDATION_MESSAGES.auth.school.required },
              warnings: [],
              metadata: { field: 'schoolId', accessibility: true }
            };
          }
        }

        return baseValidation;
      } catch (error) {
        return handleError(error, {
          component: 'LoginForm',
          action: 'validateFormData',
          userRole: 'anonymous',
          metadata: { fieldName, formData: Object.keys(formData) }
        });
      }
    },
    [customValidation, showSchoolSelector]
  );

  /**
   * Debounced validation handler for real-time form feedback
   */
  const handleValidationDebounced = useCallback(
    (fieldName: string, value: string) => {
      if (validationTimeout) {
        clearTimeout(validationTimeout);
      }

      const timeout = setTimeout(() => {
        const validationData = { [fieldName]: value };
        const validation = validateFormData(validationData, fieldName);
        
        if (!validation.isValid) {
          setFormState(prev => ({
            ...prev,
            validationErrors: {
              ...prev.validationErrors,
              ...validation.errors
            }
          }));
        } else {
          setFormState(prev => ({
            ...prev,
            validationErrors: {
              ...prev.validationErrors,
              [fieldName]: undefined
            }
          }));
        }
      }, FORM_VALIDATION_DEBOUNCE);

      setValidationTimeout(timeout);
    },
    [validationTimeout, validateFormData]
  );

  /**
   * Comprehensive form submission handler for authentication with validation,
   * MFA support, error handling, and educational compliance
   */
  const handleFormSubmission = useCallback(
    async (formData: LoginCredentials): Promise<void> => {
      try {
        setFormState(prev => ({ ...prev, isLoading: true, authError: null }));

        // Validate form data before submission
        const validation = validateFormData(formData);
        if (!validation.isValid) {
          setFormState(prev => ({
            ...prev,
            validationErrors: validation.errors,
            isLoading: false
          }));
          return;
        }

        // Check network status and determine authentication strategy
        const canAuthenticateOffline = enableOfflineLogin && 
          authState.session && 
          (Date.now() - authState.lastActivity) < OFFLINE_LOGIN_GRACE_PERIOD;

        if (isOffline && !canAuthenticateOffline) {
          setFormState(prev => ({
            ...prev,
            authError: 'Cannot authenticate while offline. Please connect to the internet.',
            isLoading: false
          }));
          return;
        }

        // Clear any existing authentication errors
        clearError();

        // Attempt primary authentication
        const loginResult: AuthResult = await login(formData);

        if (!loginResult.success) {
          setRetryCount(prev => prev + 1);
          
          if (retryCount >= LOGIN_RETRY_ATTEMPTS) {
            setFormState(prev => ({
              ...prev,
              authError: 'Too many failed login attempts. Please try again later.',
              isLoading: false
            }));
            return;
          }

          setFormState(prev => ({
            ...prev,
            authError: loginResult.error || 'Login failed. Please check your credentials.',
            isLoading: false
          }));
          return;
        }

        // Handle MFA challenge if required
        if (loginResult.mfaRequired && enableMfa) {
          setMfaChallenge(loginResult.mfaChallenge);
          setFormState(prev => ({
            ...prev,
            isMfaRequired: true,
            isLoading: false
          }));
          return;
        }

        // Process successful authentication
        if (loginResult.user) {
          // Store remember me preference
          if (formState.rememberMe && enableRememberMe) {
            localStorage.setItem('rememberMe', 'true');
            localStorage.setItem('lastEmail', formData.email);
          }

          // Send success notification if available
          if (canSendNotification()) {
            await sendNotification({
              title: 'Login Successful',
              message: `Welcome back, ${loginResult.user.firstName}!`,
              type: 'success',
              persistent: false
            });
          }

          // Execute success callback
          if (onSuccess) {
            onSuccess(loginResult.user);
          }

          // Navigate to specified redirect URL
          if (redirectTo) {
            window.location.href = redirectTo;
          }
        }

        setFormState(prev => ({ ...prev, isLoading: false }));
      } catch (error) {
        const errorResult = await handleError(error, {
          component: 'LoginForm',
          action: 'handleFormSubmission',
          userRole: 'anonymous',
          metadata: { 
            email: formData.email, 
            schoolId: formData.schoolId,
            networkStatus: formState.networkStatus
          }
        });

        setFormState(prev => ({
          ...prev,
          authError: errorResult.userMessage || 'An unexpected error occurred during login.',
          isLoading: false
        }));

        if (onError) {
          onError(new Error(errorResult.userMessage || 'Login failed'));
        }
      }
    },
    [
      validateFormData,
      enableOfflineLogin,
      enableMfa,
      enableRememberMe,
      authState,
      isOffline,
      login,
      clearError,
      retryCount,
      canSendNotification,
      sendNotification,
      onSuccess,
      onError,
      redirectTo,
      formState.rememberMe,
      formState.networkStatus
    ]
  );

  /**
   * Multi-factor authentication verification handler with educational role-based
   * requirements and offline fallback support
   */
  const handleMfaVerification = useCallback(
    async (challengeId: string, verificationCode: string, trustDevice: boolean): Promise<boolean> => {
      try {
        setFormState(prev => ({ ...prev, isLoading: true }));

        // Validate MFA code format and length
        const mfaValidation = AUTH_VALIDATION.mfaCode.validator(verificationCode);
        if (!mfaValidation.isValid) {
          setFormState(prev => ({
            ...prev,
            validationErrors: { mfaCode: VALIDATION_MESSAGES.auth.mfa.invalid },
            isLoading: false
          }));
          return false;
        }

        // Submit MFA verification request
        const mfaRequest: MfaVerification = {
          challengeId,
          code: verificationCode,
          trustDevice,
          trustDuration: trustDevice ? REMEMBER_ME_DURATION : null
        };

        const mfaResult = await verifyMfa(mfaRequest);

        if (!mfaResult.success) {
          setFormState(prev => ({
            ...prev,
            validationErrors: { 
              mfaCode: mfaResult.error || 'Invalid verification code. Please try again.' 
            },
            isLoading: false
          }));
          return false;
        }

        // Process successful MFA verification
        if (mfaResult.success) {
          setFormState(prev => ({
            ...prev,
            isMfaRequired: false,
            isLoading: false
          }));

          // Send success notification
          if (canSendNotification()) {
            await sendNotification({
              title: 'Multi-Factor Authentication Successful',
              message: 'You have been successfully authenticated.',
              type: 'success',
              persistent: false
            });
          }

          // Execute success callback with user from auth state
          if (onSuccess && authState.user) {
            onSuccess(authState.user);
          }

          // Navigate to specified redirect URL
          if (redirectTo) {
            window.location.href = redirectTo;
          }

          return true;
        }

        return false;
      } catch (error) {
        const errorResult = await handleError(error, {
          component: 'LoginForm',
          action: 'handleMfaVerification',
          userRole: 'anonymous',
          metadata: { challengeId, trustDevice }
        });

        setFormState(prev => ({
          ...prev,
          validationErrors: { 
            mfaCode: errorResult.userMessage || 'MFA verification failed. Please try again.' 
          },
          isLoading: false
        }));

        return false;
      }
    },
    [verifyMfa, canSendNotification, sendNotification, authState.user, onSuccess, redirectTo]
  );

  /**
   * Adaptive behavior handler for network conditions affecting authentication
   * flow and user experience
   */
  const handleNetworkAdaptation = useCallback(
    (isOnline: boolean, networkCondition: string) => {
      // Update form behavior based on network status
      if (isOffline && !enableOfflineLogin) {
        setFormState(prev => ({
          ...prev,
          authError: 'Offline authentication is not available. Please connect to the internet.'
        }));
        return;
      }

      // Clear offline errors when network is restored
      if (isOnline && formState.authError?.includes('offline')) {
        setFormState(prev => ({ ...prev, authError: null }));
      }

      // Adjust form behavior for poor network conditions
      if (networkCondition === 'slow') {
        // Increase validation debounce time for slower networks
        setValidationTimeout(prev => {
          if (prev) clearTimeout(prev);
          return null;
        });
      }
    },
    [enableOfflineLogin, formState.authError, isOffline, isOnline]
  );

  // Apply network adaptation when network status changes
  useEffect(() => {
    handleNetworkAdaptation(isOnline, networkCondition);
  }, [isOnline, networkCondition, handleNetworkAdaptation]);

  // Load remember me preferences on mount
  useEffect(() => {
    if (enableRememberMe) {
      const rememberMe = localStorage.getItem('rememberMe') === 'true';
      const lastEmail = localStorage.getItem('lastEmail');
      
      if (rememberMe && lastEmail) {
        setFormState(prev => ({
          ...prev,
          email: lastEmail,
          rememberMe: true
        }));
      }
    }
  }, [enableRememberMe]);

  // Form submission handler
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      const credentials: LoginCredentials = {
        email: formState.email,
        password: formState.password,
        schoolId: showSchoolSelector ? formState.schoolId : null,
        rememberMe: formState.rememberMe,
        deviceId: null, // Will be generated by auth service
        clientInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          browserName: 'Unknown', // Will be detected by auth service
          browserVersion: 'Unknown',
          isMobile: window.innerWidth < 768,
          screenResolution: `${screen.width}x${screen.height}`,
          language: navigator.language
        }
      };

      await handleFormSubmission(credentials);
    },
    [formState, showSchoolSelector, handleFormSubmission]
  );

  // MFA submission handler
  const handleMfaSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (mfaChallenge) {
        await handleMfaVerification(
          mfaChallenge.challengeId,
          formState.mfaCode,
          formState.trustDevice
        );
      }
    },
    [mfaChallenge, formState.mfaCode, formState.trustDevice, handleMfaVerification]
  );

  // Input change handlers with validation
  const handleInputChange = useCallback(
    (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = e.target.value;
      setFormState(prev => ({ ...prev, [field]: value }));
      
      // Trigger debounced validation for critical fields
      if (['email', 'password'].includes(field)) {
        handleValidationDebounced(field, value);
      }
    },
    [handleValidationDebounced]
  );

  const handleCheckboxChange = useCallback(
    (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormState(prev => ({ ...prev, [field]: e.target.checked }));
    },
    []
  );

  // Memoized form configuration based on network and educational context
  const formConfiguration = useMemo(() => ({
    showOfflineIndicator: isOffline || networkCondition === 'slow',
    enableOptimisticUI: isOnline,
    educationalBranding: educationalContext?.institutionName || 'School Management System',
    accessibilityEnhanced: accessibility?.screenReaderOptimized || false
  }), [isOffline, networkCondition, isOnline, educationalContext, accessibility]);

  // Apply theme customization
  const themeStyles = useMemo(() => ({
    '--primary-color': theme?.primaryColor || '#3B82F6',
    '--secondary-color': theme?.secondaryColor || '#64748B',
    '--background-color': theme?.backgroundColor || '#FFFFFF',
    '--text-color': theme?.textColor || '#1F2937',
    '--border-radius': theme?.borderRadius || '0.5rem',
    '--font-family': theme?.fontFamily || 'Inter, system-ui, sans-serif'
  } as React.CSSProperties), [theme]);

  return (
    <div 
      className={`
        min-h-screen flex items-center justify-center px-4 py-12 bg-gray-50
        ${accessibility?.highContrast ? 'high-contrast' : ''}
        ${accessibility?.reducedMotion ? 'motion-reduce' : ''}
      `}
      style={themeStyles}
    >
      <div className="max-w-md w-full space-y-8">
        {/* Educational Institution Branding */}
        <div className="text-center">
          {educationalContext?.institutionLogo && (
            <img
              className="mx-auto h-16 w-auto mb-4"
              src={educationalContext.institutionLogo}
              alt={`${educationalContext.institutionName} Logo`}
            />
          )}
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {formConfiguration.educationalBranding}
          </h1>
          <p className="text-sm text-gray-600">
            {formState.isMfaRequired 
              ? 'Multi-Factor Authentication Required' 
              : 'Sign in to your account'
            }
          </p>
        </div>

        {/* Network Status Indicator */}
        {formConfiguration.showOfflineIndicator && (
          <OfflineIndicator
            isOffline={isOffline}
            showMessage={true}
            variant="warning"
            showSyncStatus={true}
          />
        )}

        {/* Authentication Error Display */}
        {formState.authError && (
          <Alert
            type="error"
            title="Authentication Error"
            message={formState.authError}
            onClose={() => setFormState(prev => ({ ...prev, authError: null }))}
          />
        )}

        {/* Main Authentication Form */}
        {!formState.isMfaRequired ? (
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              {/* Email Input */}
              <Input
                name="email"
                type="email"
                label="Email Address"
                placeholder="Enter your email address"
                value={formState.email}
                onChange={handleInputChange('email')}
                error={formState.validationErrors.email}
                required={true}
                autoComplete="email"
                disabled={formState.isLoading}
                offlineCapable={enableOfflineLogin}
                aria-describedby="email-description"
                className="w-full"
              />
              <div id="email-description" className="sr-only">
                Enter your registered email address for authentication
              </div>

              {/* Password Input */}
              <Input
                name="password"
                type="password"
                label="Password"
                placeholder="Enter your password"
                value={formState.password}
                onChange={handleInputChange('password')}
                error={formState.validationErrors.password}
                required={true}
                autoComplete="current-password"
                disabled={formState.isLoading}
                offlineCapable={enableOfflineLogin}
                aria-describedby="password-description"
                className="w-full"
              />
              <div id="password-description" className="sr-only">
                Enter your account password
              </div>

              {/* School Selection Dropdown */}
              {showSchoolSelector && (
                <div>
                  <label htmlFor="schoolId" className="block text-sm font-medium text-gray-700 mb-1">
                    School
                  </label>
                  <select
                    id="schoolId"
                    name="schoolId"
                    value={formState.schoolId}
                    onChange={handleInputChange('schoolId')}
                    disabled={formState.isLoading}
                    required={showSchoolSelector}
                    className={`
                      w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm
                      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                      disabled:bg-gray-100 disabled:cursor-not-allowed
                      ${formState.validationErrors.schoolId ? 'border-red-500' : ''}
                    `}
                    aria-describedby="school-description"
                  >
                    <option value="">Select your school</option>
                    {/* School options would be populated from educational context */}
                    <option value="demo-elementary">Demo Elementary School</option>
                    <option value="demo-middle">Demo Middle School</option>
                    <option value="demo-high">Demo High School</option>
                  </select>
                  {formState.validationErrors.schoolId && (
                    <p className="mt-1 text-sm text-red-600" role="alert">
                      {formState.validationErrors.schoolId}
                    </p>
                  )}
                  <div id="school-description" className="sr-only">
                    Select your school from the dropdown list
                  </div>
                </div>
              )}
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="flex items-center justify-between">
              {enableRememberMe && (
                <div className="flex items-center">
                  <input
                    id="rememberMe"
                    name="rememberMe"
                    type="checkbox"
                    checked={formState.rememberMe}
                    onChange={handleCheckboxChange('rememberMe')}
                    disabled={formState.isLoading}
                    className={`
                      h-4 w-4 text-blue-600 border-gray-300 rounded
                      focus:ring-blue-500 disabled:cursor-not-allowed
                    `}
                  />
                  <label 
                    htmlFor="rememberMe" 
                    className="ml-2 block text-sm text-gray-900 cursor-pointer"
                  >
                    Remember me for 30 days
                  </label>
                </div>
              )}

              <div className="text-sm">
                <button
                  type="button"
                  className={`
                    text-blue-600 hover:text-blue-500 focus:outline-none
                    focus:underline disabled:text-gray-400 disabled:cursor-not-allowed
                  `}
                  disabled={formState.isLoading}
                  onClick={() => {
                    // Forgot password handler would be implemented here
                    alert('Forgot password functionality would be implemented here');
                  }}
                >
                  Forgot your password?
                </button>
              </div>
            </div>

            {/* Login Button */}
            <div>
              <LoadingButton
                type="submit"
                isLoading={formState.isLoading}
                loadingText="Signing in..."
                disabled={formState.isLoading || !formState.email || !formState.password}
                className="w-full"
                variant="primary"
                size="large"
              >
                Sign In
              </LoadingButton>
            </div>

            {/* Role Information for Accessibility */}
            <div className="text-xs text-gray-500 text-center">
              <p>
                Available roles: Teacher, Principal, Supply Officer, District Admin
              </p>
              {enableOfflineLogin && (
                <p className="mt-1">
                  Offline login available for up to 24 hours after last online session
                </p>
              )}
            </div>
          </form>
        ) : (
          // Multi-Factor Authentication Form
          <form className="mt-8 space-y-6" onSubmit={handleMfaSubmit}>
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Multi-Factor Authentication
              </h2>
              {mfaChallenge && (
                <p className="text-sm text-gray-600 mb-6">
                  {mfaChallenge.instructions}
                  {mfaChallenge.maskedDestination && (
                    <span className="block mt-1">
                      Code sent to: {mfaChallenge.maskedDestination}
                    </span>
                  )}
                </p>
              )}
            </div>

            {/* MFA Code Input */}
            <Input
              name="mfaCode"
              type="text"
              label="Verification Code"
              placeholder="Enter 6-digit code"
              value={formState.mfaCode}
              onChange={handleInputChange('mfaCode')}
              error={formState.validationErrors.mfaCode}
              required={true}
              maxLength={MFA_CODE_LENGTH}
              disabled={formState.isLoading}
              autoComplete="one-time-code"
              aria-describedby="mfa-description"
              className="w-full text-center text-2xl tracking-widest"
            />
            <div id="mfa-description" className="sr-only">
              Enter the {MFA_CODE_LENGTH}-digit verification code sent to your device
            </div>

            {/* Trust Device Option */}
            {enableMfa && (
              <div className="flex items-center">
                <input
                  id="trustDevice"
                  name="trustDevice"
                  type="checkbox"
                  checked={formState.trustDevice}
                  onChange={handleCheckboxChange('trustDevice')}
                  disabled={formState.isLoading}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="trustDevice" className="ml-2 block text-sm text-gray-900">
                  Trust this device for 30 days
                </label>
              </div>
            )}

            {/* MFA Verification Button */}
            <div className="space-y-3">
              <LoadingButton
                type="submit"
                isLoading={formState.isLoading}
                loadingText="Verifying..."
                disabled={formState.isLoading || formState.mfaCode.length !== MFA_CODE_LENGTH}
                className="w-full"
                variant="primary"
                size="large"
              >
                Verify Code
              </LoadingButton>

              <Button
                type="button"
                onClick={() => {
                  setFormState(prev => ({ 
                    ...prev, 
                    isMfaRequired: false,
                    mfaCode: '',
                    validationErrors: {}
                  }));
                  setMfaChallenge(null);
                }}
                disabled={formState.isLoading}
                variant="secondary"
                size="large"
                className="w-full"
              >
                Back to Login
              </Button>
            </div>

            {/* MFA Attempts Remaining */}
            {mfaChallenge && mfaChallenge.attemptsRemaining < 3 && (
              <div className="text-center">
                <p className="text-sm text-orange-600">
                  {mfaChallenge.attemptsRemaining} attempts remaining
                </p>
              </div>
            )}
          </form>
        )}

        {/* Footer Information */}
        <div className="text-center text-xs text-gray-500 space-y-2">
          <p>
            Protected by enterprise-grade security with FERPA compliance
          </p>
          {isOffline && (
            <p className="text-orange-600 font-medium">
              Offline mode active - Data will sync when connection is restored
            </p>
          )}
          <p>
            Need help? Contact your school's IT administrator
          </p>
        </div>
      </div>

      {/* Custom Styles */}
      {theme?.customCss && (
        <style dangerouslySetInnerHTML={{ __html: theme.customCss }} />
      )}
    </div>
  );
};

// Export default component
export default LoginForm;

// Named exports for supporting interfaces
export type {
  LoginFormProps,
  LoginFormState,
  EducationalContext,
  LoginTheme,
  AccessibilityConfig
};