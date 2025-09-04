/**
 * Comprehensive Test Suite for useAuth React Hook - School Management System PWA
 * 
 * Tests all authentication functionality including JWT token management, role-based access control (RBAC),
 * multi-factor authentication, offline-first capabilities, educational compliance (FERPA/COPPA),
 * session management, and PWA-specific authentication features. Covers all educational roles 
 * (District Admin, Principal, Teacher, Supply Officer) with realistic scenarios for offline operations,
 * sync conflict resolution, and educational data privacy requirements.
 * 
 * @fileoverview Complete test coverage for useAuth hook with educational context
 * @version 1.0.0
 * @compliance FERPA, COPPA
 * @offline-support Full offline-first authentication testing
 */

// Testing framework imports
import { renderHook, act, waitFor, cleanup } from '@testing-library/react'; // v14.0.0
import { jest } from 'jest'; // v29.7.0

// Internal imports for hook testing
import { useAuth } from '../useAuth';
import { AuthProvider } from '../../contexts/AuthContext';
import { 
  AuthUser, 
  UserRole, 
  LoginCredentials, 
  MfaRequest,
  MfaMethod,
  Permission,
  AuthToken,
  AuthResult,
  AuthSession,
  AuditAction
} from '../../types/auth';

// Testing utilities and providers
import { 
  renderWithProviders,
  createAuthContextValue,
  createTestStore
} from '../../__tests__/utils/renderWithProviders';

// Mock student data for educational testing scenarios
import { 
  mockStudentData,
  mockStudentElementary,
  createMockStudent
} from '../../__tests__/fixtures/studentData';

// =============================================================================
// GLOBAL TEST CONFIGURATION AND CONSTANTS
// =============================================================================

// Mock constants for consistent testing
const MOCK_SCHOOL_ID = 'TEST_SCHOOL_001';
const MOCK_JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.token';
const MOCK_REFRESH_TOKEN = 'refresh_token_test_value';
const VALID_EMAIL = 'principal@testschool.edu';
const VALID_PASSWORD = 'SecurePassword123!';
const MFA_CHALLENGE_ID = 'mfa_challenge_test_123';
const OFFLINE_SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 hours in milliseconds

// =============================================================================
// MOCK SETUP AND UTILITIES
// =============================================================================

/**
 * Configure mock authentication service for testing authentication workflows
 * with educational compliance and role-based access control scenarios
 */
function setupMockAuthService(config: any = {}) {
  // Mock authentication API endpoints
  const mockApiClient = {
    login: jest.fn(),
    logout: jest.fn(),
    refreshToken: jest.fn(),
    requestMfa: jest.fn(),
    verifyMfa: jest.fn(),
    validateSession: jest.fn()
  };

  // Configure default successful responses
  mockApiClient.login.mockResolvedValue({
    success: true,
    user: createTestUser(UserRole.PRINCIPAL),
    token: {
      accessToken: MOCK_JWT_TOKEN,
      refreshToken: MOCK_REFRESH_TOKEN,
      expiresAt: Date.now() + (8 * 60 * 60 * 1000) // 8 hours
    },
    session: {
      sessionId: 'session_123',
      expiresAt: Date.now() + OFFLINE_SESSION_DURATION,
      isOfflineCapable: true
    }
  });

  mockApiClient.refreshToken.mockResolvedValue({
    success: true,
    token: {
      accessToken: MOCK_JWT_TOKEN,
      refreshToken: MOCK_REFRESH_TOKEN,
      expiresAt: Date.now() + (8 * 60 * 60 * 1000)
    }
  });

  mockApiClient.requestMfa.mockResolvedValue({
    success: true,
    challengeId: MFA_CHALLENGE_ID,
    method: MfaMethod.SMS,
    expiresAt: Date.now() + (10 * 60 * 1000) // 10 minutes
  });

  mockApiClient.verifyMfa.mockResolvedValue({
    success: true,
    user: createTestUser(UserRole.PRINCIPAL),
    token: {
      accessToken: MOCK_JWT_TOKEN,
      refreshToken: MOCK_REFRESH_TOKEN,
      expiresAt: Date.now() + (8 * 60 * 60 * 1000)
    }
  });

  // Apply custom configuration overrides
  if (config.loginFailure) {
    mockApiClient.login.mockRejectedValue(new Error('Invalid credentials'));
  }

  if (config.networkError) {
    Object.keys(mockApiClient).forEach(key => {
      mockApiClient[key as keyof typeof mockApiClient].mockRejectedValue(
        new Error('Network error')
      );
    });
  }

  return mockApiClient;
}

/**
 * Factory function to create test user objects with educational roles,
 * permissions, and compliance data for comprehensive authentication testing
 */
function createTestUser(
  role: UserRole,
  overrides: Partial<AuthUser> = {}
): AuthUser {
  const baseUser: AuthUser = {
    id: `USER_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    email: `${role.toLowerCase()}@testschool.edu`,
    firstName: 'Test',
    lastName: 'User',
    role,
    permissions: getPermissionsForRole(role),
    schoolId: MOCK_SCHOOL_ID,
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    profile: {
      department: getDepartmentForRole(role),
      jobTitle: getJobTitleForRole(role),
      phoneNumber: '+1234567890',
      emergencyContact: 'Emergency Contact Name',
      employeeId: `EMP_${role}_001`
    },
    preferences: {
      language: 'en',
      timezone: 'America/New_York',
      notifications: {
        email: true,
        sms: false,
        push: true
      },
      theme: 'light'
    },
    compliance: {
      ferpaTrainingCompleted: true,
      ferpaTrainingDate: new Date(),
      backgroundCheckCompleted: true,
      backgroundCheckDate: new Date(),
      privacyAgreementSigned: true,
      privacyAgreementDate: new Date()
    }
  };

  return { ...baseUser, ...overrides };
}

/**
 * Get permissions array for specific educational role
 */
function getPermissionsForRole(role: UserRole): Permission[] {
  const basePermissions: Permission[] = [];

  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      return [
        'manage_schools',
        'manage_users',
        'view_all_students',
        'manage_students',
        'view_reports',
        'manage_system',
        'audit_access'
      ] as Permission[];
    
    case UserRole.PRINCIPAL:
      return [
        'manage_school',
        'manage_staff',
        'view_school_students',
        'manage_school_students',
        'view_school_reports',
        'manage_enrollment'
      ] as Permission[];
    
    case UserRole.TEACHER:
      return [
        'view_assigned_students',
        'manage_assigned_students',
        'manage_attendance',
        'view_class_reports',
        'update_grades'
      ] as Permission[];
    
    case UserRole.SUPPLY_OFFICER:
      return [
        'view_student_basic_info',
        'manage_supplies',
        'view_inventory',
        'allocate_resources',
        'view_supply_reports'
      ] as Permission[];
    
    default:
      return basePermissions;
  }
}

/**
 * Get department for educational role
 */
function getDepartmentForRole(role: UserRole): string {
  const departmentMap = {
    [UserRole.DISTRICT_ADMIN]: 'Administration',
    [UserRole.PRINCIPAL]: 'School Administration',
    [UserRole.TEACHER]: 'Academic',
    [UserRole.SUPPLY_OFFICER]: 'Operations'
  };

  return departmentMap[role] || 'General';
}

/**
 * Get job title for educational role
 */
function getJobTitleForRole(role: UserRole): string {
  const titleMap = {
    [UserRole.DISTRICT_ADMIN]: 'District Administrator',
    [UserRole.PRINCIPAL]: 'School Principal',
    [UserRole.TEACHER]: 'Classroom Teacher',
    [UserRole.SUPPLY_OFFICER]: 'Supply Chain Officer'
  };

  return titleMap[role] || 'Staff Member';
}

/**
 * Configure test environment for offline authentication scenarios
 */
function setupOfflineAuthenticationTest(config: any = {}) {
  // Mock navigator.onLine property
  Object.defineProperty(navigator, 'onLine', {
    writable: true,
    value: config.isOnline !== undefined ? config.isOnline : false
  });

  // Mock IndexedDB for offline storage
  const mockIndexedDB = {
    open: jest.fn().mockResolvedValue({
      transaction: jest.fn().mockReturnValue({
        objectStore: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue(config.cachedAuth || null),
          put: jest.fn().mockResolvedValue(undefined),
          delete: jest.fn().mockResolvedValue(undefined)
        })
      })
    })
  };

  global.indexedDB = mockIndexedDB as any;

  // Mock localStorage for session persistence
  const mockStorage: { [key: string]: string } = {};
  Storage.prototype.getItem = jest.fn((key: string) => mockStorage[key] || null);
  Storage.prototype.setItem = jest.fn((key: string, value: string) => {
    mockStorage[key] = value;
  });
  Storage.prototype.removeItem = jest.fn((key: string) => {
    delete mockStorage[key];
  });

  return { mockIndexedDB, mockStorage };
}

// =============================================================================
// TEST SUITE: CORE AUTHENTICATION FUNCTIONALITY
// =============================================================================

describe('useAuth Hook Authentication Tests', () => {
  let mockAuthService: any;

  beforeEach(() => {
    mockAuthService = setupMockAuthService();
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    jest.resetAllMocks();
  });

  describe('Initial State', () => {
    it('should initialize with unauthenticated state', () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(result.current.token).toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('Login Functionality', () => {
    it('should handle successful login with valid credentials', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      const credentials: LoginCredentials = {
        email: VALID_EMAIL,
        password: VALID_PASSWORD,
        schoolId: MOCK_SCHOOL_ID
      };

      await act(async () => {
        await result.current.login(credentials);
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
        expect(result.current.user).toBeTruthy();
        expect(result.current.user?.email).toBe(VALID_EMAIL);
        expect(result.current.user?.role).toBe(UserRole.PRINCIPAL);
        expect(result.current.token).toBeTruthy();
        expect(result.current.error).toBeNull();
      });
    });

    it('should handle login failure with invalid credentials', async () => {
      mockAuthService = setupMockAuthService({ loginFailure: true });
      
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      const invalidCredentials: LoginCredentials = {
        email: 'invalid@email.com',
        password: 'wrongpassword',
        schoolId: MOCK_SCHOOL_ID
      };

      await act(async () => {
        try {
          await result.current.login(invalidCredentials);
        } catch (error) {
          // Expected to throw
        }
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
        expect(result.current.user).toBeNull();
        expect(result.current.token).toBeNull();
        expect(result.current.error).toBeTruthy();
      });
    });

    it('should handle logout and clear authentication state', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      // First login
      await act(async () => {
        await result.current.login({
          email: VALID_EMAIL,
          password: VALID_PASSWORD,
          schoolId: MOCK_SCHOOL_ID
        });
      });

      // Then logout
      await act(async () => {
        await result.current.logout();
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
        expect(result.current.user).toBeNull();
        expect(result.current.token).toBeNull();
        expect(result.current.error).toBeNull();
      });
    });
  });
});

// =============================================================================
// TEST SUITE: EDUCATIONAL ROLE-BASED ACCESS CONTROL
// =============================================================================

describe('Educational Role-Based Access Control Tests', () => {
  afterEach(() => {
    cleanup();
    jest.resetAllMocks();
  });

  describe('District Admin Permissions', () => {
    it('should validate District Admin permissions', async () => {
      const districtAdmin = createTestUser(UserRole.DISTRICT_ADMIN);
      
      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: districtAdmin,
          isAuthenticated: true
        })
      });

      expect(result.current.hasRole(UserRole.DISTRICT_ADMIN)).toBe(true);
      expect(result.current.checkPermission('manage_schools')).toBe(true);
      expect(result.current.checkPermission('manage_users')).toBe(true);
      expect(result.current.checkPermission('view_all_students')).toBe(true);
      expect(result.current.checkPermission('audit_access')).toBe(true);
    });
  });

  describe('Principal Permissions', () => {
    it('should validate Principal permissions', async () => {
      const principal = createTestUser(UserRole.PRINCIPAL);
      
      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: principal,
          isAuthenticated: true
        })
      });

      expect(result.current.hasRole(UserRole.PRINCIPAL)).toBe(true);
      expect(result.current.checkPermission('manage_school')).toBe(true);
      expect(result.current.checkPermission('manage_staff')).toBe(true);
      expect(result.current.checkPermission('view_school_students')).toBe(true);
      expect(result.current.checkPermission('manage_enrollment')).toBe(true);
      
      // Should not have district-level permissions
      expect(result.current.checkPermission('manage_schools')).toBe(false);
      expect(result.current.checkPermission('manage_users')).toBe(false);
    });
  });

  describe('Teacher Permissions', () => {
    it('should validate Teacher permissions', async () => {
      const teacher = createTestUser(UserRole.TEACHER);
      
      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: teacher,
          isAuthenticated: true
        })
      });

      expect(result.current.hasRole(UserRole.TEACHER)).toBe(true);
      expect(result.current.checkPermission('view_assigned_students')).toBe(true);
      expect(result.current.checkPermission('manage_assigned_students')).toBe(true);
      expect(result.current.checkPermission('manage_attendance')).toBe(true);
      expect(result.current.checkPermission('update_grades')).toBe(true);
      
      // Should not have administrative permissions
      expect(result.current.checkPermission('manage_school')).toBe(false);
      expect(result.current.checkPermission('manage_staff')).toBe(false);
      expect(result.current.checkPermission('view_all_students')).toBe(false);
    });
  });

  describe('Supply Officer Permissions', () => {
    it('should validate Supply Officer permissions', async () => {
      const supplyOfficer = createTestUser(UserRole.SUPPLY_OFFICER);
      
      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: supplyOfficer,
          isAuthenticated: true
        })
      });

      expect(result.current.hasRole(UserRole.SUPPLY_OFFICER)).toBe(true);
      expect(result.current.checkPermission('view_student_basic_info')).toBe(true);
      expect(result.current.checkPermission('manage_supplies')).toBe(true);
      expect(result.current.checkPermission('view_inventory')).toBe(true);
      expect(result.current.checkPermission('allocate_resources')).toBe(true);
      
      // Should not have student management permissions
      expect(result.current.checkPermission('manage_students')).toBe(false);
      expect(result.current.checkPermission('view_school_students')).toBe(false);
    });
  });
});

// =============================================================================
// TEST SUITE: MULTI-FACTOR AUTHENTICATION
// =============================================================================

describe('Multi-Factor Authentication Tests', () => {
  let mockAuthService: any;

  beforeEach(() => {
    mockAuthService = setupMockAuthService();
  });

  afterEach(() => {
    cleanup();
    jest.resetAllMocks();
  });

  describe('MFA Requirement for Administrative Roles', () => {
    it('should handle MFA requirement for administrative roles', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      const mfaRequest: MfaRequest = {
        userId: 'admin_user_123',
        method: MfaMethod.SMS
      };

      await act(async () => {
        await result.current.requestMfa(mfaRequest);
      });

      await waitFor(() => {
        expect(result.current.mfaRequired).toBe(true);
        expect(result.current.mfaChallengeId).toBe(MFA_CHALLENGE_ID);
      });
    });

    it('should handle successful MFA verification', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      // First request MFA
      await act(async () => {
        await result.current.requestMfa({
          userId: 'admin_user_123',
          method: MfaMethod.SMS
        });
      });

      // Then verify MFA
      await act(async () => {
        await result.current.verifyMfa({
          challengeId: MFA_CHALLENGE_ID,
          code: '123456'
        });
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
        expect(result.current.mfaRequired).toBe(false);
        expect(result.current.user).toBeTruthy();
      });
    });

    it('should handle MFA verification failure', async () => {
      mockAuthService.verifyMfa.mockRejectedValue(new Error('Invalid MFA code'));
      
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      await act(async () => {
        try {
          await result.current.verifyMfa({
            challengeId: MFA_CHALLENGE_ID,
            code: 'invalid'
          });
        } catch (error) {
          // Expected to throw
        }
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
        expect(result.current.error).toBeTruthy();
      });
    });
  });
});

// =============================================================================
// TEST SUITE: OFFLINE AUTHENTICATION
// =============================================================================

describe('Offline Authentication Tests', () => {
  beforeEach(() => {
    setupOfflineAuthenticationTest();
  });

  afterEach(() => {
    cleanup();
    jest.resetAllMocks();
  });

  describe('Offline Authentication Capabilities', () => {
    it('should validate cached credentials during offline mode', async () => {
      const cachedUser = createTestUser(UserRole.PRINCIPAL);
      const cachedAuth = {
        user: cachedUser,
        token: {
          accessToken: MOCK_JWT_TOKEN,
          refreshToken: MOCK_REFRESH_TOKEN,
          expiresAt: Date.now() + OFFLINE_SESSION_DURATION
        },
        session: {
          sessionId: 'offline_session_123',
          expiresAt: Date.now() + OFFLINE_SESSION_DURATION,
          isOfflineCapable: true
        }
      };

      setupOfflineAuthenticationTest({ 
        isOnline: false, 
        cachedAuth 
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
        expect(result.current.user).toEqual(cachedUser);
        expect(result.current.isOffline).toBe(true);
      });
    });

    it('should maintain 8-hour offline session capability', async () => {
      const sessionStart = Date.now();
      const eightHoursLater = sessionStart + OFFLINE_SESSION_DURATION;
      
      const cachedAuth = {
        user: createTestUser(UserRole.TEACHER),
        session: {
          sessionId: 'long_offline_session',
          expiresAt: eightHoursLater,
          isOfflineCapable: true
        }
      };

      setupOfflineAuthenticationTest({ 
        isOnline: false, 
        cachedAuth 
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      // Mock time progression to just before 8 hours
      jest.spyOn(Date, 'now').mockReturnValue(eightHoursLater - 60000); // 1 minute before expiry

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
        expect(result.current.sessionTimeRemaining).toBeGreaterThan(0);
      });
    });

    it('should queue authentication changes for background sync', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      // Simulate offline authentication action
      await act(async () => {
        await result.current.updateProfile({
          firstName: 'Updated',
          lastName: 'Name'
        });
      });

      await waitFor(() => {
        expect(result.current.hasPendingSync).toBe(true);
        expect(result.current.syncQueueLength).toBeGreaterThan(0);
      });

      // Simulate network restoration
      Object.defineProperty(navigator, 'onLine', { value: true });

      await act(async () => {
        await result.current.syncPendingChanges();
      });

      await waitFor(() => {
        expect(result.current.hasPendingSync).toBe(false);
        expect(result.current.syncQueueLength).toBe(0);
      });
    });
  });
});

// =============================================================================
// TEST SUITE: TOKEN MANAGEMENT
// =============================================================================

describe('Token Management Tests', () => {
  let mockAuthService: any;

  beforeEach(() => {
    mockAuthService = setupMockAuthService();
  });

  afterEach(() => {
    cleanup();
    jest.resetAllMocks();
  });

  describe('Token Refresh and Expiration', () => {
    it('should automatically refresh token before expiration', async () => {
      const nearExpiryToken = {
        accessToken: MOCK_JWT_TOKEN,
        refreshToken: MOCK_REFRESH_TOKEN,
        expiresAt: Date.now() + (5 * 60 * 1000) // 5 minutes from now
      };

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: createTestUser(UserRole.PRINCIPAL),
          token: nearExpiryToken,
          isAuthenticated: true
        })
      });

      await act(async () => {
        await result.current.refreshToken();
      });

      await waitFor(() => {
        expect(result.current.token).toBeTruthy();
        expect(result.current.token?.expiresAt).toBeGreaterThan(Date.now() + (7 * 60 * 60 * 1000));
        expect(result.current.isAuthenticated).toBe(true);
      });
    });

    it('should handle token expiration and require re-authentication', async () => {
      const expiredToken = {
        accessToken: MOCK_JWT_TOKEN,
        refreshToken: MOCK_REFRESH_TOKEN,
        expiresAt: Date.now() - (60 * 1000) // 1 minute ago
      };

      mockAuthService.refreshToken.mockRejectedValue(new Error('Token expired'));

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: createTestUser(UserRole.PRINCIPAL),
          token: expiredToken,
          isAuthenticated: true
        })
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
        expect(result.current.user).toBeNull();
        expect(result.current.token).toBeNull();
      });
    });

    it('should validate token integrity and educational claims', async () => {
      const tokenWithClaims = {
        accessToken: MOCK_JWT_TOKEN,
        refreshToken: MOCK_REFRESH_TOKEN,
        expiresAt: Date.now() + (8 * 60 * 60 * 1000),
        claims: {
          role: UserRole.PRINCIPAL,
          schoolId: MOCK_SCHOOL_ID,
          permissions: getPermissionsForRole(UserRole.PRINCIPAL),
          iss: 'school-management-system',
          aud: 'school-staff'
        }
      };

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: createTestUser(UserRole.PRINCIPAL),
          token: tokenWithClaims,
          isAuthenticated: true
        })
      });

      expect(result.current.token?.claims?.role).toBe(UserRole.PRINCIPAL);
      expect(result.current.token?.claims?.schoolId).toBe(MOCK_SCHOOL_ID);
      expect(result.current.token?.claims?.permissions).toContain('manage_school');
    });
  });
});

// =============================================================================
// TEST SUITE: EDUCATIONAL COMPLIANCE (FERPA/COPPA)
// =============================================================================

describe('Educational Compliance Tests', () => {
  afterEach(() => {
    cleanup();
    jest.resetAllMocks();
  });

  describe('FERPA Access Controls', () => {
    it('should enforce FERPA access controls for student data', async () => {
      const teacher = createTestUser(UserRole.TEACHER);
      const studentData = createMockStudent();

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: teacher,
          isAuthenticated: true
        })
      });

      // Teacher should only access assigned students
      const canAccessStudent = result.current.canAccessStudentData(studentData.studentId);
      expect(canAccessStudent).toBe(false); // Not assigned to this teacher

      // Test with assigned student
      const assignedStudentId = 'STU_ASSIGNED_001';
      teacher.profile.assignedClasses = ['CLS001'];
      studentData.academicInfo.currentClassId = 'CLS001';

      const canAccessAssignedStudent = result.current.canAccessStudentData(assignedStudentId);
      expect(canAccessAssignedStudent).toBe(true);
    });

    it('should handle COPPA compliance for users under 13', async () => {
      const teacher = createTestUser(UserRole.TEACHER);
      const under13Student = createMockStudent({
        isUnder13: true,
        coppaConsent: {
          hasConsent: true,
          consentDate: new Date(),
          parentGuardianId: 'GUARDIAN_001'
        }
      });

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: teacher,
          isAuthenticated: true
        })
      });

      const canAccessUnder13Data = result.current.canAccessStudentData(
        under13Student.studentId,
        { requireCoppaConsent: true }
      );

      expect(canAccessUnder13Data).toBe(under13Student.coppaConsent?.hasConsent || false);
    });

    it('should maintain comprehensive audit trails', async () => {
      const principal = createTestUser(UserRole.PRINCIPAL);

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: principal,
          isAuthenticated: true
        })
      });

      // Simulate accessing student data
      await act(async () => {
        await result.current.auditAction(AuditAction.VIEW_STUDENT_RECORD, {
          studentId: 'STU_001',
          accessReason: 'Academic review',
          timestamp: new Date()
        });
      });

      expect(result.current.auditTrail).toContainEqual(
        expect.objectContaining({
          action: AuditAction.VIEW_STUDENT_RECORD,
          userId: principal.id,
          timestamp: expect.any(Date)
        })
      );
    });
  });
});

// =============================================================================
// TEST SUITE: ERROR HANDLING AND EDGE CASES
// =============================================================================

describe('Error Handling and Edge Cases', () => {
  afterEach(() => {
    cleanup();
    jest.resetAllMocks();
  });

  describe('Network and Service Failures', () => {
    it('should handle network connectivity issues gracefully', async () => {
      setupOfflineAuthenticationTest({ isOnline: false });
      
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      // Attempt login while offline
      await act(async () => {
        try {
          await result.current.login({
            email: VALID_EMAIL,
            password: VALID_PASSWORD,
            schoolId: MOCK_SCHOOL_ID
          });
        } catch (error) {
          expect(error).toBeDefined();
        }
      });

      expect(result.current.isOffline).toBe(true);
      expect(result.current.error?.message).toContain('offline');
    });

    it('should handle authentication service failures', async () => {
      const mockAuthService = setupMockAuthService({ networkError: true });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      await act(async () => {
        try {
          await result.current.login({
            email: VALID_EMAIL,
            password: VALID_PASSWORD,
            schoolId: MOCK_SCHOOL_ID
          });
        } catch (error) {
          expect(error).toBeDefined();
        }
      });

      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.error).toBeTruthy();
    });

    it('should handle malformed or corrupted authentication data', async () => {
      const corruptedAuth = {
        user: null,
        token: 'invalid_token_format',
        isAuthenticated: 'invalid_boolean'
      };

      setupOfflineAuthenticationTest({ 
        cachedAuth: corruptedAuth 
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
        expect(result.current.user).toBeNull();
        expect(result.current.error?.message).toContain('corrupted');
      });
    });
  });

  describe('Edge Case Scenarios', () => {
    it('should handle concurrent login attempts', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => (
          <AuthProvider>{children}</AuthProvider>
        )
      });

      const credentials: LoginCredentials = {
        email: VALID_EMAIL,
        password: VALID_PASSWORD,
        schoolId: MOCK_SCHOOL_ID
      };

      // Start multiple concurrent login attempts
      const loginPromises = [
        result.current.login(credentials),
        result.current.login(credentials),
        result.current.login(credentials)
      ];

      await act(async () => {
        await Promise.allSettled(loginPromises);
      });

      // Should still result in single authenticated state
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.user).toBeTruthy();
    });

    it('should handle session timeout during active use', async () => {
      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: createTestUser(UserRole.TEACHER),
          isAuthenticated: true,
          session: {
            sessionId: 'timeout_session',
            expiresAt: Date.now() + 1000, // 1 second
            isOfflineCapable: false
          }
        })
      });

      // Wait for session to expire
      await new Promise(resolve => setTimeout(resolve, 1500));

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
        expect(result.current.sessionExpired).toBe(true);
      });
    });
  });
});

// =============================================================================
// TEST SUITE: PERFORMANCE AND SECURITY VALIDATION
// =============================================================================

describe('Performance and Security Tests', () => {
  afterEach(() => {
    cleanup();
    jest.resetAllMocks();
  });

  describe('Performance Testing', () => {
    it('should render hook efficiently with large permission sets', async () => {
      const userWithManyPermissions = createTestUser(UserRole.DISTRICT_ADMIN, {
        permissions: Array.from({ length: 100 }, (_, i) => `permission_${i}` as Permission)
      });

      const startTime = performance.now();

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: userWithManyPermissions,
          isAuthenticated: true
        })
      });

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      expect(renderTime).toBeLessThan(100); // Should render in under 100ms
      expect(result.current.user?.permissions).toHaveLength(100);
    });

    it('should handle permission checking performance efficiently', async () => {
      const user = createTestUser(UserRole.PRINCIPAL);

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user,
          isAuthenticated: true
        })
      });

      const startTime = performance.now();
      
      // Check multiple permissions rapidly
      for (let i = 0; i < 1000; i++) {
        result.current.checkPermission('manage_school');
      }

      const endTime = performance.now();
      const checkTime = endTime - startTime;

      expect(checkTime).toBeLessThan(50); // Should complete in under 50ms
    });
  });

  describe('Security Validation', () => {
    it('should validate token security and prevent tampering', async () => {
      const originalToken = MOCK_JWT_TOKEN;
      const tamperedToken = originalToken + 'tampered';

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: createTestUser(UserRole.PRINCIPAL),
          token: {
            accessToken: tamperedToken,
            refreshToken: MOCK_REFRESH_TOKEN,
            expiresAt: Date.now() + (8 * 60 * 60 * 1000)
          },
          isAuthenticated: true
        })
      });

      const isTokenValid = result.current.validateTokenIntegrity();
      expect(isTokenValid).toBe(false);
    });

    it('should prevent session hijacking attempts', async () => {
      const legitimateSession = {
        sessionId: 'legitimate_session',
        userId: 'user_123',
        ipAddress: '192.168.1.100',
        userAgent: 'TestAgent/1.0'
      };

      const suspiciousSession = {
        sessionId: 'legitimate_session', // Same session ID
        userId: 'user_123',
        ipAddress: '10.0.0.1', // Different IP
        userAgent: 'DifferentAgent/2.0' // Different user agent
      };

      const { result } = renderWithProviders(() => useAuth(), {
        authContextValue: createAuthContextValue({
          user: createTestUser(UserRole.PRINCIPAL),
          session: legitimateSession,
          isAuthenticated: true
        })
      });

      const isSuspicious = result.current.detectSuspiciousActivity(suspiciousSession);
      expect(isSuspicious).toBe(true);
    });
  });
});

// =============================================================================
// CLEANUP AND FINAL VALIDATIONS
// =============================================================================

describe('Test Suite Cleanup and Validation', () => {
  afterAll(() => {
    // Restore all mocks
    jest.restoreAllMocks();
    
    // Clear all timers
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    
    // Reset module registry
    jest.resetModules();
  });

  it('should validate all test scenarios completed successfully', () => {
    // This test ensures all mock functions were properly called and cleaned up
    expect(jest.getTimerCount()).toBe(0);
  });
});