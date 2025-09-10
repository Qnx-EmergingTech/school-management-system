import React, { ReactElement, ReactNode } from 'react';
import { render, RenderOptions, RenderResult, screen, fireEvent, waitFor, act, cleanup, within, prettyDOM } from '@testing-library/react'; // ^14.0.0
import { Provider } from 'react-redux'; // ^8.1.0
import { MemoryRouter } from 'react-router-dom'; // ^6.8.0

// Internal context providers
import { ThemeProvider } from '../../contexts/ThemeContext';
import { AuthProvider } from '../../contexts/AuthContext';
import { OfflineProvider } from '../../contexts/OfflineContext';
import { SyncContextProvider } from '../../contexts/SyncContext';

// Redux store configuration
import { store, configureStore, RootState } from '../../store';

// Type definitions
import { AuthUser, UserRole } from '../../types/auth';
import { EducationalContext } from '../../types/sync';
import { Theme } from '../../types';

// =============================================================================
// GLOBAL TESTING CONSTANTS
// =============================================================================

const DEFAULT_TEST_THEME = 'light' as Theme; // Default theme for educational testing scenarios
const DEFAULT_EDUCATIONAL_CONTEXT = {
  schoolId: 'TEST_SCHOOL_001',
  academicYear: '2024-2025',
  userRole: UserRole.TEACHER
} as EducationalContext;
const DEFAULT_TEST_ROUTES = ['/']; // Default initial routes for testing navigation
const DEFAULT_SYNC_OPTIONS = {
  enableRealTimeUpdates: false,
  enableConflictNotifications: false,
  networkAdaptive: false,
  enableAuditLogging: true
};
const TEST_PROVIDER_WRAPPER_ID = 'test-provider-wrapper'; // Test ID for provider wrapper identification
const EDUCATIONAL_TEST_USER_DEFAULTS = {
  id: 'TEST_USER_001',
  email: 'test@school.edu',
  firstName: 'Test',
  lastName: 'User',
  role: UserRole.TEACHER,
  schoolId: 'TEST_SCHOOL_001'
} as AuthUser;

// =============================================================================
// INTERFACE DEFINITIONS
// =============================================================================

/**
 * Configuration options for renderWithProviders function with comprehensive
 * educational PWA testing customization
 */
export interface RenderWithProvidersOptions {
  /** Optional preloaded state for Redux store with educational data and authentication context */
  preloadedState?: Partial<RootState>;
  /** Optional Redux store instance for testing custom store configurations */
  store?: ReturnType<typeof configureStore>;
  /** Theme configuration for educational UI testing and accessibility validation */
  theme?: Theme;
  /** Test user configuration for role-based testing scenarios */
  user?: AuthUser | null;
  /** Authentication state for testing protected routes and permissions */
  isAuthenticated?: boolean;
  /** Educational context with school information and academic year settings */
  educationalContext?: EducationalContext;
  /** Initial router entries for navigation testing */
  initialEntries?: string[];
  /** Initial router index for navigation testing */
  initialIndex?: number;
  /** Offline mode simulation for PWA functionality testing */
  offlineMode?: boolean;
  /** Emergency mode simulation for resource-constrained scenarios */
  emergencyMode?: boolean;
  /** Sync configuration options for background synchronization testing */
  syncOptions?: Partial<typeof DEFAULT_SYNC_OPTIONS>;
  /** Enable performance metrics collection for testing optimization */
  enableMetrics?: boolean;
  /** Additional render options excluding wrapper to avoid conflicts */
  renderOptions?: Omit<RenderOptions, 'wrapper'>;
}

/**
 * Enhanced render result interface extending React Testing Library with educational
 * context access and testing utilities
 */
export interface RenderWithProvidersResult extends RenderResult {
  /** Current authenticated user for testing role-based functionality */
  user: AuthUser | null;
  /** Redux store instance for state inspection and manipulation */
  store: ReturnType<typeof configureStore>;
  /** Educational context for school-specific testing scenarios */
  educationalContext: EducationalContext;
  /** Current theme for UI consistency testing */
  theme: Theme;
  /** Enhanced query methods with educational context awareness */
  queryByRole: (role: string, options?: any) => HTMLElement | null;
  queryByTestId: (testId: string) => HTMLElement | null;
  findByRole: (role: string, options?: any) => Promise<HTMLElement>;
  findByTestId: (testId: string) => Promise<HTMLElement>;
  /** Component re-rendering with context preservation */
  rerender: (ui: ReactElement) => void;
  /** Clean unmounting with context cleanup */
  unmount: () => void;
  /** Enhanced debugging with educational context information */
  debug: (element?: Element | HTMLDocument) => void;
  /** DOM container for direct manipulation */
  container: HTMLElement;
  /** Base element for testing document-level interactions */
  baseElement: HTMLElement;
}

/**
 * Configuration interface for test store creation with educational middleware
 * and PWA functionality setup
 */
export interface StoreConfiguration {
  /** Enable offline-first middleware for PWA testing */
  enableOfflineMiddleware?: boolean;
  /** Enable background sync middleware for data synchronization testing */
  enableSyncMiddleware?: boolean;
  /** Enable educational compliance middleware for FERPA/COPPA testing */
  enableComplianceMiddleware?: boolean;
  /** Enable Redux DevTools for testing environment debugging */
  enableDevTools?: boolean;
  /** Additional custom middleware for specific testing scenarios */
  additionalMiddleware?: any[];
  /** Store enhancers for advanced testing configurations */
  enhancers?: any[];
}

/**
 * Configuration options for comprehensive provider wrapper creation with all
 * educational PWA contexts
 */
export interface ProviderWrapperOptions {
  /** Redux store instance with educational state and middleware */
  store: ReturnType<typeof configureStore>;
  /** Theme configuration for educational UI consistency */
  theme: Theme;
  /** Initial user for authentication testing scenarios */
  initialUser: AuthUser | null;
  /** Authentication state for testing protected functionality */
  isAuthenticated: boolean;
  /** Educational context with school and academic information */
  educationalContext: EducationalContext;
  /** Router configuration for navigation testing */
  routerConfig: { initialEntries: string[]; initialIndex: number };
  /** Offline state configuration for PWA testing */
  offlineConfig: { isOffline: boolean; emergencyMode: boolean };
  /** Sync configuration for background data operations */
  syncConfig: Partial<typeof DEFAULT_SYNC_OPTIONS>;
}

// =============================================================================
// FACTORY FUNCTIONS
// =============================================================================

/**
 * Factory function for creating test-specific Redux stores with educational state
 * preloading, offline-first middleware, and comprehensive testing configuration.
 * Supports custom initial state, middleware configuration, and educational context
 * setup for realistic testing scenarios.
 */
export function createTestStore(
  preloadedState?: Partial<RootState>,
  config: StoreConfiguration = {}
): ReturnType<typeof configureStore> {
  // Merge preloaded state with default educational testing state including authentication and school context
  const defaultTestState: Partial<RootState> = {
    auth: {
      user: EDUCATIONAL_TEST_USER_DEFAULTS,
      isAuthenticated: true,
      isLoading: false,
      error: null,
      session: {
        token: 'test-jwt-token',
        refreshToken: 'test-refresh-token',
        expiresAt: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
        issuedAt: Date.now(),
        lastActivity: Date.now()
      },
      permissions: ['read:students', 'write:attendance'],
      mfaRequired: false,
      passwordChangeRequired: false,
      lastLogin: Date.now(),
      loginAttempts: 0,
      accountLocked: false
    },
    sync: {
      isOnline: true,
      isSyncing: false,
      lastSyncTime: Date.now(),
      pendingOperations: [],
      conflictResolutions: [],
      syncStatistics: {
        successfulOperations: 0,
        failedOperations: 0,
        conflictsResolved: 0,
        totalSyncTime: 0
      },
      networkCondition: 'excellent' as const
    },
    ui: {
      theme: DEFAULT_TEST_THEME,
      isLoading: false,
      notifications: [],
      modals: {},
      sidebarOpen: false,
      offlineIndicatorVisible: false
    }
  };

  const mergedState = { ...defaultTestState, ...preloadedState };

  // Configure Redux store with educational reducers including auth, student, staff, supply, and sync slices
  const {
    enableOfflineMiddleware = true,
    enableSyncMiddleware = true,
    enableComplianceMiddleware = true,
    enableDevTools = true,
    additionalMiddleware = [],
    enhancers = []
  } = config;

  return configureStore({
    preloadedState: mergedState,
    middleware: (getDefaultMiddleware) => {
      let middleware = getDefaultMiddleware({
        serializableCheck: {
          // Ignore test-specific actions and paths
          ignoredActions: ['auth/setUser', 'sync/updateStatistics'],
          ignoredPaths: ['auth.session.issuedAt', 'sync.lastSyncTime']
        }
      });

      // Add offline-first middleware for PWA functionality testing and background sync simulation
      if (enableOfflineMiddleware) {
        // Note: In actual implementation, this would import from store/middleware/offlineMiddleware
        middleware = middleware.concat([] as any); // Placeholder for offline middleware
      }

      // Include educational compliance middleware for FERPA/COPPA validation and audit trail tracking
      if (enableComplianceMiddleware) {
        // Note: In actual implementation, this would import compliance middleware
        middleware = middleware.concat([] as any); // Placeholder for compliance middleware
      }

      // Add sync middleware for coordinating offline-first operations and conflict resolution testing
      if (enableSyncMiddleware) {
        // Note: In actual implementation, this would import from store/middleware/syncMiddleware
        middleware = middleware.concat([] as any); // Placeholder for sync middleware
      }

      return middleware.concat(additionalMiddleware);
    },
    devTools: enableDevTools,
    enhancers: (getDefaultEnhancers) => getDefaultEnhancers().concat(enhancers)
  });
}

/**
 * Factory function for creating test authentication users with educational roles,
 * school context, and permission configurations. Supports various educational roles
 * including Principal, Teacher, Supply Officer, and District Admin with appropriate
 * permissions and constraints for comprehensive role-based testing scenarios.
 */
export function createTestAuthUser(
  userOverrides: Partial<AuthUser> = {},
  role: UserRole = UserRole.TEACHER
): AuthUser {
  // Create base test user profile with default educational properties and school context
  const baseUser: AuthUser = {
    ...EDUCATIONAL_TEST_USER_DEFAULTS,
    role
  };

  // Apply role-specific permissions and constraints based on educational hierarchy and responsibilities
  const rolePermissions: Record<UserRole, string[]> = {
    [UserRole.DISTRICT_ADMIN]: [
      'read:all', 'write:all', 'delete:all', 'admin:system',
      'read:multi-school', 'write:policies', 'admin:users'
    ],
    [UserRole.PRINCIPAL]: [
      'read:school', 'write:school', 'read:staff', 'write:staff',
      'read:students', 'write:students', 'read:supplies', 'write:supplies',
      'read:infrastructure', 'write:infrastructure', 'admin:reports'
    ],
    [UserRole.TEACHER]: [
      'read:assigned-classes', 'write:attendance', 'read:students-assigned',
      'write:grades', 'read:supplies', 'read:infrastructure'
    ],
    [UserRole.SUPPLY_OFFICER]: [
      'read:supplies', 'write:supplies', 'read:infrastructure',
      'write:allocations', 'read:basic-student-info', 'read:staff-profiles'
    ]
  };

  // Configure school-specific context including school ID, academic year, and institutional information
  const schoolContext = {
    schoolId: userOverrides.schoolId || 'TEST_SCHOOL_001',
    schoolName: 'Test Elementary School',
    district: 'Test School District',
    academicYear: '2024-2025'
  };

  // Set up permission matrix for educational resources including students, staff, supplies, and infrastructure
  const permissions = rolePermissions[role] || rolePermissions[UserRole.TEACHER];

  // Apply FERPA/COPPA compliance settings based on user role and educational data access requirements
  const complianceSettings = {
    ferpaRights: role === UserRole.PRINCIPAL || role === UserRole.DISTRICT_ADMIN,
    coppaAccess: role !== UserRole.SUPPLY_OFFICER,
    auditRequired: true,
    dataRetention: role === UserRole.DISTRICT_ADMIN ? 'permanent' : '7_years'
  };

  // Configure offline capabilities and sync permissions based on role responsibilities and workflow needs
  const offlineCapabilities = {
    offlineDuration: role === UserRole.TEACHER ? 30 : 14, // Days
    syncPriority: role === UserRole.PRINCIPAL ? 'high' : 'medium',
    cacheSize: role === UserRole.DISTRICT_ADMIN ? 'large' : 'medium'
  };

  // Apply user overrides while maintaining educational consistency and role-based constraint validation
  return {
    ...baseUser,
    ...schoolContext,
    permissions,
    complianceSettings,
    offlineCapabilities,
    ...userOverrides
  } as AuthUser;
}

/**
 * Factory function for creating comprehensive educational context configurations
 * for testing scenarios. Includes school information, academic calendar, user roles,
 * compliance settings, and workflow-specific configurations for authentic
 * educational environment simulation in testing.
 */
export function createTestEducationalContext(
  contextOverrides: Partial<EducationalContext> = {}
): EducationalContext {
  // Initialize default educational context with realistic school information and academic calendar
  const defaultContext: EducationalContext = {
    ...DEFAULT_EDUCATIONAL_CONTEXT,
    schoolName: 'Test Elementary School',
    district: 'Test School District',
    academicCalendar: {
      startDate: new Date('2024-08-15'),
      endDate: new Date('2025-06-10'),
      quarters: [
        { name: 'Q1', start: new Date('2024-08-15'), end: new Date('2024-10-25') },
        { name: 'Q2', start: new Date('2024-10-28'), end: new Date('2025-01-17') },
        { name: 'Q3', start: new Date('2025-01-21'), end: new Date('2025-03-28') },
        { name: 'Q4', start: new Date('2025-03-31'), end: new Date('2025-06-10') }
      ],
      holidays: [
        { name: 'Thanksgiving Break', start: new Date('2024-11-25'), end: new Date('2024-11-29') },
        { name: 'Winter Break', start: new Date('2024-12-23'), end: new Date('2025-01-03') }
      ]
    },
    demographics: {
      studentCount: 450,
      staffCount: 35,
      classCount: 18,
      gradeRange: { min: 'kindergarten', max: 'grade_5' }
    },
    complianceSettings: {
      ferpaRequired: true,
      coppaApplicable: true,
      auditTrailMandatory: true,
      parentalConsentRequired: true,
      dataRetentionPeriod: '7_years'
    },
    workflowSettings: {
      attendanceRequired: true,
      gradeBookEnabled: true,
      parentPortalActive: true,
      emergencyNotifications: true,
      offlineCapability: true
    },
    offlineConfiguration: {
      maxOfflineDays: 30,
      emergencyModeThreshold: 7,
      syncPriority: 'high',
      conflictResolution: 'manual'
    }
  };

  // Apply context overrides while maintaining educational consistency and regulatory compliance requirements
  return {
    ...defaultContext,
    ...contextOverrides
  };
}

/**
 * Utility function for creating comprehensive provider wrapper component that includes
 * all application context providers in the correct hierarchical order. Used internally
 * by renderWithProviders and available for custom testing scenarios requiring specific
 * provider configurations.
 */
export function getAllProviderWrappers(options: ProviderWrapperOptions): React.FC<{ children: ReactNode }> {
  const {
    store: testStore,
    theme,
    initialUser,
    isAuthenticated,
    educationalContext,
    routerConfig,
    offlineConfig,
    syncConfig
  } = options;

  return function TestProviderWrapper({ children }: { children: ReactNode }) {
    return (
      <div data-testid={TEST_PROVIDER_WRAPPER_ID}>
        {/* Create Redux Provider wrapper with test-specific store configuration and educational state preloading */}
        <Provider store={testStore}>
          {/* Set up Authentication Provider with test user and role-based permissions for educational access control */}
          <AuthProvider 
            initialUser={initialUser} 
            isAuthenticated={isAuthenticated}
          >
            {/* Configure Theme Provider with educational theming, accessibility features, and visual customization settings */}
            <ThemeProvider 
              initialTheme={theme}
              educationalContext={{
                schoolBranding: true,
                accessibilityMode: 'enhanced',
                roleBasedStyling: true
              }}
            >
              {/* Set up Offline Provider with PWA capabilities, emergency mode simulation, and network status control */}
              <OfflineProvider
                initialEducationalContext={educationalContext}
                offlineConfig={{
                  isOffline: offlineConfig.isOffline,
                  emergencyMode: offlineConfig.emergencyMode,
                  maxOfflineDuration: educationalContext.offlineConfiguration?.maxOfflineDays || 30
                }}
              >
                {/* Configure Sync Provider with background synchronization testing and educational conflict resolution scenarios */}
                <SyncContextProvider
                  educationalContext={educationalContext}
                  syncOptions={{
                    ...DEFAULT_SYNC_OPTIONS,
                    ...syncConfig,
                    educationalCompliance: true,
                    auditTrail: true
                  }}
                >
                  {/* Create MemoryRouter wrapper for navigation testing with educational route configurations and role-based routing */}
                  <MemoryRouter 
                    initialEntries={routerConfig.initialEntries} 
                    initialIndex={routerConfig.initialIndex}
                  >
                    {children}
                  </MemoryRouter>
                </SyncContextProvider>
              </OfflineProvider>
            </ThemeProvider>
          </AuthProvider>
        </Provider>
      </div>
    );
  };
}

// =============================================================================
// PRIMARY TESTING UTILITY
// =============================================================================

/**
 * Primary testing utility function that wraps React components with all necessary
 * application context providers for comprehensive educational PWA testing. Provides
 * Theme, Authentication, Redux Store, Offline, Sync, and Routing contexts with
 * configurable options for realistic testing scenarios. Enables testing of educational
 * workflows, role-based access control, offline-first capabilities, and FERPA/COPPA
 * compliance validation.
 */
export function renderWithProviders(
  ui: ReactElement,
  options: RenderWithProvidersOptions = {}
): RenderWithProvidersResult {
  // Extract configuration options with default values for comprehensive testing setup
  const {
    preloadedState,
    store: providedStore,
    theme = DEFAULT_TEST_THEME,
    user = EDUCATIONAL_TEST_USER_DEFAULTS,
    isAuthenticated = true,
    educationalContext = DEFAULT_EDUCATIONAL_CONTEXT,
    initialEntries = DEFAULT_TEST_ROUTES,
    initialIndex = 0,
    offlineMode = false,
    emergencyMode = false,
    syncOptions = DEFAULT_SYNC_OPTIONS,
    enableMetrics = false,
    renderOptions = {}
  } = options;

  // Create test-specific Redux store with preloaded state and educational middleware configuration
  const testStore = providedStore || createTestStore(preloadedState, {
    enableOfflineMiddleware: true,
    enableSyncMiddleware: true,
    enableComplianceMiddleware: true,
    enableDevTools: true
  });

  // Configure test user authentication state with role-based permissions and educational context
  const testUser = user ? createTestAuthUser(user, user.role) : null;

  // Set up educational context with school information, academic year, and user role details
  const testEducationalContext = createTestEducationalContext(educationalContext);

  // Create comprehensive provider wrapper with all application contexts in correct hierarchy
  const AllProvidersWrapper = getAllProviderWrappers({
    store: testStore,
    theme,
    initialUser: testUser,
    isAuthenticated,
    educationalContext: testEducationalContext,
    routerConfig: { initialEntries, initialIndex },
    offlineConfig: { isOffline: offlineMode, emergencyMode },
    syncConfig: syncOptions
  });

  // Render component with React Testing Library using comprehensive provider wrapper
  const renderResult = render(ui, {
    wrapper: AllProvidersWrapper,
    ...renderOptions
  });

  // Enhance render result with educational testing utilities and context access methods
  const enhancedResult: RenderWithProvidersResult = {
    ...renderResult,
    user: testUser,
    store: testStore,
    educationalContext: testEducationalContext,
    theme,
    
    // Add custom query methods for educational components and accessibility validation
    queryByRole: (role: string, options?: any) => 
      renderResult.queryByRole(role, { ...options, timeout: 3000 }),
    queryByTestId: (testId: string) => 
      renderResult.queryByTestId(testId),
    findByRole: (role: string, options?: any) => 
      renderResult.findByRole(role, { ...options, timeout: 5000 }),
    findByTestId: (testId: string) => 
      renderResult.findByTestId(testId, { timeout: 5000 }),

    // Enhanced rerender with context preservation
    rerender: (newUi: ReactElement) => {
      renderResult.rerender(
        <AllProvidersWrapper>
          {newUi}
        </AllProvidersWrapper>
      );
    },

    // Enhanced debug with educational context information
    debug: (element?: Element | HTMLDocument) => {
      console.log('=== Educational Testing Context ===');
      console.log('User:', testUser);
      console.log('Educational Context:', testEducationalContext);
      console.log('Store State:', testStore.getState());
      console.log('=== DOM Debug ===');
      renderResult.debug(element);
    }
  };

  return enhancedResult;
}

// =============================================================================
// RE-EXPORTED TESTING UTILITIES
// =============================================================================

// Re-export React Testing Library utilities for seamless testing experience with educational component queries
export { screen };

// Re-export React Testing Library fireEvent utilities for testing educational user interactions and workflows
export { fireEvent };

// Re-export React Testing Library waitFor utility for testing async educational operations and data loading
export { waitFor };

// Re-export React Testing Library act utility for handling state updates in educational component testing
export { act };

// Re-export React Testing Library cleanup utility for proper test isolation and educational context reset
export { cleanup };

// Re-export React Testing Library within utility for scoped queries in complex educational UI components
export { within };

// Re-export React Testing Library prettyDOM utility for debugging educational component structure and styling
export { prettyDOM };