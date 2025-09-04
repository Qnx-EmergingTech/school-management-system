/**
 * Comprehensive Test Suite for AuthService Class
 * 
 * This test suite provides complete coverage for the AuthService class, including JWT-based authentication,
 * role-based access control (RBAC), multi-factor authentication, offline session management, and educational
 * compliance (FERPA/COPPA) in the School Management System PWA.
 * 
 * Features tested:
 * - Complete authentication lifecycle (login, logout, token refresh, session management)
 * - Multi-factor authentication with SMS/Email OTP and biometric fallbacks
 * - Offline-first authentication with 30-day offline capability and conflict resolution
 * - Role-based access control for educational roles (District Admin, Principal, Teacher, Supply Officer)
 * - Educational privacy compliance (FERPA/COPPA) with comprehensive audit logging
 * - PWA-specific security features (session hijacking prevention, token integrity validation)
 * - Error handling and edge cases with educational context and recovery guidance
 * - Performance benchmarks and concurrent user authentication load testing
 * 
 * @fileoverview Comprehensive AuthService test suite with educational compliance and offline-first testing
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Full offline authentication testing with 30-day operation capability
 */

// =============================================================================
// IMPORTS AND TEST FRAMEWORK SETUP
// =============================================================================

// Jest testing framework utilities for comprehensive test execution and mocking
import { jest, describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from '@jest/globals'; // ^29.7.0

// AuthService class and related functions under test
import { AuthService, login, logout, hasPermission, hasRole } from '../authService';

// Authentication and authorization types for comprehensive testing
import { 
  AuthUser, 
  AuthToken, 
  LoginCredentials, 
  UserRole, 
  MfaMethod,
  AuthSession,
  AuthenticationResult,
  MfaChallenge,
  SessionConfig,
  PermissionAction,
  AuditAction
} from '../../types/auth';

// Test framework setup and utilities for PWA testing environment
import { 
  setupTestFramework, 
  teardownTestFramework, 
  createTestUser 
} from '../../__tests__/setup/testSetup';

// API client and browser mocks for realistic testing environment
import { 
  mockApiClient,
  mockBrowserStorage 
} from '../../__tests__/mocks/apiMocks';
import { setupBrowserMocks, teardownBrowserMocks } from '../../__tests__/mocks/browserMocks';

// =============================================================================
// TEST CONSTANTS AND CONFIGURATION
// =============================================================================

/** Test school identifier for educational context validation */
const TEST_SCHOOL_ID = 'TEST_SCHOOL_001';

/** Current academic year for educational data context */
const TEST_ACADEMIC_YEAR = '2024-2025';

/** Mock JWT token with educational claims for authentication testing */
const MOCK_JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0ZXN0LXVzZXIiLCJyb2xlIjoicHJpbmNpcGFsIiwic2Nob29sIjoiVEVTVF9TQ0hPT0xfMDAxIn0.mock_signature';

/** Mock refresh token for session renewal testing */
const MOCK_REFRESH_TOKEN = 'refresh_token_mock_value';

/** Test session timeout configuration (8 hours in milliseconds) */
const TEST_SESSION_TIMEOUT = 8 * 60 * 60 * 1000;

/** Mock user credentials for comprehensive authentication testing */
const MOCK_USER_CREDENTIALS = { 
  email: 'principal@testschool.edu', 
  password: 'TestPassword123!', 
  schoolId: 'TEST_SCHOOL_001' 
};

/** Educational permissions matrix for role-based access control testing */
const EDUCATIONAL_PERMISSIONS = ['students:read', 'staff:manage', 'supplies:read', 'infrastructure:read', 'reports:generate'];

// =============================================================================
// TEST UTILITY FUNCTIONS
// =============================================================================

/**
 * Factory function to create mock AuthUser objects with educational roles and realistic data
 * 
 * @param role - Educational role for the test user
 * @param overrides - Custom properties to override in mock user
 * @returns AuthUser with realistic educational context and test-friendly properties
 */
function createMockAuthUser(role: UserRole, overrides: Partial<AuthUser> = {}): AuthUser {
  const baseUser: AuthUser = {
    id: `USER_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    email: `${role.toLowerCase()}@testschool.edu`,
    role,
    schoolId: TEST_SCHOOL_ID,
    firstName: 'Test',
    lastName: 'User',
    permissions: EDUCATIONAL_PERMISSIONS.slice(0, Math.floor(Math.random() * EDUCATIONAL_PERMISSIONS.length) + 1),
    lastLogin: new Date().toISOString(),
    sessionId: `SESSION_${Date.now()}`,
    mfaEnabled: role === UserRole.PRINCIPAL || role === UserRole.DISTRICT_ADMIN,
    profileComplete: true,
    accountLocked: false,
    passwordChangeRequired: false,
    agreedToTerms: true,
    lastPasswordChange: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days ago
    failedLoginAttempts: 0,
    accountCreated: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year ago
    educationalContext: {
      academicYear: TEST_ACADEMIC_YEAR,
      schoolDistrict: 'Test District',
      accessLevel: role === UserRole.DISTRICT_ADMIN ? 'district' : 'school',
      ferpaTraining: true,
      dataAccessAgreement: true
    },
    ...overrides
  };

  return baseUser;
}

/**
 * Factory function to create realistic JWT tokens with educational claims and proper structure
 * 
 * @param payload - Custom JWT payload with educational claims
 * @param expiresIn - Token expiration time (default: 8h)
 * @returns Complete JWT token string with educational claims and proper structure
 */
function mockJWTToken(payload: object = {}, expiresIn: string = '8h'): string {
  const header = {
    alg: 'HS256',
    typ: 'JWT'
  };

  const defaultPayload = {
    sub: 'test-user-id',
    email: 'test@testschool.edu',
    role: UserRole.PRINCIPAL,
    schoolId: TEST_SCHOOL_ID,
    permissions: EDUCATIONAL_PERMISSIONS,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (expiresIn === '8h' ? 8 * 60 * 60 : 60 * 60),
    educationalContext: {
      academicYear: TEST_ACADEMIC_YEAR,
      ferpaCompliant: true,
      dataAccessLevel: 'authorized'
    },
    ...payload
  };

  // Create base64-encoded JWT (for testing purposes, actual implementation uses proper signing)
  const encodedHeader = btoa(JSON.stringify(header));
  const encodedPayload = btoa(JSON.stringify(defaultPayload));
  const mockSignature = 'mock_signature_for_testing';

  return `${encodedHeader}.${encodedPayload}.${mockSignature}`;
}

/**
 * Utility to simulate offline mode for testing offline-first authentication scenarios
 * 
 * @param duration - Duration of offline simulation in milliseconds
 * @returns Promise resolving when offline simulation is complete
 */
async function simulateOfflineMode(duration: number = 5000): Promise<void> {
  // Mock navigator.onLine property
  Object.defineProperty(navigator, 'onLine', {
    writable: true,
    value: false
  });

  // Simulate network requests failing
  mockApiClient.post.mockImplementation(() => 
    Promise.reject(new Error('Network request failed'))
  );

  // Wait for specified duration
  if (duration > 0) {
    await new Promise(resolve => setTimeout(resolve, duration));
  }
}

/**
 * Utility to validate audit log entries for FERPA compliance and security requirements
 * 
 * @param logEntry - Audit log entry to validate
 * @param expectedAction - Expected audit action type
 * @returns Boolean indicating whether audit log meets compliance requirements
 */
function validateAuditLog(logEntry: any, expectedAction: AuditAction): boolean {
  return (
    logEntry &&
    logEntry.action === expectedAction &&
    logEntry.timestamp &&
    logEntry.userId &&
    logEntry.ipAddress &&
    logEntry.userAgent &&
    logEntry.ferpaCompliant === true
  );
}

// =============================================================================
// TEST SUITE: AUTHSERVICE CLASS
// =============================================================================

describe('AuthService Class', () => {
  let authService: AuthService;

  // =============================================================================
  // SETUP AND TEARDOWN
  // =============================================================================

  beforeAll(async () => {
    // Initialize comprehensive test framework with educational configuration
    await setupTestFramework();
    
    // Set up browser API mocks for PWA functionality
    setupBrowserMocks();
    
    // Configure global test environment
    console.log('AuthService test suite initialized with educational compliance settings');
  });

  afterAll(async () => {
    // Clean up test framework and reset environment
    await teardownTestFramework();
    
    // Tear down browser mocks
    teardownBrowserMocks();
    
    console.log('AuthService test suite cleanup completed');
  });

  beforeEach(async () => {
    // Create fresh AuthService instance for each test
    authService = new AuthService({
      apiBaseUrl: 'https://test-api.testschool.edu',
      schoolId: TEST_SCHOOL_ID,
      academicYear: TEST_ACADEMIC_YEAR,
      sessionTimeout: TEST_SESSION_TIMEOUT,
      mfaRequired: true,
      offlineCapable: true,
      ferpaCompliant: true,
      encryptionEnabled: true
    });

    // Reset all mocks before each test
    jest.clearAllMocks();
    
    // Configure mock API responses for authentication
    mockApiClient.post.mockResolvedValue({
      success: true,
      data: {
        token: MOCK_JWT_TOKEN,
        refreshToken: MOCK_REFRESH_TOKEN,
        user: createMockAuthUser(UserRole.PRINCIPAL),
        expiresAt: Date.now() + TEST_SESSION_TIMEOUT
      },
      metadata: {
        timestamp: new Date().toISOString(),
        requestId: 'TEST_REQUEST_001',
        educationalContext: true,
        complianceLevel: 'ferpa_coppa_compliant'
      }
    });

    // Configure browser storage mocks
    mockBrowserStorage.setItem.mockImplementation((key: string, value: string) => {
      // Simulate encrypted storage
      return Promise.resolve();
    });

    mockBrowserStorage.getItem.mockImplementation((key: string) => {
      // Return mock stored values
      if (key.includes('auth_token')) return Promise.resolve(MOCK_JWT_TOKEN);
      if (key.includes('refresh_token')) return Promise.resolve(MOCK_REFRESH_TOKEN);
      return Promise.resolve(null);
    });
  });

  afterEach(() => {
    // Clear any pending timers or async operations
    jest.clearAllTimers();
    jest.useRealTimers();
    
    // Reset navigator.onLine to default state
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true
    });
  });

  // =============================================================================
  // AUTHSERVICE INITIALIZATION TESTS
  // =============================================================================

  describe('AuthService Initialization', () => {
    it('should initialize AuthService with educational configuration', () => {
      const config = {
        apiBaseUrl: 'https://test-api.testschool.edu',
        schoolId: TEST_SCHOOL_ID,
        academicYear: TEST_ACADEMIC_YEAR,
        sessionTimeout: TEST_SESSION_TIMEOUT,
        mfaRequired: true,
        offlineCapable: true,
        ferpaCompliant: true
      };

      const service = new AuthService(config);

      expect(service).toBeInstanceOf(AuthService);
      expect(service.getConfiguration()).toMatchObject({
        schoolId: TEST_SCHOOL_ID,
        academicYear: TEST_ACADEMIC_YEAR,
        sessionTimeout: TEST_SESSION_TIMEOUT,
        mfaRequired: true,
        offlineCapable: true,
        ferpaCompliant: true
      });
    });

    it('should setup API client with educational endpoints', () => {
      expect(authService.getApiClient()).toBeDefined();
      expect(authService.getApiClient().getBaseUrl()).toContain('testschool.edu');
    });

    it('should generate encryption key for secure token storage', () => {
      expect(authService.getEncryptionKey()).toBeDefined();
      expect(authService.getEncryptionKey()).toHaveLength(32); // AES-256 key length
    });

    it('should configure educational role hierarchy', () => {
      const roleHierarchy = authService.getRoleHierarchy();
      
      expect(roleHierarchy).toContain(UserRole.DISTRICT_ADMIN);
      expect(roleHierarchy).toContain(UserRole.PRINCIPAL);
      expect(roleHierarchy).toContain(UserRole.TEACHER);
      expect(roleHierarchy).toContain(UserRole.SUPPLY_OFFICER);
    });

    it('should enable FERPA compliance logging', () => {
      expect(authService.isFerpaCompliant()).toBe(true);
      expect(authService.getAuditLogger()).toBeDefined();
    });
  });

  // =============================================================================
  // AUTHENTICATION TESTS
  // =============================================================================

  describe('Authentication', () => {
    describe('Principal Authentication', () => {
      it('should authenticate principal with valid credentials', async () => {
        const credentials: LoginCredentials = {
          email: 'principal@testschool.edu',
          password: 'SecurePassword123!',
          schoolId: TEST_SCHOOL_ID
        };

        const result = await authService.authenticate(credentials);

        expect(result.success).toBe(true);
        expect(result.user).toBeDefined();
        expect(result.user?.role).toBe(UserRole.PRINCIPAL);
        expect(result.token).toBeDefined();
        expect(result.session).toBeDefined();
        expect(result.session?.timeout).toBe(TEST_SESSION_TIMEOUT);
      });

      it('should create session with 8-hour timeout for principal', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        expect(result.session?.timeout).toBe(TEST_SESSION_TIMEOUT);
        expect(result.session?.createdAt).toBeDefined();
        expect(result.session?.expiresAt).toBeDefined();
        
        const sessionDuration = result.session!.expiresAt - result.session!.createdAt;
        expect(sessionDuration).toBe(TEST_SESSION_TIMEOUT);
      });

      it('should validate principal permissions assignment', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        expect(result.user?.permissions).toBeDefined();
        expect(result.user?.permissions).toContain('students:read');
        expect(result.user?.permissions).toContain('staff:manage');
        expect(result.user?.permissions).toContain('reports:generate');
      });
    });

    describe('Authentication Failures', () => {
      it('should handle authentication failure with proper error handling', async () => {
        mockApiClient.post.mockRejectedValueOnce(new Error('Authentication failed'));

        const credentials: LoginCredentials = {
          email: 'invalid@testschool.edu',
          password: 'wrongpassword',
          schoolId: TEST_SCHOOL_ID
        };

        const result = await authService.authenticate(credentials);

        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
        expect(result.user).toBeNull();
        expect(result.token).toBeNull();
        expect(result.session).toBeNull();
      });

      it('should log failed authentication for security audit', async () => {
        mockApiClient.post.mockRejectedValueOnce(new Error('Authentication failed'));
        const auditLogSpy = jest.spyOn(authService.getAuditLogger(), 'logEvent');

        const credentials: LoginCredentials = {
          email: 'invalid@testschool.edu',
          password: 'wrongpassword',
          schoolId: TEST_SCHOOL_ID
        };

        await authService.authenticate(credentials);

        expect(auditLogSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            action: AuditAction.LOGIN_FAILED,
            userId: null,
            ipAddress: expect.any(String),
            userAgent: expect.any(String),
            details: expect.objectContaining({
              email: credentials.email,
              reason: 'authentication_failed'
            })
          })
        );
      });

      it('should increment rate limiting counter for failed attempts', async () => {
        mockApiClient.post.mockRejectedValueOnce(new Error('Authentication failed'));
        
        const credentials: LoginCredentials = {
          email: 'test@testschool.edu',
          password: 'wrongpassword',
          schoolId: TEST_SCHOOL_ID
        };

        await authService.authenticate(credentials);

        const rateLimitStatus = authService.getRateLimitStatus(credentials.email);
        expect(rateLimitStatus.failedAttempts).toBe(1);
        expect(rateLimitStatus.nextAttemptAllowed).toBeGreaterThan(Date.now());
      });
    });

    describe('Account Lockout', () => {
      it('should enforce account lockout after maximum failed attempts', async () => {
        const credentials: LoginCredentials = {
          email: 'test@testschool.edu',
          password: 'wrongpassword',
          schoolId: TEST_SCHOOL_ID
        };

        // Simulate 5 failed attempts
        mockApiClient.post.mockRejectedValue(new Error('Authentication failed'));
        
        for (let i = 0; i < 5; i++) {
          await authService.authenticate(credentials);
        }

        const rateLimitStatus = authService.getRateLimitStatus(credentials.email);
        expect(rateLimitStatus.isLocked).toBe(true);
        expect(rateLimitStatus.lockoutExpiresAt).toBeGreaterThan(Date.now());
      });

      it('should reject authentication during lockout period', async () => {
        const credentials: LoginCredentials = {
          email: 'locked@testschool.edu',
          password: 'anypassword',
          schoolId: TEST_SCHOOL_ID
        };

        // Pre-lock the account
        authService.lockAccount(credentials.email, 15 * 60 * 1000); // 15 minutes

        const result = await authService.authenticate(credentials);

        expect(result.success).toBe(false);
        expect(result.error?.code).toBe('ACCOUNT_LOCKED');
        expect(result.error?.message).toContain('Account is temporarily locked');
      });

      it('should log lockout events for security audit', async () => {
        const auditLogSpy = jest.spyOn(authService.getAuditLogger(), 'logEvent');
        const credentials: LoginCredentials = {
          email: 'test@testschool.edu',
          password: 'wrongpassword',
          schoolId: TEST_SCHOOL_ID
        };

        mockApiClient.post.mockRejectedValue(new Error('Authentication failed'));
        
        // Trigger lockout with 5 failed attempts
        for (let i = 0; i < 5; i++) {
          await authService.authenticate(credentials);
        }

        expect(auditLogSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            action: AuditAction.ACCOUNT_LOCKED,
            userId: credentials.email,
            details: expect.objectContaining({
              reason: 'max_failed_attempts',
              lockoutDuration: 15 * 60 * 1000
            })
          })
        );
      });

      it('should automatically unlock account after lockout duration', async () => {
        jest.useFakeTimers();
        
        const credentials: LoginCredentials = {
          email: 'test@testschool.edu',
          password: 'correctpassword',
          schoolId: TEST_SCHOOL_ID
        };

        // Lock account
        authService.lockAccount(credentials.email, 15 * 60 * 1000); // 15 minutes
        
        // Fast-forward past lockout duration
        jest.advanceTimersByTime(16 * 60 * 1000); // 16 minutes
        
        // Configure successful authentication
        mockApiClient.post.mockResolvedValueOnce({
          success: true,
          data: {
            token: MOCK_JWT_TOKEN,
            refreshToken: MOCK_REFRESH_TOKEN,
            user: createMockAuthUser(UserRole.PRINCIPAL),
            expiresAt: Date.now() + TEST_SESSION_TIMEOUT
          }
        });

        const result = await authService.authenticate(credentials);

        expect(result.success).toBe(true);
        expect(authService.getRateLimitStatus(credentials.email).isLocked).toBe(false);

        jest.useRealTimers();
      });
    });
  });

  // =============================================================================
  // ROLE-BASED ACCESS CONTROL (RBAC) TESTS
  // =============================================================================

  describe('Role-Based Access Control (RBAC)', () => {
    describe('District Admin Access', () => {
      it('should validate district admin has full system access', async () => {
        const districtAdmin = createMockAuthUser(UserRole.DISTRICT_ADMIN);
        authService.setCurrentUser(districtAdmin);

        // Test access to all schools
        expect(authService.hasPermission(PermissionAction.READ, 'schools')).toBe(true);
        expect(authService.hasPermission(PermissionAction.WRITE, 'schools')).toBe(true);
        expect(authService.hasPermission(PermissionAction.DELETE, 'schools')).toBe(true);

        // Test full CRUD permissions on all resources
        const resources = ['students', 'staff', 'supplies', 'infrastructure'];
        resources.forEach(resource => {
          expect(authService.hasPermission(PermissionAction.CREATE, resource)).toBe(true);
          expect(authService.hasPermission(PermissionAction.READ, resource)).toBe(true);
          expect(authService.hasPermission(PermissionAction.UPDATE, resource)).toBe(true);
          expect(authService.hasPermission(PermissionAction.DELETE, resource)).toBe(true);
        });

        // Test policy management permissions
        expect(authService.hasPermission(PermissionAction.MANAGE, 'policies')).toBe(true);
        expect(authService.hasPermission(PermissionAction.MANAGE, 'system_config')).toBe(true);

        // Test multi-school oversight capabilities
        expect(authService.hasMultiSchoolAccess()).toBe(true);
        expect(authService.getAccessibleSchools()).toContain('all');
      });

      it('should provide administrative function access', async () => {
        const districtAdmin = createMockAuthUser(UserRole.DISTRICT_ADMIN);
        authService.setCurrentUser(districtAdmin);

        expect(authService.hasPermission(PermissionAction.EXECUTE, 'system_backup')).toBe(true);
        expect(authService.hasPermission(PermissionAction.EXECUTE, 'data_export')).toBe(true);
        expect(authService.hasPermission(PermissionAction.EXECUTE, 'user_management')).toBe(true);
        expect(authService.hasPermission(PermissionAction.READ, 'audit_logs')).toBe(true);
      });
    });

    describe('Teacher Access Restrictions', () => {
      it('should restrict teacher access to assigned classes only', async () => {
        const teacher = createMockAuthUser(UserRole.TEACHER, {
          assignedClasses: ['CLASS_5A', 'CLASS_5B']
        });
        authService.setCurrentUser(teacher);

        // Teacher can access assigned classes
        expect(authService.hasAccessToClass('CLASS_5A')).toBe(true);
        expect(authService.hasAccessToClass('CLASS_5B')).toBe(true);

        // Teacher cannot access unassigned classes
        expect(authService.hasAccessToClass('CLASS_6A')).toBe(false);
        expect(authService.hasAccessToClass('CLASS_4C')).toBe(false);
      });

      it('should limit student data access to assigned students', async () => {
        const teacher = createMockAuthUser(UserRole.TEACHER, {
          assignedClasses: ['CLASS_5A']
        });
        authService.setCurrentUser(teacher);

        // Mock assigned students
        const assignedStudent = { studentId: 'STU001', classId: 'CLASS_5A' };
        const unassignedStudent = { studentId: 'STU002', classId: 'CLASS_6A' };

        expect(authService.canAccessStudentData(assignedStudent.studentId)).toBe(true);
        expect(authService.canAccessStudentData(unassignedStudent.studentId)).toBe(false);
      });

      it('should provide read-only supply management access', async () => {
        const teacher = createMockAuthUser(UserRole.TEACHER);
        authService.setCurrentUser(teacher);

        expect(authService.hasPermission(PermissionAction.READ, 'supplies')).toBe(true);
        expect(authService.hasPermission(PermissionAction.CREATE, 'supplies')).toBe(false);
        expect(authService.hasPermission(PermissionAction.UPDATE, 'supplies')).toBe(false);
        expect(authService.hasPermission(PermissionAction.DELETE, 'supplies')).toBe(false);
      });

      it('should restrict administrative functions', async () => {
        const teacher = createMockAuthUser(UserRole.TEACHER);
        authService.setCurrentUser(teacher);

        expect(authService.hasPermission(PermissionAction.MANAGE, 'users')).toBe(false);
        expect(authService.hasPermission(PermissionAction.EXECUTE, 'system_backup')).toBe(false);
        expect(authService.hasPermission(PermissionAction.READ, 'audit_logs')).toBe(false);
        expect(authService.hasPermission(PermissionAction.MANAGE, 'system_config')).toBe(false);
      });

      it('should maintain FERPA compliance for data access', async () => {
        const teacher = createMockAuthUser(UserRole.TEACHER);
        authService.setCurrentUser(teacher);

        const dataAccess = authService.getDataAccessLevel();
        expect(dataAccess.ferpaCompliant).toBe(true);
        expect(dataAccess.educationalJustification).toBeDefined();
        expect(dataAccess.accessReason).toBe('legitimate_educational_interest');
      });
    });

    describe('Permission Constraints', () => {
      it('should enforce school scope constraints', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL);
        authService.setCurrentUser(principal);

        // Principal has full access within their school
        expect(authService.hasPermissionInScope(PermissionAction.READ, 'students', TEST_SCHOOL_ID)).toBe(true);
        expect(authService.hasPermissionInScope(PermissionAction.UPDATE, 'staff', TEST_SCHOOL_ID)).toBe(true);

        // Principal does not have access to other schools
        expect(authService.hasPermissionInScope(PermissionAction.READ, 'students', 'OTHER_SCHOOL')).toBe(false);
        expect(authService.hasPermissionInScope(PermissionAction.UPDATE, 'staff', 'OTHER_SCHOOL')).toBe(false);
      });

      it('should apply time-based permission restrictions', async () => {
        jest.useFakeTimers();
        
        const teacher = createMockAuthUser(UserRole.TEACHER);
        authService.setCurrentUser(teacher);

        // During school hours (8 AM - 6 PM)
        jest.setSystemTime(new Date('2024-01-15 10:00:00'));
        expect(authService.hasTimeBasedPermission(PermissionAction.READ, 'students')).toBe(true);

        // After school hours (10 PM)
        jest.setSystemTime(new Date('2024-01-15 22:00:00'));
        expect(authService.hasTimeBasedPermission(PermissionAction.READ, 'students')).toBe(false);

        jest.useRealTimers();
      });

      it('should enforce academic year constraint validation', async () => {
        const teacher = createMockAuthUser(UserRole.TEACHER);
        authService.setCurrentUser(teacher);

        // Current academic year access
        expect(authService.hasAcademicYearAccess(TEST_ACADEMIC_YEAR)).toBe(true);

        // Previous academic year access (should be read-only)
        expect(authService.hasAcademicYearAccess('2023-2024')).toBe(true);
        expect(authService.hasPermissionInAcademicYear(PermissionAction.UPDATE, 'students', '2023-2024')).toBe(false);

        // Future academic year access (should be denied)
        expect(authService.hasAcademicYearAccess('2025-2026')).toBe(false);
      });

      it('should validate FERPA-level constraint application', async () => {
        const teacher = createMockAuthUser(UserRole.TEACHER);
        authService.setCurrentUser(teacher);

        const ferpaConstraints = authService.getFerpaConstraints();
        expect(ferpaConstraints.directoryInformationOnly).toBe(true);
        expect(ferpaConstraints.legitimateEducationalInterest).toBe(true);
        expect(ferpaConstraints.parentalConsentRequired).toBe(false);
        expect(ferpaConstraints.auditTrailRequired).toBe(true);
      });
    });
  });

  // =============================================================================
  // MULTI-FACTOR AUTHENTICATION (MFA) TESTS
  // =============================================================================

  describe('Multi-Factor Authentication (MFA)', () => {
    describe('MFA Challenge Initiation', () => {
      it('should initiate MFA challenge for administrative roles', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);

        expect(challenge.challengeId).toBeDefined();
        expect(challenge.method).toBe(MfaMethod.SMS);
        expect(challenge.destination).toContain('***'); // Masked phone number
        expect(challenge.expiresAt).toBeGreaterThan(Date.now());
        expect(challenge.attempts).toBe(0);
        expect(challenge.maxAttempts).toBe(3);
      });

      it('should generate secure challenge code and store securely', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.EMAIL);
        const storedChallenge = authService.getStoredMfaChallenge(challenge.challengeId);

        expect(storedChallenge).toBeDefined();
        expect(storedChallenge?.code).toMatch(/^\d{6}$/); // 6-digit numeric code
        expect(storedChallenge?.hashedCode).toBeDefined();
        expect(storedChallenge?.hashedCode).not.toBe(storedChallenge?.code); // Code should be hashed
      });

      it('should set challenge expiration to 10 minutes', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const expirationTime = challenge.expiresAt - challenge.createdAt;

        expect(expirationTime).toBe(10 * 60 * 1000); // 10 minutes in milliseconds
      });

      it('should properly mask destination for privacy', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { 
          mfaEnabled: true,
          phoneNumber: '+1234567890',
          email: 'principal@testschool.edu'
        });
        authService.setCurrentUser(principal);

        const smsChallenge = await authService.initiateMfa(MfaMethod.SMS);
        expect(smsChallenge.destination).toBe('+1234***7890');

        const emailChallenge = await authService.initiateMfa(MfaMethod.EMAIL);
        expect(emailChallenge.destination).toBe('prin***@testschool.edu');
      });
    });

    describe('MFA Code Verification', () => {
      it('should verify valid MFA code and complete authentication', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const validCode = authService.getStoredMfaChallenge(challenge.challengeId)?.code || '123456';

        const verificationResult = await authService.verifyMfa(challenge.challengeId, validCode);

        expect(verificationResult.success).toBe(true);
        expect(verificationResult.authenticated).toBe(true);
        expect(verificationResult.session).toBeDefined();
        expect(verificationResult.token).toBeDefined();
      });

      it('should include MFA verification status in session', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const validCode = authService.getStoredMfaChallenge(challenge.challengeId)?.code || '123456';

        const result = await authService.verifyMfa(challenge.challengeId, validCode);

        expect(result.session?.mfaVerified).toBe(true);
        expect(result.session?.mfaMethod).toBe(MfaMethod.SMS);
        expect(result.session?.mfaVerifiedAt).toBeDefined();
      });

      it('should handle device trust configuration', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const validCode = authService.getStoredMfaChallenge(challenge.challengeId)?.code || '123456';

        const result = await authService.verifyMfa(challenge.challengeId, validCode, {
          trustDevice: true,
          trustDuration: 30 * 24 * 60 * 60 * 1000 // 30 days
        });

        expect(result.deviceTrusted).toBe(true);
        expect(result.trustExpiresAt).toBeGreaterThan(Date.now());
        expect(authService.isDeviceTrusted()).toBe(true);
      });
    });

    describe('MFA Verification Failures', () => {
      it('should handle MFA failure with attempt tracking', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const invalidCode = '000000';

        const result = await authService.verifyMfa(challenge.challengeId, invalidCode);

        expect(result.success).toBe(false);
        expect(result.error?.code).toBe('INVALID_MFA_CODE');
        expect(result.attemptsRemaining).toBe(2); // Started with 3, used 1
      });

      it('should increment attempt counter correctly', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const invalidCode = '000000';

        await authService.verifyMfa(challenge.challengeId, invalidCode);
        await authService.verifyMfa(challenge.challengeId, invalidCode);

        const challengeStatus = authService.getMfaChallengeStatus(challenge.challengeId);
        expect(challengeStatus.attempts).toBe(2);
        expect(challengeStatus.attemptsRemaining).toBe(1);
      });

      it('should trigger MFA lockout after maximum attempts', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const invalidCode = '000000';

        // Use all 3 attempts
        await authService.verifyMfa(challenge.challengeId, invalidCode);
        await authService.verifyMfa(challenge.challengeId, invalidCode);
        const finalResult = await authService.verifyMfa(challenge.challengeId, invalidCode);

        expect(finalResult.success).toBe(false);
        expect(finalResult.error?.code).toBe('MFA_LOCKOUT');
        expect(finalResult.attemptsRemaining).toBe(0);
      });

      it('should invalidate challenge on lockout', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const invalidCode = '000000';

        // Trigger lockout
        for (let i = 0; i < 3; i++) {
          await authService.verifyMfa(challenge.challengeId, invalidCode);
        }

        const challengeStatus = authService.getMfaChallengeStatus(challenge.challengeId);
        expect(challengeStatus.isValid).toBe(false);
        expect(challengeStatus.lockedUntil).toBeGreaterThan(Date.now());
      });

      it('should provide clear failure feedback to user', async () => {
        const principal = createMockAuthUser(UserRole.PRINCIPAL, { mfaEnabled: true });
        authService.setCurrentUser(principal);

        const challenge = await authService.initiateMfa(MfaMethod.SMS);
        const invalidCode = '000000';

        const result = await authService.verifyMfa(challenge.challengeId, invalidCode);

        expect(result.error?.message).toContain('Invalid verification code');
        expect(result.error?.recoveryActions).toContain('Request new verification code');
        expect(result.userMessage).toContain('Please check your code and try again');
      });
    });
  });

  // =============================================================================
  // OFFLINE AUTHENTICATION TESTS
  // =============================================================================

  describe('Offline Authentication', () => {
    describe('Offline Authentication Success', () => {
      it('should authenticate successfully in offline mode', async () => {
        // First, authenticate online to cache credentials
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        await authService.enableOfflineMode();

        // Simulate offline environment
        await simulateOfflineMode(0);

        // Attempt offline authentication
        const result = await authService.authenticate(credentials);

        expect(result.success).toBe(true);
        expect(result.user).toBeDefined();
        expect(result.token).toBeDefined();
        expect(result.session?.offlineMode).toBe(true);
      });

      it('should perform local token validation correctly', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        await authService.enableOfflineMode();

        await simulateOfflineMode(0);

        const isValid = await authService.validateTokenOffline(MOCK_JWT_TOKEN);

        expect(isValid).toBe(true);
      });

      it('should create offline session with extended timeout', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        await authService.enableOfflineMode();

        await simulateOfflineMode(0);

        const result = await authService.authenticate(credentials);
        const offlineTimeout = 30 * 24 * 60 * 60 * 1000; // 30 days

        expect(result.session?.timeout).toBeGreaterThanOrEqual(offlineTimeout);
        expect(result.session?.offlineCapable).toBe(true);
      });

      it('should maintain PWA functionality in offline mode', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        await authService.enableOfflineMode();

        await simulateOfflineMode(0);

        await authService.authenticate(credentials);

        // Test PWA features
        expect(authService.isPwaFunctional()).toBe(true);
        expect(authService.getOfflineCapabilities()).toContain('authentication');
        expect(authService.getOfflineCapabilities()).toContain('session_management');
        expect(authService.getOfflineCapabilities()).toContain('basic_operations');
      });
    });

    describe('Extended Offline Operation', () => {
      it('should maintain session for 30 days offline', async () => {
        jest.useFakeTimers();

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        await authService.enableOfflineMode();

        await simulateOfflineMode(0);
        const result = await authService.authenticate(credentials);

        // Fast forward 25 days
        jest.advanceTimersByTime(25 * 24 * 60 * 60 * 1000);

        const isSessionValid = authService.isSessionValid();
        expect(isSessionValid).toBe(true);

        // Fast forward to 30 days
        jest.advanceTimersByTime(5 * 24 * 60 * 60 * 1000);

        const isStillValid = authService.isSessionValid();
        expect(isStillValid).toBe(true);

        jest.useRealTimers();
      });

      it('should ensure educational workflows continue to function', async () => {
        await authService.enableOfflineMode();
        await simulateOfflineMode(0);

        // Test core educational operations
        expect(authService.canPerformOfflineOperation('student_attendance')).toBe(true);
        expect(authService.canPerformOfflineOperation('grade_entry')).toBe(true);
        expect(authService.canPerformOfflineOperation('supply_tracking')).toBe(true);
        expect(authService.canPerformOfflineOperation('facility_inspection')).toBe(true);
      });

      it('should provide offline session renewal capability', async () => {
        jest.useFakeTimers();

        await authService.enableOfflineMode();
        await simulateOfflineMode(0);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Fast forward to near session expiration
        jest.advanceTimersByTime(29 * 24 * 60 * 60 * 1000);

        const renewalResult = await authService.renewOfflineSession();

        expect(renewalResult.success).toBe(true);
        expect(renewalResult.newExpiresAt).toBeGreaterThan(Date.now());

        jest.useRealTimers();
      });

      it('should display proper offline indicators', async () => {
        await authService.enableOfflineMode();
        await simulateOfflineMode(0);

        const offlineStatus = authService.getOfflineStatus();

        expect(offlineStatus.isOffline).toBe(true);
        expect(offlineStatus.offlineDuration).toBeGreaterThan(0);
        expect(offlineStatus.capabilities).toContain('authentication');
        expect(offlineStatus.limitations).toContain('external_api_access');
        expect(offlineStatus.userMessage).toContain('Operating in offline mode');
      });
    });

    describe('Online Synchronization', () => {
      it('should synchronize authentication data when online', async () => {
        // Start offline
        await authService.enableOfflineMode();
        await simulateOfflineMode(5000);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Restore network connectivity
        Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
        mockApiClient.post.mockResolvedValue({
          success: true,
          data: { syncStatus: 'completed', conflicts: [] }
        });

        const syncResult = await authService.synchronizeOnline();

        expect(syncResult.success).toBe(true);
        expect(syncResult.authDataSynced).toBe(true);
        expect(syncResult.conflictsResolved).toBeDefined();
      });

      it('should handle potential sync conflicts gracefully', async () => {
        await authService.enableOfflineMode();
        await simulateOfflineMode(5000);

        // Restore connectivity with conflict scenario
        Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
        mockApiClient.post.mockResolvedValue({
          success: true,
          data: {
            syncStatus: 'completed_with_conflicts',
            conflicts: [
              {
                type: 'password_changed',
                localValue: 'old_hash',
                remoteValue: 'new_hash',
                resolution: 'use_remote'
              }
            ]
          }
        });

        const syncResult = await authService.synchronizeOnline();

        expect(syncResult.conflicts).toHaveLength(1);
        expect(syncResult.conflictsResolved).toBe(true);
        expect(syncResult.requiresUserAction).toBe(false);
      });

      it('should ensure local and remote state consistency', async () => {
        await authService.enableOfflineMode();
        await simulateOfflineMode(5000);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Update local state while offline
        const user = authService.getCurrentUser();
        if (user) {
          user.lastLogin = new Date().toISOString();
          authService.updateUserLocally(user);
        }

        // Restore connectivity and sync
        Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
        await authService.synchronizeOnline();

        const syncedUser = authService.getCurrentUser();
        expect(syncedUser?.lastLogin).toBeDefined();
        expect(syncedUser?.syncStatus).toBe('synced');
      });

      it('should confirm session validity after sync', async () => {
        await authService.enableOfflineMode();
        await simulateOfflineMode(5000);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Sync with server
        Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
        await authService.synchronizeOnline();

        const sessionValidation = await authService.validateSessionWithServer();

        expect(sessionValidation.isValid).toBe(true);
        expect(sessionValidation.serverTime).toBeDefined();
        expect(sessionValidation.tokenRefreshed).toBeDefined();
      });

      it('should preserve educational context during sync', async () => {
        await authService.enableOfflineMode();
        await simulateOfflineMode(5000);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        // Sync and verify educational context preserved
        Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
        await authService.synchronizeOnline();

        const currentUser = authService.getCurrentUser();
        expect(currentUser?.educationalContext?.academicYear).toBe(TEST_ACADEMIC_YEAR);
        expect(currentUser?.educationalContext?.schoolDistrict).toBeDefined();
        expect(currentUser?.educationalContext?.ferpaTraining).toBe(true);
      });
    });
  });

  // =============================================================================
  // EDUCATIONAL PRIVACY COMPLIANCE TESTS
  // =============================================================================

  describe('Educational Privacy Compliance', () => {
    describe('FERPA Audit Logging', () => {
      it('should log all authentication events for FERPA audit', async () => {
        const auditLogSpy = jest.spyOn(authService.getAuditLogger(), 'logEvent');
        
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        expect(auditLogSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            action: AuditAction.LOGIN_SUCCESS,
            userId: expect.any(String),
            timestamp: expect.any(String),
            ipAddress: expect.any(String),
            userAgent: expect.any(String),
            ferpaCompliant: true,
            educationalContext: expect.objectContaining({
              schoolId: TEST_SCHOOL_ID,
              academicYear: TEST_ACADEMIC_YEAR
            })
          })
        );
      });

      it('should include FERPA-required information in logs', async () => {
        const auditLogSpy = jest.spyOn(authService.getAuditLogger(), 'logEvent');
        
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const logEntry = auditLogSpy.mock.calls[0][0];

        expect(logEntry.userId).toBeDefined();
        expect(logEntry.timestamp).toBeDefined();
        expect(logEntry.ipAddress).toBeDefined();
        expect(logEntry.userAgent).toBeDefined();
        expect(logEntry.educationalJustification).toBeDefined();
        expect(logEntry.dataAccessed).toBeDefined();
        expect(logEntry.ferpaCompliant).toBe(true);
      });

      it('should maintain log integrity with encryption', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const auditLogs = authService.getAuditLogs();
        const logEntry = auditLogs[0];

        expect(logEntry.integrity).toBeDefined();
        expect(logEntry.encrypted).toBe(true);
        expect(logEntry.hashVerified).toBe(true);
      });

      it('should ensure audit trails are immutable', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const auditLogs = authService.getAuditLogs();
        const originalLog = { ...auditLogs[0] };

        // Attempt to modify log
        try {
          auditLogs[0].action = AuditAction.LOGOUT;
        } catch (error) {
          // Should throw error due to immutability
        }

        const currentLogs = authService.getAuditLogs();
        expect(currentLogs[0]).toEqual(originalLog);
        expect(currentLogs[0].tamperEvident).toBe(true);
      });

      it('should implement proper retention policies', async () => {
        jest.useFakeTimers();
        
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Fast forward 8 years (beyond 7-year retention)
        jest.advanceTimersByTime(8 * 365 * 24 * 60 * 60 * 1000);

        // Trigger retention policy check
        await authService.enforceRetentionPolicies();

        const activeLogs = authService.getAuditLogs();
        const archivedLogs = authService.getArchivedAuditLogs();

        expect(activeLogs.length).toBe(0);
        expect(archivedLogs.length).toBeGreaterThan(0);

        jest.useRealTimers();
      });
    });

    describe('COPPA Consent Management', () => {
      it('should enforce COPPA consent for users under 13', async () => {
        const parentCredentials: LoginCredentials = {
          email: 'parent@testschool.edu',
          password: 'ParentPassword123!',
          schoolId: TEST_SCHOOL_ID
        };

        const studentUnder13 = {
          studentId: 'STU_UNDER13',
          age: 10,
          parentEmail: 'parent@testschool.edu'
        };

        const consentResult = await authService.validateCoppaConsent(studentUnder13.studentId);

        expect(consentResult.consentRequired).toBe(true);
        expect(consentResult.parentalConsentNeeded).toBe(true);
        expect(consentResult.dataCollectionRestricted).toBe(true);
      });

      it('should properly validate parental consent documentation', async () => {
        const studentUnder13 = {
          studentId: 'STU_UNDER13_CONSENT',
          age: 10,
          coppaConsent: {
            hasConsent: true,
            parentSignature: 'digital_signature_hash',
            consentDate: new Date().toISOString(),
            parentId: 'PARENT_001'
          }
        };

        const validation = await authService.validateParentalConsent(studentUnder13.studentId);

        expect(validation.isValid).toBe(true);
        expect(validation.consentVerified).toBe(true);
        expect(validation.parentIdentityConfirmed).toBe(true);
        expect(validation.digitalSignatureValid).toBe(true);
      });

      it('should restrict data access for minors appropriately', async () => {
        const teacher = createMockAuthUser(UserRole.TEACHER);
        authService.setCurrentUser(teacher);

        const studentUnder13 = { studentId: 'STU_UNDER13', age: 10 };
        
        const dataAccess = authService.getDataAccessPermissions(studentUnder13.studentId);

        expect(dataAccess.personallyIdentifiableInfo).toBe(false);
        expect(dataAccess.behavioralData).toBe(false);
        expect(dataAccess.academicRecordsBasic).toBe(true);
        expect(dataAccess.contactInformation).toBe(false);
        expect(dataAccess.coppaCompliant).toBe(true);
      });

      it('should handle consent withdrawal correctly', async () => {
        const studentId = 'STU_CONSENT_WITHDRAWAL';
        
        // Initial consent
        await authService.recordParentalConsent(studentId, {
          hasConsent: true,
          parentSignature: 'signature_hash',
          consentDate: new Date().toISOString()
        });

        // Withdraw consent
        const withdrawalResult = await authService.withdrawConsent(studentId, {
          parentId: 'PARENT_001',
          withdrawalReason: 'parent_request',
          withdrawalDate: new Date().toISOString()
        });

        expect(withdrawalResult.consentWithdrawn).toBe(true);
        expect(withdrawalResult.dataAccessRestricted).toBe(true);
        expect(withdrawalResult.auditLogged).toBe(true);

        // Verify data access is restricted
        const dataAccess = authService.getDataAccessPermissions(studentId);
        expect(dataAccess.accessAllowed).toBe(false);
        expect(dataAccess.reasonRestricted).toBe('consent_withdrawn');
      });
    });

    describe('FERPA Rights Management', () => {
      it('should transfer FERPA rights at age 18', async () => {
        jest.useFakeTimers();
        
        const studentId = 'STU_TURNING_18';
        const student = {
          studentId,
          dateOfBirth: new Date(Date.now() - 17 * 365 * 24 * 60 * 60 * 1000), // 17 years old
          ferpaRights: 'parent'
        };

        // Fast forward to 18th birthday
        jest.advanceTimersByTime(365 * 24 * 60 * 60 * 1000);

        const rightsTransfer = await authService.processFerpaRightsTransfer(studentId);

        expect(rightsTransfer.rightsTransferred).toBe(true);
        expect(rightsTransfer.newRightsHolder).toBe('student');
        expect(rightsTransfer.parentAccessRestricted).toBe(true);
        expect(rightsTransfer.transferDate).toBeDefined();

        jest.useRealTimers();
      });

      it('should properly restrict parent access after rights transfer', async () => {
        const studentId = 'STU_ADULT';
        
        await authService.setFerpaRights(studentId, {
          rightsHolder: 'student',
          transferDate: new Date().toISOString(),
          parentAccessLevel: 'none'
        });

        const parentUser = createMockAuthUser(UserRole.TEACHER, {
          relationshipToStudent: 'parent'
        });
        authService.setCurrentUser(parentUser);

        const canAccess = authService.canAccessStudentRecords(studentId);
        expect(canAccess).toBe(false);

        const accessDenialReason = authService.getAccessDenialReason(studentId);
        expect(accessDenialReason).toBe('ferpa_rights_transferred_to_student');
      });

      it('should enable student consent management', async () => {
        const adultStudentId = 'STU_ADULT_CONSENT';
        const studentUser = createMockAuthUser(UserRole.TEACHER, {
          studentId: adultStudentId,
          isAdultStudent: true
        });
        authService.setCurrentUser(studentUser);

        const consentSettings = await authService.getStudentConsentSettings(adultStudentId);

        expect(consentSettings.canManageOwnConsent).toBe(true);
        expect(consentSettings.directoryInformationOptOut).toBeDefined();
        expect(consentSettings.thirdPartyDisclosureControl).toBe(true);
        expect(consentSettings.parentalAccessLevel).toBe('none');
      });

      it('should validate directory information controls', async () => {
        const adultStudentId = 'STU_DIRECTORY_OPT_OUT';
        
        await authService.setDirectoryInformationConsent(adultStudentId, {
          optOut: true,
          optOutDate: new Date().toISOString(),
          studentConsent: true
        });

        const directoryAccess = authService.getDirectoryInformationAccess(adultStudentId);

        expect(directoryAccess.canAccessDirectoryInfo).toBe(false);
        expect(directoryAccess.optedOut).toBe(true);
        expect(directoryAccess.studentControlled).toBe(true);
      });
    });
  });

  // =============================================================================
  // SESSION MANAGEMENT TESTS
  // =============================================================================

  describe('Session Management', () => {
    describe('Session Creation', () => {
      it('should create secure session with educational context', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        expect(result.session).toBeDefined();
        expect(result.session?.sessionId).toBeDefined();
        expect(result.session?.encrypted).toBe(true);
        expect(result.session?.educationalContext).toEqual({
          schoolId: TEST_SCHOOL_ID,
          academicYear: TEST_ACADEMIC_YEAR,
          userRole: UserRole.PRINCIPAL
        });
      });

      it('should apply proper encryption to session data', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        const storedSession = mockBrowserStorage.getItem.mock.calls.find(
          call => call[0].includes('session')
        );

        expect(storedSession).toBeDefined();
        expect(result.session?.encryptionAlgorithm).toBe('AES-256-GCM');
        expect(result.session?.encryptionKeyId).toBeDefined();
      });

      it('should include complete educational metadata', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        expect(result.session?.metadata).toEqual({
          schoolId: TEST_SCHOOL_ID,
          academicYear: TEST_ACADEMIC_YEAR,
          userRole: UserRole.PRINCIPAL,
          ferpaCompliant: true,
          coppaApplicable: false,
          dataAccessLevel: 'authorized',
          createdBy: 'authService',
          creationMethod: 'standard_authentication'
        });
      });

      it('should configure proper security settings', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        expect(result.session?.security).toEqual({
          httpOnly: true,
          secure: true,
          sameSite: 'strict',
          tokenBinding: true,
          sessionFixationProtection: true,
          integrityProtection: true
        });
      });

      it('should set correct session timeout configuration', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        const sessionDuration = result.session!.expiresAt - result.session!.createdAt;
        expect(sessionDuration).toBe(TEST_SESSION_TIMEOUT);
        expect(result.session?.warningTime).toBe(15 * 60 * 1000); // 15 minutes warning
        expect(result.session?.gracePeriod).toBe(5 * 60 * 1000); // 5 minutes grace
      });

      it('should capture device information securely', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        expect(result.session?.deviceInfo).toEqual({
          userAgent: expect.any(String),
          ipAddress: expect.any(String),
          deviceId: expect.any(String),
          browserFingerprint: expect.any(String),
          screenResolution: expect.any(String),
          timezone: expect.any(String)
        });
      });
    });

    describe('Session Renewal', () => {
      it('should automatically renew session before expiration', async () => {
        jest.useFakeTimers();
        
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);
        const originalExpiresAt = result.session!.expiresAt;

        // Fast forward to 30 minutes before expiration
        jest.advanceTimersByTime(TEST_SESSION_TIMEOUT - (30 * 60 * 1000));

        // Trigger automatic renewal
        const renewalResult = await authService.checkAndRenewSession();

        expect(renewalResult.renewed).toBe(true);
        expect(renewalResult.newExpiresAt).toBeGreaterThan(originalExpiresAt);

        jest.useRealTimers();
      });

      it('should generate new tokens during renewal', async () => {
        jest.useFakeTimers();
        
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        const originalToken = authService.getCurrentToken();

        // Configure mock for token renewal
        mockApiClient.post.mockResolvedValueOnce({
          success: true,
          data: {
            token: mockJWTToken({ sub: 'renewed-user' }),
            refreshToken: 'new_refresh_token',
            expiresAt: Date.now() + TEST_SESSION_TIMEOUT
          }
        });

        jest.advanceTimersByTime(TEST_SESSION_TIMEOUT - (30 * 60 * 1000));
        await authService.checkAndRenewSession();

        const newToken = authService.getCurrentToken();
        expect(newToken).not.toBe(originalToken);
        expect(newToken).toBeDefined();

        jest.useRealTimers();
      });

      it('should preserve educational context during renewal', async () => {
        jest.useFakeTimers();
        
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        const originalUser = authService.getCurrentUser();

        mockApiClient.post.mockResolvedValueOnce({
          success: true,
          data: {
            token: mockJWTToken(),
            refreshToken: 'renewed_refresh_token',
            user: originalUser,
            expiresAt: Date.now() + TEST_SESSION_TIMEOUT
          }
        });

        jest.advanceTimersByTime(TEST_SESSION_TIMEOUT - (30 * 60 * 1000));
        await authService.checkAndRenewSession();

        const currentUser = authService.getCurrentUser();
        expect(currentUser?.educationalContext).toEqual(originalUser?.educationalContext);

        jest.useRealTimers();
      });

      it('should maintain seamless user experience during renewal', async () => {
        jest.useFakeTimers();
        
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        mockApiClient.post.mockResolvedValueOnce({
          success: true,
          data: {
            token: mockJWTToken(),
            refreshToken: 'renewed_refresh_token',
            expiresAt: Date.now() + TEST_SESSION_TIMEOUT
          }
        });

        // Should not interrupt user operations
        const renewalPromise = authService.checkAndRenewSession();
        const isAuthenticated = authService.isAuthenticated();

        expect(isAuthenticated).toBe(true);
        
        await renewalPromise;
        
        expect(authService.isAuthenticated()).toBe(true);

        jest.useRealTimers();
      });
    });

    describe('Session Termination', () => {
      it('should terminate session with complete cleanup', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const terminationResult = await authService.terminate();

        expect(terminationResult.success).toBe(true);
        expect(terminationResult.sessionCleaned).toBe(true);
        expect(terminationResult.tokensInvalidated).toBe(true);
      });

      it('should invalidate tokens on server', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        mockApiClient.post.mockResolvedValueOnce({
          success: true,
          data: { tokenInvalidated: true }
        });

        await authService.terminate();

        expect(mockApiClient.post).toHaveBeenCalledWith(
          expect.stringContaining('/auth/invalidate'),
          expect.objectContaining({
            token: MOCK_JWT_TOKEN,
            refreshToken: MOCK_REFRESH_TOKEN
          })
        );
      });

      it('should clear all local storage', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        await authService.terminate();

        // Verify storage clearing
        expect(mockBrowserStorage.removeItem).toHaveBeenCalledWith('auth_token');
        expect(mockBrowserStorage.removeItem).toHaveBeenCalledWith('refresh_token');
        expect(mockBrowserStorage.removeItem).toHaveBeenCalledWith('user_session');
        expect(mockBrowserStorage.removeItem).toHaveBeenCalledWith('user_data');
      });

      it('should clear educational data cache', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Cache some educational data
        authService.cacheEducationalData('student_list', []);
        authService.cacheEducationalData('class_roster', []);

        await authService.terminate();

        expect(authService.getCachedEducationalData('student_list')).toBeNull();
        expect(authService.getCachedEducationalData('class_roster')).toBeNull();
      });

      it('should reset complete security state', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        await authService.terminate();

        expect(authService.getCurrentUser()).toBeNull();
        expect(authService.getCurrentToken()).toBeNull();
        expect(authService.isAuthenticated()).toBe(false);
        expect(authService.getAuthenticationState()).toEqual({
          isAuthenticated: false,
          user: null,
          token: null,
          session: null
        });
      });

      it('should redirect user to login page', async () => {
        const mockRedirect = jest.fn();
        Object.defineProperty(window, 'location', {
          value: { href: '', assign: mockRedirect },
          writable: true
        });

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        await authService.terminate();

        expect(mockRedirect).toHaveBeenCalledWith('/login');
      });
    });
  });

  // =============================================================================
  // SECURITY FEATURES TESTS
  // =============================================================================

  describe('Security Features', () => {
    describe('Data Encryption', () => {
      it('should encrypt sensitive authentication data', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        // Check that token storage is encrypted
        const tokenStorage = mockBrowserStorage.setItem.mock.calls.find(
          call => call[0].includes('auth_token')
        );
        
        expect(tokenStorage).toBeDefined();
        expect(tokenStorage![1]).not.toBe(MOCK_JWT_TOKEN); // Should be encrypted
        expect(result.encryptionUsed).toBe(true);
      });

      it('should properly encrypt session data', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const sessionStorage = mockBrowserStorage.setItem.mock.calls.find(
          call => call[0].includes('session')
        );

        expect(sessionStorage).toBeDefined();
        expect(sessionStorage![1]).toMatch(/^encrypted:/); // Should have encryption prefix
      });

      it('should work correctly with decryption for retrieval', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Simulate page reload - should be able to decrypt and restore session
        const restoredToken = await authService.restoreFromStorage();
        
        expect(restoredToken).toBe(MOCK_JWT_TOKEN);
        expect(authService.isAuthenticated()).toBe(true);
      });

      it('should validate encryption key management', async () => {
        const encryptionKey = authService.getEncryptionKey();
        
        expect(encryptionKey).toBeDefined();
        expect(encryptionKey.length).toBe(32); // AES-256 requires 32-byte key
        expect(authService.isEncryptionKeySecure()).toBe(true);
      });

      it('should meet educational data privacy requirements', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const privacyCompliance = authService.getPrivacyComplianceStatus();

        expect(privacyCompliance.encryptionLevel).toBe('AES-256-GCM');
        expect(privacyCompliance.ferpaCompliant).toBe(true);
        expect(privacyCompliance.dataAtRestEncrypted).toBe(true);
        expect(privacyCompliance.keyManagementSecure).toBe(true);
      });
    });

    describe('Session Security', () => {
      it('should detect and prevent session hijacking', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Simulate session hijacking attempt with different user agent
        const originalUserAgent = window.navigator.userAgent;
        Object.defineProperty(window.navigator, 'userAgent', {
          value: 'MaliciousBot/1.0',
          writable: true
        });

        const hijackingDetected = authService.detectSessionHijacking();

        expect(hijackingDetected.suspicious).toBe(true);
        expect(hijackingDetected.reason).toBe('user_agent_mismatch');
        expect(hijackingDetected.actionTaken).toBe('session_invalidated');

        // Restore original user agent
        Object.defineProperty(window.navigator, 'userAgent', {
          value: originalUserAgent,
          writable: true
        });
      });

      it('should invalidate suspicious sessions automatically', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Trigger session hijacking detection
        authService.reportSuspiciousActivity('session_hijacking', {
          ipAddressChanged: true,
          locationChanged: true,
          userAgentChanged: true
        });

        expect(authService.isAuthenticated()).toBe(false);
        expect(authService.getCurrentUser()).toBeNull();
      });

      it('should generate security alerts appropriately', async () => {
        const alertSpy = jest.fn();
        authService.onSecurityAlert(alertSpy);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Trigger security event
        authService.reportSuspiciousActivity('multiple_failed_attempts', {
          attemptCount: 5,
          timeWindow: 5 * 60 * 1000
        });

        expect(alertSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'security_threat',
            severity: 'high',
            description: 'Multiple failed login attempts detected',
            actionRequired: true
          })
        );
      });

      it('should notify users of security events', async () => {
        const notificationSpy = jest.fn();
        authService.onSecurityNotification(notificationSpy);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Simulate suspicious activity
        authService.reportSuspiciousActivity('unusual_location', {
          previousLocation: 'New York',
          currentLocation: 'California',
          timeElapsed: 30 * 60 * 1000 // 30 minutes
        });

        expect(notificationSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Security Alert',
            message: 'Unusual login location detected',
            requiresAction: true,
            educationalContext: true
          })
        );
      });

      it('should require re-authentication for high-security events', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Trigger high-security event
        authService.reportSuspiciousActivity('session_hijacking', {
          confidence: 'high',
          evidence: ['ip_mismatch', 'user_agent_change', 'location_change']
        });

        const reAuthRequired = authService.isReAuthenticationRequired();
        expect(reAuthRequired).toBe(true);

        const authState = authService.getAuthenticationState();
        expect(authState.requiresReAuthentication).toBe(true);
        expect(authState.reason).toBe('security_event');
      });
    });

    describe('Token Security', () => {
      it('should validate token integrity and authenticity', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const currentToken = authService.getCurrentToken();
        const validationResult = authService.validateTokenIntegrity(currentToken!);

        expect(validationResult.isValid).toBe(true);
        expect(validationResult.signatureVerified).toBe(true);
        expect(validationResult.notExpired).toBe(true);
        expect(validationResult.issuerValid).toBe(true);
      });

      it('should reject tokens with invalid signatures', async () => {
        const invalidToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0ZXN0In0.invalid_signature';
        
        const validationResult = authService.validateTokenIntegrity(invalidToken);

        expect(validationResult.isValid).toBe(false);
        expect(validationResult.signatureVerified).toBe(false);
        expect(validationResult.reason).toBe('invalid_signature');
      });

      it('should handle expired token validation', async () => {
        const expiredToken = mockJWTToken({ 
          exp: Math.floor(Date.now() / 1000) - 3600 // Expired 1 hour ago
        });

        const validationResult = authService.validateTokenIntegrity(expiredToken);

        expect(validationResult.isValid).toBe(false);
        expect(validationResult.notExpired).toBe(false);
        expect(validationResult.reason).toBe('token_expired');
      });

      it('should validate educational claims in tokens', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const currentToken = authService.getCurrentToken();
        const claimsValidation = authService.validateEducationalClaims(currentToken!);

        expect(claimsValidation.schoolIdValid).toBe(true);
        expect(claimsValidation.roleValid).toBe(true);
        expect(claimsValidation.permissionsValid).toBe(true);
        expect(claimsValidation.academicYearValid).toBe(true);
      });

      it('should enforce token audience validation', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const currentToken = authService.getCurrentToken();
        const audienceValidation = authService.validateTokenAudience(currentToken!);

        expect(audienceValidation.audienceValid).toBe(true);
        expect(audienceValidation.expectedAudience).toBe(TEST_SCHOOL_ID);
        expect(audienceValidation.actualAudience).toBe(TEST_SCHOOL_ID);
      });

      it('should validate token issuer correctly', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const currentToken = authService.getCurrentToken();
        const issuerValidation = authService.validateTokenIssuer(currentToken!);

        expect(issuerValidation.issuerValid).toBe(true);
        expect(issuerValidation.trustedIssuer).toBe(true);
        expect(issuerValidation.issuerDomain).toContain('testschool.edu');
      });
    });
  });

  // =============================================================================
  // ERROR HANDLING AND EDGE CASES TESTS
  // =============================================================================

  describe('Error Handling and Edge Cases', () => {
    describe('Network Failure Handling', () => {
      it('should handle network failures gracefully', async () => {
        await simulateOfflineMode(0);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const result = await authService.authenticate(credentials);

        expect(result.success).toBe(false);
        expect(result.error?.code).toBe('NETWORK_ERROR');
        expect(result.offlineModeActivated).toBe(true);
      });

      it('should activate offline mode automatically on network failure', async () => {
        await simulateOfflineMode(0);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        expect(authService.isOfflineMode()).toBe(true);
        expect(authService.getOfflineStatus().isOffline).toBe(true);
      });

      it('should use cached authentication when available', async () => {
        // First, authenticate successfully to create cache
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        await authService.enableOfflineMode();

        // Now go offline
        await simulateOfflineMode(0);

        // Should use cached authentication
        const result = await authService.authenticate(credentials);

        expect(result.success).toBe(true);
        expect(result.fromCache).toBe(true);
        expect(result.offlineMode).toBe(true);
      });

      it('should notify user of network status changes', async () => {
        const statusSpy = jest.fn();
        authService.onNetworkStatusChange(statusSpy);

        await simulateOfflineMode(0);

        expect(statusSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            online: false,
            offlineMode: true,
            message: 'Operating in offline mode - limited functionality available'
          })
        );
      });

      it('should implement automatic retry when network returns', async () => {
        await simulateOfflineMode(1000);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const authPromise = authService.authenticate(credentials);

        // Restore network after 500ms
        setTimeout(() => {
          Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
          mockApiClient.post.mockResolvedValue({
            success: true,
            data: {
              token: MOCK_JWT_TOKEN,
              refreshToken: MOCK_REFRESH_TOKEN,
              user: createMockAuthUser(UserRole.PRINCIPAL)
            }
          });
        }, 500);

        const result = await authPromise;

        expect(result.success).toBe(true);
        expect(result.retriedOnNetworkReturn).toBe(true);
      });
    });

    describe('Data Corruption Recovery', () => {
      it('should recover from corrupted authentication tokens', async () => {
        // Store corrupted token in storage
        mockBrowserStorage.getItem.mockImplementationOnce(() => 
          Promise.resolve('corrupted_token_data')
        );

        const recoveryResult = await authService.recoverFromCorruption();

        expect(recoveryResult.corruptionDetected).toBe(true);
        expect(recoveryResult.recoverySuccessful).toBe(true);
        expect(recoveryResult.freshAuthenticationRequired).toBe(true);
      });

      it('should detect corruption accurately', async () => {
        const corruptedData = 'invalid.token.structure';
        
        const corruptionDetected = authService.detectDataCorruption(corruptedData);

        expect(corruptionDetected.isCorrupted).toBe(true);
        expect(corruptionDetected.corruptionType).toBe('invalid_jwt_structure');
        expect(corruptionDetected.canRecover).toBe(true);
      });

      it('should handle corrupted session data safely', async () => {
        mockBrowserStorage.getItem.mockImplementation((key: string) => {
          if (key.includes('session')) {
            return Promise.resolve('corrupted_session_data');
          }
          return Promise.resolve(null);
        });

        const sessionRecovery = await authService.recoverSession();

        expect(sessionRecovery.sessionCorrupted).toBe(true);
        expect(sessionRecovery.recoveryAction).toBe('clear_and_restart');
        expect(sessionRecovery.dataIntegrityMaintained).toBe(true);
      });

      it('should trigger fresh authentication on unrecoverable corruption', async () => {
        mockBrowserStorage.getItem.mockImplementation(() => 
          Promise.resolve('severely_corrupted_data')
        );

        const recoveryResult = await authService.recoverFromCorruption();

        expect(recoveryResult.recoverySuccessful).toBe(false);
        expect(recoveryResult.freshAuthenticationRequired).toBe(true);
        expect(authService.isAuthenticated()).toBe(false);
      });

      it('should maintain educational data integrity during recovery', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        // Cache educational data
        authService.cacheEducationalData('student_grades', { grades: [1, 2, 3] });

        // Simulate corruption and recovery
        await authService.recoverFromCorruption();

        // Educational data should remain intact
        const grades = authService.getCachedEducationalData('student_grades');
        expect(grades).toBeDefined();
        expect(grades.integrityVerified).toBe(true);
      });
    });

    describe('Concurrent Authentication Handling', () => {
      it('should handle multiple simultaneous authentication attempts', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        
        // Launch 3 concurrent authentication attempts
        const authPromises = [
          authService.authenticate(credentials),
          authService.authenticate(credentials),
          authService.authenticate(credentials)
        ];

        const results = await Promise.all(authPromises);

        // Only one should succeed, others should be queued or rejected
        const successfulResults = results.filter(r => r.success);
        expect(successfulResults).toHaveLength(1);

        const queuedResults = results.filter(r => r.queued);
        expect(queuedResults.length).toBeGreaterThan(0);
      });

      it('should implement proper request queuing', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        
        const authPromise1 = authService.authenticate(credentials);
        const authPromise2 = authService.authenticate(credentials);

        const result1 = await authPromise1;
        const result2 = await authPromise2;

        expect(result1.success).toBe(true);
        expect(result2.queuedBehind).toBe(result1.requestId);
      });

      it('should resolve session conflicts appropriately', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        
        // Start first authentication
        const auth1Promise = authService.authenticate(credentials);
        
        // Start second authentication before first completes
        setTimeout(() => {
          authService.authenticate(credentials);
        }, 50);

        const result = await auth1Promise;

        expect(result.sessionConflictResolved).toBe(true);
        expect(result.activeSessionsCount).toBe(1);
      });

      it('should enforce single session per user', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        
        await authService.authenticate(credentials);
        const session1Id = authService.getCurrentSession()?.sessionId;

        await authService.authenticate(credentials);
        const session2Id = authService.getCurrentSession()?.sessionId;

        expect(session1Id).not.toBe(session2Id);
        expect(authService.getActiveSessions()).toHaveLength(1);
      });

      it('should maintain consistent user experience', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        
        const auth1Promise = authService.authenticate(credentials);
        const auth2Promise = authService.authenticate(credentials);

        const results = await Promise.all([auth1Promise, auth2Promise]);

        // Both should result in same user being authenticated
        expect(results[0].user?.id).toBe(results[1].user?.id);
        expect(authService.isAuthenticated()).toBe(true);
      });
    });
  });

  // =============================================================================
  // PERFORMANCE AND LOAD TESTING
  // =============================================================================

  describe('Performance Tests', () => {
    describe('Authentication Performance Benchmarks', () => {
      it('should complete login within 1 second', async () => {
        const startTime = Date.now();
        
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const endTime = Date.now();
        const responseTime = endTime - startTime;

        expect(responseTime).toBeLessThan(1000);
      });

      it('should refresh tokens within 500ms', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const startTime = Date.now();
        await authService.renewSession();
        const endTime = Date.now();

        const refreshTime = endTime - startTime;
        expect(refreshTime).toBeLessThan(500);
      });

      it('should validate sessions within 100ms', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);

        const startTime = Date.now();
        const isValid = authService.isSessionValid();
        const endTime = Date.now();

        const validationTime = endTime - startTime;
        expect(validationTime).toBeLessThan(100);
        expect(isValid).toBe(true);
      });

      it('should handle offline authentication within 200ms', async () => {
        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        await authService.authenticate(credentials);
        await authService.enableOfflineMode();

        await simulateOfflineMode(0);

        const startTime = Date.now();
        await authService.authenticate(credentials);
        const endTime = Date.now();

        const offlineAuthTime = endTime - startTime;
        expect(offlineAuthTime).toBeLessThan(200);
      });
    });

    describe('Concurrent User Load Testing', () => {
      it('should support 100 concurrent login attempts', async () => {
        const concurrentLogins = [];

        for (let i = 0; i < 100; i++) {
          const credentials: LoginCredentials = {
            email: `user${i}@testschool.edu`,
            password: 'TestPassword123!',
            schoolId: TEST_SCHOOL_ID
          };
          
          concurrentLogins.push(authService.authenticate(credentials));
        }

        const results = await Promise.allSettled(concurrentLogins);
        const successfulLogins = results.filter(r => r.status === 'fulfilled').length;

        expect(successfulLogins).toBe(100);
      });

      it('should maintain response time under load', async () => {
        const concurrentRequests = [];
        const startTime = Date.now();

        for (let i = 0; i < 50; i++) {
          concurrentRequests.push(
            authService.authenticate({
              email: `user${i}@testschool.edu`,
              password: 'TestPassword123!',
              schoolId: TEST_SCHOOL_ID
            })
          );
        }

        await Promise.all(concurrentRequests);
        const endTime = Date.now();
        const totalTime = endTime - startTime;
        const averageTime = totalTime / 50;

        expect(averageTime).toBeLessThan(2000); // Less than 2 seconds average
      });

      it('should handle zero session conflicts under load', async () => {
        const conflictTracker = jest.fn();
        authService.onSessionConflict(conflictTracker);

        const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
        const concurrentAuth = [];

        for (let i = 0; i < 10; i++) {
          concurrentAuth.push(authService.authenticate(credentials));
        }

        await Promise.all(concurrentAuth);

        expect(conflictTracker).not.toHaveBeenCalled();
      });

      it('should properly clean up resources after load testing', async () => {
        const initialMemoryUsage = authService.getMemoryUsage();

        // Simulate high load
        for (let i = 0; i < 100; i++) {
          await authService.authenticate({
            email: `user${i}@testschool.edu`,
            password: 'TestPassword123!',
            schoolId: TEST_SCHOOL_ID
          });
          await authService.terminate();
        }

        // Force garbage collection simulation
        authService.performCleanup();

        const finalMemoryUsage = authService.getMemoryUsage();
        const memoryIncrease = finalMemoryUsage - initialMemoryUsage;

        expect(memoryIncrease).toBeLessThan(10); // Less than 10MB increase
      });
    });
  });
});

// =============================================================================
// STANDALONE FUNCTION TESTS
// =============================================================================

describe('Standalone Authentication Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Configure mock API responses
    mockApiClient.post.mockResolvedValue({
      success: true,
      data: {
        token: MOCK_JWT_TOKEN,
        refreshToken: MOCK_REFRESH_TOKEN,
        user: createMockAuthUser(UserRole.PRINCIPAL)
      }
    });
  });

  describe('login function', () => {
    it('should perform basic login operation', async () => {
      const credentials: LoginCredentials = MOCK_USER_CREDENTIALS;
      
      const result = await login(credentials);

      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.token).toBe(MOCK_JWT_TOKEN);
    });

    it('should handle login failures appropriately', async () => {
      mockApiClient.post.mockRejectedValueOnce(new Error('Login failed'));
      
      const credentials: LoginCredentials = {
        email: 'invalid@test.com',
        password: 'wrong',
        schoolId: TEST_SCHOOL_ID
      };
      
      const result = await login(credentials);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('logout function', () => {
    it('should perform complete logout operation', async () => {
      mockApiClient.post.mockResolvedValueOnce({ success: true });
      
      const result = await logout();

      expect(result.success).toBe(true);
      expect(mockBrowserStorage.removeItem).toHaveBeenCalledWith('auth_token');
      expect(mockBrowserStorage.removeItem).toHaveBeenCalledWith('refresh_token');
    });
  });

  describe('hasPermission function', () => {
    it('should validate user permissions correctly', () => {
      const user = createMockAuthUser(UserRole.TEACHER, {
        permissions: ['students:read', 'classes:manage']
      });
      
      expect(hasPermission(user, PermissionAction.READ, 'students')).toBe(true);
      expect(hasPermission(user, PermissionAction.WRITE, 'students')).toBe(false);
      expect(hasPermission(user, PermissionAction.MANAGE, 'classes')).toBe(true);
    });
  });

  describe('hasRole function', () => {
    it('should validate user roles correctly', () => {
      const principalUser = createMockAuthUser(UserRole.PRINCIPAL);
      const teacherUser = createMockAuthUser(UserRole.TEACHER);
      
      expect(hasRole(principalUser, UserRole.PRINCIPAL)).toBe(true);
      expect(hasRole(principalUser, UserRole.TEACHER)).toBe(false);
      expect(hasRole(teacherUser, UserRole.TEACHER)).toBe(true);
      expect(hasRole(teacherUser, UserRole.PRINCIPAL)).toBe(false);
    });
  });
});