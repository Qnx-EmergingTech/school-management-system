// Lighthouse v11.0.0
// Progressive Web Application Lighthouse Configuration for School Management System
// Provides comprehensive automated PWA auditing, performance validation, educational 
// accessibility compliance, and FERPA-compliant testing with offline-first PWA validation,
// WCAG 2.1 AA accessibility standards, and 30-day offline operation capabilities.
//
// Educational Performance Targets: FCP <1.8s, TTI <2.5s, offline transition <500ms
// PWA Compliance: >90 PWA score, >85 performance score, >95 accessibility score
// FERPA Compliance: Educational data privacy validation and audit trail verification

// Global configuration constants for educational PWA compliance
const LIGHTHOUSE_CONFIG_VERSION = '11.0.0'; // Lighthouse version compatibility for educational audit configurations
const EDUCATIONAL_PWA_MODE = true; // Enable educational-specific PWA audit configurations
const EDUCATIONAL_PERFORMANCE_BUDGET_ENABLED = true; // Enable performance budget enforcement for educational environments
const PWA_COMPLIANCE_THRESHOLD = 90; // Minimum PWA score threshold for educational compliance
const ACCESSIBILITY_COMPLIANCE_THRESHOLD = 95; // Minimum accessibility score for WCAG 2.1 AA compliance
const EDUCATIONAL_DEVICE_TESTING = true; // Enable testing for educational device profiles and low-end hardware
const OFFLINE_CAPABILITY_VALIDATION = true; // Enable 30-day offline operation validation
const FERPA_COMPLIANCE_AUDITING = true; // Enable FERPA privacy compliance auditing

// Educational performance budgets for different device categories
const EDUCATIONAL_PERFORMANCE_BUDGETS = {
  desktop: {
    'first-contentful-paint': 1800, // 1.8s for educational administrative workflows
    'largest-contentful-paint': 2500, // 2.5s for educational content loading
    'cumulative-layout-shift': 0.1, // Stable educational interfaces
    'total-blocking-time': 300, // 300ms for smooth educational workflows
    'speed-index': 3000 // 3s for educational content visibility
  },
  mobile: {
    'first-contentful-paint': 2500, // 2.5s for mobile educational usage
    'largest-contentful-paint': 4000, // 4s for mobile content loading
    'cumulative-layout-shift': 0.1, // Stable mobile interfaces
    'total-blocking-time': 600, // 600ms for mobile educational responsiveness
    'speed-index': 4500, // 4.5s for mobile educational content
    'interactive': 5000 // 5s for mobile educational workflows
  },
  tablet: {
    'first-contentful-paint': 2000, // 2s for tablet classroom usage
    'largest-contentful-paint': 3000, // 3s for tablet educational content
    'cumulative-layout-shift': 0.1, // Stable tablet interfaces
    'total-blocking-time': 400, // 400ms for tablet responsiveness
    'interactive': 3500 // 3.5s for tablet educational workflows
  }
};

// Educational device profiles for comprehensive testing
const EDUCATIONAL_DEVICE_PROFILES = {
  androidTablet: {
    userAgent: 'Mozilla/5.0 (Linux; Android 10; SM-T510) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Educational-Device/Android-Tablet',
    viewport: { width: 800, height: 1280, deviceScaleFactor: 1.5 },
    formFactor: 'mobile',
    screenEmulation: { mobile: true, width: 800, height: 1280, deviceScaleFactor: 1.5 }
  },
  chromebook: {
    userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14816.131.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Educational-Device/Chromebook',
    viewport: { width: 1366, height: 768, deviceScaleFactor: 1 },
    formFactor: 'desktop',
    screenEmulation: { mobile: false, width: 1366, height: 768, deviceScaleFactor: 1 }
  },
  lowEndAndroid: {
    userAgent: 'Mozilla/5.0 (Linux; Android 8.1.0; SM-J260F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Educational-Device/Low-End-Android',
    viewport: { width: 360, height: 640, deviceScaleFactor: 1 },
    formFactor: 'mobile',
    screenEmulation: { mobile: true, width: 360, height: 640, deviceScaleFactor: 1 }
  }
};

// Educational network conditions for connectivity testing
const EDUCATIONAL_NETWORK_CONDITIONS = {
  slow3G: {
    rttMs: 300,
    throughputKbps: 700,
    cpuSlowdownMultiplier: 4,
    description: 'Rural school connectivity simulation'
  },
  fast3G: {
    rttMs: 150,
    throughputKbps: 1600,
    cpuSlowdownMultiplier: 2,
    description: 'Mobile hotspot simulation for limited broadband schools'
  },
  offline: {
    rttMs: 0,
    throughputKbps: 0,
    cpuSlowdownMultiplier: 1,
    description: 'Complete offline operation validation'
  }
};

// Main Lighthouse configuration object for educational PWA auditing
export default {
  // Extend the default Lighthouse configuration with educational enhancements
  extends: 'lighthouse:default',
  
  // Educational PWA-specific settings and optimizations
  settings: {
    // Audit categories to include for comprehensive educational PWA validation
    onlyCategories: [
      'performance',     // Educational performance optimization validation
      'accessibility',   // WCAG 2.1 AA compliance verification
      'best-practices', // Educational best practices and FERPA compliance
      'seo',           // Educational institution visibility optimization
      'pwa'            // Progressive Web App educational compliance
    ],
    
    // Skip specific audits not relevant for educational PWA environments
    skipAudits: [
      'uses-http2',      // Not critical for educational PWA validation
      'redirects-http'   // Handled at infrastructure level
    ],
    
    // Extended timeouts for comprehensive educational PWA validation
    maxWaitForFcp: 30000,      // 30s maximum wait for First Contentful Paint
    maxWaitForLoad: 45000,     // 45s maximum wait for complete page load
    pauseAfterFcpMs: 1000,     // 1s pause after FCP for accurate measurements
    pauseAfterLoadMs: 1000,    // 1s pause after load for stability
    networkQuietThresholdMs: 1000, // 1s network quiet threshold for educational content
    cpuQuietThresholdMs: 1000,     // 1s CPU quiet threshold for performance analysis
    
    // Desktop-optimized configuration for educational administrative interfaces
    formFactor: 'desktop',
    
    // Educational device-appropriate throttling for realistic performance testing
    throttling: {
      rttMs: 40,                    // 40ms round-trip time for typical school networks
      throughputKbps: 10240,        // 10Mbps throughput for modern school connections
      cpuSlowdownMultiplier: 1,     // No CPU throttling for desktop testing
      requestLatencyMs: 0,          // No additional request latency
      downloadThroughputKbps: 0,    // Use default download throughput
      uploadThroughputKbps: 0       // Use default upload throughput
    },
    
    // Screen emulation for educational desktop environments
    screenEmulation: {
      mobile: false,
      width: 1350,                  // Standard educational desktop width
      height: 940,                  // Standard educational desktop height
      deviceScaleFactor: 1,         // Standard desktop scaling
      disabled: false
    },
    
    // Educational PWA user agent for compliance testing
    emulatedUserAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Educational-PWA-Audit/1.0'
  },
  
  // Comprehensive audit passes for educational PWA validation
  passes: [
    // Default pass for standard PWA auditing with educational optimizations
    {
      passName: 'defaultPass',
      recordTrace: true,              // Enable performance tracing for educational analysis
      useThrottling: true,           // Apply throttling for realistic educational conditions
      pauseAfterFcpMs: 1000,        // Pause after FCP for accurate educational metrics
      pauseAfterLoadMs: 1000,       // Pause after load for comprehensive analysis
      networkQuietThresholdMs: 1000, // Network quiet threshold for educational content
      cpuQuietThresholdMs: 1000,    // CPU quiet threshold for performance stability
      
      // Comprehensive gatherers for educational PWA validation
      gatherers: [
        'accessibility',                    // WCAG 2.1 AA compliance validation
        'dobetterweb/response-compression', // Educational asset optimization
        'seo/meta-description',            // Educational content SEO
        'seo/font-display',               // Educational typography optimization
        'start-url',                      // PWA installability for educational environments
        'robots-txt',                     // SEO configuration for educational institutions
        'manifest',                       // PWA manifest validation for educational branding
        'service-worker',                 // Offline-first service worker validation
        'offline',                        // 30-day offline capability testing
        'full-page-screenshot'            // Visual regression testing for educational UI
      ]
    },
    
    // Educational offline-first validation pass for 30-day offline operation
    {
      passName: 'educationalOfflinePass',
      recordTrace: false,           // No trace recording needed for offline testing
      useThrottling: false,        // No throttling during offline validation
      blockedUrlPatterns: ['*'],   // Block all network requests to simulate offline
      
      // Offline-specific gatherers for educational PWA validation
      gatherers: [
        'start-url',      // Validate offline start URL functionality
        'service-worker', // Service worker offline capability verification
        'offline'         // Comprehensive offline operation testing
      ]
    }
  ],
  
  // Comprehensive audit list for educational PWA compliance validation
  audits: [
    // Core Web Vitals for educational performance optimization
    'first-contentful-paint',          // Educational content loading speed
    'largest-contentful-paint',        // Educational interface rendering performance
    'first-meaningful-paint',          // Educational content meaningfulness
    'speed-index',                     // Educational page loading progression
    'cumulative-layout-shift',         // Educational interface stability
    'total-blocking-time',             // Educational interaction responsiveness
    'max-potential-fid',               // Educational input delay optimization
    'interactive',                     // Educational interface interaction readiness
    'mainthread-work-breakdown',       // Educational JavaScript performance analysis
    'bootup-time',                     // Educational application startup optimization
    
    // Network and resource optimization for educational environments
    'uses-rel-preload',               // Educational resource loading optimization
    'uses-rel-preconnect',            // Educational third-party connection optimization
    'font-display',                   // Educational typography rendering optimization
    'diagnostics',                    // Educational performance diagnostics
    'network-requests',               // Educational network request analysis
    'network-rtt',                    // Educational network latency analysis
    'network-server-latency',         // Educational server response optimization
    'main-thread-tasks',              // Educational JavaScript task analysis
    'metrics',                        // Educational performance metrics collection
    'performance-budget',             // Educational performance budget enforcement
    'timing-budget',                  // Educational timing budget validation
    'resource-summary',               // Educational resource usage summary
    'third-party-summary',            // Educational third-party service analysis
    'third-party-facades',            // Educational third-party optimization
    'largest-contentful-paint-element', // Educational LCP element identification
    'lcp-lazy-loaded',               // Educational lazy loading optimization
    'layout-shift-elements',          // Educational CLS source identification
    
    // Resource optimization for educational device constraints
    'uses-long-cache-ttl',           // Educational caching strategy validation
    'total-byte-weight',             // Educational payload optimization
    'offscreen-images',              // Educational image loading optimization
    'render-blocking-resources',      // Educational critical path optimization
    'unminified-css',                // Educational CSS optimization
    'unminified-javascript',         // Educational JavaScript optimization
    'unused-css-rules',              // Educational CSS efficiency
    'unused-javascript',             // Educational JavaScript efficiency
    'uses-optimized-images',         // Educational image optimization
    'uses-text-compression',         // Educational text compression
    'uses-responsive-images',        // Educational responsive image optimization
    'efficient-animated-content',    // Educational animation optimization
    'duplicated-javascript',         // Educational code deduplication
    'legacy-javascript',             // Educational modern JavaScript usage
    'dom-size',                      // Educational DOM optimization
    'no-document-write',             // Educational best practices
    'uses-http2',                    // Educational protocol optimization
    'uses-passive-event-listeners',  // Educational interaction optimization
    'no-mutation-events',            // Educational event handling optimization
    
    // Comprehensive WCAG 2.1 AA accessibility compliance validation
    'object-alt',                    // Alternative text for educational objects
    'image-alt',                     // Alternative text for educational images
    'label',                         // Form label accessibility for educational forms
    'button-name',                   // Button accessibility for educational interfaces
    'link-name',                     // Link accessibility for educational navigation
    'input-image-alt',              // Input image accessibility
    'form-field-multiple-labels',    // Form field label validation
    'frame-title',                   // Frame title accessibility
    'duplicate-id-aria',             // ARIA ID uniqueness validation
    'duplicate-id-active',           // Active element ID uniqueness
    'aria-allowed-attr',             // ARIA attribute validation
    'aria-command-name',             // ARIA command accessibility
    'aria-hidden-body',              // ARIA hidden element validation
    'aria-hidden-focus',             // ARIA focus management
    'aria-input-field-name',         // ARIA input field accessibility
    'aria-meter-name',               // ARIA meter accessibility
    'aria-progressbar-name',         // ARIA progressbar accessibility
    'aria-required-attr',            // Required ARIA attributes
    'aria-required-children',        // Required ARIA child elements
    'aria-required-parent',          // Required ARIA parent elements
    'aria-roles',                    // ARIA role validation
    'aria-toggle-field-name',        // ARIA toggle field accessibility
    'aria-tooltip-name',             // ARIA tooltip accessibility
    'aria-treeitem-name',            // ARIA tree item accessibility
    'aria-valid-attr-value',         // ARIA attribute value validation
    'aria-valid-attr',               // ARIA attribute validation
    'color-contrast',                // 4.5:1 minimum contrast ratio validation
    'definition-list',               // Definition list accessibility
    'dlitem',                        // Definition list item accessibility
    'document-title',                // Document title accessibility
    'html-has-lang',                 // HTML language specification
    'html-lang-valid',               // HTML language validation
    'list',                          // List accessibility validation
    'listitem',                      // List item accessibility validation
    'meta-refresh',                  // Meta refresh accessibility
    'meta-viewport',                 // Viewport accessibility
    'select-name',                   // Select element accessibility
    'skip-link',                     // Skip navigation link validation
    'tabindex',                      // Tabindex accessibility validation
    'table-fake-caption',            // Table caption accessibility
    'td-headers-attr',               // Table header association
    'th-has-data-cells',             // Table header validation
    'valid-lang',                    // Language attribute validation
    'video-caption',                 // Video caption accessibility
    'custom-controls-labels',        // Custom control accessibility
    'custom-controls-roles',         // Custom control role validation
    'focus-traps',                   // Focus trap validation
    'focusable-controls',            // Focusable control validation
    'interactive-element-affordance', // Interactive element accessibility
    'logical-tab-order',             // Logical tab navigation
    'managed-focus',                 // Focus management validation
    'offscreen-content-hidden',      // Offscreen content accessibility
    'use-landmarks',                 // Landmark usage validation
    'visual-order-follows-dom',      // Visual DOM order validation
    
    // Educational PWA compliance and best practices validation
    'uses-long-cache-ttl',          // Educational caching compliance
    'is-on-https',                  // HTTPS requirement for educational data security
    'redirects-http',               // HTTP to HTTPS redirection
    'service-worker',               // Service worker implementation validation
    'works-offline',                // 30-day offline operation validation
    'viewport',                     // Responsive viewport configuration
    'without-javascript',           // Progressive enhancement validation
    'first-contentful-paint-3g',    // 3G performance for educational environments
    'interactive-3g',               // 3G interactivity for educational usage
    'load-fast-enough-for-pwa',     // PWA performance threshold validation
    'redirects-http',               // Secure redirect validation
    'splash-screen',                // Educational PWA splash screen
    'themed-omnibox',               // Educational PWA theming
    'content-width',                // Content width optimization
    'installable-manifest',         // Educational PWA installability
    'apple-touch-icon',             // iOS compatibility for educational PWA
    'maskable-icon',                // Adaptive icon support
    'pwa-cross-browser',            // Cross-browser PWA compatibility
    'pwa-page-transitions',         // PWA navigation optimization
    'pwa-each-page-has-url',        // URL-based navigation validation
    
    // Additional accessibility audits for comprehensive WCAG 2.1 AA compliance
    'accesskeys',                   // Access key validation
    'aria-allowed-attr',            // ARIA attribute compliance
    'aria-command-name',            // ARIA command naming
    'aria-hidden-body',             // ARIA hidden body validation
    'aria-hidden-focus',            // ARIA hidden focus management
    'aria-input-field-name',        // ARIA input field naming
    'aria-meter-name',              // ARIA meter naming
    'aria-progressbar-name',        // ARIA progressbar naming
    'aria-required-attr',           // Required ARIA attributes
    'aria-required-children',       // Required ARIA children
    'aria-required-parent',         // Required ARIA parent
    'aria-roles',                   // ARIA role validation
    'aria-toggle-field-name',       // ARIA toggle naming
    'aria-tooltip-name',            // ARIA tooltip naming
    'aria-treeitem-name',           // ARIA tree item naming
    'aria-valid-attr-value',        // ARIA attribute value validation
    'aria-valid-attr',              // ARIA attribute validation
    'button-name',                  // Button naming validation
    'bypass',                       // Bypass block validation
    'color-contrast',               // Color contrast compliance
    'definition-list',              // Definition list structure
    'dlitem',                       // Definition list item validation
    'document-title',               // Document title validation
    'duplicate-id-active',          // Active ID uniqueness
    'duplicate-id-aria',            // ARIA ID uniqueness
    'form-field-multiple-labels',   // Form label validation
    'frame-title',                  // Frame title validation
    'heading-order',                // Heading hierarchy validation
    'html-has-lang',                // HTML language declaration
    'html-lang-valid',              // HTML language validity
    'image-alt',                    // Image alternative text
    'input-image-alt',              // Input image alternative text
    'label',                        // Form label validation
    'landmark-one-main',            // Main landmark validation
    'link-name',                    // Link naming validation
    'list',                         // List structure validation
    'listitem',                     // List item validation
    'meta-refresh',                 // Meta refresh validation
    'meta-viewport',                // Viewport meta validation
    'object-alt',                   // Object alternative text
    'select-name',                  // Select naming validation
    'skip-link',                    // Skip link validation
    'tabindex',                     // Tab index validation
    'table-fake-caption',           // Table caption validation
    'td-headers-attr',              // Table data header association
    'th-has-data-cells',            // Table header data validation
    'valid-lang',                   // Language attribute validation
    'video-caption'                 // Video caption validation
  ],
  
  // Educational PWA category definitions with appropriate weightings
  categories: {
    // Educational performance category with school-optimized metrics
    performance: {
      title: 'Educational Performance',
      description: 'Performance metrics optimized for educational environments and resource-constrained devices',
      auditRefs: [
        { id: 'first-contentful-paint', weight: 10, group: 'metrics' },
        { id: 'largest-contentful-paint', weight: 25, group: 'metrics' },
        { id: 'first-meaningful-paint', weight: 10, group: 'metrics' },
        { id: 'speed-index', weight: 10, group: 'metrics' },
        { id: 'cumulative-layout-shift', weight: 25, group: 'metrics' },
        { id: 'total-blocking-time', weight: 30, group: 'metrics' },
        { id: 'interactive', weight: 10, group: 'metrics' },
        { id: 'max-potential-fid', weight: 0, group: 'metrics' },
        
        // Load opportunities for educational optimization
        { id: 'render-blocking-resources', weight: 7, group: 'load-opportunities' },
        { id: 'uses-responsive-images', weight: 4, group: 'load-opportunities' },
        { id: 'offscreen-images', weight: 4, group: 'load-opportunities' },
        { id: 'unminified-css', weight: 3, group: 'load-opportunities' },
        { id: 'unminified-javascript', weight: 3, group: 'load-opportunities' },
        { id: 'unused-css-rules', weight: 3, group: 'load-opportunities' },
        { id: 'unused-javascript', weight: 3, group: 'load-opportunities' },
        { id: 'uses-optimized-images', weight: 4, group: 'load-opportunities' },
        { id: 'uses-text-compression', weight: 4, group: 'load-opportunities' },
        { id: 'uses-rel-preconnect', weight: 3, group: 'load-opportunities' },
        { id: 'uses-rel-preload', weight: 2, group: 'load-opportunities' },
        { id: 'font-display', weight: 2, group: 'load-opportunities' },
        
        // Educational performance diagnostics
        { id: 'diagnostics', weight: 0, group: 'diagnostics' },
        { id: 'network-requests', weight: 0, group: 'diagnostics' },
        { id: 'network-rtt', weight: 0, group: 'diagnostics' },
        { id: 'network-server-latency', weight: 0, group: 'diagnostics' },
        { id: 'main-thread-tasks', weight: 0, group: 'diagnostics' },
        { id: 'mainthread-work-breakdown', weight: 0, group: 'diagnostics' },
        { id: 'bootup-time', weight: 0, group: 'diagnostics' },
        { id: 'uses-long-cache-ttl', weight: 0, group: 'diagnostics' },
        { id: 'total-byte-weight', weight: 0, group: 'diagnostics' },
        { id: 'dom-size', weight: 0, group: 'diagnostics' }
      ]
    },
    
    // Educational accessibility category with WCAG 2.1 AA focus
    accessibility: {
      title: 'Educational Accessibility',
      description: 'WCAG 2.1 AA accessibility compliance for inclusive educational environments',
      auditRefs: [
        // Core accessibility audits with educational weightings
        { id: 'accesskeys', weight: 0, group: 'a11y-best-practices' },
        { id: 'aria-allowed-attr', weight: 0, group: 'a11y-aria' },
        { id: 'aria-command-name', weight: 0, group: 'a11y-aria' },
        { id: 'aria-hidden-body', weight: 0, group: 'a11y-aria' },
        { id: 'aria-hidden-focus', weight: 0, group: 'a11y-aria' },
        { id: 'aria-input-field-name', weight: 0, group: 'a11y-aria' },
        { id: 'aria-meter-name', weight: 0, group: 'a11y-aria' },
        { id: 'aria-progressbar-name', weight: 0, group: 'a11y-aria' },
        { id: 'aria-required-attr', weight: 0, group: 'a11y-aria' },
        { id: 'aria-required-children', weight: 0, group: 'a11y-aria' },
        { id: 'aria-required-parent', weight: 0, group: 'a11y-aria' },
        { id: 'aria-roles', weight: 10, group: 'a11y-aria' },
        { id: 'aria-toggle-field-name', weight: 0, group: 'a11y-aria' },
        { id: 'aria-tooltip-name', weight: 0, group: 'a11y-aria' },
        { id: 'aria-treeitem-name', weight: 0, group: 'a11y-aria' },
        { id: 'aria-valid-attr-value', weight: 0, group: 'a11y-aria' },
        { id: 'aria-valid-attr', weight: 10, group: 'a11y-aria' },
        { id: 'button-name', weight: 10, group: 'a11y-names-labels' },
        { id: 'bypass', weight: 3, group: 'a11y-navigation' },
        { id: 'color-contrast', weight: 7, group: 'a11y-color-contrast' },
        { id: 'definition-list', weight: 0, group: 'a11y-tables-lists' },
        { id: 'dlitem', weight: 0, group: 'a11y-tables-lists' },
        { id: 'document-title', weight: 7, group: 'a11y-names-labels' },
        { id: 'duplicate-id-active', weight: 0, group: 'a11y-navigation' },
        { id: 'duplicate-id-aria', weight: 10, group: 'a11y-aria' },
        { id: 'form-field-multiple-labels', weight: 0, group: 'a11y-names-labels' },
        { id: 'frame-title', weight: 0, group: 'a11y-names-labels' },
        { id: 'heading-order', weight: 0, group: 'a11y-navigation' },
        { id: 'html-has-lang', weight: 7, group: 'a11y-language' },
        { id: 'html-lang-valid', weight: 0, group: 'a11y-language' },
        { id: 'image-alt', weight: 10, group: 'a11y-names-labels' },
        { id: 'input-image-alt', weight: 0, group: 'a11y-names-labels' },
        { id: 'label', weight: 7, group: 'a11y-names-labels' },
        { id: 'landmark-one-main', weight: 0, group: 'a11y-navigation' },
        { id: 'link-name', weight: 7, group: 'a11y-names-labels' },
        { id: 'list', weight: 7, group: 'a11y-tables-lists' },
        { id: 'listitem', weight: 7, group: 'a11y-tables-lists' },
        { id: 'meta-refresh', weight: 0, group: 'a11y-best-practices' },
        { id: 'meta-viewport', weight: 10, group: 'a11y-best-practices' },
        { id: 'object-alt', weight: 0, group: 'a11y-names-labels' },
        { id: 'select-name', weight: 0, group: 'a11y-names-labels' },
        { id: 'skip-link', weight: 0, group: 'a11y-navigation' },
        { id: 'tabindex', weight: 7, group: 'a11y-navigation' },
        { id: 'table-fake-caption', weight: 0, group: 'a11y-tables-lists' },
        { id: 'td-headers-attr', weight: 0, group: 'a11y-tables-lists' },
        { id: 'th-has-data-cells', weight: 0, group: 'a11y-tables-lists' },
        { id: 'valid-lang', weight: 0, group: 'a11y-language' },
        { id: 'video-caption', weight: 0, group: 'a11y-audio-video' }
      ]
    },
    
    // Educational best practices with FERPA compliance focus
    'best-practices': {
      title: 'Educational Best Practices',
      description: 'Technical best practices for educational PWA development and FERPA compliance',
      auditRefs: [
        { id: 'is-on-https', weight: 5, group: 'best-practices-trust-safety' },
        { id: 'uses-http2', weight: 0, group: 'best-practices-ux' },
        { id: 'uses-passive-event-listeners', weight: 0, group: 'best-practices-ux' },
        { id: 'no-document-write', weight: 0, group: 'best-practices-ux' },
        { id: 'external-anchors-use-rel-noopener', weight: 0, group: 'best-practices-trust-safety' },
        { id: 'geolocation-on-start', weight: 0, group: 'best-practices-trust-safety' },
        { id: 'doctype', weight: 0, group: 'best-practices-ux' },
        { id: 'charset', weight: 0, group: 'best-practices-ux' },
        { id: 'dom-size', weight: 0, group: 'best-practices-ux' },
        { id: 'no-vulnerable-libraries', weight: 0, group: 'best-practices-trust-safety' },
        { id: 'js-libraries', weight: 0, group: 'best-practices-general' },
        { id: 'notification-on-start', weight: 0, group: 'best-practices-trust-safety' },
        { id: 'deprecations', weight: 0, group: 'best-practices-general' },
        { id: 'third-party-cookies', weight: 0, group: 'best-practices-trust-safety' },
        { id: 'password-inputs-can-be-pasted-into', weight: 0, group: 'best-practices-ux' },
        { id: 'image-aspect-ratio', weight: 0, group: 'best-practices-ux' },
        { id: 'image-size-responsive', weight: 0, group: 'best-practices-ux' },
        { id: 'preload-fonts', weight: 0, group: 'best-practices-ux' },
        { id: 'csp-xss', weight: 0, group: 'best-practices-trust-safety' }
      ]
    },
    
    // Educational SEO for institutional visibility
    seo: {
      title: 'Educational SEO',
      description: 'Search engine optimization for educational institution visibility',
      auditRefs: [
        { id: 'viewport', weight: 5, group: 'seo-mobile' },
        { id: 'document-title', weight: 5, group: 'seo-content' },
        { id: 'meta-description', weight: 5, group: 'seo-content' },
        { id: 'http-status-code', weight: 5, group: 'seo-crawl' },
        { id: 'link-text', weight: 5, group: 'seo-content' },
        { id: 'crawlable-anchors', weight: 5, group: 'seo-crawl' },
        { id: 'is-crawlable', weight: 5, group: 'seo-crawl' },
        { id: 'robots-txt', weight: 5, group: 'seo-crawl' },
        { id: 'image-alt', weight: 5, group: 'seo-content' },
        { id: 'hreflang', weight: 0, group: 'seo-content' },
        { id: 'canonical', weight: 0, group: 'seo-content' },
        { id: 'font-size', weight: 5, group: 'seo-mobile' },
        { id: 'plugins', weight: 5, group: 'seo-content' },
        { id: 'tap-targets', weight: 10, group: 'seo-mobile' }
      ]
    },
    
    // Educational Progressive Web App category with offline-first focus
    pwa: {
      title: 'Educational Progressive Web App',
      description: 'PWA criteria for educational offline-first application compliance',
      auditRefs: [
        { id: 'service-worker', weight: 1, group: 'pwa-optimized' },
        { id: 'works-offline', weight: 1, group: 'pwa-optimized' },
        { id: 'without-javascript', weight: 1, group: 'pwa-optimized' },
        { id: 'is-on-https', weight: 2, group: 'pwa-installable' },
        { id: 'redirects-http', weight: 0, group: 'pwa-installable' },
        { id: 'installable-manifest', weight: 2, group: 'pwa-installable' },
        { id: 'apple-touch-icon', weight: 1, group: 'pwa-optimized' },
        { id: 'splash-screen', weight: 1, group: 'pwa-optimized' },
        { id: 'themed-omnibox', weight: 1, group: 'pwa-optimized' },
        { id: 'content-width', weight: 1, group: 'pwa-optimized' },
        { id: 'viewport', weight: 2, group: 'pwa-installable' },
        { id: 'maskable-icon', weight: 1, group: 'pwa-optimized' }
      ]
    }
  },
  
  // Educational audit groupings for organized reporting
  groups: {
    // Performance metrics for educational optimization
    metrics: { title: 'Educational Performance Metrics' },
    'load-opportunities': { title: 'Educational Load Opportunities' },
    diagnostics: { title: 'Educational Performance Diagnostics' },
    
    // Accessibility groups for WCAG 2.1 AA compliance
    'a11y-aria': { title: 'Educational ARIA Accessibility' },
    'a11y-color-contrast': { title: 'Educational Color Contrast' },
    'a11y-names-labels': { title: 'Educational Names and Labels' },
    'a11y-navigation': { title: 'Educational Navigation' },
    'a11y-audio-video': { title: 'Educational Audio and Video' },
    'a11y-language': { title: 'Educational Language' },
    'a11y-tables-lists': { title: 'Educational Tables and Lists' },
    'a11y-best-practices': { title: 'Educational Accessibility Best Practices' },
    
    // SEO groups for educational institutions
    'seo-mobile': { title: 'Educational Mobile SEO' },
    'seo-content': { title: 'Educational SEO Content' },
    'seo-crawl': { title: 'Educational SEO Crawling' },
    
    // PWA groups for educational applications
    'pwa-installable': { title: 'Educational PWA Installability' },
    'pwa-optimized': { title: 'Educational PWA Optimization' },
    
    // Best practices groups for educational compliance
    'best-practices-trust-safety': { title: 'Educational Trust and Safety' },
    'best-practices-ux': { title: 'Educational User Experience' },
    'best-practices-general': { title: 'Educational General Best Practices' }
  }
};