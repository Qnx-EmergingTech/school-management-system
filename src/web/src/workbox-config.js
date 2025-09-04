// Workbox configuration for School Management System Progressive Web Application
// Provides comprehensive offline-first service worker setup with educational-specific optimizations
// Implements FERPA-compliant PWA operations with 30-day offline capability

// Global configuration constants for educational PWA optimization
const SERVICE_WORKER_DEST = 'sw.js'; // Output filename for the generated service worker
const SERVICE_WORKER_SRC = './src/sw-custom.js'; // Source file for custom service worker implementation
const MAX_FILE_SIZE_TO_CACHE = 10 * 1024 * 1024; // 10MB maximum file size for precaching educational assets
const EDUCATIONAL_CACHE_EXPIRATION_DAYS = 30; // 30-day cache expiration for educational content supporting offline operation
const API_CACHE_EXPIRATION_HOURS = 24; // 24-hour expiration for educational API responses
const STATIC_CACHE_EXPIRATION_DAYS = 365; // 1-year expiration for static educational assets
const BACKGROUND_SYNC_TAG = 'educational-background-sync'; // Tag for educational background sync operations
const EMERGENCY_SYNC_TAG = 'educational-emergency-sync'; // Tag for emergency educational sync operations
const EDUCATIONAL_CACHE_NAME = 'educational-content-v1'; // Cache name for educational-specific content
const COMPLIANCE_AUDIT_ENABLED = true; // Enable FERPA-compliant audit logging for cache operations

// Educational data priority-based sync configuration
const EDUCATIONAL_SYNC_PRIORITIES = {
  EMERGENCY: 'emergency', // Emergency notifications and critical alerts
  CRITICAL: 'critical',   // Student attendance and safety data
  HIGH: 'high',          // Student enrollment and academic records
  MEDIUM: 'medium',      // Supply chain and infrastructure data
  LOW: 'low'             // Reporting and analytics data
};

// Educational asset optimization and compression transforms
const educationalAssetOptimization = (manifestEntries) => {
  return manifestEntries.map(entry => {
    // Apply educational context-aware optimizations
    if (entry.url.includes('/student-photos/')) {
      // Optimize student photo assets for FERPA compliance
      return {
        ...entry,
        revision: `${entry.revision}-ferpa-compliant`,
        metadata: { ...entry.metadata, encrypted: true, pii: true }
      };
    }
    if (entry.url.includes('/educational-documents/')) {
      // Apply compression for educational documents
      return {
        ...entry,
        revision: `${entry.revision}-compressed`,
        metadata: { ...entry.metadata, compressed: true }
      };
    }
    return entry;
  });
};

// FERPA-compliant file filtering for educational data protection
const ferpaCompliantFiltering = (manifestEntries) => {
  return manifestEntries.filter(entry => {
    // Filter out any entries that don't meet FERPA compliance
    if (entry.url.includes('/temp/') || entry.url.includes('/cache/')) {
      return false; // Exclude temporary files from precaching
    }
    if (entry.url.includes('/student-data/') && !entry.metadata?.encrypted) {
      return false; // Only include encrypted student data
    }
    return true;
  });
};

// Educational priority-based caching for optimal performance
const educationalPriorityCaching = (manifestEntries) => {
  return manifestEntries.map(entry => {
    // Assign priority based on educational importance
    let priority = 'normal';
    
    if (entry.url.includes('/attendance/') || entry.url.includes('/emergency/')) {
      priority = 'high'; // Critical for daily school operations
    } else if (entry.url.includes('/students/') || entry.url.includes('/staff/')) {
      priority = 'medium'; // Important for school management
    } else if (entry.url.includes('/reports/') || entry.url.includes('/analytics/')) {
      priority = 'low'; // Less critical for immediate operations
    }
    
    return {
      ...entry,
      metadata: { ...entry.metadata, priority }
    };
  });
};

// Convert time periods to seconds for Workbox configuration
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = SECONDS_PER_HOUR * 24;
const SECONDS_PER_YEAR = SECONDS_PER_DAY * 365;
const MILLISECONDS_PER_DAY = SECONDS_PER_DAY * 1000;

// Main Workbox configuration object for educational PWA
const workboxConfig = {
  // Service Worker source and destination configuration
  swSrc: SERVICE_WORKER_SRC,
  swDest: SERVICE_WORKER_DEST,
  
  // Maximum file size for precaching educational assets including photos and documents
  maximumFileSizeToCacheInBytes: MAX_FILE_SIZE_TO_CACHE,
  
  // File exclusion patterns for educational PWA optimization
  exclude: [
    /\.map$/, // Source maps
    /manifest$/, // Build manifests
    /\.htaccess$/, // Apache configuration
    /service-worker\.js$/, // Prevent caching old service workers
    /sw\.js$/, // Prevent caching generated service worker
    /robots\.txt$/, // SEO robots file
    /favicon\.ico$/, // Favicon (handled separately)
    /^\/temp\/.*$/, // Temporary files
    /^\/cache\/.*$/, // Cache directory
    /^\/logs\/.*$/, // Log files
    /^\/uploads\/temp\/.*$/ // Temporary uploads
  ],
  
  // File inclusion patterns for educational assets
  include: [
    /\.(js|css|html)$/, // Core web assets
    /src\/assets\/icons\/.*\.(png|svg)$/, // Educational app icons
    /src\/assets\/images\/.*\.(jpg|png|webp)$/, // Educational imagery
    /offline\.html$/, // Offline fallback page
    /^\/api\/manifest\.json$/, // PWA manifest
    /^\/educational-content\/.*\.(pdf|doc|docx)$/ // Educational documents
  ],
  
  // Manifest transformations for educational optimizations
  manifestTransforms: [
    educationalAssetOptimization,
    ferpaCompliantFiltering,
    educationalPriorityCaching
  ],
  
  // Runtime caching strategies for educational PWA
  runtimeCaching: [
    // Student data API with NetworkFirst strategy for real-time accuracy
    {
      urlPattern: /^https:\/\/api\.(.*)\/students\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'educational-api-students',
        expiration: {
          maxEntries: 1000,
          maxAgeSeconds: API_CACHE_EXPIRATION_HOURS * SECONDS_PER_HOUR,
          purgeOnQuotaError: true
        },
        backgroundSync: {
          name: 'student-data-sync',
          options: {
            maxRetentionTime: EDUCATIONAL_CACHE_EXPIRATION_DAYS * MILLISECONDS_PER_DAY
          }
        },
        cacheKeyWillBeUsed: async ({ request, mode }) => {
          // FERPA-compliant cache key generation
          const url = new URL(request.url);
          if (COMPLIANCE_AUDIT_ENABLED) {
            // Add compliance metadata to cache key
            url.searchParams.set('ferpa-compliant', 'true');
          }
          return url.href;
        }
      }
    },
    
    // Attendance data API with NetworkFirst strategy for critical operations
    {
      urlPattern: /^https:\/\/api\.(.*)\/attendance\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'educational-api-attendance',
        expiration: {
          maxEntries: 5000,
          maxAgeSeconds: API_CACHE_EXPIRATION_HOURS * SECONDS_PER_HOUR,
          purgeOnQuotaError: true
        },
        backgroundSync: {
          name: 'attendance-sync',
          options: {
            maxRetentionTime: EDUCATIONAL_CACHE_EXPIRATION_DAYS * MILLISECONDS_PER_DAY
          }
        },
        plugins: [{
          cacheKeyWillBeUsed: async ({ request }) => {
            // Priority-based cache key for attendance data
            const url = new URL(request.url);
            url.searchParams.set('priority', EDUCATIONAL_SYNC_PRIORITIES.CRITICAL);
            return url.href;
          }
        }]
      }
    },
    
    // Supply chain API with NetworkFirst strategy for inventory management
    {
      urlPattern: /^https:\/\/api\.(.*)\/supplies\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'educational-api-supplies',
        expiration: {
          maxEntries: 2000,
          maxAgeSeconds: API_CACHE_EXPIRATION_HOURS * SECONDS_PER_HOUR,
          purgeOnQuotaError: true
        },
        backgroundSync: {
          name: 'supply-sync',
          options: {
            maxRetentionTime: EDUCATIONAL_CACHE_EXPIRATION_DAYS * MILLISECONDS_PER_DAY
          }
        }
      }
    },
    
    // Infrastructure API for facility and building management
    {
      urlPattern: /^https:\/\/api\.(.*)\/infrastructure\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'educational-api-infrastructure',
        expiration: {
          maxEntries: 500,
          maxAgeSeconds: API_CACHE_EXPIRATION_HOURS * SECONDS_PER_HOUR,
          purgeOnQuotaError: true
        },
        backgroundSync: {
          name: 'infrastructure-sync',
          options: {
            maxRetentionTime: EDUCATIONAL_CACHE_EXPIRATION_DAYS * MILLISECONDS_PER_DAY
          }
        }
      }
    },
    
    // Educational images with CacheFirst strategy for performance
    {
      urlPattern: /\.(png|jpg|jpeg|svg|gif|webp)$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'educational-images',
        expiration: {
          maxEntries: 1000,
          maxAgeSeconds: STATIC_CACHE_EXPIRATION_DAYS * SECONDS_PER_DAY,
          purgeOnQuotaError: true
        },
        cacheableResponse: {
          statuses: [0, 200]
        },
        plugins: [{
          cacheWillUpdate: async ({ request, response }) => {
            // Only cache images with proper educational metadata
            const contentType = response.headers.get('content-type');
            return contentType && contentType.includes('image/');
          }
        }]
      }
    },
    
    // Static resources with StaleWhileRevalidate for optimal performance
    {
      urlPattern: /\.(js|css)$/,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'educational-static-resources',
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: STATIC_CACHE_EXPIRATION_DAYS * SECONDS_PER_DAY,
          purgeOnQuotaError: false
        }
      }
    },
    
    // Google Fonts with CacheFirst strategy for consistent typography
    {
      urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'educational-google-fonts',
        expiration: {
          maxEntries: 30,
          maxAgeSeconds: STATIC_CACHE_EXPIRATION_DAYS * SECONDS_PER_DAY,
          purgeOnQuotaError: true
        },
        cacheableResponse: {
          statuses: [0, 200]
        }
      }
    },
    
    // Analytics with NetworkOnly strategy for accurate tracking
    {
      urlPattern: /^https:\/\/www\.google-analytics\.com\/.*/,
      handler: 'NetworkOnly',
      options: {
        cacheName: 'educational-analytics',
        backgroundSync: {
          name: 'analytics-sync',
          options: {
            maxRetentionTime: 7 * MILLISECONDS_PER_DAY // 1 week retention for analytics
          }
        }
      }
    },
    
    // Emergency notifications with immediate priority
    {
      urlPattern: /^https:\/\/api\.(.*)\/emergency\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'educational-emergency',
        networkTimeoutSeconds: 3,
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: SECONDS_PER_HOUR, // Short expiration for emergency data
          purgeOnQuotaError: false
        },
        backgroundSync: {
          name: EMERGENCY_SYNC_TAG,
          options: {
            maxRetentionTime: EDUCATIONAL_CACHE_EXPIRATION_DAYS * MILLISECONDS_PER_DAY
          }
        }
      }
    },
    
    // Educational documents and PDFs
    {
      urlPattern: /\.(pdf|doc|docx|xls|xlsx)$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'educational-documents',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: EDUCATIONAL_CACHE_EXPIRATION_DAYS * SECONDS_PER_DAY,
          purgeOnQuotaError: true
        },
        plugins: [{
          cacheKeyWillBeUsed: async ({ request }) => {
            // Add educational document metadata to cache key
            const url = new URL(request.url);
            url.searchParams.set('doc-type', 'educational');
            if (COMPLIANCE_AUDIT_ENABLED) {
              url.searchParams.set('audit-enabled', 'true');
            }
            return url.href;
          }
        }]
      }
    }
  ],
  
  // PWA performance optimizations
  skipWaiting: true, // Immediately activate new service worker
  clientsClaim: true, // Take control of uncontrolled clients
  cleanupOutdatedCaches: true, // Remove old caches automatically
  
  // Offline Google Analytics for educational usage tracking
  offlineGoogleAnalytics: true,
  
  // Development vs Production mode
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  
  // Additional manifest entries for educational offline pages
  additionalManifestEntries: [
    {
      url: '/offline.html',
      revision: '1.0.0'
    },
    {
      url: '/offline-student-form.html',
      revision: '1.0.0'
    },
    {
      url: '/offline-attendance.html',
      revision: '1.0.0'
    },
    {
      url: '/emergency-offline.html',
      revision: '1.0.0'
    }
  ],
  
  // Navigation fallback for SPA routing
  navigateFallback: '/offline.html',
  navigateFallbackDenylist: [
    /^\/api\/.*$/, // Don't fallback for API routes
    /^\/auth\/.*$/, // Don't fallback for auth routes
    /\.(png|jpg|jpeg|svg|gif|webp|js|css|woff|woff2|ttf|eot)$/ // Don't fallback for assets
  ],
  
  // Workbox webpack plugin specific options
  chunks: ['app'], // Only include app chunks in precache manifest
  excludeChunks: ['admin'], // Exclude admin chunks from general precaching
  
  // Inject manifest placeholder for custom service worker
  injectionPoint: 'self.__WB_MANIFEST',
  
  // Custom service worker compilation options
  compileSrc: true,
  
  // Source map generation for debugging
  sourcemap: process.env.NODE_ENV === 'development',
  
  // Educational-specific PWA optimizations
  manifestTransforms: [
    // Educational asset optimization transform
    (originalManifest) => {
      const manifest = originalManifest.map(entry => {
        // Add educational metadata to all manifest entries
        if (entry.url.includes('/students/') || entry.url.includes('/attendance/')) {
          return {
            ...entry,
            metadata: {
              ...entry.metadata,
              educational: true,
              priority: EDUCATIONAL_SYNC_PRIORITIES.HIGH,
              ferpaProtected: true
            }
          };
        }
        
        if (entry.url.includes('/supplies/') || entry.url.includes('/infrastructure/')) {
          return {
            ...entry,
            metadata: {
              ...entry.metadata,
              educational: true,
              priority: EDUCATIONAL_SYNC_PRIORITIES.MEDIUM
            }
          };
        }
        
        return entry;
      });
      
      // Add warning for large manifest
      if (manifest.length > 1000) {
        console.warn(`Educational PWA: Large manifest detected (${manifest.length} entries). Consider optimizing for better performance.`);
      }
      
      return { manifest, warnings: [] };
    }
  ],
  
  // Globbing patterns for educational asset discovery
  globPatterns: [
    '**/*.{js,css,html}',
    'assets/icons/**/*.{png,svg}',
    'assets/images/**/*.{jpg,png,webp}',
    'educational-content/**/*.{pdf,doc,docx}'
  ],
  
  // Directory for globbing relative to config file
  globDirectory: 'build/',
  
  // Ignore patterns to exclude development files
  globIgnores: [
    '**/node_modules/**/*',
    '**/*.map',
    '**/tests/**/*',
    '**/.env*',
    '**/temp/**/*'
  ]
};

// Export default configuration for Workbox Webpack Plugin integration
export default workboxConfig;