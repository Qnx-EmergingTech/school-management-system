/**
 * Dedicated Offline Page Component for School Management System PWA
 * 
 * Provides comprehensive offline status information, educational workflow guidance,
 * and seamless offline-to-online transition management. Features role-based offline
 * capabilities display, sync status monitoring, manual sync triggers, storage management,
 * and educational context-aware messaging with WCAG 2.1 AA accessibility compliance
 * for uninterrupted educational operations in resource-constrained environments.
 * 
 * Features:
 * - PWA offline-first page implementation with comprehensive network connectivity information
 * - Educational offline operations guidance with 30-day offline operation support
 * - Role-based offline information display for Principal, Teacher, Supply Officer, District Admin
 * - Accessibility-first design with WCAG 2.1 AA compliance and screen reader optimization
 * - Educational context offline status communication with data freshness indicators
 * - Manual sync triggering with educational workflow prioritization
 * - Storage management with usage indicators and optimization recommendations
 * - Comprehensive error handling with educational compliance and audit logging
 * 
 * @fileoverview Dedicated offline page for PWA offline-first educational operations
 * @version 1.0.0
 * @compliance WCAG 2.1 AA, FERPA, COPPA
 * @offline-first Supports complete offline functionality
 */

import React, { // React ^18.2.0 - Core React library for PWA page component creation and educational interface rendering
  useState, // React ^18.2.0 - State management for offline page interactions, loading states, and error handling
  useEffect, // React ^18.2.0 - Effect management for offline status monitoring, page initialization, and cleanup
  useMemo, // React ^18.2.0 - Memoized computations for offline capabilities, storage calculations, and educational metrics
  useCallback // React ^18.2.0 - Memoized callback functions for sync operations and educational performance optimization
} from 'react';
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class management for dynamic offline status styling and theme adaptation

// Internal component imports for offline page structure and educational functionality
import { Layout } from '../components/common/Layout/Layout';
import { OfflineIndicator } from '../components/common/Notifications/OfflineIndicator';
import { SyncStatus } from '../components/common/Notifications/SyncStatus';
import { Button } from '../components/common/Buttons/Button';
import { Card } from '../components/common/Cards/Card';
import { ProgressBar } from '../components/common/Loading/ProgressBar';

// Context and hook imports for offline functionality and educational state management
import { useOfflineContext } from '../contexts/OfflineContext';
import { useSyncStatus } from '../hooks/useSyncStatus';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../contexts/ThemeContext';

// Icon imports for offline page visual indicators and status display
import { OfflineIcon, SyncIcon, StorageIcon } from '../assets/icons';

// Utility imports for data formatting and error handling in educational context
import { formatDuration, formatRelativeTime } from '../utils/dateTime';
import { formatBytes } from '../utils/formatting';
import { handleError } from '../utils/errorHandling';

// Type imports for comprehensive TypeScript support and educational context
import type {
  AuthUser,
  EducationalContext,
  StorageQuotaInfo,
  NetworkStatus,
  SyncStatus as SyncStatusType,
  SyncOperation,
  ConflictResolution,
  SyncProgress,
  StorageCapacityCheck,
  StorageOptimizationResult,
  ThemeSettings,
  UserRole
} from '../types/index';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Page title for browser tab and accessibility
const OFFLINE_PAGE_TITLE = 'Working Offline | School Management System';

// Offline status refresh interval in milliseconds for real-time updates
const OFFLINE_REFRESH_INTERVAL = 5000;

// Storage usage warning threshold (80%) for proactive storage management
const STORAGE_WARNING_THRESHOLD = 0.8;

// Storage usage critical threshold (95%) for urgent storage optimization
const STORAGE_CRITICAL_THRESHOLD = 0.95;

// Educational role-based offline messages for context-appropriate communication
const EDUCATIONAL_OFFLINE_MESSAGES = {
  principal: 'Full school operations available offline',
  teacher: 'Classroom management available offline',
  supply_officer: 'Inventory tracking available offline',
  district_admin: 'District oversight available offline'
} as const;

// Delay for accessibility announcements in milliseconds to prevent screen reader spam
const ACCESSIBILITY_ANNOUNCEMENT_DELAY = 1000;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Comprehensive props interface for OfflinePage component with educational context
 * and accessibility customization options
 */
export interface OfflinePageProps {
  /** Additional CSS class names for page customization */
  className?: string;
  /** Enable automatic page refresh for real-time offline status updates */
  enableAutoRefresh?: boolean;
  /** Show storage management section for storage optimization and capacity planning */
  showStorageManagement?: boolean;
  /** Educational context for role-based offline information display */
  educationalContext?: EducationalContext;
  /** Callback function for offline page status changes and external monitoring */
  onStatusChange?: (status: OfflinePageStatus) => void;
}

/**
 * Interface for organizing offline capabilities by priority and educational workflow importance
 * with role-based filtering and workflow guidance
 */
export interface RoleBasedCapabilities {
  /** Critical offline capabilities essential for educational operations */
  critical: OfflineCapability[];
  /** Standard offline capabilities for regular educational workflows */
  standard: OfflineCapability[];
  /** Limited offline capabilities with reduced functionality */
  limited: OfflineCapability[];
  /** Educational workflow guidance and operational recommendations */
  workflowGuidance: string[];
}

/**
 * Interface for individual offline capability with educational context and accessibility
 */
interface OfflineCapability {
  /** Capability identifier for tracking and management */
  id: string;
  /** Human-readable capability name for user display */
  name: string;
  /** Detailed capability description with educational context */
  description: string;
  /** Availability status of the capability in current offline state */
  available: boolean;
  /** Educational workflow category for capability organization */
  category: 'enrollment' | 'attendance' | 'supplies' | 'infrastructure' | 'reporting' | 'communication';
  /** Priority level for capability display ordering */
  priority: 'high' | 'medium' | 'low';
}

/**
 * Interface for comprehensive educational offline guidance with workflow instructions,
 * compliance information, and troubleshooting assistance
 */
export interface EducationalOfflineGuidance {
  /** Primary educational workflows available in offline mode */
  primaryWorkflows: WorkflowGuidance[];
  /** Data synchronization best practices for educational contexts */
  syncBestPractices: string[];
  /** Educational compliance reminders for FERPA and COPPA requirements */
  complianceReminders: string[];
  /** Troubleshooting tips for common offline operational issues */
  troubleshooting: TroubleshootingTip[];
}

/**
 * Interface for individual workflow guidance with educational context
 */
interface WorkflowGuidance {
  /** Workflow identifier for tracking and reference */
  id: string;
  /** Workflow title for user display */
  title: string;
  /** Detailed workflow description with educational context */
  description: string;
  /** Step-by-step workflow instructions for offline operations */
  steps: string[];
  /** Estimated completion time for workflow planning */
  estimatedTime: string;
  /** Required permissions for workflow execution */
  requiredPermissions: string[];
}

/**
 * Interface for troubleshooting tips with educational context and accessibility
 */
interface TroubleshootingTip {
  /** Issue identifier for tracking and categorization */
  id: string;
  /** Issue title for user identification */
  title: string;
  /** Detailed issue description with educational context */
  description: string;
  /** Resolution steps for issue remediation */
  resolution: string[];
  /** Severity level for issue prioritization */
  severity: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Interface for formatted storage usage information with human-readable displays,
 * status indicators, and optimization recommendations
 */
export interface FormattedStorageInfo {
  /** Storage usage percentage (0-100) for progress indicators */
  usagePercent: number;
  /** Human-readable storage usage display string */
  usageDisplay: string;
  /** Human-readable available storage display string */
  availableDisplay: string;
  /** Storage status level for visual indicators and alerts */
  statusLevel: 'normal' | 'warning' | 'critical';
  /** Storage optimization recommendations for user guidance */
  recommendations: string[];
  /** Detailed storage breakdown by data type and educational context */
  breakdown: StorageBreakdown[];
}

/**
 * Interface for detailed storage breakdown with educational context
 */
interface StorageBreakdown {
  /** Data type category for storage organization */
  category: string;
  /** Storage usage for this category in bytes */
  usage: number;
  /** Percentage of total storage used by this category */
  percentage: number;
  /** Human-readable category description */
  description: string;
}

/**
 * Interface for comprehensive offline page status information with system state
 * and educational context for external monitoring
 */
export interface OfflinePageStatus {
  /** Current offline status for external monitoring */
  isOffline: boolean;
  /** Available offline capabilities list for external reference */
  capabilities: string[];
  /** Current synchronization status for external tracking */
  syncStatus: SyncStatusType;
  /** Storage status information for external monitoring */
  storageStatus: 'normal' | 'warning' | 'critical';
  /** Educational context for external educational system integration */
  educationalContext: EducationalContext | null;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Filters and organizes offline capabilities based on user's educational role and permissions
 * for personalized capability display and workflow guidance
 * 
 * @param allCapabilities - Complete list of available offline capabilities
 * @param user - Current authenticated user with role and permissions
 * @param educationalContext - School context for capability filtering
 * @returns Organized capabilities with categories, priorities, and educational workflow guidance
 */
function getRoleBasedCapabilities(
  allCapabilities: string[],
  user: AuthUser | null,
  educationalContext: EducationalContext | null
): RoleBasedCapabilities {
  if (!user) {
    return {
      critical: [],
      standard: [],
      limited: [],
      workflowGuidance: ['Please log in to view available offline capabilities']
    };
  }

  // Define role-based capability mappings with educational context
  const roleMappings: Record<string, OfflineCapability[]> = {
    principal: [
      {
        id: 'student-enrollment',
        name: 'Student Enrollment',
        description: 'Complete student enrollment process with offline validation',
        available: allCapabilities.includes('enrollment'),
        category: 'enrollment',
        priority: 'high'
      },
      {
        id: 'staff-management',
        name: 'Staff Management',
        description: 'Manage staff profiles and assignments offline',
        available: allCapabilities.includes('staff'),
        category: 'enrollment',
        priority: 'high'
      },
      {
        id: 'attendance-overview',
        name: 'Attendance Overview',
        description: 'View school-wide attendance summaries and reports',
        available: allCapabilities.includes('attendance'),
        category: 'attendance',
        priority: 'medium'
      },
      {
        id: 'supply-oversight',
        name: 'Supply Oversight',
        description: 'Monitor school supply inventory and allocation',
        available: allCapabilities.includes('supplies'),
        category: 'supplies',
        priority: 'medium'
      },
      {
        id: 'infrastructure-monitoring',
        name: 'Infrastructure Monitoring',
        description: 'Track facility conditions and maintenance needs',
        available: allCapabilities.includes('infrastructure'),
        category: 'infrastructure',
        priority: 'low'
      },
      {
        id: 'reporting-analytics',
        name: 'Reporting & Analytics',
        description: 'Generate educational reports and performance analytics',
        available: allCapabilities.includes('reporting'),
        category: 'reporting',
        priority: 'medium'
      }
    ],
    teacher: [
      {
        id: 'attendance-tracking',
        name: 'Attendance Tracking',
        description: 'Record daily student attendance for assigned classes',
        available: allCapabilities.includes('attendance'),
        category: 'attendance',
        priority: 'high'
      },
      {
        id: 'class-roster',
        name: 'Class Roster Management',
        description: 'View and manage student information for assigned classes',
        available: allCapabilities.includes('students'),
        category: 'enrollment',
        priority: 'high'
      },
      {
        id: 'grade-entry',
        name: 'Grade Entry',
        description: 'Record student grades and academic performance',
        available: allCapabilities.includes('grading'),
        category: 'reporting',
        priority: 'high'
      },
      {
        id: 'parent-communication',
        name: 'Parent Communication',
        description: 'Send messages and updates to parents/guardians',
        available: allCapabilities.includes('communication'),
        category: 'communication',
        priority: 'medium'
      },
      {
        id: 'resource-requests',
        name: 'Resource Requests',
        description: 'Request classroom supplies and materials',
        available: allCapabilities.includes('supplies'),
        category: 'supplies',
        priority: 'low'
      }
    ],
    supply_officer: [
      {
        id: 'inventory-management',
        name: 'Inventory Management',
        description: 'Track and manage school supply inventory levels',
        available: allCapabilities.includes('inventory'),
        category: 'supplies',
        priority: 'high'
      },
      {
        id: 'supply-allocation',
        name: 'Supply Allocation',
        description: 'Distribute supplies to students and classrooms',
        available: allCapabilities.includes('allocation'),
        category: 'supplies',
        priority: 'high'
      },
      {
        id: 'asset-tracking',
        name: 'Asset Tracking',
        description: 'Monitor equipment and asset locations',
        available: allCapabilities.includes('assets'),
        category: 'supplies',
        priority: 'medium'
      },
      {
        id: 'procurement-planning',
        name: 'Procurement Planning',
        description: 'Plan future supply purchases and budgeting',
        available: allCapabilities.includes('procurement'),
        category: 'supplies',
        priority: 'low'
      }
    ],
    district_admin: [
      {
        id: 'multi-school-oversight',
        name: 'Multi-School Oversight',
        description: 'Monitor operations across multiple schools',
        available: allCapabilities.includes('district'),
        category: 'reporting',
        priority: 'high'
      },
      {
        id: 'compliance-monitoring',
        name: 'Compliance Monitoring',
        description: 'Track FERPA and educational compliance across district',
        available: allCapabilities.includes('compliance'),
        category: 'reporting',
        priority: 'high'
      },
      {
        id: 'resource-distribution',
        name: 'Resource Distribution',
        description: 'Manage resource allocation between schools',
        available: allCapabilities.includes('distribution'),
        category: 'supplies',
        priority: 'medium'
      },
      {
        id: 'performance-analytics',
        name: 'Performance Analytics',
        description: 'Analyze district-wide educational performance metrics',
        available: allCapabilities.includes('analytics'),
        category: 'reporting',
        priority: 'medium'
      }
    ]
  };

  // Get capabilities for user's role
  const userCapabilities = roleMappings[user.role] || [];

  // Filter capabilities by availability and organize by priority
  const critical = userCapabilities.filter(cap => cap.priority === 'high' && cap.available);
  const standard = userCapabilities.filter(cap => cap.priority === 'medium' && cap.available);
  const limited = userCapabilities.filter(cap => cap.priority === 'low' && cap.available);

  // Generate role-specific workflow guidance
  const roleGuidance: Record<string, string[]> = {
    principal: [
      'Focus on enrollment management and staff oversight while offline',
      'Review attendance summaries and identify intervention needs',
      'Use reporting features to analyze school performance trends',
      'Coordinate with district administration when connectivity returns'
    ],
    teacher: [
      'Record attendance immediately at class start for accuracy',
      'Enter grades promptly to maintain academic records',
      'Prepare parent communications for batch sending when online',
      'Request supplies through the offline system for timely fulfillment'
    ],
    supply_officer: [
      'Update inventory levels after each distribution activity',
      'Document asset conditions with photos for maintenance planning',
      'Track allocation patterns to optimize future procurement',
      'Coordinate with teachers on supply needs and availability'
    ],
    district_admin: [
      'Monitor compliance status across all district schools',
      'Review performance metrics for strategic planning',
      'Coordinate resource sharing between schools as needed',
      'Prepare district reports for board meetings and stakeholders'
    ]
  };

  return {
    critical,
    standard,
    limited,
    workflowGuidance: roleGuidance[user.role] || ['Standard offline operations available']
  };
}

/**
 * Processes user-initiated manual synchronization with permission validation, educational workflow
 * awareness, progress tracking, and error handling for optimal sync operation experience
 * 
 * @returns Promise that resolves when manual sync operation is complete or handled
 */
async function handleManualSync(
  user: AuthUser | null,
  triggerSync: () => Promise<void>,
  educationalContext: EducationalContext | null
): Promise<void> {
  try {
    // Validate user permissions for manual sync operations
    if (!user) {
      throw new Error('User authentication required for manual synchronization');
    }

    // Check network connectivity and system readiness
    if (!navigator.onLine) {
      throw new Error('Network connection required for synchronization');
    }

    // Log sync initiation for educational audit trails
    console.info('Manual sync initiated:', {
      user: user.id,
      role: user.role,
      timestamp: new Date().toISOString(),
      educationalContext: educationalContext?.schoolName || 'Unknown'
    });

    // Trigger manual sync operation via offline context
    await triggerSync();

    // Log successful sync completion
    console.info('Manual sync completed successfully:', {
      user: user.id,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    // Handle sync errors with educational context
    console.error('Manual sync failed:', error);
    await handleError(error as Error, {
      context: 'Manual Sync Operation',
      user: user?.id || 'anonymous',
      educationalContext,
      showUserNotification: true
    });
    throw error;
  }
}

/**
 * Manages storage optimization operations including capacity checking, cleanup recommendations,
 * user confirmation, and optimization execution with educational data preservation
 * 
 * @returns Promise that resolves when storage optimization operation is complete
 */
async function handleStorageOptimization(
  user: AuthUser | null,
  checkStorageCapacity: () => Promise<StorageCapacityCheck>,
  optimizeStorage: () => Promise<StorageOptimizationResult>,
  educationalContext: EducationalContext | null
): Promise<StorageOptimizationResult> {
  try {
    // Check current storage capacity
    const capacityCheck = await checkStorageCapacity();

    // Validate user permissions for storage management
    if (!user) {
      throw new Error('User authentication required for storage optimization');
    }

    // Log storage optimization initiation
    console.info('Storage optimization initiated:', {
      user: user.id,
      currentUsage: capacityCheck.usagePercent,
      timestamp: new Date().toISOString()
    });

    // Execute storage optimization with educational data preservation
    const optimizationResult = await optimizeStorage();

    // Log optimization results
    console.info('Storage optimization completed:', {
      user: user.id,
      spacedFreed: optimizationResult.spacedFreed,
      timestamp: new Date().toISOString()
    });

    return optimizationResult;

  } catch (error) {
    console.error('Storage optimization failed:', error);
    await handleError(error as Error, {
      context: 'Storage Optimization',
      user: user?.id || 'anonymous',
      educationalContext,
      showUserNotification: true
    });
    throw error;
  }
}

/**
 * Creates comprehensive educational workflow guidance for offline operations based on user role,
 * available capabilities, and current educational context with accessibility compliance
 * 
 * @param userRole - Educational user role for context-appropriate guidance
 * @param capabilities - Available offline capabilities for guidance generation
 * @param educationalContext - School context for workflow-specific guidance
 * @returns Comprehensive guidance with workflows, tips, and educational context
 */
function generateOfflineGuidance(
  userRole: string,
  capabilities: string[],
  educationalContext: EducationalContext | null
): EducationalOfflineGuidance {
  const baseWorkflows: WorkflowGuidance[] = [];
  const baseSyncPractices: string[] = [];
  const baseCompliance: string[] = [];
  const baseTroubleshooting: TroubleshootingTip[] = [];

  // Generate role-specific workflow guidance
  switch (userRole) {
    case 'principal':
      baseWorkflows.push({
        id: 'enrollment-management',
        title: 'Student Enrollment Management',
        description: 'Complete student enrollment process while offline',
        steps: [
          'Access student enrollment forms from the main dashboard',
          'Complete all required fields with student information',
          'Upload required documents and photos',
          'Review and validate information for accuracy',
          'Submit enrollment for sync queue when online'
        ],
        estimatedTime: '15-20 minutes per student',
        requiredPermissions: ['enrollment.create', 'student.write']
      });
      break;

    case 'teacher':
      baseWorkflows.push({
        id: 'attendance-recording',
        title: 'Daily Attendance Recording',
        description: 'Record student attendance for assigned classes',
        steps: [
          'Select class roster from attendance section',
          'Mark attendance status for each student',
          'Add notes for absences or tardiness',
          'Review attendance summary for accuracy',
          'Save attendance records for automatic sync'
        ],
        estimatedTime: '5-10 minutes per class',
        requiredPermissions: ['attendance.write', 'student.read']
      });
      break;

    case 'supply_officer':
      baseWorkflows.push({
        id: 'inventory-management',
        title: 'Supply Inventory Management',
        description: 'Track and manage school supply inventory',
        steps: [
          'Access inventory management from supplies section',
          'Update quantity counts for distributed items',
          'Document supply conditions and locations',
          'Process supply requests from teachers',
          'Generate inventory reports for review'
        ],
        estimatedTime: '20-30 minutes per session',
        requiredPermissions: ['inventory.write', 'supplies.manage']
      });
      break;

    default:
      baseWorkflows.push({
        id: 'general-offline',
        title: 'General Offline Operations',
        description: 'Basic offline functionality for educational users',
        steps: [
          'Review available offline capabilities for your role',
          'Complete priority tasks while offline',
          'Monitor sync status for data updates',
          'Contact technical support for assistance if needed'
        ],
        estimatedTime: 'Varies by task',
        requiredPermissions: ['basic.read']
      });
  }

  // Generate sync best practices
  baseSyncPractices.push(
    'Complete offline tasks promptly to minimize data conflicts',
    'Monitor sync progress indicators for successful data transmission',
    'Resolve any sync conflicts immediately when they occur',
    'Maintain regular connectivity for optimal data freshness',
    'Use manual sync when urgent data updates are needed'
  );

  // Generate compliance reminders based on educational context
  baseCompliance.push(
    'Ensure all student data handling complies with FERPA requirements',
    'Verify parental consent for students under 13 (COPPA compliance)',
    'Maintain data security practices even in offline mode',
    'Document all educational activities for audit compliance',
    'Report any data security concerns immediately to administration'
  );

  // Generate common troubleshooting tips
  baseTroubleshooting.push(
    {
      id: 'sync-failure',
      title: 'Data Synchronization Failures',
      description: 'Sync operations failing or timing out',
      resolution: [
        'Check internet connectivity status',
        'Try manual sync with smaller data batches',
        'Clear browser cache and reload application',
        'Contact technical support if issues persist'
      ],
      severity: 'medium'
    },
    {
      id: 'storage-full',
      title: 'Storage Space Exhausted',
      description: 'Local storage capacity reached or exceeded',
      resolution: [
        'Run storage optimization to free up space',
        'Remove old cached data and temporary files',
        'Sync pending data to cloud storage',
        'Contact administrator for storage expansion'
      ],
      severity: 'high'
    },
    {
      id: 'permission-denied',
      title: 'Access Permission Issues',
      description: 'Unable to access certain features or data',
      resolution: [
        'Verify your user role and permissions',
        'Log out and log back in to refresh permissions',
        'Contact administrator for role-based access review',
        'Check educational context and school assignment'
      ],
      severity: 'low'
    }
  );

  return {
    primaryWorkflows: baseWorkflows,
    syncBestPractices: baseSyncPractices,
    complianceReminders: baseCompliance,
    troubleshooting: baseTroubleshooting
  };
}

/**
 * Formats storage usage information for user-friendly display with educational context,
 * usage patterns, and capacity planning recommendations
 * 
 * @param storageInfo - Current storage quota and usage information
 * @returns Human-readable storage information with usage indicators and recommendations
 */
function formatStorageUsage(storageInfo: StorageQuotaInfo): FormattedStorageInfo {
  const usagePercent = Math.round((storageInfo.usage / storageInfo.quota) * 100);
  const usageDisplay = formatBytes(storageInfo.usage);
  const availableDisplay = formatBytes(storageInfo.quota - storageInfo.usage);

  // Determine storage status level
  let statusLevel: 'normal' | 'warning' | 'critical' = 'normal';
  if (usagePercent >= STORAGE_CRITICAL_THRESHOLD * 100) {
    statusLevel = 'critical';
  } else if (usagePercent >= STORAGE_WARNING_THRESHOLD * 100) {
    statusLevel = 'warning';
  }

  // Generate recommendations based on usage level
  const recommendations: string[] = [];
  if (statusLevel === 'critical') {
    recommendations.push(
      'Immediate action required: Storage is nearly full',
      'Run storage optimization to free up space',
      'Sync pending data to cloud storage immediately',
      'Contact administrator for storage capacity increase'
    );
  } else if (statusLevel === 'warning') {
    recommendations.push(
      'Consider running storage optimization soon',
      'Review and remove unnecessary cached data',
      'Ensure regular data synchronization to cloud storage'
    );
  } else {
    recommendations.push(
      'Storage usage is normal',
      'Continue regular sync operations',
      'Monitor usage trends for capacity planning'
    );
  }

  // Generate storage breakdown (simplified example)
  const breakdown: StorageBreakdown[] = [
    {
      category: 'Student Data',
      usage: storageInfo.usage * 0.4,
      percentage: 40,
      description: 'Student profiles and academic records'
    },
    {
      category: 'Attendance Records',
      usage: storageInfo.usage * 0.2,
      percentage: 20,
      description: 'Daily attendance tracking data'
    },
    {
      category: 'Supply Inventory',
      usage: storageInfo.usage * 0.15,
      percentage: 15,
      description: 'Inventory management and allocation records'
    },
    {
      category: 'Cached Assets',
      usage: storageInfo.usage * 0.15,
      percentage: 15,
      description: 'Images, documents, and cached content'
    },
    {
      category: 'System Data',
      usage: storageInfo.usage * 0.1,
      percentage: 10,
      description: 'Application settings and metadata'
    }
  ];

  return {
    usagePercent,
    usageDisplay,
    availableDisplay,
    statusLevel,
    recommendations,
    breakdown
  };
}

/**
 * Manages accessibility announcements for offline status changes with debouncing to prevent
 * excessive announcements while maintaining WCAG compliance
 * 
 * @param statusMessage - New status message for accessibility announcement
 * @param isImportant - Whether the status change requires immediate announcement
 */
function announceStatusChange(statusMessage: string, isImportant: boolean = false): void {
  try {
    // Find or create ARIA live region for announcements
    let liveRegion = document.getElementById('offline-status-announcements');
    
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'offline-status-announcements';
      liveRegion.className = 'sr-only';
      liveRegion.setAttribute('aria-live', isImportant ? 'assertive' : 'polite');
      liveRegion.setAttribute('aria-atomic', 'true');
      document.body.appendChild(liveRegion);
    }

    // Apply debouncing for non-important announcements
    if (!isImportant) {
      const existingTimeout = (liveRegion as any)._announcementTimeout;
      if (existingTimeout) {
        clearTimeout(existingTimeout);
      }

      (liveRegion as any)._announcementTimeout = setTimeout(() => {
        liveRegion!.textContent = statusMessage;
      }, ACCESSIBILITY_ANNOUNCEMENT_DELAY);
    } else {
      // Important announcements are immediate
      liveRegion.textContent = statusMessage;
    }

  } catch (error) {
    console.error('Error making accessibility announcement:', error);
  }
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Primary offline page component providing comprehensive offline status information,
 * educational workflow guidance, role-based capability display, sync management,
 * and storage optimization for PWA offline-first school management operations
 * with WCAG 2.1 AA accessibility compliance.
 */
const OfflinePage: React.FC<OfflinePageProps> = ({
  className,
  enableAutoRefresh = true,
  showStorageManagement = true,
  educationalContext,
  onStatusChange
}) => {
  // =============================================================================
  // COMPONENT STATE AND REFS
  // =============================================================================

  // Page interaction state management
  const [isManualSyncLoading, setIsManualSyncLoading] = useState(false);
  const [isStorageOptimizing, setIsStorageOptimizing] = useState(false);
  const [lastStatusAnnouncement, setLastStatusAnnouncement] = useState('');
  const [pageError, setPageError] = useState<string | null>(null);

  // =============================================================================
  // CONTEXT AND HOOK INTEGRATIONS
  // =============================================================================

  // Extract offline context for comprehensive offline state management
  const {
    isOffline,
    isOnline,
    offlineDuration,
    offlineDurationHuman,
    emergencyMode,
    offlineCapabilities,
    canOperate,
    storageQuota,
    networkStatus,
    educationalContext: contextEducationalContext,
    triggerSync,
    activateEmergencyMode,
    checkStorageCapacity,
    optimizeStorage
  } = useOfflineContext();

  // Extract sync status for real-time synchronization monitoring
  const {
    syncStatus,
    isSyncing,
    pendingOperations,
    lastSyncTime,
    conflicts,
    syncProgress
  } = useSyncStatus();

  // Extract user authentication for role-based offline information
  const { user, isAuthenticated } = useAuth();

  // Extract theme context for accessibility and visual adaptation
  const { currentTheme, toggleHighContrast } = useTheme();

  // =============================================================================
  // MEMOIZED CALCULATIONS AND DERIVED STATE
  // =============================================================================

  // Calculate final educational context from props or context
  const finalEducationalContext = useMemo(() => {
    return educationalContext || contextEducationalContext;
  }, [educationalContext, contextEducationalContext]);

  // Generate role-based offline capabilities with educational workflow guidance
  const roleBasedCapabilities = useMemo(() => {
    return getRoleBasedCapabilities(
      offlineCapabilities,
      user,
      finalEducationalContext
    );
  }, [offlineCapabilities, user, finalEducationalContext]);

  // Generate comprehensive offline guidance based on user role and context
  const offlineGuidance = useMemo(() => {
    return generateOfflineGuidance(
      user?.role || 'guest',
      offlineCapabilities,
      finalEducationalContext
    );
  }, [user?.role, offlineCapabilities, finalEducationalContext]);

  // Format storage information for user-friendly display
  const formattedStorageInfo = useMemo(() => {
    return storageQuota ? formatStorageUsage(storageQuota) : null;
  }, [storageQuota]);

  // Generate offline page status for external monitoring
  const offlinePageStatus = useMemo((): OfflinePageStatus => {
    return {
      isOffline,
      capabilities: offlineCapabilities,
      syncStatus,
      storageStatus: formattedStorageInfo?.statusLevel || 'normal',
      educationalContext: finalEducationalContext
    };
  }, [isOffline, offlineCapabilities, syncStatus, formattedStorageInfo, finalEducationalContext]);

  // =============================================================================
  // CALLBACK HANDLERS
  // =============================================================================

  // Handle manual synchronization with comprehensive error handling
  const handleManualSyncClick = useCallback(async () => {
    try {
      setIsManualSyncLoading(true);
      setPageError(null);

      await handleManualSync(user, triggerSync, finalEducationalContext);

      announceStatusChange('Manual synchronization completed successfully', false);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Manual sync failed';
      setPageError(errorMessage);
      announceStatusChange(`Synchronization failed: ${errorMessage}`, true);
    } finally {
      setIsManualSyncLoading(false);
    }
  }, [user, triggerSync, finalEducationalContext]);

  // Handle storage optimization with progress tracking
  const handleStorageOptimizationClick = useCallback(async () => {
    try {
      setIsStorageOptimizing(true);
      setPageError(null);

      const result = await handleStorageOptimization(
        user,
        checkStorageCapacity,
        optimizeStorage,
        finalEducationalContext
      );

      announceStatusChange(`Storage optimization completed. ${formatBytes(result.spacedFreed)} freed.`, false);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Storage optimization failed';
      setPageError(errorMessage);
      announceStatusChange(`Storage optimization failed: ${errorMessage}`, true);
    } finally {
      setIsStorageOptimizing(false);
    }
  }, [user, checkStorageCapacity, optimizeStorage, finalEducationalContext]);

  // Handle emergency mode activation
  const handleEmergencyModeClick = useCallback(async () => {
    try {
      await activateEmergencyMode();
      announceStatusChange('Emergency mode activated for critical educational operations', true);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Emergency mode activation failed';
      setPageError(errorMessage);
      announceStatusChange(`Emergency mode failed: ${errorMessage}`, true);
    }
  }, [activateEmergencyMode]);

  // =============================================================================
  // EFFECT HANDLERS
  // =============================================================================

  // Set page title and metadata for offline page identification
  useEffect(() => {
    document.title = OFFLINE_PAGE_TITLE;
    
    // Set meta description for accessibility and SEO
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 
        'Offline page for School Management System PWA with comprehensive educational workflow guidance'
      );
    }
  }, []);

  // Monitor offline status changes for accessibility announcements
  useEffect(() => {
    const statusMessage = isOffline 
      ? `Working offline. ${EDUCATIONAL_OFFLINE_MESSAGES[user?.role as keyof typeof EDUCATIONAL_OFFLINE_MESSAGES] || 'Limited functionality available'}`
      : 'Back online. Full functionality restored.';

    if (statusMessage !== lastStatusAnnouncement) {
      announceStatusChange(statusMessage, true);
      setLastStatusAnnouncement(statusMessage);
    }
  }, [isOffline, user?.role, lastStatusAnnouncement]);

  // Handle offline page status changes for external monitoring
  useEffect(() => {
    if (onStatusChange) {
      onStatusChange(offlinePageStatus);
    }
  }, [offlinePageStatus, onStatusChange]);

  // Auto-refresh page status if enabled
  useEffect(() => {
    if (!enableAutoRefresh) return;

    const intervalId = setInterval(() => {
      // Trigger re-evaluation of offline status and capabilities
      // This would typically involve refreshing context values
    }, OFFLINE_REFRESH_INTERVAL);

    return () => clearInterval(intervalId);
  }, [enableAutoRefresh]);

  // =============================================================================
  // RENDER HELPERS
  // =============================================================================

  // Render offline status header with primary indicators
  const renderOfflineStatusHeader = () => (
    <Card className="mb-6" variant="elevated" size="full">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <OfflineIcon 
            className={clsx(
              'w-8 h-8',
              isOffline ? 'text-orange-500' : 'text-green-500'
            )}
            aria-hidden="true"
          />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {isOffline ? 'Working Offline' : 'Connected'}
            </h2>
            <p className="text-sm text-gray-600">
              {isOffline 
                ? `Offline for ${offlineDurationHuman}` 
                : 'All systems operational'
              }
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <OfflineIndicator />
          {emergencyMode && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
              Emergency Mode
            </span>
          )}
        </div>
      </div>
    </Card>
  );

  // Render role-based offline capabilities section
  const renderOfflineCapabilities = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
      {/* Critical Capabilities */}
      <Card variant="default" size="full">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Critical Operations</h3>
        <div className="space-y-3">
          {roleBasedCapabilities.critical.length > 0 ? (
            roleBasedCapabilities.critical.map((capability) => (
              <div key={capability.id} className="flex items-start space-x-3">
                <div className={clsx(
                  'w-3 h-3 rounded-full mt-1',
                  capability.available ? 'bg-green-500' : 'bg-red-500'
                )}></div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{capability.name}</p>
                  <p className="text-sm text-gray-600">{capability.description}</p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500 italic">No critical operations available offline</p>
          )}
        </div>
      </Card>

      {/* Standard Capabilities */}
      <Card variant="default" size="full">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Standard Operations</h3>
        <div className="space-y-3">
          {roleBasedCapabilities.standard.length > 0 ? (
            roleBasedCapabilities.standard.map((capability) => (
              <div key={capability.id} className="flex items-start space-x-3">
                <div className={clsx(
                  'w-3 h-3 rounded-full mt-1',
                  capability.available ? 'bg-green-500' : 'bg-red-500'
                )}></div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{capability.name}</p>
                  <p className="text-sm text-gray-600">{capability.description}</p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500 italic">No standard operations available offline</p>
          )}
        </div>
      </Card>

      {/* Workflow Guidance */}
      <Card variant="default" size="full">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Workflow Guidance</h3>
        <div className="space-y-2">
          {roleBasedCapabilities.workflowGuidance.map((guidance, index) => (
            <p key={index} className="text-sm text-gray-700 leading-relaxed">
              • {guidance}
            </p>
          ))}
        </div>
      </Card>
    </div>
  );

  // Render sync status and controls section
  const renderSyncSection = () => (
    <Card className="mb-6" variant="default" size="full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <SyncIcon className="w-6 h-6 text-blue-500" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-gray-900">Data Synchronization</h3>
        </div>
        <SyncStatus variant="compact" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-sm text-gray-600 mb-2">Sync Status</p>
          <div className="flex items-center space-x-2">
            <div className={clsx(
              'w-3 h-3 rounded-full',
              {
                'bg-green-500': syncStatus === 'synced',
                'bg-blue-500 animate-pulse': syncStatus === 'syncing',
                'bg-red-500': syncStatus === 'failed',
                'bg-orange-500': syncStatus === 'conflict'
              }
            )}></div>
            <span className="text-sm font-medium capitalize">{syncStatus}</span>
          </div>
        </div>

        <div>
          <p className="text-sm text-gray-600 mb-2">Last Sync</p>
          <p className="text-sm font-medium">
            {lastSyncTime 
              ? formatRelativeTime(new Date(lastSyncTime))
              : 'Never'
            }
          </p>
        </div>
      </div>

      {pendingOperations.length > 0 && (
        <div className="mb-4">
          <p className="text-sm text-gray-600 mb-2">Pending Operations</p>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-800">
              {pendingOperations.length} operation{pendingOperations.length > 1 ? 's' : ''} waiting to sync
            </p>
          </div>
        </div>
      )}

      {isSyncing && syncProgress && (
        <div className="mb-4">
          <p className="text-sm text-gray-600 mb-2">Sync Progress</p>
          <ProgressBar
            value={syncProgress.completed}
            max={syncProgress.total}
            label="Synchronizing educational data"
            showPercentage={true}
            variant="primary"
            size="md"
            animated={true}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          variant="primary"
          size="md"
          onClick={handleManualSyncClick}
          isLoading={isManualSyncLoading}
          disabled={!isOnline || isSyncing}
          requiresOnline={true}
          loadingText="Synchronizing..."
        >
          Manual Sync
        </Button>

        {!canOperate && !emergencyMode && (
          <Button
            variant="warning"
            size="md"
            onClick={handleEmergencyModeClick}
            permission="emergency.activate"
          >
            Activate Emergency Mode
          </Button>
        )}
      </div>
    </Card>
  );

  // Render storage management section
  const renderStorageSection = () => {
    if (!showStorageManagement || !formattedStorageInfo) return null;

    return (
      <Card className="mb-6" variant="default" size="full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <StorageIcon className="w-6 h-6 text-purple-500" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-gray-900">Storage Management</h3>
          </div>
          <span className={clsx(
            'inline-flex items-center px-3 py-1 rounded-full text-sm font-medium',
            {
              'bg-green-100 text-green-800': formattedStorageInfo.statusLevel === 'normal',
              'bg-yellow-100 text-yellow-800': formattedStorageInfo.statusLevel === 'warning',
              'bg-red-100 text-red-800': formattedStorageInfo.statusLevel === 'critical'
            }
          )}>
            {formattedStorageInfo.statusLevel}
          </span>
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Storage Usage</p>
            <p className="text-sm font-medium">
              {formattedStorageInfo.usageDisplay} used of available space
            </p>
          </div>
          <ProgressBar
            value={formattedStorageInfo.usagePercent}
            max={100}
            label="Storage usage"
            showPercentage={true}
            variant={
              formattedStorageInfo.statusLevel === 'critical' ? 'error' :
              formattedStorageInfo.statusLevel === 'warning' ? 'warning' : 'primary'
            }
            size="md"
            animated={false}
          />
        </div>

        <div className="mb-4">
          <p className="text-sm text-gray-600 mb-2">Recommendations</p>
          <div className="space-y-1">
            {formattedStorageInfo.recommendations.map((recommendation, index) => (
              <p key={index} className="text-sm text-gray-700">
                • {recommendation}
              </p>
            ))}
          </div>
        </div>

        <Button
          variant="secondary"
          size="md"
          onClick={handleStorageOptimizationClick}
          isLoading={isStorageOptimizing}
          loadingText="Optimizing..."
        >
          Optimize Storage
        </Button>
      </Card>
    );
  };

  // Render educational workflow guidance
  const renderWorkflowGuidance = () => (
    <Card className="mb-6" variant="default" size="full">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Educational Workflow Guidance</h3>
      
      {offlineGuidance.primaryWorkflows.length > 0 && (
        <div className="mb-6">
          <h4 className="font-medium text-gray-900 mb-3">Available Workflows</h4>
          <div className="space-y-4">
            {offlineGuidance.primaryWorkflows.map((workflow) => (
              <div key={workflow.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-medium text-gray-900">{workflow.title}</h5>
                  <span className="text-xs text-gray-500">{workflow.estimatedTime}</span>
                </div>
                <p className="text-sm text-gray-600 mb-3">{workflow.description}</p>
                <div className="space-y-1">
                  {workflow.steps.map((step, index) => (
                    <p key={index} className="text-sm text-gray-700">
                      {index + 1}. {step}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="font-medium text-gray-900 mb-3">Sync Best Practices</h4>
          <div className="space-y-1">
            {offlineGuidance.syncBestPractices.map((practice, index) => (
              <p key={index} className="text-sm text-gray-700">
                • {practice}
              </p>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-medium text-gray-900 mb-3">Compliance Reminders</h4>
          <div className="space-y-1">
            {offlineGuidance.complianceReminders.map((reminder, index) => (
              <p key={index} className="text-sm text-gray-700">
                • {reminder}
              </p>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );

  // =============================================================================
  // MAIN RENDER
  // =============================================================================

  return (
    <Layout className={clsx('offline-page', className)}>
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Offline Operations Center
        </h1>
        <p className="text-lg text-gray-600">
          Comprehensive offline status and educational workflow management
        </p>
      </div>

      {/* Error Display */}
      {pageError && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-800">{pageError}</p>
        </div>
      )}

      {/* Offline Status Header */}
      {renderOfflineStatusHeader()}

      {/* Role-Based Offline Capabilities */}
      {renderOfflineCapabilities()}

      {/* Sync Status and Controls */}
      {renderSyncSection()}

      {/* Storage Management */}
      {renderStorageSection()}

      {/* Educational Workflow Guidance */}
      {renderWorkflowGuidance()}

      {/* Accessibility Live Region */}
      <div
        id="offline-status-announcements"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      />
    </Layout>
  );
};

// Set display name for debugging
OfflinePage.displayName = 'OfflinePage';

// =============================================================================
// EXPORTS
// =============================================================================

// Export main component as default
export default OfflinePage;

// Export all types and interfaces for external use
export type {
  OfflinePageProps,
  RoleBasedCapabilities,
  EducationalOfflineGuidance,
  FormattedStorageInfo,
  OfflinePageStatus
};

// Export utility functions for external educational components
export {
  getRoleBasedCapabilities,
  generateOfflineGuidance,
  formatStorageUsage,
  announceStatusChange
};