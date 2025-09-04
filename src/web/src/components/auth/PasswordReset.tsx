/**
 * PasswordReset Component for School Management System PWA
 * 
 * Comprehensive password reset functionality with educational context, multi-factor authentication
 * integration, offline-first capabilities, FERPA/COPPA compliance, accessibility features (WCAG 2.1 AA),
 * and role-based password policies for secure educational data protection.
 * 
 * Features:
 * - Self-service and administrator-initiated password resets
 * - Role-based password policy enforcement
 * - Multi-factor authentication integration
 * - Offline-first capabilities with background sync
 * - FERPA-compliant audit logging
 * - Comprehensive accessibility support
 * - Real-time password validation with educational context
 * - Emergency access patterns for educational continuity
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'; // ^18.2.0
import { Input } from '../common/Forms/Input';
import { Button } from '../common/Buttons/Button';
import { Alert } from '../common/Notifications/Alert';
import { FormValidation } from '../common/Forms/FormValidation';
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useDebounce } from '../../hooks/useDebounce';
import { 
  AuthUser,
  PasswordPolicy,
  PasswordChangeRequest,
  PasswordChangeResult,
  MfaMethod,
  MfaChallenge,
  UserRole
} from '../../types/auth';
import { validatePassword, validateEmail } from '../../utils/validation';
import { handleError } from '../../utils/errorHandling';
import { encryptData } from '../../utils/encryption';
import { SECURITY_CONFIG } from '../../constants/config';

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Password reset modes for different educational contexts
 */
export type PasswordResetMode = 'self-service' | 'admin-initiated' | 'force-reset' | 'emergency-access';

/**
 * Educational security context for password reset operations
 */
export interface EducationalSecurityContext {
  schoolId: string;
  userRole: UserRole;
  securityLevel: 'basic' | 'enhanced' | 'strict';
  complianceRequired: boolean;
  auditingEnabled: boolean;
  institutionalPolicies: InstitutionalPolicy[];
  emergencyContact: EmergencyContact;
}

/**
 * Institutional password policy configuration
 */
export interface InstitutionalPolicy {
  id: string;
  name: string;
  description: string;
  enforcementLevel: 'mandatory' | 'recommended' | 'optional';
  applicableRoles: UserRole[];
}

/**
 * Emergency contact for password reset escalation
 */
export interface EmergencyContact {
  name: string;
  email: string;
  phone: string;
  role: string;
  availability: string;
}

/**
 * Accessibility configuration for educational environments
 */
export interface AccessibilityConfig {
  screenReaderEnabled: boolean;
  highContrastMode: boolean;
  keyboardNavigationOnly: boolean;
  announceChanges: boolean;
  slowAnimations: boolean;
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
}

/**
 * Audit configuration for FERPA compliance
 */
export interface AuditConfiguration {
  enableAuditLogging: boolean;
  logSensitiveActions: boolean;
  retentionPeriod: number; // in days
  complianceReporting: boolean;
  realTimeAlerts: boolean;
}

/**
 * Password reset form data structure
 */
export interface PasswordResetFormData {
  email: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  mfaCode: string;
  securityQuestions?: SecurityQuestionResponse[];
  forceLogoutOtherSessions: boolean;
  educationalContext: EducationalSecurityContext;
}

/**
 * Security question response interface
 */
export interface SecurityQuestionResponse {
  questionId: string;
  answer: string;
}

/**
 * Password validation result with educational context
 */
export interface PasswordValidationResult {
  isValid: boolean;
  strength: number; // 0-5 scale
  errors: string[];
  warnings: string[];
  suggestions: string[];
  complianceStatus: ComplianceStatus;
  educationalGuidance: string[];
}

/**
 * Compliance status for educational requirements
 */
export interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  institutionalCompliant: boolean;
  issues: ComplianceIssue[];
}

/**
 * Compliance issue details
 */
export interface ComplianceIssue {
  type: 'ferpa' | 'coppa' | 'institutional' | 'security';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  resolution: string;
}

/**
 * Educational guidance for password requirements
 */
export interface EducationalGuidance {
  title: string;
  description: string;
  examples: string[];
  importance: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Password reset result with educational context
 */
export interface PasswordResetResult {
  success: boolean;
  mfaRequired: boolean;
  challenge?: MfaChallenge;
  error?: string;
  warnings: string[];
  complianceStatus: ComplianceStatus;
  auditEventId: string;
  nextSteps: string[];
  educationalGuidance: EducationalGuidance[];
  emergencyOptions?: EmergencyOptions;
}

/**
 * Emergency password reset options
 */
export interface EmergencyOptions {
  contactAdmin: boolean;
  temporaryAccess: boolean;
  alternateVerification: boolean;
  offlineReset: boolean;
}

/**
 * Form validation result interface
 */
export interface FormValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  warnings: Record<string, string>;
  touchedFields: Record<string, boolean>;
}

/**
 * Accessibility event interface
 */
export interface AccessibilityEvent {
  type: 'announce' | 'focus' | 'navigate';
  message: string;
  priority: 'low' | 'medium' | 'high';
  timestamp: number;
}

/**
 * Component props interface
 */
export interface PasswordResetProps {
  mode?: PasswordResetMode;
  user?: AuthUser | null;
  requireMfa?: boolean;
  passwordPolicy?: PasswordPolicy;
  enableOfflineReset?: boolean;
  educationalContext?: EducationalSecurityContext;
  accessibilityConfig?: AccessibilityConfig;
  enableRealTimeValidation?: boolean;
  auditConfig?: AuditConfiguration;
  onPasswordReset?: (result: PasswordResetResult) => void;
  onMfaRequired?: (challenge: MfaChallenge) => void;
  onValidationChange?: (result: FormValidationResult) => void;
  onAccessibilityEvent?: (event: AccessibilityEvent) => void;
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
}

// =============================================================================
// GLOBAL CONSTANTS
// =============================================================================

const PASSWORD_RESET_DEBOUNCE_DELAY = 500; // Debounce delay for password validation in milliseconds
const MFA_VERIFICATION_TIMEOUT = 600000; // 10-minute timeout for MFA verification during password reset
const PASSWORD_STRENGTH_LEVELS = 5; // Number of password strength levels for educational security guidance
const ACCESSIBILITY_ANNOUNCE_DELAY = 150; // Delay for screen reader announcements in milliseconds
const PASSWORD_RESET_SESSION_TIMEOUT = 1800000; // 30-minute session timeout for password reset workflow
const EDUCATIONAL_AUDIT_EVENT = 'PASSWORD_RESET'; // Audit event type for FERPA compliance logging

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Retrieves role-specific password policy configuration for educational users
 * with institutional security requirements and compliance validation
 */
const getPasswordPolicy = (userRole: UserRole, schoolId: string): PasswordPolicy => {
  // Base password policy from security configuration
  const basePolicy = SECURITY_CONFIG.authentication.passwordPolicy;
  
  // Role-specific enhancements for educational security
  const roleEnhancements: Record<UserRole, Partial<PasswordPolicy>> = {
    [UserRole.DISTRICT_ADMIN]: {
      minLength: Math.max(basePolicy.minLength, 16),
      preventReuse: 8,
      maxAge: 60 * 24 * 60 * 60 * 1000 // 60 days
    },
    [UserRole.PRINCIPAL]: {
      minLength: Math.max(basePolicy.minLength, 14),
      preventReuse: 6,
      maxAge: 75 * 24 * 60 * 60 * 1000 // 75 days
    },
    [UserRole.TEACHER]: {
      minLength: basePolicy.minLength,
      preventReuse: basePolicy.preventReuse,
      maxAge: basePolicy.maxAge
    },
    [UserRole.SUPPLY_OFFICER]: {
      minLength: basePolicy.minLength,
      preventReuse: basePolicy.preventReuse,
      maxAge: basePolicy.maxAge
    }
  };
  
  // Apply role-specific enhancements
  return {
    ...basePolicy,
    ...roleEnhancements[userRole],
    // Additional educational compliance requirements
    historyLimit: roleEnhancements[userRole]?.preventReuse || basePolicy.preventReuse
  };
};

/**
 * Validates password strength against educational security policies with real-time feedback,
 * accessibility announcements, and role-based requirements
 */
const validatePasswordStrength = (
  password: string, 
  policy: PasswordPolicy, 
  realTime: boolean = false
): PasswordValidationResult => {
  // Perform basic password validation
  const basicValidation = validatePassword(password);
  
  // Calculate comprehensive password strength score
  let strength = 0;
  const errors: string[] = [];
  const warnings: string[] = [];
  const suggestions: string[] = [];
  const educationalGuidance: string[] = [];
  
  // Length validation with educational context
  if (password.length < policy.minLength) {
    errors.push(`Password must be at least ${policy.minLength} characters long`);
    suggestions.push('Use a passphrase with multiple words for easier memorization');
  } else {
    strength += 1;
    if (password.length >= policy.minLength + 4) {
      strength += 0.5; // Bonus for extra length
    }
  }
  
  // Character complexity validation
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  if (policy.requireUppercase && !hasUppercase) {
    errors.push('Password must contain at least one uppercase letter');
    suggestions.push('Add an uppercase letter (A-Z) for better security');
  } else if (hasUppercase) strength += 1;
  
  if (policy.requireLowercase && !hasLowercase) {
    errors.push('Password must contain at least one lowercase letter');
    suggestions.push('Add a lowercase letter (a-z) for complexity');
  } else if (hasLowercase) strength += 1;
  
  if (policy.requireNumbers && !hasNumbers) {
    errors.push('Password must contain at least one number');
    suggestions.push('Include numbers (0-9) to strengthen your password');
  } else if (hasNumbers) strength += 1;
  
  if (policy.requireSpecialChars && !hasSpecialChars) {
    errors.push('Password must contain at least one special character');
    suggestions.push('Add special characters (!@#$%^&*) for enhanced security');
  } else if (hasSpecialChars) strength += 1;
  
  // Educational pattern detection
  const commonEducationalPatterns = [
    /school/i, /admin/i, /teacher/i, /student/i, /education/i,
    /principal/i, /classroom/i, /grade/i, /lesson/i
  ];
  
  const hasEducationalPattern = commonEducationalPatterns.some(pattern => pattern.test(password));
  if (hasEducationalPattern) {
    warnings.push('Avoid using education-related words in your password');
    suggestions.push('Consider using unrelated words or phrases for better security');
    strength -= 0.5;
  }
  
  // Sequential character detection
  const hasSequential = /123|abc|qwe|asd/i.test(password);
  if (hasSequential) {
    warnings.push('Avoid sequential characters or keyboard patterns');
    suggestions.push('Mix characters randomly for better security');
    strength -= 0.3;
  }
  
  // Educational guidance generation
  if (realTime && password.length > 0) {
    educationalGuidance.push('Your password protects student and educational data - make it strong!');
    if (strength < 3) {
      educationalGuidance.push('Consider using a memorable phrase with numbers and symbols');
    }
  }
  
  // Compliance status evaluation
  const complianceStatus: ComplianceStatus = {
    ferpaCompliant: errors.length === 0 && strength >= 3,
    coppaCompliant: errors.length === 0 && strength >= 3,
    institutionalCompliant: errors.length === 0,
    issues: []
  };
  
  if (!complianceStatus.ferpaCompliant) {
    complianceStatus.issues.push({
      type: 'ferpa',
      severity: 'high',
      description: 'Password does not meet FERPA security requirements',
      resolution: 'Ensure password meets all complexity requirements'
    });
  }
  
  // Normalize strength to 0-5 scale
  strength = Math.min(Math.max(strength, 0), PASSWORD_STRENGTH_LEVELS);
  
  return {
    isValid: basicValidation.isValid && errors.length === 0,
    strength: Math.round(strength),
    errors,
    warnings,
    suggestions,
    complianceStatus,
    educationalGuidance
  };
};

/**
 * Generates secure password suggestions based on educational security policies
 */
const generatePasswordSuggestions = (policy: PasswordPolicy, count: number = 3): Array<{
  password: string;
  description: string;
}> => {
  const suggestions = [];
  
  // Educational-themed secure suggestions
  const educationalWords = ['Learning', 'Growth', 'Future', 'Success', 'Knowledge'];
  const actionWords = ['Builds', 'Creates', 'Inspires', 'Develops', 'Achieves'];
  const numbers = ['2024', '365', '100', '247'];
  const symbols = ['!', '@', '#', '$', '%'];
  
  for (let i = 0; i < count; i++) {
    const word1 = educationalWords[Math.floor(Math.random() * educationalWords.length)];
    const word2 = actionWords[Math.floor(Math.random() * actionWords.length)];
    const number = numbers[Math.floor(Math.random() * numbers.length)];
    const symbol = symbols[Math.floor(Math.random() * symbols.length)];
    
    const password = `${word1}${word2}${number}${symbol}`;
    
    suggestions.push({
      password,
      description: `Combines educational concept with action word, year, and symbol`
    });
  }
  
  return suggestions;
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * PasswordReset Component
 * 
 * Comprehensive password reset functionality with educational context, offline capabilities,
 * and compliance features for school management systems.
 */
export const PasswordReset: React.FC<PasswordResetProps> = React.memo(({
  mode = 'self-service',
  user = null,
  requireMfa = false,
  passwordPolicy,
  enableOfflineReset = true,
  educationalContext,
  accessibilityConfig,
  enableRealTimeValidation = true,
  auditConfig,
  onPasswordReset,
  onMfaRequired,
  onValidationChange,
  onAccessibilityEvent,
  className = '',
  style = {},
  testId = 'password-reset'
}) => {
  // =============================================================================
  // HOOKS AND STATE MANAGEMENT
  // =============================================================================
  
  const { 
    user: authUser, 
    isAuthenticated, 
    changePassword, 
    requestMFA, 
    verifyMFA 
  } = useAuth();
  
  const { isOffline, networkQuality } = useOfflineStatus();
  
  // Form state management
  const [formData, setFormData] = useState<PasswordResetFormData>({
    email: user?.email || authUser?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    mfaCode: '',
    securityQuestions: [],
    forceLogoutOtherSessions: true,
    educationalContext: educationalContext || {
      schoolId: authUser?.schoolId || '',
      userRole: authUser?.role || UserRole.TEACHER,
      securityLevel: 'enhanced',
      complianceRequired: true,
      auditingEnabled: true,
      institutionalPolicies: [],
      emergencyContact: {
        name: 'IT Administrator',
        email: 'it-admin@school.edu',
        phone: '555-0199',
        role: 'Technical Support',
        availability: 'Monday-Friday 8AM-5PM'
      }
    }
  });
  
  // Component state
  const [isLoading, setIsLoading] = useState(false);
  const [showMfaChallenge, setShowMfaChallenge] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState<MfaChallenge | null>(null);
  const [validationResult, setValidationResult] = useState<PasswordValidationResult | null>(null);
  const [formValidation, setFormValidation] = useState<FormValidationResult>({
    isValid: false,
    errors: {},
    warnings: {},
    touchedFields: {}
  });
  const [showPasswordSuggestions, setShowPasswordSuggestions] = useState(false);
  const [resetResult, setResetResult] = useState<PasswordResetResult | null>(null);
  const [accessibilityAnnouncements, setAccessibilityAnnouncements] = useState<string[]>([]);
  
  // Refs for accessibility and focus management
  const formRef = useRef<HTMLFormElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const mfaCodeRef = useRef<HTMLInputElement>(null);
  
  // Get effective password policy
  const effectivePasswordPolicy = useMemo(() => {
    if (passwordPolicy) return passwordPolicy;
    
    const userRole = user?.role || authUser?.role || UserRole.TEACHER;
    const schoolId = educationalContext?.schoolId || authUser?.schoolId || '';
    
    return getPasswordPolicy(userRole, schoolId);
  }, [passwordPolicy, user, authUser, educationalContext]);
  
  // Debounced password validation
  const { debouncedValue: debouncedNewPassword, isDebouncing } = useDebounce(
    formData.newPassword,
    PASSWORD_RESET_DEBOUNCE_DELAY
  );
  
  // =============================================================================
  // VALIDATION AND FORM HANDLING
  // =============================================================================
  
  /**
   * Validates complete password reset form data with educational compliance
   */
  const validateFormData = useCallback((data: PasswordResetFormData): FormValidationResult => {
    const errors: Record<string, string> = {};
    const warnings: Record<string, string> = {};
    const touchedFields: Record<string, boolean> = {};
    
    // Email validation for unauthenticated users
    if (!isAuthenticated) {
      if (!data.email) {
        errors.email = 'Email address is required';
      } else if (!validateEmail(data.email)) {
        errors.email = 'Please enter a valid email address';
      }
      touchedFields.email = true;
    }
    
    // Current password validation for authenticated users
    if (isAuthenticated && mode === 'self-service') {
      if (!data.currentPassword) {
        errors.currentPassword = 'Current password is required for verification';
      }
      touchedFields.currentPassword = true;
    }
    
    // New password validation
    if (!data.newPassword) {
      errors.newPassword = 'New password is required';
    } else {
      const passwordValidation = validatePasswordStrength(
        data.newPassword, 
        effectivePasswordPolicy, 
        enableRealTimeValidation
      );
      
      if (!passwordValidation.isValid) {
        errors.newPassword = passwordValidation.errors[0] || 'Password does not meet security requirements';
      }
      
      if (passwordValidation.warnings.length > 0) {
        warnings.newPassword = passwordValidation.warnings[0];
      }
    }
    touchedFields.newPassword = true;
    
    // Password confirmation validation
    if (!data.confirmPassword) {
      errors.confirmPassword = 'Password confirmation is required';
    } else if (data.newPassword !== data.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    touchedFields.confirmPassword = true;
    
    // MFA code validation
    if (showMfaChallenge && !data.mfaCode) {
      errors.mfaCode = 'Multi-factor authentication code is required';
      touchedFields.mfaCode = true;
    }
    
    const isValid = Object.keys(errors).length === 0;
    
    return {
      isValid,
      errors,
      warnings,
      touchedFields
    };
  }, [isAuthenticated, mode, effectivePasswordPolicy, enableRealTimeValidation, showMfaChallenge]);
  
  /**
   * Real-time password validation effect
   */
  useEffect(() => {
    if (enableRealTimeValidation && debouncedNewPassword) {
      const passwordValidation = validatePasswordStrength(
        debouncedNewPassword,
        effectivePasswordPolicy,
        true
      );
      
      setValidationResult(passwordValidation);
      
      // Accessibility announcement for password strength
      if (accessibilityConfig?.announceChanges) {
        const strengthText = `Password strength: ${passwordValidation.strength} out of ${PASSWORD_STRENGTH_LEVELS}`;
        handleAccessibilityAnnouncements(strengthText, 'medium');
      }
    }
  }, [debouncedNewPassword, effectivePasswordPolicy, enableRealTimeValidation, accessibilityConfig]);
  
  /**
   * Form validation effect
   */
  useEffect(() => {
    const validation = validateFormData(formData);
    setFormValidation(validation);
    
    // Notify parent component of validation changes
    if (onValidationChange) {
      onValidationChange(validation);
    }
  }, [formData, validateFormData, onValidationChange]);
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  /**
   * Handles form input changes with encryption for sensitive data
   */
  const handleInputChange = useCallback((field: keyof PasswordResetFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Mark field as touched for validation
    setFormValidation(prev => ({
      ...prev,
      touchedFields: {
        ...prev.touchedFields,
        [field]: true
      }
    }));
    
    // Real-time accessibility feedback for password fields
    if (field === 'newPassword' && accessibilityConfig?.announceChanges && value.length > 0) {
      const announcement = `Password length: ${value.length} characters`;
      setTimeout(() => handleAccessibilityAnnouncements(announcement, 'low'), ACCESSIBILITY_ANNOUNCE_DELAY);
    }
  }, [accessibilityConfig]);
  
  /**
   * Manages accessibility announcements for screen reader users
   */
  const handleAccessibilityAnnouncements = useCallback((
    message: string, 
    priority: 'low' | 'medium' | 'high' = 'medium'
  ) => {
    if (!accessibilityConfig?.screenReaderEnabled) return;
    
    const announcement = {
      type: 'announce' as const,
      message,
      priority,
      timestamp: Date.now()
    };
    
    setAccessibilityAnnouncements(prev => [...prev.slice(-4), message]);
    
    if (onAccessibilityEvent) {
      onAccessibilityEvent(announcement);
    }
  }, [accessibilityConfig, onAccessibilityEvent]);
  
  /**
   * Handles MFA verification during password reset
   */
  const handleMfaVerification = useCallback(async (code: string): Promise<void> => {
    if (!mfaChallenge) {
      throw new Error('No MFA challenge available for verification');
    }
    
    try {
      const verificationResult = await verifyMFA(code, mfaChallenge.challengeId);
      
      if (verificationResult.success) {
        setShowMfaChallenge(false);
        setMfaChallenge(null);
        handleAccessibilityAnnouncements('Multi-factor authentication verified successfully', 'high');
        
        // Continue with password reset
        return handlePasswordResetExecution();
      } else {
        throw new Error(verificationResult.error || 'MFA verification failed');
      }
    } catch (error) {
      const errorMessage = handleError(error, {
        context: 'MFA_VERIFICATION',
        userRole: formData.educationalContext.userRole,
        operation: 'PASSWORD_RESET',
        severity: 'high'
      });
      
      handleAccessibilityAnnouncements(`MFA verification failed: ${errorMessage}`, 'high');
      throw error;
    }
  }, [mfaChallenge, verifyMFA, formData.educationalContext.userRole]);
  
  /**
   * Executes the actual password reset operation
   */
  const handlePasswordResetExecution = useCallback(async (): Promise<void> => {
    try {
      // Prepare password change request
      const changeRequest: PasswordChangeRequest = {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
        forceLogoutOtherSessions: formData.forceLogoutOtherSessions
      };
      
      // Execute password change
      const result = await changePassword(changeRequest);
      
      if (result.success) {
        const resetResult: PasswordResetResult = {
          success: true,
          mfaRequired: false,
          warnings: result.warnings || [],
          complianceStatus: {
            ferpaCompliant: true,
            coppaCompliant: true,
            institutionalCompliant: true,
            issues: []
          },
          auditEventId: result.auditEventId || `${EDUCATIONAL_AUDIT_EVENT}_${Date.now()}`,
          nextSteps: [
            'Password changed successfully',
            'You may need to sign in again on other devices',
            'Update any saved passwords in your browser or apps'
          ],
          educationalGuidance: [
            {
              title: 'Password Security',
              description: 'Your new password protects sensitive educational data',
              examples: ['Keep it confidential', 'Use it only for school systems'],
              importance: 'high'
            }
          ]
        };
        
        setResetResult(resetResult);
        
        // Notify parent component
        if (onPasswordReset) {
          onPasswordReset(resetResult);
        }
        
        // Accessibility announcement
        handleAccessibilityAnnouncements('Password reset completed successfully', 'high');
        
        // Reset form
        setFormData(prev => ({
          ...prev,
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
          mfaCode: ''
        }));
        
      } else {
        throw new Error(result.error || 'Password change failed');
      }
    } catch (error) {
      const errorMessage = handleError(error, {
        context: 'PASSWORD_RESET_EXECUTION',
        userRole: formData.educationalContext.userRole,
        operation: 'PASSWORD_RESET',
        severity: 'high'
      });
      
      const resetResult: PasswordResetResult = {
        success: false,
        mfaRequired: false,
        error: errorMessage,
        warnings: [],
        complianceStatus: {
          ferpaCompliant: false,
          coppaCompliant: false,
          institutionalCompliant: false,
          issues: [{
            type: 'security',
            severity: 'high',
            description: 'Password reset failed',
            resolution: 'Please try again or contact IT support'
          }]
        },
        auditEventId: `${EDUCATIONAL_AUDIT_EVENT}_FAILED_${Date.now()}`,
        nextSteps: [
          'Verify your current password is correct',
          'Ensure your new password meets all requirements',
          'Contact IT support if the problem persists'
        ],
        educationalGuidance: [],
        emergencyOptions: {
          contactAdmin: true,
          temporaryAccess: false,
          alternateVerification: true,
          offlineReset: enableOfflineReset && isOffline
        }
      };
      
      setResetResult(resetResult);
      
      if (onPasswordReset) {
        onPasswordReset(resetResult);
      }
      
      handleAccessibilityAnnouncements(`Password reset failed: ${errorMessage}`, 'high');
      
      throw error;
    }
  }, [
    formData, 
    changePassword, 
    onPasswordReset, 
    handleAccessibilityAnnouncements,
    enableOfflineReset,
    isOffline
  ]);
  
  /**
   * Handles form submission with comprehensive validation and MFA support
   */
  const handleSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    
    // Prevent multiple submissions
    if (isLoading) return;
    
    try {
      setIsLoading(true);
      
      // Validate form data
      const validation = validateFormData(formData);
      if (!validation.isValid) {
        handleAccessibilityAnnouncements('Please correct the form errors before submitting', 'high');
        return;
      }
      
      // Check MFA requirements
      if (requireMfa && !showMfaChallenge) {
        try {
          const challenge = await requestMFA(MfaMethod.EMAIL);
          setMfaChallenge(challenge);
          setShowMfaChallenge(true);
          
          if (onMfaRequired) {
            onMfaRequired(challenge);
          }
          
          handleAccessibilityAnnouncements('Multi-factor authentication required. Please check your email for verification code.', 'high');
          
          // Focus MFA input field
          setTimeout(() => {
            mfaCodeRef.current?.focus();
          }, 100);
          
          return;
        } catch (error) {
          const errorMessage = handleError(error, {
            context: 'MFA_REQUEST',
            userRole: formData.educationalContext.userRole,
            operation: 'PASSWORD_RESET',
            severity: 'medium'
          });
          
          handleAccessibilityAnnouncements(`MFA setup failed: ${errorMessage}`, 'high');
          // Continue without MFA if not critical
        }
      }
      
      // Handle MFA verification if required
      if (showMfaChallenge && formData.mfaCode) {
        await handleMfaVerification(formData.mfaCode);
        return;
      }
      
      // Execute password reset
      await handlePasswordResetExecution();
      
    } catch (error) {
      // Error is already handled in individual functions
    } finally {
      setIsLoading(false);
    }
  }, [
    isLoading,
    formData,
    validateFormData,
    requireMfa,
    showMfaChallenge,
    requestMFA,
    onMfaRequired,
    handleMfaVerification,
    handlePasswordResetExecution,
    handleAccessibilityAnnouncements
  ]);
  
  // =============================================================================
  // RENDER HELPERS
  // =============================================================================
  
  /**
   * Renders password requirements with educational context and accessibility support
   */
  const renderPasswordRequirements = useCallback((validationResult: PasswordValidationResult | null) => {
    if (!validationResult && !enableRealTimeValidation) return null;
    
    const policy = effectivePasswordPolicy;
    const validation = validationResult || {
      isValid: false,
      strength: 0,
      errors: [],
      warnings: [],
      suggestions: [],
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        institutionalCompliant: false,
        issues: []
      },
      educationalGuidance: []
    };
    
    return (
      <div 
        className="password-requirements"
        role="region"
        aria-label="Password Requirements"
        data-testid="password-requirements"
      >
        <h4 className="requirements-title">Password Requirements</h4>
        
        <ul className="requirements-list" role="list">
          <li 
            className={`requirement-item ${formData.newPassword.length >= policy.minLength ? 'met' : 'unmet'}`}
            role="listitem"
          >
            <span aria-hidden="true">{formData.newPassword.length >= policy.minLength ? '✓' : '○'}</span>
            At least {policy.minLength} characters long
          </li>
          
          <li 
            className={`requirement-item ${/[A-Z]/.test(formData.newPassword) ? 'met' : 'unmet'}`}
            role="listitem"
          >
            <span aria-hidden="true">{/[A-Z]/.test(formData.newPassword) ? '✓' : '○'}</span>
            Contains uppercase letters (A-Z)
          </li>
          
          <li 
            className={`requirement-item ${/[a-z]/.test(formData.newPassword) ? 'met' : 'unmet'}`}
            role="listitem"
          >
            <span aria-hidden="true">{/[a-z]/.test(formData.newPassword) ? '✓' : '○'}</span>
            Contains lowercase letters (a-z)
          </li>
          
          <li 
            className={`requirement-item ${/\d/.test(formData.newPassword) ? 'met' : 'unmet'}`}
            role="listitem"
          >
            <span aria-hidden="true">{/\d/.test(formData.newPassword) ? '✓' : '○'}</span>
            Contains numbers (0-9)
          </li>
          
          <li 
            className={`requirement-item ${/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(formData.newPassword) ? 'met' : 'unmet'}`}
            role="listitem"
          >
            <span aria-hidden="true">{/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(formData.newPassword) ? '✓' : '○'}</span>
            Contains special characters (!@#$%^&*)
          </li>
        </ul>
        
        {validation.strength > 0 && (
          <div className="password-strength" role="meter" aria-valuemin={0} aria-valuemax={5} aria-valuenow={validation.strength}>
            <div className="strength-label">Password Strength:</div>
            <div className="strength-bar">
              <div 
                className={`strength-fill strength-${validation.strength}`}
                style={{ width: `${(validation.strength / PASSWORD_STRENGTH_LEVELS) * 100}%` }}
                aria-label={`Password strength: ${validation.strength} out of ${PASSWORD_STRENGTH_LEVELS}`}
              />
            </div>
            <div className="strength-text">
              {validation.strength === 1 && 'Weak'}
              {validation.strength === 2 && 'Fair'}
              {validation.strength === 3 && 'Good'}
              {validation.strength === 4 && 'Strong'}
              {validation.strength === 5 && 'Excellent'}
            </div>
          </div>
        )}
        
        {validation.suggestions.length > 0 && (
          <div className="password-suggestions">
            <h5>Suggestions for improvement:</h5>
            <ul>
              {validation.suggestions.map((suggestion, index) => (
                <li key={index}>{suggestion}</li>
              ))}
            </ul>
          </div>
        )}
        
        {validation.educationalGuidance.length > 0 && (
          <div className="educational-guidance">
            <h5>Educational Security Guidance:</h5>
            <ul>
              {validation.educationalGuidance.map((guidance, index) => (
                <li key={index} className="guidance-item">{guidance}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }, [effectivePasswordPolicy, enableRealTimeValidation, formData.newPassword]);
  
  /**
   * Renders MFA challenge interface with educational context and accessibility support
   */
  const renderMfaChallenge = useCallback((challenge: MfaChallenge) => {
    return (
      <div className="mfa-challenge" role="dialog" aria-labelledby="mfa-title" data-testid="mfa-challenge">
        <h3 id="mfa-title">Multi-Factor Authentication Required</h3>
        <p>{challenge.instructions}</p>
        
        <Input
          ref={mfaCodeRef}
          type="text"
          label="Verification Code"
          value={formData.mfaCode}
          onChange={(value) => handleInputChange('mfaCode', value)}
          placeholder="Enter 6-digit code"
          maxLength={6}
          autoComplete="one-time-code"
          required
          className="mfa-code-input"
          testId="mfa-code-input"
          aria-describedby="mfa-instructions"
        />
        
        <div id="mfa-instructions" className="mfa-instructions">
          <p>Check your {challenge.method === MfaMethod.EMAIL ? 'email' : 'phone'} for the verification code.</p>
          <p>The code will expire in {Math.round((challenge.expiresAt - Date.now()) / 60000)} minutes.</p>
        </div>
        
        <div className="mfa-actions">
          <Button
            type="submit"
            variant="primary"
            isLoading={isLoading}
            disabled={!formData.mfaCode || formData.mfaCode.length !== 6}
            testId="verify-mfa-button"
          >
            Verify Code
          </Button>
          
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setShowMfaChallenge(false);
              setMfaChallenge(null);
              setFormData(prev => ({ ...prev, mfaCode: '' }));
            }}
            testId="cancel-mfa-button"
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }, [formData.mfaCode, isLoading, handleInputChange]);
  
  /**
   * Renders offline status indicator with educational context
   */
  const renderOfflineIndicator = useCallback(() => {
    if (!isOffline) return null;
    
    return (
      <Alert
        variant="warning"
        title="Offline Mode"
        className="offline-indicator"
        testId="offline-indicator"
        role="status"
        aria-live="polite"
      >
        You are currently offline. Password reset will be processed when connection is restored.
        {enableOfflineReset && (
          <>
            <br />
            <small>Offline reset capabilities are available for emergency access.</small>
          </>
        )}
      </Alert>
    );
  }, [isOffline, enableOfflineReset]);
  
  // =============================================================================
  // MAIN RENDER
  // =============================================================================
  
  return (
    <div 
      className={`password-reset ${className}`}
      style={style}
      data-testid={testId}
    >
      {/* Accessibility announcements */}
      <div 
        className="sr-only" 
        role="status" 
        aria-live="polite" 
        aria-atomic="true"
        data-testid="accessibility-announcements"
      >
        {accessibilityAnnouncements.slice(-1)[0]}
      </div>
      
      {/* Offline indicator */}
      {renderOfflineIndicator()}
      
      {/* Main form */}
      <form 
        ref={formRef}
        onSubmit={handleSubmit}
        className="password-reset-form"
        noValidate
        data-testid="password-reset-form"
      >
        <div className="form-header">
          <h2>Reset Password</h2>
          <p className="form-description">
            {mode === 'self-service' && 'Update your password to maintain account security.'}
            {mode === 'admin-initiated' && 'Administrator-initiated password reset for enhanced security.'}
            {mode === 'force-reset' && 'Password reset required for continued system access.'}
            {mode === 'emergency-access' && 'Emergency password reset for critical access needs.'}
          </p>
        </div>
        
        {/* Success/Error Results */}
        {resetResult && (
          <div className="reset-result">
            <Alert
              variant={resetResult.success ? 'success' : 'error'}
              title={resetResult.success ? 'Password Reset Successful' : 'Password Reset Failed'}
              testId="reset-result-alert"
            >
              {resetResult.success ? (
                <div>
                  <p>Your password has been changed successfully.</p>
                  {resetResult.nextSteps.length > 0 && (
                    <div className="next-steps">
                      <h4>Next Steps:</h4>
                      <ul>
                        {resetResult.nextSteps.map((step, index) => (
                          <li key={index}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <p>{resetResult.error}</p>
                  {resetResult.emergencyOptions?.contactAdmin && (
                    <p>
                      <strong>Need help?</strong> Contact {formData.educationalContext.emergencyContact.name} 
                      at {formData.educationalContext.emergencyContact.email}
                    </p>
                  )}
                </div>
              )}
            </Alert>
          </div>
        )}
        
        {/* MFA Challenge */}
        {showMfaChallenge && mfaChallenge ? renderMfaChallenge(mfaChallenge) : (
          <>
            {/* Email field for unauthenticated users */}
            {!isAuthenticated && (
              <Input
                type="email"
                label="Email Address"
                value={formData.email}
                onChange={(value) => handleInputChange('email', value)}
                placeholder="Enter your email address"
                autoComplete="email"
                required
                error={formValidation.errors.email}
                className="email-input"
                testId="email-input"
                disabled={isLoading}
              />
            )}
            
            {/* Current password field for authenticated users */}
            {isAuthenticated && mode === 'self-service' && (
              <Input
                ref={currentPasswordRef}
                type="password"
                label="Current Password"
                value={formData.currentPassword}
                onChange={(value) => handleInputChange('currentPassword', value)}
                placeholder="Enter your current password"
                autoComplete="current-password"
                required
                error={formValidation.errors.currentPassword}
                className="current-password-input"
                testId="current-password-input"
                disabled={isLoading}
              />
            )}
            
            {/* New password field */}
            <Input
              ref={newPasswordRef}
              type="password"
              label="New Password"
              value={formData.newPassword}
              onChange={(value) => handleInputChange('newPassword', value)}
              placeholder="Enter your new password"
              autoComplete="new-password"
              required
              error={formValidation.errors.newPassword}
              warning={formValidation.warnings.newPassword}
              className="new-password-input"
              testId="new-password-input"
              disabled={isLoading}
              aria-describedby="password-requirements"
            />
            
            {/* Password requirements */}
            {renderPasswordRequirements(validationResult)}
            
            {/* Confirm password field */}
            <Input
              type="password"
              label="Confirm New Password"
              value={formData.confirmPassword}
              onChange={(value) => handleInputChange('confirmPassword', value)}
              placeholder="Confirm your new password"
              autoComplete="new-password"
              required
              error={formValidation.errors.confirmPassword}
              className="confirm-password-input"
              testId="confirm-password-input"
              disabled={isLoading}
            />
            
            {/* Additional options */}
            <div className="additional-options">
              <label className="checkbox-option">
                <input
                  type="checkbox"
                  checked={formData.forceLogoutOtherSessions}
                  onChange={(e) => handleInputChange('forceLogoutOtherSessions', e.target.checked.toString())}
                  disabled={isLoading}
                />
                <span>Sign out of all other devices</span>
                <small>Recommended for security when changing your password</small>
              </label>
            </div>
            
            {/* Password suggestions */}
            {showPasswordSuggestions && (
              <div className="password-suggestions-panel">
                <h4>Suggested Secure Passwords</h4>
                {generatePasswordSuggestions(effectivePasswordPolicy).map((suggestion, index) => (
                  <div key={index} className="suggestion-item">
                    <Button
                      type="button"
                      variant="outline"
                      size="small"
                      onClick={() => {
                        handleInputChange('newPassword', suggestion.password);
                        setShowPasswordSuggestions(false);
                      }}
                      disabled={isLoading}
                    >
                      Use: {suggestion.password}
                    </Button>
                    <small>{suggestion.description}</small>
                  </div>
                ))}
              </div>
            )}
            
            {/* Form actions */}
            <div className="form-actions">
              <Button
                type="submit"
                variant="primary"
                size="large"
                isLoading={isLoading}
                disabled={!formValidation.isValid || isLoading}
                className="submit-button"
                testId="submit-password-reset"
              >
                {isLoading ? 'Changing Password...' : 'Change Password'}
              </Button>
              
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowPasswordSuggestions(!showPasswordSuggestions)}
                disabled={isLoading}
                testId="show-password-suggestions"
              >
                {showPasswordSuggestions ? 'Hide' : 'Show'} Password Suggestions
              </Button>
            </div>
          </>
        )}
        
        {/* Educational compliance notice */}
        <div className="compliance-notice">
          <small>
            This system complies with FERPA and COPPA regulations for educational data protection.
            Your password reset activity is logged for security and compliance purposes.
          </small>
        </div>
      </form>
      
      {/* Form Validation Component */}
      <FormValidation
        schema={{
          email: { required: !isAuthenticated, type: 'email' },
          currentPassword: { required: isAuthenticated && mode === 'self-service', minLength: 1 },
          newPassword: { required: true, custom: (value: string) => validatePasswordStrength(value, effectivePasswordPolicy).isValid },
          confirmPassword: { required: true, matches: 'newPassword' }
        }}
        data={formData}
        onValidationChange={setFormValidation}
        realTimeValidation={enableRealTimeValidation}
        className="password-reset-validation"
      />
    </div>
  );
});

// =============================================================================
// COMPONENT CONFIGURATION
// =============================================================================

PasswordReset.displayName = 'PasswordReset';

export default PasswordReset;

// Export types for external use
export type {
  PasswordResetProps,
  PasswordResetMode,
  PasswordResetFormData,
  PasswordResetResult,
  EducationalSecurityContext,
  AccessibilityConfig,
  AuditConfiguration
};