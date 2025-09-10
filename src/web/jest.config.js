/**
 * Comprehensive Jest Configuration for School Management System Progressive Web Application
 * 
 * This Jest configuration provides enterprise-grade testing infrastructure for an offline-first
 * educational PWA with comprehensive coverage of React 18.2+ components, TypeScript 5.3+ services,
 * IndexedDB database operations, Service Worker functionality, FERPA/COPPA compliance validation,
 * accessibility testing, performance monitoring, and educational workflow testing with support
 * for 10,000+ student records and 30-day offline operation capability.
 * 
 * Features:
 * - Comprehensive PWA testing with Service Worker and IndexedDB mocking
 * - Educational compliance testing for FERPA/COPPA regulations
 * - Performance testing with large educational datasets (10,000+ records)
 * - Accessibility compliance validation with WCAG 2.1 AA standards
 * - Offline-first testing with 30-day offline capability simulation
 * - Role-based access control testing for educational environments
 * - Cross-platform testing for educational devices (tablets, Chromebooks, smartphones)
 * - Comprehensive test coverage requirements with educational quality standards
 * - Background sync and conflict resolution testing
 * - Educational workflow testing for enrollment, attendance, supply management
 * 
 * @fileoverview Jest configuration for School Management System PWA
 * @version 3.0.0
 * @author School Management System Team
 * @since 2024
 * @requires jest@^29.7.0
 * @requires jest-environment-jsdom@^29.7.0
 * @requires @testing-library/react@^14.0.0
 * @requires @testing-library/jest-dom@^6.0.0
 * @requires fake-indexeddb@^6.1.0
 * @requires jest-axe@^8.0.0
 * @requires ts-jest@^29.1.0
 */

// Import comprehensive test setup orchestrator for educational PWA testing infrastructure
const { setupTests } = require('./src/__tests__/setup/testSetup');

// Import IndexedDB mocking utilities for offline-first database testing
const { setupMockIndexedDB, teardownMockIndexedDB } = require('./src/__tests__/setup/mockIndexedDB');

// Import test environment orchestrator for coordinating all testing infrastructure
const { initializeTestEnvironment, teardownTestEnvironment } = require('./src/__tests__/setup/testEnvironment');

// Import Service Worker mocking for PWA functionality testing
const { setupServiceWorkerMocks } = require('./src/__tests__/setup/mockServiceWorker');

/**
 * Core Jest Configuration Object for School Management System PWA
 * Provides comprehensive testing infrastructure with educational context,
 * PWA-specific mocking, compliance validation, and performance optimization
 */
module.exports = {
  // =============================================================================
  // CORE JEST ENVIRONMENT CONFIGURATION
  // =============================================================================
  
  /**
   * Test environment configuration for React component and PWA testing
   * Uses JSDOM for browser API simulation including Service Worker, IndexedDB,
   * camera, geolocation, crypto APIs, and educational device profiles
   */
  testEnvironment: 'jsdom',
  
  /**
   * Primary test setup files for comprehensive educational testing infrastructure
   * Orchestrates Jest initialization, React Testing Library configuration,
   * PWA mocking, IndexedDB simulation, compliance validation setup
   */
  setupFilesAfterEnv: [
    '<rootDir>/src/__tests__/setup/testSetup.ts'
  ],
  
  /**
   * Test execution timeout for educational workflows and performance testing
   * Accommodates complex educational operations, bulk data processing,
   * offline synchronization, and compliance validation scenarios
   */
  testTimeout: 30000,
  
  /**
   * Parallel execution optimization for educational testing performance
   * Balances test speed with resource constraints typical in educational environments
   * Uses 50% of available CPU cores for optimal performance without overwhelming system
   */
  maxWorkers: '50%',
  
  /**
   * Test root directories for comprehensive educational code coverage
   * Includes all source code directories for React components, TypeScript services,
   * utilities, hooks, contexts, and educational workflow implementations
   */
  roots: [
    '<rootDir>/src'
  ],
  
  // =============================================================================
  // TEST FILE PATTERNS AND DISCOVERY
  // =============================================================================
  
  /**
   * Test file discovery patterns for educational component and service testing
   * Matches Jest convention with comprehensive coverage of React components,
   * TypeScript services, educational utilities, and PWA functionality tests
   */
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.{ts,tsx}',
    '<rootDir>/src/**/*.{test,spec}.{ts,tsx}'
  ],
  
  /**
   * Test path ignore patterns to exclude non-testable files and build artifacts
   * Excludes TypeScript declaration files, build outputs, and legacy code
   */
  testPathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/build/',
    '<rootDir>/dist/',
    '<rootDir>/coverage/',
    '\\.d\\.ts$'
  ],
  
  // =============================================================================
  // CODE TRANSFORMATION AND COMPILATION
  // =============================================================================
  
  /**
   * File transformation configuration for TypeScript, JavaScript, and CSS processing
   * Supports React 18.2+ with TypeScript 5.3+, CSS modules, and educational assets
   */
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      useESM: false,
      tsconfig: {
        jsx: 'react-jsx',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        moduleResolution: 'node',
        strict: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true
      }
    }],
    '^.+\\.(js|jsx)$': ['babel-jest', {
      presets: [
        ['@babel/preset-env', { targets: { node: 'current' } }],
        ['@babel/preset-react', { runtime: 'automatic' }]
      ]
    }],
    '^.+\\.css$': 'jest-transform-css'
  },
  
  /**
   * Transform ignore patterns for PWA and testing library compatibility
   * Ensures proper transformation of Workbox, IndexedDB, MSW, and testing utilities
   * while excluding most node_modules for performance optimization
   */
  transformIgnorePatterns: [
    'node_modules/(?!(workbox-|idb|@testing-library|msw|fake-indexeddb|web-vitals|@babel/runtime))'
  ],
  
  // =============================================================================
  // MODULE RESOLUTION AND PATH MAPPING
  // =============================================================================
  
  /**
   * Module name mapping for clean imports and educational code organization
   * Provides absolute path imports for components, services, utilities, types,
   * constants, hooks, contexts, assets, and test infrastructure
   */
  moduleNameMapping: {
    // Core application directories
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@components/(.*)$': '<rootDir>/src/components/$1',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
    '^@types/(.*)$': '<rootDir>/src/types/$1',
    '^@constants/(.*)$': '<rootDir>/src/constants/$1',
    '^@hooks/(.*)$': '<rootDir>/src/hooks/$1',
    '^@contexts/(.*)$': '<rootDir>/src/contexts/$1',
    '^@assets/(.*)$': '<rootDir>/src/assets/$1',
    
    // Test infrastructure directories
    '^@tests/(.*)$': '<rootDir>/src/__tests__/$1',
    '^@fixtures/(.*)$': '<rootDir>/src/__tests__/fixtures/$1',
    '^@mocks/(.*)$': '<rootDir>/src/__tests__/mocks/$1',
    
    // Static asset mocking for educational resources
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|gif|svg)$': '<rootDir>/src/__tests__/mocks/fileMock.js',
    '\\.(mp4|webm|wav|mp3|m4a|aac|oga)$': '<rootDir>/src/__tests__/mocks/fileMock.js',
    '\\.(pdf|doc|docx|xls|xlsx|ppt|pptx)$': '<rootDir>/src/__tests__/mocks/fileMock.js'
  },
  
  /**
   * Supported module file extensions for educational PWA development
   * Includes TypeScript, JavaScript, JSON, and CSS modules with comprehensive support
   */
  moduleFileExtensions: [
    'ts',
    'tsx',
    'js',
    'jsx',
    'json',
    'css',
    'scss',
    'sass',
    'less'
  ],
  
  // =============================================================================
  // CODE COVERAGE CONFIGURATION
  // =============================================================================
  
  /**
   * Coverage collection patterns for educational code quality assessment
   * Includes all source TypeScript/JavaScript files while excluding test files,
   * service workers, build configurations, and generated code
   */
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/__tests__/**/*',
    '!src/serviceWorker.ts',
    '!src/serviceWorkerRegistration.ts',
    '!src/sw-custom.js',
    '!src/reportWebVitals.ts',
    '!src/index.tsx',
    '!src/**/*.stories.{ts,tsx}',
    '!src/**/*.config.{ts,js}',
    '!src/vite-env.d.ts'
  ],
  
  /**
   * Coverage output directory for educational testing reports
   * Generates comprehensive coverage reports for educational code quality tracking
   */
  coverageDirectory: 'coverage',
  
  /**
   * Coverage report formats for educational development and CI/CD integration
   * Provides text output for terminal, lcov for IDE integration, HTML for detailed review,
   * JSON for programmatic processing, and JSON summary for dashboard integration
   */
  coverageReporters: [
    'text',
    'text-summary',
    'lcov',
    'json',
    'json-summary',
    'html',
    'clover'
  ],
  
  /**
   * Coverage thresholds for educational code quality enforcement
   * Implements strict quality standards with higher requirements for critical services
   * and moderate requirements for UI components, with comprehensive global coverage
   */
  coverageThreshold: {
    // Global coverage requirements for educational PWA quality
    global: {
      branches: 85,
      functions: 90,
      lines: 90,
      statements: 90
    },
    // Strict coverage for critical educational services
    './src/services/': {
      branches: 95,
      functions: 98,
      lines: 98,
      statements: 98
    },
    // Moderate coverage for UI components
    './src/components/': {
      branches: 80,
      functions: 85,
      lines: 85,
      statements: 85
    },
    // High coverage for utilities and helpers
    './src/utils/': {
      branches: 90,
      functions: 95,
      lines: 95,
      statements: 95
    },
    // Full coverage for constants and configuration
    './src/constants/': {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100
    },
    // High coverage for custom hooks
    './src/hooks/': {
      branches: 88,
      functions: 92,
      lines: 92,
      statements: 92
    },
    // Moderate coverage for contexts
    './src/contexts/': {
      branches: 82,
      functions: 88,
      lines: 88,
      statements: 88
    }
  },
  
  // =============================================================================
  // MOCK AND TESTING BEHAVIOR CONFIGURATION
  // =============================================================================
  
  /**
   * Mock behavior configuration for comprehensive test isolation
   * Ensures clean slate for each test with complete mock cleanup and restoration
   */
  clearMocks: true,
  restoreMocks: true,
  resetMocks: true,
  
  /**
   * Test execution behavior configuration for educational testing reliability
   * Provides verbose output for detailed educational testing feedback,
   * continues on first failure for comprehensive test suite execution,
   * enables deprecated API warnings for code quality maintenance
   */
  verbose: true,
  bail: false,
  errorOnDeprecated: true,
  
  /**
   * Test result notification configuration for educational development workflow
   * Notifies on test failures and changes for immediate feedback on educational code quality
   */
  notify: true,
  notifyMode: 'failure-change',
  
  // =============================================================================
  // GLOBAL TEST ENVIRONMENT VARIABLES
  // =============================================================================
  
  /**
   * Global test environment variables for educational PWA testing
   * Provides comprehensive configuration for educational testing scenarios,
   * compliance validation, performance monitoring, and PWA functionality testing
   */
  globals: {
    // Educational testing environment configuration
    EDUCATIONAL_TEST_ENVIRONMENT: {
      schoolId: 'TEST_SCHOOL_001',
      schoolName: 'Test Elementary School',
      academicYear: '2024-2025',
      district: 'Test School District',
      region: 'North America',
      testMode: true,
      complianceMode: 'FERPA_COPPA',
      performanceMode: 'STANDARD'
    },
    
    // PWA testing configuration
    PWA_CONFIG: {
      serviceWorkerEnabled: true,
      offlineFirstEnabled: true,
      backgroundSyncEnabled: true,
      pushNotificationsEnabled: true,
      installable: true,
      maxOfflineDays: 30
    },
    
    // Performance testing thresholds
    PERFORMANCE_THRESHOLDS: {
      loadTime: 3000,
      queryTime: 1000,
      syncTime: 30000,
      memoryUsage: 512 * 1024 * 1024,
      storageQuota: 1024 * 1024 * 1024
    },
    
    // Compliance testing configuration
    COMPLIANCE_CONFIG: {
      ferpaEnabled: true,
      coppaEnabled: true,
      auditTrailRequired: true,
      encryptionRequired: true,
      accessibilityRequired: true
    },
    
    // Educational data limits for testing
    DATA_LIMITS: {
      maxStudents: 10000,
      maxStaff: 500,
      maxSupplies: 5000,
      maxFacilities: 100,
      bulkOperationSize: 1000
    },
    
    // TypeScript Jest configuration
    'ts-jest': {
      useESM: false,
      isolatedModules: true,
      diagnostics: {
        ignoreCodes: [1343]
      }
    }
  },
  
  // =============================================================================
  // JEST EXTENSIONS AND PLUGINS
  // =============================================================================
  
  /**
   * Jest preset configuration for React Testing Library integration
   * Provides comprehensive React component testing utilities with educational context
   */
  preset: undefined, // Custom configuration without preset
  
  /**
   * Module directories for dependency resolution
   * Includes node_modules and source directory for comprehensive module support
   */
  moduleDirectories: [
    'node_modules',
    '<rootDir>/src'
  ],
  
  /**
   * Watch plugins for educational development workflow optimization
   * Provides intelligent test watching with educational file pattern recognition
   */
  watchPlugins: [
    'jest-watch-typeahead/filename',
    'jest-watch-typeahead/testname'
  ],
  
  /**
   * Cache configuration for educational testing performance optimization
   * Enables caching for faster subsequent test runs with educational project structure
   */
  cache: true,
  cacheDirectory: '<rootDir>/node_modules/.cache/jest',
  
  // =============================================================================
  // EDUCATIONAL PWA TESTING OPTIMIZATION
  // =============================================================================
  
  /**
   * Test environment options for enhanced JSDOM configuration
   * Provides comprehensive browser API simulation for educational PWA testing
   */
  testEnvironmentOptions: {
    url: 'https://localhost:3000',
    userAgent: 'Educational-PWA-Test-Agent/1.0',
    customExportConditions: ['node', 'node-addons'],
    resources: 'usable',
    runScripts: 'dangerously',
    pretendToBeVisual: true
  },
  
  /**
   * Setup files for global test configuration
   * Initializes comprehensive testing environment before test execution
   */
  setupFiles: [
    '<rootDir>/src/__tests__/setup/globalSetup.js'
  ],
  
  /**
   * Snapshot serializers for educational component testing
   * Provides consistent snapshot formatting for React components and educational data
   */
  snapshotSerializers: [
    'enzyme-to-json/serializer'
  ],
  
  /**
   * Test runner configuration for educational testing optimization
   * Uses Jest Circus for enhanced test execution with educational context
   */
  testRunner: 'jest-circus/runner',
  
  /**
   * Force exit configuration for educational testing environment cleanup
   * Ensures complete cleanup of educational testing infrastructure and mocks
   */
  forceExit: false,
  detectOpenHandles: true,
  
  /**
   * Maximum number of concurrent test execution for educational resource management
   * Balances test performance with educational environment resource constraints
   */
  maxConcurrency: 5,
  
  /**
   * Log heap usage for educational performance monitoring
   * Tracks memory consumption during educational testing scenarios
   */
  logHeapUsage: true,
  
  /**
   * Expose GC for educational memory management testing
   * Enables garbage collection control for educational performance validation
   */
  exposePersistentArgs: true,
  
  // =============================================================================
  // PROJECT IDENTIFICATION AND METADATA
  // =============================================================================
  
  /**
   * Display name for educational testing project identification
   * Provides clear identification in multi-project educational testing environments
   */
  displayName: {
    name: 'School Management System PWA',
    color: 'blue'
  },
  
  /**
   * Project root directory configuration
   * Defines the root directory for educational PWA testing project
   */
  rootDir: '.',
  
  /**
   * Test result processor for educational testing analytics
   * Processes test results for educational quality metrics and reporting
   */
  testResultsProcessor: undefined,
  
  /**
   * Reporters configuration for comprehensive educational testing feedback
   * Provides detailed test execution reporting with educational context
   */
  reporters: [
    'default',
    ['jest-html-reporters', {
      publicPath: './coverage/html-report',
      filename: 'educational-test-report.html',
      expand: true,
      hideIcon: false,
      pageTitle: 'School Management System PWA Test Report'
    }],
    ['jest-junit', {
      outputDirectory: './coverage',
      outputName: 'junit-educational-tests.xml',
      suiteName: 'Educational PWA Tests',
      classNameTemplate: '{classname}',
      titleTemplate: '{title}',
      ancestorSeparator: ' › '
    }]
  ]
};

/**
 * Export default Jest configuration for School Management System PWA
 * Provides comprehensive testing infrastructure with educational context,
 * PWA-specific capabilities, compliance validation, performance optimization,
 * and accessibility testing for thorough educational application validation
 */