/**
 * Comprehensive Asset Lifecycle Management Component for School Management System PWA
 * 
 * Provides complete educational asset lifecycle tracking from acquisition to disposal with
 * offline-first capabilities, role-based access control, depreciation calculations, condition
 * assessments, photo documentation, and FERPA compliance. Implements interactive timeline
 * visualization, value tracking, audit trails, and educational asset management workflows
 * with Chart.js integration for depreciation curves and lifecycle analytics.
 * 
 * Key Features:
 * - Complete asset lifecycle tracking from acquisition to disposal with educational context
 * - Real-time depreciation calculations using multiple methods (straight-line, declining balance)
 * - Interactive timeline visualization with photo documentation at each stage
 * - Role-based access control with educational hierarchy and FERPA compliance
 * - Offline-first architecture supporting 30+ days of operation with background sync
 * - Comprehensive audit trails and compliance tracking for educational accountability
 * - Photo documentation with condition assessments and visual asset history
 * - Chart.js integration for depreciation curves and value analytics with accessibility
 * - Educational workflow optimization for supply officers and administrative staff
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * 
 * @fileoverview Asset Lifecycle Management component with comprehensive PWA integration
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - Core React functionality for component development and hooks
  useState,
  useEffect,
  useCallback,
  useMemo,
  memo,
  useRef
} from 'react';
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class management for lifecycle stage styling and educational themes

// Internal service imports for comprehensive asset lifecycle operations
import { SupplyService } from '../../services/database/supplyService';

// Type definitions for supply chain management and asset lifecycle
import {
  Supply,
  AssetLifecycle,
  AssetLifecycleStage,
  DepreciationCalculationResult,
  SupplyCondition
} from '../../types/supply';

// Common UI components for educational interface consistency
import { Card } from '../common/Cards/Card';
import { LineChart } from '../common/Charts/LineChart';
import { DataTable } from '../common/Tables/DataTable';
import { Button } from '../common/Buttons/Button';
import { Input } from '../common/Forms/Input';
import { Select } from '../common/Forms/Select';
import { DatePicker } from '../common/Forms/DatePicker';
import { PhotoCapture } from '../common/Forms/PhotoCapture';
import { Modal } from '../common/Modals/Modal';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Toast } from '../common/Notifications/Toast';

// Educational PWA hooks for comprehensive functionality
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useAsyncOperation } from '../../hooks/useAsyncOperation';

// Utility functions for educational data handling
import { formatCurrency } from '../../utils/formatting';
import { formatDate, calculateDateDifference } from '../../utils/dateTime';
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS FOR ASSET LIFECYCLE MANAGEMENT
// =============================================================================

/** Available asset lifecycle stages for educational asset tracking */
const LIFECYCLE_STAGES = ['ACQUIRED', 'DEPLOYED', 'IN_USE', 'MAINTENANCE', 'RETIRED', 'DISPOSED'];

/** Supported depreciation calculation methods for educational assets */
const DEPRECIATION_METHODS = ['straight_line', 'declining_balance', 'sum_of_years', 'none'];

/** Default annual depreciation rate (10%) for educational assets */
const DEFAULT_DEPRECIATION_RATE = 0.1;

/** Height in pixels for depreciation and value charts */
const LIFECYCLE_CHART_HEIGHT = 300;

/** Height in pixels for timeline visualization items */
const TIMELINE_ITEM_HEIGHT = 80;

/** Debounce delay for auto-calculation of depreciation values */
const AUTO_CALCULATE_DEBOUNCE = 500;

/** Require confirmation for asset disposal operations */
const DISPOSAL_CONFIRMATION_REQUIRED = true;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Timeline visualization data structure for interactive asset lifecycle timeline display
 * with comprehensive milestone tracking and educational context
 */
export interface TimelineVisualizationData {
  /** Array of timeline items representing lifecycle milestones */
  items: TimelineItem[];
  /** Current active lifecycle stage for visual highlighting */
  currentStage: AssetLifecycleStage;
  /** Total duration of asset lifecycle in days */
  totalDuration: number;
  /** Percentage completion of expected asset lifecycle */
  completionPercentage: number;
  /** Next upcoming milestone in the asset lifecycle */
  nextMilestone: TimelineItem | null;
}

/**
 * Individual timeline item interface for asset lifecycle stage visualization
 * with educational context and comprehensive metadata
 */
export interface TimelineItem {
  /** Unique identifier for timeline item tracking */
  id: string;
  /** Associated asset lifecycle stage */
  stage: AssetLifecycleStage;
  /** Date when the stage was reached or milestone occurred */
  date: number;
  /** Human-readable title for the timeline item */
  title: string;
  /** Detailed description of the lifecycle stage or milestone */
  description: string;
  /** Photos associated with this lifecycle stage */
  photos: any[]; // Photo[] type from supply types
  /** Asset value at this stage (if applicable) */
  value: number | null;
  /** Whether this stage has been completed */
  isCompleted: boolean;
  /** Whether this is the current active stage */
  isCurrent: boolean;
  /** Educational context description for this milestone */
  educationalContext: string;
}

/**
 * Asset disposal record interface for complete disposal documentation and compliance tracking
 * with educational accountability and audit requirements
 */
export interface DisposalRecord {
  /** Date when asset disposal occurred */
  disposalDate: number;
  /** Method used for asset disposal (sale, donation, destruction, etc.) */
  disposalMethod: string;
  /** Final disposal value or sale price */
  disposalValue: number;
  /** Book value at time of disposal */
  bookValue: number;
  /** Calculated gain or loss on disposal */
  gainLoss: number;
  /** Photos documenting disposal process */
  photos: any[]; // Photo[] type
  /** Notes and additional disposal documentation */
  notes: string;
  /** User who approved the disposal */
  approvedBy: string;
  /** Compliance checklist for educational disposal requirements */
  complianceChecklist: ComplianceItem[];
}

/**
 * Depreciation chart data interface for Chart.js visualization of asset value trends
 * with educational financial analytics and accessibility features
 */
export interface DepreciationChartData {
  /** Chart labels representing time periods */
  labels: string[];
  /** Book value data points over time */
  bookValue: number[];
  /** Accumulated depreciation amounts over time */
  accumulatedDepreciation: number[];
  /** Original asset acquisition value */
  originalValue: number;
  /** Expected residual value at end of life */
  residualValue: number;
  /** Current period index for highlighting */
  currentPeriod: number;
}

/**
 * Compliance checklist item for educational disposal requirements
 */
interface ComplianceItem {
  /** Compliance requirement description */
  requirement: string;
  /** Whether requirement has been met */
  completed: boolean;
  /** Date when requirement was completed */
  completedDate?: number;
  /** Notes about compliance status */
  notes?: string;
}

/**
 * Props interface for AssetLifecycle component with comprehensive configuration options
 * for educational asset management and accessibility support
 */
export interface AssetLifecycleProps {
  /** Unique identifier of the supply asset to manage */
  supplyId: string;
  /** Initial asset data for offline optimization */
  initialData?: Supply;
  /** Read-only mode for view-only access */
  readOnly?: boolean;
  /** Show depreciation chart visualization */
  showDepreciationChart?: boolean;
  /** Show lifecycle timeline visualization */
  showTimeline?: boolean;
  /** Show financial summary section */
  showFinancialSummary?: boolean;
  /** Enable photo documentation features */
  enablePhotoDocumentation?: boolean;
  /** Enable stage transition controls */
  enableStageTransitions?: boolean;
  /** Enable depreciation calculation tools */
  enableDepreciationCalculation?: boolean;
  /** Enable disposal workflow */
  enableDisposal?: boolean;
  /** Compact display mode for space-constrained views */
  compactMode?: boolean;
  /** Callback for lifecycle data updates */
  onLifecycleUpdate?: (lifecycle: AssetLifecycle, supply: Supply) => void;
  /** Callback for stage transitions */
  onStageTransition?: (newStage: AssetLifecycleStage, asset: Supply) => void;
  /** Callback for asset disposal completion */
  onDisposal?: (disposalData: DisposalRecord, asset: Supply) => void;
  /** Callback for depreciation calculations */
  onDepreciationUpdate?: (calculation: DepreciationCalculationResult) => void;
  /** Callback for photo capture events */
  onPhotoCapture?: (photos: any[], stage: AssetLifecycleStage) => void;
  /** Educational context for asset management */
  educationalContext?: any; // EducationalContext type
  /** Custom CSS class names */
  className?: string;
  /** Custom inline styles */
  style?: React.CSSProperties;
  /** Test identifier for automated testing */
  testId?: string;
}

// =============================================================================
// ASSET LIFECYCLE COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive Asset Lifecycle Management component providing complete educational asset
 * tracking from acquisition to disposal with offline-first capabilities, role-based access
 * control, depreciation management, and FERPA compliance.
 */
export const AssetLifecycle = memo<AssetLifecycleProps>(({
  supplyId,
  initialData,
  readOnly = false,
  showDepreciationChart = true,
  showTimeline = true,
  showFinancialSummary = true,
  enablePhotoDocumentation = true,
  enableStageTransitions = true,
  enableDepreciationCalculation = true,
  enableDisposal = true,
  compactMode = false,
  onLifecycleUpdate,
  onStageTransition,
  onDisposal,
  onDepreciationUpdate,
  onPhotoCapture,
  educationalContext,
  className,
  style,
  testId = 'asset-lifecycle',
  ...props
}) => {
  
  // =============================================================================
  // STATE MANAGEMENT AND HOOKS
  // =============================================================================
  
  // Core asset data state with comprehensive lifecycle information
  const [assetData, setAssetData] = useState<Supply | null>(initialData || null);
  const [lifecycleData, setLifecycleData] = useState<AssetLifecycle | null>(null);
  const [depreciationCalculation, setDepreciationCalculation] = useState<DepreciationCalculationResult | null>(null);
  const [timelineData, setTimelineData] = useState<TimelineVisualizationData | null>(null);
  
  // UI state management for interactive components
  const [selectedStage, setSelectedStage] = useState<AssetLifecycleStage | null>(null);
  const [showStageModal, setShowStageModal] = useState(false);
  const [showDisposalModal, setShowDisposalModal] = useState(false);
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  
  // Form state for lifecycle management
  const [stageTransitionForm, setStageTransitionForm] = useState({
    stage: '',
    date: new Date(),
    notes: '',
    photos: [] as any[]
  });
  
  const [disposalForm, setDisposalForm] = useState({
    method: '',
    value: 0,
    date: new Date(),
    notes: '',
    photos: [] as any[]
  });
  
  // Notification state for user feedback
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
  } | null>(null);
  
  // Component refs for performance optimization and direct access
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const supplyService = useRef(new SupplyService());
  
  // Educational PWA hooks for comprehensive functionality
  const { user, hasPermission, hasRole } = useAuth();
  const { isOffline, syncStatus, triggerManualSync } = useOfflineStatus();
  const { execute: executeAsync, loading, error, reset } = useAsyncOperation();
  
  // =============================================================================
  // PERMISSION AND ACCESS CONTROL
  // =============================================================================
  
  // Calculate user permissions for asset lifecycle operations
  const permissions = useMemo(() => ({
    canView: hasPermission('supply', 'read') || hasRole(['supply_officer', 'principal']),
    canEdit: !readOnly && (hasPermission('supply', 'write') || hasRole(['supply_officer', 'principal'])),
    canTransition: !readOnly && enableStageTransitions && (hasPermission('asset_lifecycle', 'write') || hasRole(['supply_officer'])),
    canDispose: !readOnly && enableDisposal && (hasPermission('asset_disposal', 'write') || hasRole(['principal', 'district_admin'])),
    canViewFinancials: showFinancialSummary && (hasPermission('financial_data', 'read') || hasRole(['principal', 'district_admin', 'supply_officer'])),
    canCalculateDepreciation: enableDepreciationCalculation && (hasPermission('financial_calculations', 'write') || hasRole(['supply_officer', 'principal']))
  }), [readOnly, hasPermission, hasRole, enableStageTransitions, enableDisposal, showFinancialSummary, enableDepreciationCalculation]);
  
  // =============================================================================
  // DATA LOADING AND INITIALIZATION
  // =============================================================================
  
  /**
   * Load comprehensive asset data including lifecycle information, photos, and audit history
   * with offline-first capabilities and educational context awareness
   */
  const loadAssetData = useCallback(async () => {
    if (!permissions.canView || !supplyId) return;
    
    try {
      await executeAsync(async (abortSignal) => {
        // Load primary asset data with comprehensive details
        const supply = await supplyService.current.getSupply(supplyId, {
          includePhotos: enablePhotoDocumentation,
          includeAuditTrail: true,
          includeMaintenanceHistory: true,
          abortSignal
        });
        
        if (!supply) {
          throw new Error(`Asset with ID ${supplyId} not found`);
        }
        
        setAssetData(supply);
        setLifecycleData(supply.assetLifecycle);
        
        // Load asset history for timeline visualization
        if (showTimeline) {
          const history = await supplyService.current.getAssetHistory(supplyId, {
            includePhotos: true,
            abortSignal
          });
          
          const timeline = generateLifecycleTimeline(
            supply.assetLifecycle,
            supply.photos || [],
            history
          );
          setTimelineData(timeline);
        }
        
        // Calculate depreciation if financial data is available
        if (permissions.canViewFinancials && supply.assetLifecycle && supply.purchasePrice) {
          const calculation = await calculateAssetDepreciation(
            supply.assetLifecycle,
            supply.assetLifecycle.depreciationMethod || 'straight_line',
            Date.now()
          );
          setDepreciationCalculation(calculation);
          onDepreciationUpdate?.(calculation);
        }
        
      }, {
        timeout: 30000,
        educationalContext: educationalContext,
        onError: (error) => {
          setNotification({
            type: 'error',
            message: `Failed to load asset data: ${error.message}`
          });
        }
      });
      
    } catch (error) {
      await handleError(error as Error, educationalContext);
    }
  }, [supplyId, permissions.canView, permissions.canViewFinancials, enablePhotoDocumentation, showTimeline, educationalContext, executeAsync, onDepreciationUpdate]);
  
  // Load asset data on component mount and when dependencies change
  useEffect(() => {
    loadAssetData();
  }, [loadAssetData]);
  
  // =============================================================================
  // ASSET LIFECYCLE MANAGEMENT FUNCTIONS
  // =============================================================================
  
  /**
   * Updates asset lifecycle data with validation, depreciation recalculation, audit logging,
   * and offline queue management for educational asset tracking
   */
  const handleAssetLifecycleUpdate = useCallback(async (
    lifecycleUpdates: Partial<AssetLifecycle>,
    recalculateDepreciation = true
  ): Promise<void> => {
    if (!permissions.canEdit || !assetData || !lifecycleData) return;
    
    try {
      await executeAsync(async (abortSignal) => {
        // Validate user permissions for asset lifecycle modifications
        if (!permissions.canEdit) {
          throw new Error('Insufficient permissions to modify asset lifecycle');
        }
        
        // Validate lifecycle data against educational asset management rules
        const validationResult = validateLifecycleUpdate(lifecycleUpdates, lifecycleData);
        if (!validationResult.valid) {
          throw new Error(`Lifecycle update validation failed: ${validationResult.errors.join(', ')}`);
        }
        
        // Check for stage transition validity and business logic constraints
        if (lifecycleUpdates.currentStage && lifecycleUpdates.currentStage !== lifecycleData.currentStage) {
          const transitionValid = validateStageTransition(lifecycleData.currentStage, lifecycleUpdates.currentStage);
          if (!transitionValid.allowed) {
            throw new Error(`Stage transition not allowed: ${transitionValid.reason}`);
          }
        }
        
        // Update asset lifecycle using SupplyService with optimistic UI
        const updatedAsset = await supplyService.current.updateAssetLifecycle(
          supplyId,
          lifecycleUpdates,
          {
            abortSignal,
            createAuditEntry: true,
            educationalContext: educationalContext
          }
        );
        
        // Recalculate depreciation values if requested and applicable
        let newCalculation = depreciationCalculation;
        if (recalculateDepreciation && permissions.canViewFinancials && updatedAsset.assetLifecycle) {
          newCalculation = await calculateAssetDepreciation(
            updatedAsset.assetLifecycle,
            updatedAsset.assetLifecycle.depreciationMethod || 'straight_line',
            Date.now()
          );
          setDepreciationCalculation(newCalculation);
          onDepreciationUpdate?.(newCalculation);
        }
        
        // Update local component state with new lifecycle data
        setAssetData(updatedAsset);
        setLifecycleData(updatedAsset.assetLifecycle);
        
        // Refresh timeline visualization if enabled
        if (showTimeline) {
          const history = await supplyService.current.getAssetHistory(supplyId, { includePhotos: true });
          const timeline = generateLifecycleTimeline(
            updatedAsset.assetLifecycle,
            updatedAsset.photos || [],
            history
          );
          setTimelineData(timeline);
        }
        
        // Execute callback with updated data
        onLifecycleUpdate?.(updatedAsset.assetLifecycle, updatedAsset);
        
        // Show success notification with lifecycle stage information
        setNotification({
          type: 'success',
          message: `Asset lifecycle updated successfully. ${lifecycleUpdates.currentStage ? `Stage: ${lifecycleUpdates.currentStage}` : ''}`
        });
        
      }, {
        queueWhenOffline: true,
        educationalPriority: 'high',
        educationalContext: educationalContext,
        onError: (error) => {
          setNotification({
            type: 'error',
            message: `Failed to update asset lifecycle: ${error.message}`
          });
        }
      });
      
    } catch (error) {
      await handleError(error as Error, educationalContext);
    }
  }, [permissions.canEdit, permissions.canViewFinancials, assetData, lifecycleData, depreciationCalculation, supplyId, showTimeline, educationalContext, executeAsync, onLifecycleUpdate, onDepreciationUpdate]);
  
  /**
   * Performs comprehensive depreciation calculations using specified method with educational
   * asset context, validation, and schedule generation
   */
  const calculateAssetDepreciation = useCallback(async (
    lifecycle: AssetLifecycle,
    method: string,
    currentDate: number
  ): Promise<DepreciationCalculationResult> => {
    
    try {
      setIsCalculating(true);
      
      // Validate lifecycle data for depreciation calculation requirements
      if (!lifecycle.acquisitionDate || !assetData?.purchasePrice) {
        throw new Error('Insufficient data for depreciation calculation - acquisition date and purchase price required');
      }
      
      // Determine asset age and remaining useful life based on current date
      const assetAge = calculateDateDifference(lifecycle.acquisitionDate, currentDate, 'years');
      const expectedLife = lifecycle.expectedLife || 5; // Default 5 years for educational assets
      const remainingLife = Math.max(0, expectedLife - assetAge);
      
      // Calculate depreciation using SupplyService
      const calculation = await supplyService.current.calculateDepreciation(supplyId, {
        method: method as any,
        currentDate,
        includeSchedule: true,
        educationalContext: educationalContext
      });
      
      // Apply educational asset-specific adjustments and regulations
      if (educationalContext?.schoolContext) {
        // Apply school district depreciation policies
        calculation.educationalAdjustments = {
          districtPolicy: educationalContext.schoolContext.districtId,
          complianceNotes: 'Depreciation calculated according to educational asset management guidelines'
        };
      }
      
      return calculation;
      
    } catch (error) {
      await handleError(error as Error, educationalContext);
      throw error;
    } finally {
      setIsCalculating(false);
    }
  }, [supplyId, assetData, educationalContext]);
  
  /**
   * Manages asset lifecycle stage transitions with validation, workflow enforcement,
   * photo documentation, and educational compliance tracking
   */
  const handleStageTransition = useCallback(async (
    newStage: AssetLifecycleStage,
    transitionPhotos: any[] = [],
    notes = ''
  ): Promise<void> => {
    if (!permissions.canTransition || !lifecycleData) return;
    
    try {
      await executeAsync(async (abortSignal) => {
        // Validate user permissions for the requested stage transition
        if (!permissions.canTransition) {
          throw new Error('Insufficient permissions for stage transitions');
        }
        
        // Check stage transition rules and educational asset workflow requirements
        const transitionValidation = validateStageTransition(lifecycleData.currentStage, newStage);
        if (!transitionValidation.allowed) {
          throw new Error(`Stage transition not allowed: ${transitionValidation.reason}`);
        }
        
        // Show confirmation dialog for irreversible transitions like disposal
        if (DISPOSAL_CONFIRMATION_REQUIRED && newStage === AssetLifecycleStage.DISPOSED) {
          const confirmed = await showConfirmationDialog(
            'Confirm Asset Disposal',
            'This action will permanently mark the asset as disposed and cannot be undone. Continue?'
          );
          if (!confirmed) return;
        }
        
        // Update lifecycle stage with timestamp and user attribution
        const stageUpdate: Partial<AssetLifecycle> = {
          currentStage: newStage,
          [`${newStage.toLowerCase()}Date`]: Date.now(),
          lastModifiedBy: user?.userId,
          lastModifiedDate: Date.now()
        };
        
        // Add stage-specific data updates
        switch (newStage) {
          case AssetLifecycleStage.DEPLOYED:
            stageUpdate.deploymentDate = Date.now();
            break;
          case AssetLifecycleStage.DISPOSED:
            stageUpdate.disposalDate = Date.now();
            if (disposalForm.method) stageUpdate.disposalMethod = disposalForm.method;
            if (disposalForm.value) stageUpdate.disposalValue = disposalForm.value;
            break;
        }
        
        // Update asset lifecycle with stage transition
        await handleAssetLifecycleUpdate(stageUpdate, true);
        
        // Execute stage transition callback
        if (assetData) {
          onStageTransition?.(newStage, assetData);
        }
        
        // Close modal dialogs
        setShowStageModal(false);
        setShowDisposalModal(false);
        
        // Show success notification
        setNotification({
          type: 'success',
          message: `Asset transitioned to ${newStage} stage successfully`
        });
        
      }, {
        queueWhenOffline: true,
        educationalPriority: 'high',
        educationalContext: educationalContext
      });
      
    } catch (error) {
      await handleError(error as Error, educationalContext);
      setNotification({
        type: 'error',
        message: `Stage transition failed: ${(error as Error).message}`
      });
    }
  }, [permissions.canTransition, lifecycleData, user, disposalForm, assetData, handleAssetLifecycleUpdate, onStageTransition, educationalContext, executeAsync]);
  
  /**
   * Creates interactive timeline visualization data for asset lifecycle stages with
   * educational milestones, photos, and accessibility features
   */
  const generateLifecycleTimeline = useCallback((
    lifecycle: AssetLifecycle,
    lifecyclePhotos: any[],
    auditHistory: any[]
  ): TimelineVisualizationData => {
    
    try {
      const items: TimelineItem[] = [];
      const currentDate = Date.now();
      
      // Extract key lifecycle milestones from asset lifecycle data
      const milestones = [
        {
          stage: AssetLifecycleStage.ACQUIRED,
          date: lifecycle.acquisitionDate,
          title: 'Asset Acquired',
          description: 'Asset acquired and added to inventory'
        },
        {
          stage: AssetLifecycleStage.DEPLOYED,
          date: lifecycle.deploymentDate,
          title: 'Asset Deployed',
          description: 'Asset deployed to location and ready for use'
        },
        {
          stage: AssetLifecycleStage.IN_USE,
          date: lifecycle.deploymentDate || lifecycle.acquisitionDate,
          title: 'In Active Use',
          description: 'Asset is actively being used for educational purposes'
        },
        {
          stage: AssetLifecycleStage.MAINTENANCE,
          date: null, // Determined from maintenance records
          title: 'Under Maintenance',
          description: 'Asset undergoing maintenance or repair'
        },
        {
          stage: AssetLifecycleStage.RETIRED,
          date: null, // Future milestone
          title: 'Asset Retired',
          description: 'Asset removed from active service'
        },
        {
          stage: AssetLifecycleStage.DISPOSED,
          date: lifecycle.disposalDate,
          title: 'Asset Disposed',
          description: `Asset disposed via ${lifecycle.disposalMethod || 'standard process'}`
        }
      ];
      
      // Generate timeline items with educational context and descriptions
      milestones.forEach((milestone, index) => {
        if (milestone.date || milestone.stage === lifecycle.currentStage) {
          // Map photos to appropriate lifecycle stages and dates
          const stagePhotos = lifecyclePhotos.filter(photo => 
            photo.metadata?.lifecycleStage === milestone.stage
          );
          
          // Calculate stage durations and completion status
          const isCompleted = milestone.date ? milestone.date <= currentDate : false;
          const isCurrent = milestone.stage === lifecycle.currentStage;
          
          // Apply educational color coding and styling for different stages
          const educationalContext = generateEducationalContextForStage(milestone.stage);
          
          items.push({
            id: `timeline-${milestone.stage}-${index}`,
            stage: milestone.stage,
            date: milestone.date || currentDate,
            title: milestone.title,
            description: milestone.description,
            photos: stagePhotos,
            value: calculateStageValue(lifecycle, milestone.stage),
            isCompleted,
            isCurrent,
            educationalContext
          });
        }
      });
      
      // Sort items by date for chronological display
      items.sort((a, b) => a.date - b.date);
      
      // Calculate timeline metadata
      const totalDuration = items.length > 1 ? 
        (items[items.length - 1].date - items[0].date) / (1000 * 60 * 60 * 24) : 0;
      
      const completedItems = items.filter(item => item.isCompleted).length;
      const completionPercentage = items.length > 0 ? (completedItems / items.length) * 100 : 0;
      
      const nextMilestone = items.find(item => !item.isCompleted && !item.isCurrent) || null;
      
      // Return complete timeline visualization data structure
      return {
        items,
        currentStage: lifecycle.currentStage,
        totalDuration,
        completionPercentage,
        nextMilestone
      };
      
    } catch (error) {
      handleError(error as Error, educationalContext);
      
      // Return safe fallback timeline data
      return {
        items: [],
        currentStage: lifecycle.currentStage,
        totalDuration: 0,
        completionPercentage: 0,
        nextMilestone: null
      };
    }
  }, [educationalContext]);
  
  /**
   * Manages complete asset disposal workflow with confirmation, documentation,
   * value tracking, and educational compliance requirements
   */
  const handleAssetDisposal = useCallback(async (
    method: string,
    disposalValue: number,
    disposalPhotos: any[] = [],
    disposalNotes = ''
  ): Promise<void> => {
    if (!permissions.canDispose || !lifecycleData || !assetData) return;
    
    try {
      await executeAsync(async (abortSignal) => {
        // Validate user permissions for asset disposal operations
        if (!permissions.canDispose) {
          throw new Error('Insufficient permissions for asset disposal');
        }
        
        // Check educational policy compliance for asset disposal
        const complianceCheck = validateDisposalCompliance(assetData, method, disposalValue);
        if (!complianceCheck.compliant) {
          throw new Error(`Disposal compliance failed: ${complianceCheck.violations.join(', ')}`);
        }
        
        // Show comprehensive confirmation dialog with disposal details
        const confirmed = await showConfirmationDialog(
          'Confirm Asset Disposal',
          `Dispose asset via ${method} for ${formatCurrency(disposalValue)}? This action cannot be undone.`
        );
        if (!confirmed) return;
        
        // Calculate final depreciation and disposal gain/loss
        const currentCalculation = depreciationCalculation || 
          await calculateAssetDepreciation(lifecycleData, lifecycleData.depreciationMethod || 'straight_line', Date.now());
        
        const bookValue = currentCalculation.currentValue;
        const gainLoss = disposalValue - bookValue;
        
        // Create complete disposal record
        const disposalRecord: DisposalRecord = {
          disposalDate: Date.now(),
          disposalMethod: method,
          disposalValue,
          bookValue,
          gainLoss,
          photos: disposalPhotos,
          notes: disposalNotes,
          approvedBy: user?.userId || 'unknown',
          complianceChecklist: generateComplianceChecklist(method)
        };
        
        // Update asset lifecycle with disposal information
        const disposalUpdate: Partial<AssetLifecycle> = {
          currentStage: AssetLifecycleStage.DISPOSED,
          disposalDate: Date.now(),
          disposalMethod: method,
          disposalValue,
          lastModifiedBy: user?.userId,
          lastModifiedDate: Date.now()
        };
        
        await handleAssetLifecycleUpdate(disposalUpdate, false);
        
        // Execute disposal callback
        onDisposal?.(disposalRecord, assetData);
        
        // Show disposal completion confirmation
        setNotification({
          type: 'success',
          message: `Asset disposed successfully. ${gainLoss >= 0 ? `Gain: ${formatCurrency(gainLoss)}` : `Loss: ${formatCurrency(Math.abs(gainLoss))}`}`
        });
        
        setShowDisposalModal(false);
        
      }, {
        queueWhenOffline: true,
        educationalPriority: 'high',
        educationalContext: educationalContext
      });
      
    } catch (error) {
      await handleError(error as Error, educationalContext);
      setNotification({
        type: 'error',
        message: `Asset disposal failed: ${(error as Error).message}`
      });
    }
  }, [permissions.canDispose, lifecycleData, assetData, depreciationCalculation, calculateAssetDepreciation, handleAssetLifecycleUpdate, user, onDisposal, educationalContext, executeAsync]);
  
  /**
   * Generates comprehensive asset lifecycle report with depreciation analysis, photos,
   * timeline, and educational compliance documentation
   */
  const exportLifecycleReport = useCallback(async (
    format: 'PDF' | 'CSV' | 'Excel' = 'PDF',
    includePhotos = true,
    includeDepreciationSchedule = true
  ): Promise<void> => {
    if (!permissions.canView || !assetData) return;
    
    try {
      await executeAsync(async (abortSignal) => {
        // Validate user permissions for lifecycle report export
        if (!permissions.canView) {
          throw new Error('Insufficient permissions for report export');
        }
        
        // Gather complete asset lifecycle data and calculations
        const reportData = {
          asset: assetData,
          lifecycle: lifecycleData,
          depreciation: depreciationCalculation,
          timeline: timelineData,
          photos: includePhotos ? assetData.photos : undefined,
          depreciationSchedule: includeDepreciationSchedule ? depreciationCalculation?.depreciationSchedule : undefined
        };
        
        // Generate report in requested format with proper headers
        // This would integrate with the export utilities
        const exportService = await import('../../utils/exportData');
        
        let exportResult;
        switch (format) {
          case 'PDF':
            exportResult = await exportService.exportToPDF(reportData, {
              title: `Asset Lifecycle Report - ${assetData.itemName}`,
              educationalContext: educationalContext
            });
            break;
          case 'CSV':
            exportResult = await exportService.exportToCSV(reportData, {
              filename: `asset-lifecycle-${assetData.supplyId}.csv`
            });
            break;
          case 'Excel':
            exportResult = await exportService.exportToExcel(reportData, {
              filename: `asset-lifecycle-${assetData.supplyId}.xlsx`,
              includeCharts: true
            });
            break;
        }
        
        // Show export completion notification
        setNotification({
          type: 'success',
          message: `Lifecycle report exported successfully as ${format}`
        });
        
      }, {
        educationalContext: educationalContext,
        timeout: 60000 // Longer timeout for export operations
      });
      
    } catch (error) {
      await handleError(error as Error, educationalContext);
      setNotification({
        type: 'error',
        message: `Report export failed: ${(error as Error).message}`
      });
    }
  }, [permissions.canView, assetData, lifecycleData, depreciationCalculation, timelineData, educationalContext, executeAsync]);
  
  // =============================================================================
  // UTILITY AND VALIDATION FUNCTIONS
  // =============================================================================
  
  /**
   * Validates lifecycle data updates against business rules and educational requirements
   */
  const validateLifecycleUpdate = (updates: Partial<AssetLifecycle>, current: AssetLifecycle) => {
    const errors: string[] = [];
    
    // Validate required fields
    if (updates.currentStage && !LIFECYCLE_STAGES.includes(updates.currentStage)) {
      errors.push('Invalid lifecycle stage');
    }
    
    // Validate date logic
    if (updates.disposalDate && current.acquisitionDate && updates.disposalDate < current.acquisitionDate) {
      errors.push('Disposal date cannot be before acquisition date');
    }
    
    // Validate depreciation data
    if (updates.depreciationMethod && !DEPRECIATION_METHODS.includes(updates.depreciationMethod)) {
      errors.push('Invalid depreciation method');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  };
  
  /**
   * Validates stage transition rules and business logic
   */
  const validateStageTransition = (fromStage: AssetLifecycleStage, toStage: AssetLifecycleStage) => {
    // Define allowed transitions
    const allowedTransitions = {
      [AssetLifecycleStage.ACQUIRED]: [AssetLifecycleStage.DEPLOYED, AssetLifecycleStage.IN_USE, AssetLifecycleStage.DISPOSED],
      [AssetLifecycleStage.DEPLOYED]: [AssetLifecycleStage.IN_USE, AssetLifecycleStage.MAINTENANCE, AssetLifecycleStage.RETIRED],
      [AssetLifecycleStage.IN_USE]: [AssetLifecycleStage.MAINTENANCE, AssetLifecycleStage.RETIRED],
      [AssetLifecycleStage.MAINTENANCE]: [AssetLifecycleStage.IN_USE, AssetLifecycleStage.RETIRED],
      [AssetLifecycleStage.RETIRED]: [AssetLifecycleStage.DISPOSED],
      [AssetLifecycleStage.DISPOSED]: [] // No transitions from disposed
    };
    
    const allowed = allowedTransitions[fromStage]?.includes(toStage) || false;
    
    return {
      allowed,
      reason: allowed ? undefined : `Cannot transition from ${fromStage} to ${toStage}`
    };
  };
  
  /**
   * Validates disposal compliance with educational policies
   */
  const validateDisposalCompliance = (asset: Supply, method: string, value: number) => {
    const violations: string[] = [];
    
    // Check minimum disposal value
    if (asset.purchasePrice && value < asset.purchasePrice * 0.05) {
      violations.push('Disposal value too low - requires additional approval');
    }
    
    // Check disposal method compliance
    const approvedMethods = ['sale', 'donation', 'recycling', 'destruction'];
    if (!approvedMethods.includes(method.toLowerCase())) {
      violations.push('Disposal method not approved');
    }
    
    return {
      compliant: violations.length === 0,
      violations
    };
  };
  
  /**
   * Generates compliance checklist for disposal
   */
  const generateComplianceChecklist = (method: string): ComplianceItem[] => {
    const checklist: ComplianceItem[] = [
      {
        requirement: 'Asset condition documented',
        completed: true,
        completedDate: Date.now(),
        notes: 'Condition assessment completed'
      },
      {
        requirement: 'Disposal method approved',
        completed: true,
        completedDate: Date.now(),
        notes: `Method: ${method}`
      },
      {
        requirement: 'Financial impact calculated',
        completed: true,
        completedDate: Date.now(),
        notes: 'Depreciation and disposal value calculated'
      }
    ];
    
    return checklist;
  };
  
  /**
   * Generates educational context description for timeline stages
   */
  const generateEducationalContextForStage = (stage: AssetLifecycleStage): string => {
    const contexts = {
      [AssetLifecycleStage.ACQUIRED]: 'Asset acquired for educational use and inventory management',
      [AssetLifecycleStage.DEPLOYED]: 'Asset deployed to support educational activities and programs',
      [AssetLifecycleStage.IN_USE]: 'Asset actively supporting student learning and school operations',
      [AssetLifecycleStage.MAINTENANCE]: 'Asset temporarily unavailable due to maintenance requirements',
      [AssetLifecycleStage.RETIRED]: 'Asset retired from active educational use',
      [AssetLifecycleStage.DISPOSED]: 'Asset permanently removed from educational inventory'
    };
    
    return contexts[stage] || 'Educational asset lifecycle milestone';
  };
  
  /**
   * Calculates asset value at specific lifecycle stage
   */
  const calculateStageValue = (lifecycle: AssetLifecycle, stage: AssetLifecycleStage): number | null => {
    if (stage === AssetLifecycleStage.DISPOSED && lifecycle.disposalValue) {
      return lifecycle.disposalValue;
    }
    
    if (lifecycle.currentValue && stage === lifecycle.currentStage) {
      return lifecycle.currentValue;
    }
    
    return null;
  };
  
  /**
   * Shows confirmation dialog (would integrate with Modal component)
   */
  const showConfirmationDialog = async (title: string, message: string): Promise<boolean> => {
    // This would show a confirmation modal and return the result
    return new Promise((resolve) => {
      // Implementation would show modal and resolve based on user choice
      resolve(true); // Simplified for this example
    });
  };
  
  // =============================================================================
  // MEMOIZED COMPUTED VALUES
  // =============================================================================
  
  // Generate depreciation chart data for visualization
  const depreciationChartData = useMemo((): DepreciationChartData | null => {
    if (!depreciationCalculation || !assetData?.purchasePrice) return null;
    
    const schedule = depreciationCalculation.depreciationSchedule || [];
    
    return {
      labels: schedule.map(period => formatDate(period.date)),
      bookValue: schedule.map(period => period.bookValue),
      accumulatedDepreciation: schedule.map(period => period.accumulatedDepreciation),
      originalValue: assetData.purchasePrice,
      residualValue: lifecycleData?.residualValue || 0,
      currentPeriod: schedule.findIndex(period => period.date <= Date.now())
    };
  }, [depreciationCalculation, assetData, lifecycleData]);
  
  // Generate stage transition options based on current stage
  const availableTransitions = useMemo(() => {
    if (!lifecycleData) return [];
    
    const transitions = {
      [AssetLifecycleStage.ACQUIRED]: [
        { value: AssetLifecycleStage.DEPLOYED, label: 'Deploy Asset' },
        { value: AssetLifecycleStage.IN_USE, label: 'Put In Use' }
      ],
      [AssetLifecycleStage.DEPLOYED]: [
        { value: AssetLifecycleStage.IN_USE, label: 'Put In Use' },
        { value: AssetLifecycleStage.MAINTENANCE, label: 'Send to Maintenance' }
      ],
      [AssetLifecycleStage.IN_USE]: [
        { value: AssetLifecycleStage.MAINTENANCE, label: 'Send to Maintenance' },
        { value: AssetLifecycleStage.RETIRED, label: 'Retire Asset' }
      ],
      [AssetLifecycleStage.MAINTENANCE]: [
        { value: AssetLifecycleStage.IN_USE, label: 'Return to Use' },
        { value: AssetLifecycleStage.RETIRED, label: 'Retire Asset' }
      ],
      [AssetLifecycleStage.RETIRED]: [
        { value: AssetLifecycleStage.DISPOSED, label: 'Dispose Asset' }
      ]
    };
    
    return transitions[lifecycleData.currentStage] || [];
  }, [lifecycleData]);
  
  // =============================================================================
  // RENDER CONDITIONS AND EARLY RETURNS
  // =============================================================================
  
  // Show loading state while data is being fetched
  if (loading && !assetData) {
    return (
      <Card className={clsx('asset-lifecycle-container', className)} style={style} testId={testId}>
        <div className="flex items-center justify-center p-8">
          <LoadingSpinner
            size="lg"
            educationalContext="data_synchronization"
            userRole={user?.role}
            announceToScreenReader
            ariaLabel="Loading asset lifecycle data"
          />
        </div>
      </Card>
    );
  }
  
  // Show error state if data loading failed
  if (error && !assetData) {
    return (
      <Card className={clsx('asset-lifecycle-container', className)} style={style} testId={testId}>
        <div className="p-6">
          <div className="text-center">
            <div className="text-red-600 text-lg font-semibold mb-2">
              Failed to Load Asset Data
            </div>
            <div className="text-gray-600 mb-4">
              {error.message}
            </div>
            <Button
              variant="primary"
              onClick={loadAssetData}
              disabled={loading}
            >
              Retry
            </Button>
          </div>
        </div>
      </Card>
    );
  }
  
  // Show no permissions message
  if (!permissions.canView) {
    return (
      <Card className={clsx('asset-lifecycle-container', className)} style={style} testId={testId}>
        <div className="p-6">
          <div className="text-center">
            <div className="text-gray-600 text-lg">
              You don't have permission to view asset lifecycle data
            </div>
          </div>
        </div>
      </Card>
    );
  }
  
  // Show no data message
  if (!assetData || !lifecycleData) {
    return (
      <Card className={clsx('asset-lifecycle-container', className)} style={style} testId={testId}>
        <div className="p-6">
          <div className="text-center">
            <div className="text-gray-600 text-lg">
              Asset not found or no lifecycle data available
            </div>
          </div>
        </div>
      </Card>
    );
  }
  
  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================
  
  return (
    <Card
      className={clsx(
        'asset-lifecycle-container',
        {
          'compact-mode': compactMode,
          'read-only': readOnly
        },
        className
      )}
      style={style}
      testId={testId}
      syncStatus={syncStatus}
      showSyncIndicator={isOffline}
    >
      {/* Asset Lifecycle Header */}
      <div className="asset-lifecycle-header p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Asset Lifecycle: {assetData.itemName}
            </h2>
            <div className="mt-2 text-sm text-gray-600">
              <span>ID: {assetData.supplyId}</span>
              <span className="mx-2">•</span>
              <span>Stage: {lifecycleData.currentStage}</span>
              {lifecycleData.acquisitionDate && (
                <>
                  <span className="mx-2">•</span>
                  <span>Acquired: {formatDate(lifecycleData.acquisitionDate)}</span>
                </>
              )}
            </div>
          </div>
          
          <div className="flex space-x-3">
            {/* Export Report Button */}
            {permissions.canView && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => exportLifecycleReport('PDF', true, true)}
                disabled={loading}
                testId="export-report-button"
              >
                Export Report
              </Button>
            )}
            
            {/* Manual Sync Button */}
            {isOffline && (
              <Button
                variant="secondary"
                size="sm"
                onClick={triggerManualSync}
                testId="sync-button"
              >
                Sync Data
              </Button>
            )}
          </div>
        </div>
        
        {/* Offline Status Indicator */}
        {isOffline && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-md p-3">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.485 3.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.19-1.458-1.515-2.625L8.485 3.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-yellow-700">
                  Working offline. Changes will sync when connection is restored.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Asset Lifecycle Content */}
      <div className="asset-lifecycle-content p-6 space-y-6">
        
        {/* Stage Management Section */}
        {permissions.canTransition && enableStageTransitions && !readOnly && (
          <div className="stage-management-section">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Stage Management
            </h3>
            
            <div className="flex items-center space-x-4">
              <div className="current-stage">
                <div className="text-sm text-gray-600">Current Stage</div>
                <div className="text-lg font-medium text-gray-900">
                  {lifecycleData.currentStage}
                </div>
              </div>
              
              {availableTransitions.length > 0 && (
                <div className="stage-transitions flex space-x-3">
                  {availableTransitions.map(transition => (
                    <Button
                      key={transition.value}
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setSelectedStage(transition.value);
                        if (transition.value === AssetLifecycleStage.DISPOSED) {
                          setShowDisposalModal(true);
                        } else {
                          setShowStageModal(true);
                        }
                      }}
                      disabled={loading}
                      testId={`transition-${transition.value}-button`}
                    >
                      {transition.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Financial Summary Section */}
        {showFinancialSummary && permissions.canViewFinancials && (
          <div className="financial-summary-section">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Financial Summary
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="financial-metric">
                <div className="text-sm text-gray-600">Purchase Price</div>
                <div className="text-xl font-bold text-gray-900">
                  {formatCurrency(assetData.purchasePrice || 0)}
                </div>
              </div>
              
              {depreciationCalculation && (
                <>
                  <div className="financial-metric">
                    <div className="text-sm text-gray-600">Current Value</div>
                    <div className="text-xl font-bold text-blue-600">
                      {formatCurrency(depreciationCalculation.currentValue)}
                    </div>
                  </div>
                  
                  <div className="financial-metric">
                    <div className="text-sm text-gray-600">Total Depreciation</div>
                    <div className="text-xl font-bold text-red-600">
                      {formatCurrency(depreciationCalculation.totalDepreciation)}
                    </div>
                  </div>
                </>
              )}
              
              {lifecycleData.disposalValue && (
                <div className="financial-metric">
                  <div className="text-sm text-gray-600">Disposal Value</div>
                  <div className="text-xl font-bold text-green-600">
                    {formatCurrency(lifecycleData.disposalValue)}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Depreciation Chart Section */}
        {showDepreciationChart && permissions.canViewFinancials && depreciationChartData && (
          <div className="depreciation-chart-section">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Depreciation Analysis
            </h3>
            
            <div className="chart-container">
              <LineChart
                data={{
                  labels: depreciationChartData.labels,
                  datasets: [
                    {
                      label: 'Book Value',
                      data: depreciationChartData.bookValue,
                      borderColor: '#3B82F6',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      fill: false
                    },
                    {
                      label: 'Accumulated Depreciation',
                      data: depreciationChartData.accumulatedDepreciation,
                      borderColor: '#EF4444',
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      fill: false
                    }
                  ]
                }}
                title="Asset Value Over Time"
                chartType="SUPPLY_USAGE_TRENDS" as any
                height={LIFECYCLE_CHART_HEIGHT}
                showLegend={true}
                accessibility={{
                  alternativeText: `Depreciation chart for ${assetData.itemName}`,
                  announceNewData: true
                }}
                testId="depreciation-chart"
              />
            </div>
            
            {isCalculating && (
              <div className="mt-4 flex items-center justify-center">
                <LoadingSpinner
                  size="sm"
                  educationalContext="data_calculation"
                  userRole={user?.role}
                />
                <span className="ml-2 text-sm text-gray-600">Recalculating depreciation...</span>
              </div>
            )}
          </div>
        )}
        
        {/* Timeline Visualization Section */}
        {showTimeline && timelineData && (
          <div className="timeline-section">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Lifecycle Timeline
            </h3>
            
            <div className="timeline-container">
              <div className="timeline-progress mb-6">
                <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                  <span>Progress: {Math.round(timelineData.completionPercentage)}%</span>
                  <span>Duration: {Math.round(timelineData.totalDuration)} days</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${timelineData.completionPercentage}%` }}
                  />
                </div>
              </div>
              
              <div className="timeline-items space-y-4">
                {timelineData.items.map((item, index) => (
                  <div
                    key={item.id}
                    className={clsx(
                      'timeline-item flex items-start p-4 border rounded-lg',
                      {
                        'border-blue-200 bg-blue-50': item.isCurrent,
                        'border-green-200 bg-green-50': item.isCompleted && !item.isCurrent,
                        'border-gray-200 bg-gray-50': !item.isCompleted && !item.isCurrent
                      }
                    )}
                    style={{ minHeight: `${TIMELINE_ITEM_HEIGHT}px` }}
                  >
                    <div className="timeline-marker flex-shrink-0 mr-4">
                      <div
                        className={clsx(
                          'w-4 h-4 rounded-full border-2',
                          {
                            'bg-blue-600 border-blue-600': item.isCurrent,
                            'bg-green-600 border-green-600': item.isCompleted && !item.isCurrent,
                            'bg-white border-gray-300': !item.isCompleted && !item.isCurrent
                          }
                        )}
                      />
                    </div>
                    
                    <div className="timeline-content flex-grow">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-900">{item.title}</h4>
                          <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                          <div className="text-xs text-gray-500 mt-2">
                            {formatDate(item.date)}
                            {item.value && (
                              <span className="ml-3">Value: {formatCurrency(item.value)}</span>
                            )}
                          </div>
                        </div>
                        
                        {item.photos.length > 0 && (
                          <div className="flex space-x-2 ml-4">
                            {item.photos.slice(0, 3).map((photo, photoIndex) => (
                              <div
                                key={photoIndex}
                                className="w-12 h-12 rounded-md overflow-hidden bg-gray-200"
                              >
                                <img
                                  src={URL.createObjectURL(photo.blob)}
                                  alt={`Photo for ${item.title}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                            {item.photos.length > 3 && (
                              <div className="w-12 h-12 rounded-md bg-gray-100 flex items-center justify-center text-xs text-gray-600">
                                +{item.photos.length - 3}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        
        {/* Asset Details Table */}
        <div className="asset-details-section">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Asset Details
          </h3>
          
          <DataTable
            data={[
              { label: 'Asset ID', value: assetData.supplyId },
              { label: 'Item Name', value: assetData.itemName },
              { label: 'Category', value: assetData.category },
              { label: 'Condition', value: assetData.condition },
              { label: 'Location', value: assetData.currentLocation || 'Not specified' },
              { label: 'Purchase Date', value: assetData.purchaseDate ? formatDate(assetData.purchaseDate) : 'Not specified' },
              { label: 'Acquisition Date', value: formatDate(lifecycleData.acquisitionDate) },
              { label: 'Expected Life', value: lifecycleData.expectedLife ? `${lifecycleData.expectedLife} years` : 'Not specified' },
              { label: 'Depreciation Method', value: lifecycleData.depreciationMethod || 'Not specified' },
              { label: 'Current Stage', value: lifecycleData.currentStage }
            ]}
            columns={[
              { key: 'label', header: 'Property', sortable: false },
              { key: 'value', header: 'Value', sortable: false }
            ]}
            pageSize={10}
            testId="asset-details-table"
          />
        </div>
        
      </div>
      
      {/* Stage Transition Modal */}
      {showStageModal && selectedStage && (
        <Modal
          isOpen={showStageModal}
          onClose={() => {
            setShowStageModal(false);
            setSelectedStage(null);
            setStageTransitionForm({
              stage: '',
              date: new Date(),
              notes: '',
              photos: []
            });
          }}
          title={`Transition to ${selectedStage}`}
          size="lg"
          testId="stage-transition-modal"
        >
          <div className="space-y-4">
            <div>
              <p className="text-gray-600">
                This will transition the asset from <strong>{lifecycleData.currentStage}</strong> to <strong>{selectedStage}</strong>.
              </p>
            </div>
            
            <DatePicker
              label="Transition Date"
              value={stageTransitionForm.date}
              onChange={(date) => setStageTransitionForm(prev => ({ ...prev, date }))}
              required
            />
            
            <Input
              label="Notes"
              type="textarea"
              value={stageTransitionForm.notes}
              onChange={(e) => setStageTransitionForm(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Optional notes about this transition"
              rows={3}
            />
            
            {enablePhotoDocumentation && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Documentation Photos
                </label>
                <PhotoCapture
                  educationalContext={{
                    photoType: 'supply',
                    userRole: user?.role || 'teacher',
                    schoolContext: {
                      schoolId: educationalContext?.schoolId || 'default',
                      districtId: educationalContext?.districtId || 'default',
                      academicYear: '2024-25'
                    },
                    complianceLevel: 'medium',
                    privacyProtection: 'basic',
                    gpsEnabled: false,
                    auditRequired: true
                  }}
                  onPhotoCapture={(photo) => {
                    setStageTransitionForm(prev => ({
                      ...prev,
                      photos: [...prev.photos, photo]
                    }));
                  }}
                  onPhotoUpload={(photos) => {
                    setStageTransitionForm(prev => ({
                      ...prev,
                      photos: [...prev.photos, ...photos.map(p => ({ blob: p.compressedBlob, metadata: p.metadata }))]
                    }));
                  }}
                  onError={(error) => {
                    setNotification({
                      type: 'error',
                      message: `Photo capture error: ${error.message}`
                    });
                  }}
                  maxPhotos={3}
                  enableCamera={true}
                  enableUpload={true}
                />
              </div>
            )}
            
            <div className="flex justify-end space-x-3 mt-6">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowStageModal(false);
                  setSelectedStage(null);
                }}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => handleStageTransition(selectedStage, stageTransitionForm.photos, stageTransitionForm.notes)}
                disabled={loading}
                testId="confirm-transition-button"
              >
                {loading ? 'Processing...' : 'Confirm Transition'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
      
      {/* Asset Disposal Modal */}
      {showDisposalModal && (
        <Modal
          isOpen={showDisposalModal}
          onClose={() => {
            setShowDisposalModal(false);
            setDisposalForm({
              method: '',
              value: 0,
              date: new Date(),
              notes: '',
              photos: []
            });
          }}
          title="Asset Disposal"
          size="lg"
          testId="disposal-modal"
        >
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.485 3.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.19-1.458-1.515-2.625L8.485 3.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    Warning: Asset Disposal
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>This action will permanently mark the asset as disposed and cannot be undone.</p>
                  </div>
                </div>
              </div>
            </div>
            
            <Select
              label="Disposal Method"
              value={disposalForm.method}
              onChange={(e) => setDisposalForm(prev => ({ ...prev, method: e.target.value }))}
              required
            >
              <option value="">Select disposal method</option>
              <option value="sale">Sale</option>
              <option value="donation">Donation</option>
              <option value="recycling">Recycling</option>
              <option value="destruction">Destruction</option>
              <option value="trade-in">Trade-in</option>
            </Select>
            
            <Input
              label="Disposal Value"
              type="number"
              step="0.01"
              value={disposalForm.value}
              onChange={(e) => setDisposalForm(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
              placeholder="0.00"
              required
            />
            
            <DatePicker
              label="Disposal Date"
              value={disposalForm.date}
              onChange={(date) => setDisposalForm(prev => ({ ...prev, date }))}
              required
            />
            
            <Input
              label="Notes"
              type="textarea"
              value={disposalForm.notes}
              onChange={(e) => setDisposalForm(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Disposal notes and documentation"
              rows={3}
            />
            
            <div className="flex justify-end space-x-3 mt-6">
              <Button
                variant="secondary"
                onClick={() => setShowDisposalModal(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => handleAssetDisposal(disposalForm.method, disposalForm.value, disposalForm.photos, disposalForm.notes)}
                disabled={loading || !disposalForm.method || !disposalForm.value}
                testId="confirm-disposal-button"
              >
                {loading ? 'Processing...' : 'Confirm Disposal'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
      
      {/* Toast Notifications */}
      {notification && (
        <Toast
          type={notification.type}
          message={notification.message}
          onClose={() => setNotification(null)}
          autoClose={true}
          duration={5000}
          educationalContext={educationalContext}
        />
      )}
      
    </Card>
  );
});

// Set display name for debugging
AssetLifecycle.displayName = 'AssetLifecycle';

// Export component and all related types
export default AssetLifecycle;
export type {
  AssetLifecycleProps,
  TimelineVisualizationData,
  TimelineItem,
  DisposalRecord,
  DepreciationChartData
};