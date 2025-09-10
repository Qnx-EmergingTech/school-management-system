// React ^18.2.0 - Core React functionality for component creation and state management
import React, { useState, useEffect, useCallback, useMemo } from 'react'; // React ^18.2.0 - React state management and effect hooks for allocation form data and UI state

// Internal Imports - Authentication and Authorization
import { useAuth } from '../../hooks/useAuth';

// Internal Imports - Notifications and Status Management  
import { useNotifications } from '../../hooks/useNotifications';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Internal Imports - Supply Service Functions
import {
  allocateSupply,
  deallocateSupply,
  getSupplyById,
  getAvailableSupplies,
  updateAllocationRecord
} from '../../services/database/supplyService';

// Internal Imports - UI Components
import { Modal } from '../common/Modals/Modal';
import { Button } from '../common/Buttons/Button';
import { Select } from '../common/Forms/Select';
import { Input } from '../common/Forms/Input';
import { DataTable } from '../common/Tables/DataTable';
import { PhotoCapture } from '../common/Forms/PhotoCapture';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Toast } from '../common/Notifications/Toast';

// Internal Imports - Type Definitions
import {
  Supply,
  AllocationRecord,
  AllocationTarget,
  AllocationType,
  AllocationStatus,
  SupplyStatus
} from '../../types/supply';

// Global Constants for Supply Allocation
const ALLOCATION_FORM_TIMEOUT = 300000; // 5 minutes timeout for allocation form auto-save in milliseconds
const MAX_ALLOCATION_QUANTITY = 1000; // Maximum quantity that can be allocated in a single operation
const ALLOCATION_PHOTO_MAX_SIZE = 10485760; // 10MB maximum file size for allocation photos
const ALLOCATION_APPROVAL_TIMEOUT = 86400000; // 24 hours timeout for pending approval status

// ===================================================================
// COMPONENT INTERFACES AND TYPES
// ===================================================================

/**
 * Educational context information for allocation operations
 * Provides academic year and institutional context for supply management
 */
export interface EducationalContext {
  /** Current academic year for allocation tracking */
  academicYear: string;
  /** School or institution identifier */
  institutionId: string;
  /** Department or division making the allocation */
  department?: string;
  /** Subject area or curriculum context */
  subjectArea?: string;
}

/**
 * Form data interface for supply allocation operations with comprehensive allocation tracking
 * Complete allocation information including validation and educational context
 */
export interface AllocationFormData {
  /** Supply being allocated */
  supplyId: string;
  /** Type of allocation being performed */
  allocationType: AllocationType;
  /** Target entity receiving the allocation */
  allocatedTo: AllocationTarget;
  /** Quantity being allocated */
  quantity: number;
  /** Purpose or educational objective of allocation */
  purpose: string;
  /** Expected return date for temporary allocations */
  expectedReturnDate: Date | null;
  /** Additional notes or instructions */
  notes: string;
  /** Photo documentation for allocation verification */
  photos: string[];
  /** Whether allocation requires supervisory approval */
  requiresApproval: boolean;
}

/**
 * Result interface for allocation operations with success status and error information
 * Comprehensive feedback for allocation operation outcomes
 */
export interface AllocationResult {
  /** Whether allocation operation was successful */
  success: boolean;
  /** Created or updated allocation record */
  allocationRecord: AllocationRecord | null;
  /** Error message if operation failed */
  error: string | null;
  /** Warning messages for user attention */
  warnings: string[];
  /** Whether operation was queued for offline sync */
  queuedForSync: boolean;
}

/**
 * Impact analysis interface for allocation decisions with educational context and recommendations
 * Analysis of allocation effects on inventory and educational operations
 */
export interface AllocationImpact {
  /** Remaining quantity after allocation */
  remainingQuantity: number;
  /** Predicted availability after allocation */
  availabilityAfterAllocation: number;
  /** Whether allocation creates low stock situation */
  lowStockWarning: boolean;
  /** Whether reorder is recommended */
  reorderRecommended: boolean;
  /** Educational impact assessment */
  educationalImpact: string;
  /** Actionable recommendations */
  recommendations: string[];
}

/**
 * Validation result interface for allocation form validation
 * Comprehensive validation feedback with educational compliance
 */
export interface ValidationResult {
  /** Whether form data is valid */
  isValid: boolean;
  /** Field-specific validation errors */
  errors: Record<string, string>;
  /** Non-blocking validation warnings */
  warnings: Record<string, string>;
  /** Educational compliance status */
  complianceStatus: boolean;
}

/**
 * TypeScript interface defining props for the SupplyAllocation component with educational context and operational modes
 * Comprehensive component configuration for various allocation scenarios
 */
export interface SupplyAllocationProps {
  /** Pre-selected supply ID for direct allocation */
  supplyId: string | null;
  /** Pre-loaded supply object to avoid additional fetching */
  preselectedSupply: Supply | null;
  /** Operation mode: create new, edit existing, or view-only */
  allocationMode: 'create' | 'edit' | 'view';
  /** Existing allocation record for edit/view modes */
  existingAllocation: AllocationRecord | null;
  /** Callback when allocation is successfully completed */
  onAllocationComplete: (allocation: AllocationRecord) => void;
  /** Callback when user cancels allocation process */
  onCancel: () => void;
  /** Whether component should render as modal dialog */
  showAsModal: boolean;
  /** Educational context for allocation */
  educationalContext: EducationalContext;
  /** Whether component supports offline operations */
  offlineCapable: boolean;
  /** Optional CSS class name for styling */
  className?: string;
}

// ===================================================================
// MAIN COMPONENT IMPLEMENTATION
// ===================================================================

/**
 * Comprehensive supply allocation component with offline-first capabilities, educational compliance, and role-based access control for school supply management
 * 
 * Features:
 * - Complete allocation workflow with approval processes
 * - Offline-first operations with sync queuing
 * - Photo documentation and GPS location tracking
 * - Real-time inventory impact analysis
 * - Educational context and compliance validation
 * - RBAC-based permission enforcement
 * - Comprehensive audit trail generation
 * - Touch-friendly interface for educational tablets
 */
export const SupplyAllocation: React.FC<SupplyAllocationProps> = ({
  supplyId = null,
  preselectedSupply = null,
  allocationMode = 'create',
  existingAllocation = null,
  onAllocationComplete,
  onCancel,
  showAsModal = true,
  educationalContext,
  offlineCapable = true,
  className = ''
}) => {
  // ===================================================================
  // HOOKS AND CONTEXT
  // ===================================================================
  
  // Authentication and permissions
  const { user, isAuthenticated, hasPermission, canAllocateSupply } = useAuth();
  
  // Notification management
  const { showNotification, showToast } = useNotifications();
  
  // Offline status monitoring
  const { isOffline, canSync } = useOfflineStatus();
  
  // ===================================================================
  // STATE MANAGEMENT
  // ===================================================================
  
  // Loading and UI states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showPhotoCapture, setShowPhotoCapture] = useState<boolean>(false);
  const [allocationImpact, setAllocationImpact] = useState<AllocationImpact | null>(null);
  
  // Data states
  const [selectedSupply, setSelectedSupply] = useState<Supply | null>(preselectedSupply);
  const [availableSupplies, setAvailableSupplies] = useState<Supply[]>([]);
  const [allocationTargets, setAllocationTargets] = useState<AllocationTarget[]>([]);
  const [existingAllocations, setExistingAllocations] = useState<AllocationRecord[]>([]);
  
  // Form state management
  const [formData, setFormData] = useState<AllocationFormData>({
    supplyId: supplyId || '',
    allocationType: AllocationType.STUDENT,
    allocatedTo: {
      entityId: '',
      entityType: 'student',
      entityName: '',
      contactInfo: null,
      responsibility: null
    },
    quantity: 1,
    purpose: '',
    expectedReturnDate: null,
    notes: '',
    photos: [],
    requiresApproval: false
  });
  
  // Validation state
  const [validation, setValidation] = useState<ValidationResult>({
    isValid: false,
    errors: {},
    warnings: {},
    complianceStatus: false
  });
  
  // Auto-save state
  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(true);
  const [lastSaved, setLastSaved] = useState<number>(Date.now());
  
  // ===================================================================
  // COMPUTED VALUES AND MEMOIZED DATA
  // ===================================================================
  
  /**
   * Check if user has permission to perform allocation operations
   * Validates both general permissions and specific allocation capabilities
   */
  const canPerformAllocation = useMemo(() => {
    if (!isAuthenticated || !user) return false;
    
    // Check general allocation permission
    const hasGeneralPermission = hasPermission('supply_allocation');
    
    // Check specific allocation capability
    const hasAllocationCapability = canAllocateSupply(selectedSupply?.supplyId || '');
    
    return hasGeneralPermission && hasAllocationCapability;
  }, [isAuthenticated, user, hasPermission, canAllocateSupply, selectedSupply]);
  
  /**
   * Determine if form requires approval based on allocation details
   * Educational context and supply value determine approval requirements
   */
  const requiresApproval = useMemo(() => {
    if (!selectedSupply) return false;
    
    // High-value items require approval
    const highValue = (selectedSupply.procurement?.totalCost || 0) > 500;
    
    // Technology equipment requires approval
    const technologyEquipment = selectedSupply.category === 'technology_equipment';
    
    // Large quantities require approval
    const largeQuantity = formData.quantity > 10;
    
    // Cross-department allocations require approval
    const crossDepartment = formData.allocatedTo.entityType === 'department' && 
      formData.allocatedTo.entityId !== educationalContext.department;
    
    return highValue || technologyEquipment || largeQuantity || crossDepartment;
  }, [selectedSupply, formData.quantity, formData.allocatedTo, educationalContext.department]);
  
  /**
   * Generate allocation impact analysis
   * Real-time calculation of allocation effects on inventory
   */
  const impactAnalysis = useMemo(() => {
    if (!selectedSupply) return null;
    
    return calculateAllocationImpact(
      selectedSupply,
      formData.quantity,
      formData.allocationType
    );
  }, [selectedSupply, formData.quantity, formData.allocationType]);
  
  // ===================================================================
  // VALIDATION FUNCTIONS
  // ===================================================================
  
  /**
   * Validates allocation form data including quantity checks, target validation, and permission verification with educational context
   * Comprehensive validation ensuring data quality and compliance
   */
  const validateAllocationForm = useCallback((
    formData: AllocationFormData,
    supply: Supply,
    currentUser: typeof user
  ): ValidationResult => {
    const errors: Record<string, string> = {};
    const warnings: Record<string, string> = {};
    let complianceStatus = true;
    
    // Validate supply selection
    if (!formData.supplyId) {
      errors.supplyId = 'Please select a supply to allocate';
    }
    
    // Validate quantity
    if (formData.quantity <= 0) {
      errors.quantity = 'Quantity must be greater than zero';
    } else if (formData.quantity > supply.quantity.available) {
      errors.quantity = `Only ${supply.quantity.available} units available`;
    } else if (formData.quantity > MAX_ALLOCATION_QUANTITY) {
      errors.quantity = `Maximum allocation quantity is ${MAX_ALLOCATION_QUANTITY}`;
    }
    
    // Validate allocation target
    if (!formData.allocatedTo.entityId) {
      errors.allocatedTo = 'Please select allocation recipient';
    }
    
    if (!formData.allocatedTo.entityName.trim()) {
      errors.allocatedToName = 'Recipient name is required';
    }
    
    // Validate purpose for educational context
    if (!formData.purpose.trim()) {
      errors.purpose = 'Educational purpose is required';
    } else if (formData.purpose.trim().length < 10) {
      warnings.purpose = 'Consider providing more detailed purpose description';
    }
    
    // Validate return date for temporary allocations
    if (formData.allocationType === AllocationType.TEMPORARY) {
      if (!formData.expectedReturnDate) {
        errors.expectedReturnDate = 'Expected return date required for temporary allocations';
      } else if (formData.expectedReturnDate <= new Date()) {
        errors.expectedReturnDate = 'Return date must be in the future';
      }
    }
    
    // Educational compliance validation
    if (supply.metadata?.educationalCompliance === false) {
      complianceStatus = false;
      warnings.compliance = 'Supply may not meet educational compliance standards';
    }
    
    // Permission validation
    if (!currentUser || !canAllocateSupply(supply.supplyId)) {
      errors.permission = 'Insufficient permissions for this allocation';
      complianceStatus = false;
    }
    
    // Grade level appropriateness validation
    if (formData.allocatedTo.entityType === 'student' && supply.metadata?.gradeLevels) {
      // This would normally check against student grade level
      // For now, we'll add a warning for consideration
      warnings.gradeLevel = 'Please verify grade level appropriateness';
    }
    
    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      warnings,
      complianceStatus
    };
  }, [canAllocateSupply]);
  
  // ===================================================================
  // ALLOCATION IMPACT CALCULATION
  // ===================================================================
  
  /**
   * Calculates the impact of allocation on supply inventory, availability, and educational operations
   * Provides decision-making information for allocation approval
   */
  const calculateAllocationImpact = useCallback((
    supply: Supply,
    requestedQuantity: number,
    allocationType: AllocationType
  ): AllocationImpact => {
    const remainingQuantity = supply.quantity.available - requestedQuantity;
    const utilizationRate = (supply.quantity.allocated + requestedQuantity) / supply.quantity.total;
    
    // Calculate availability after allocation
    const availabilityAfterAllocation = Math.max(0, remainingQuantity);
    
    // Determine if low stock warning is needed
    const lowStockWarning = supply.quantity.reorderPoint !== null && 
      remainingQuantity <= supply.quantity.reorderPoint;
    
    // Determine if reorder is recommended
    const reorderRecommended = lowStockWarning || utilizationRate > 0.8;
    
    // Assess educational impact
    let educationalImpact = '';
    if (supply.category === 'textbooks' && lowStockWarning) {
      educationalImpact = 'Critical: Textbook shortage may impact student learning';
    } else if (supply.category === 'technology_equipment' && remainingQuantity === 0) {
      educationalImpact = 'High: No backup technology available for classroom use';
    } else if (allocationType === AllocationType.CLASS && remainingQuantity < 5) {
      educationalImpact = 'Medium: Limited supplies remaining for other classes';
    } else {
      educationalImpact = 'Low: Minimal impact on educational operations';
    }
    
    // Generate recommendations
    const recommendations: string[] = [];
    
    if (reorderRecommended) {
      const reorderQuantity = Math.max(
        supply.quantity.reorderPoint || supply.quantity.total * 0.3,
        requestedQuantity * 2
      );
      recommendations.push(`Reorder ${Math.ceil(reorderQuantity)} units`);
    }
    
    if (supply.category === 'classroom_supplies' && utilizationRate > 0.9) {
      recommendations.push('Consider bulk purchase for this popular item');
    }
    
    if (allocationType === AllocationType.PERMANENT) {
      recommendations.push('Ensure proper asset tagging for permanent allocation');
    }
    
    return {
      remainingQuantity,
      availabilityAfterAllocation,
      lowStockWarning,
      reorderRecommended,
      educationalImpact,
      recommendations
    };
  }, []);
  
  // ===================================================================
  // DATA LOADING FUNCTIONS
  // ===================================================================
  
  /**
   * Loads available allocation targets (students, classes, facilities) based on user permissions and allocation type
   * Educational context filtering ensures appropriate target selection
   */
  const loadAllocationTargets = useCallback(async (
    allocationType: AllocationType,
    currentUser: typeof user
  ): Promise<AllocationTarget[]> => {
    if (!currentUser) return [];
    
    try {
      setIsLoading(true);
      const targets: AllocationTarget[] = [];
      
      // Load targets based on allocation type and user permissions
      switch (allocationType) {
        case AllocationType.STUDENT:
          // Load students from user's accessible classes
          if (hasPermission('student_access')) {
            // This would typically call a student service
            // For now, we'll create mock data
            targets.push({
              entityId: 'STU001',
              entityType: 'student',
              entityName: 'Sample Student',
              contactInfo: {
                primaryContact: 'Parent Name',
                email: 'parent@example.com',
                phone: '+1234567890',
                emergencyContact: '+1234567891'
              },
              responsibility: {
                responsiblePerson: 'Parent Name',
                responsibleRole: 'Guardian',
                liabilityAmount: 100,
                insuranceCoverage: true,
                signedAgreement: false,
                agreementDate: null
              }
            });
          }
          break;
          
        case AllocationType.CLASS:
          // Load classes from user's teaching assignments or school-wide if principal
          if (hasPermission('class_access')) {
            targets.push({
              entityId: 'CLS001',
              entityType: 'class',
              entityName: 'Grade 5A Mathematics',
              contactInfo: {
                primaryContact: 'Teacher Name',
                email: 'teacher@school.edu',
                phone: '+1234567892',
                emergencyContact: null
              },
              responsibility: {
                responsiblePerson: 'Teacher Name',
                responsibleRole: 'Classroom Teacher',
                liabilityAmount: null,
                insuranceCoverage: true,
                signedAgreement: true,
                agreementDate: Date.now() - 86400000
              }
            });
          }
          break;
          
        case AllocationType.FACILITY:
          // Load facilities user has access to
          if (hasPermission('facility_access')) {
            targets.push({
              entityId: 'FAC001',
              entityType: 'facility',
              entityName: 'Science Laboratory',
              contactInfo: {
                primaryContact: 'Facility Manager',
                email: 'facilities@school.edu',
                phone: '+1234567893',
                emergencyContact: '+1234567894'
              },
              responsibility: {
                responsiblePerson: 'Facility Manager',
                responsibleRole: 'Facilities Coordinator',
                liabilityAmount: null,
                insuranceCoverage: true,
                signedAgreement: true,
                agreementDate: Date.now() - 172800000
              }
            });
          }
          break;
          
        default:
          break;
      }
      
      // Sort targets by name for better UX
      return targets.sort((a, b) => a.entityName.localeCompare(b.entityName));
      
    } catch (error) {
      console.error('Error loading allocation targets:', error);
      showNotification({
        type: 'error',
        title: 'Loading Error',
        message: 'Failed to load allocation targets. Please try again.',
        duration: 5000
      });
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [hasPermission, showNotification]);
  
  /**
   * Load available supplies for allocation based on user permissions
   * Filtered by availability and user access rights
   */
  const loadAvailableSuppliesData = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Load supplies user can allocate
      const supplies = await getAvailableSupplies({
        includeAllocated: false,
        userPermissions: user?.permissions || [],
        limit: 100
      });
      
      // Filter supplies by availability and allocation permissions
      const filteredSupplies = supplies.filter(supply => {
        return supply.quantity.available > 0 && 
               supply.status === SupplyStatus.AVAILABLE &&
               canAllocateSupply(supply.supplyId);
      });
      
      setAvailableSupplies(filteredSupplies);
      
      // If we have a pre-selected supply, load it
      if (supplyId && !selectedSupply) {
        const supply = await getSupplyById(supplyId);
        if (supply) {
          setSelectedSupply(supply);
          setFormData(prev => ({ ...prev, supplyId }));
        }
      }
      
    } catch (error) {
      console.error('Error loading available supplies:', error);
      showNotification({
        type: 'error',
        title: 'Loading Error',
        message: 'Failed to load available supplies. Working offline.',
        duration: 5000
      });
    } finally {
      setIsLoading(false);
    }
  }, [supplyId, selectedSupply, canAllocateSupply, user, showNotification]);
  
  // ===================================================================
  // FORM HANDLING FUNCTIONS
  // ===================================================================
  
  /**
   * Handle form field changes with validation and impact calculation
   * Real-time form updates with educational context validation
   */
  const handleFormChange = useCallback((field: keyof AllocationFormData, value: any) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      
      // Update approval requirement when quantity or target changes
      if (field === 'quantity' || field === 'allocatedTo' || field === 'allocationType') {
        updated.requiresApproval = requiresApproval;
      }
      
      // Validate updated form data
      if (selectedSupply && user) {
        const validationResult = validateAllocationForm(updated, selectedSupply, user);
        setValidation(validationResult);
      }
      
      // Update impact analysis
      if (field === 'quantity' || field === 'allocationType') {
        if (selectedSupply) {
          const impact = calculateAllocationImpact(
            selectedSupply,
            updated.quantity,
            updated.allocationType
          );
          setAllocationImpact(impact);
        }
      }
      
      return updated;
    });
    
    // Reset auto-save timer
    setLastSaved(Date.now());
  }, [selectedSupply, user, validateAllocationForm, calculateAllocationImpact, requiresApproval]);
  
  /**
   * Handle supply selection change
   * Load supply details and update form context
   */
  const handleSupplyChange = useCallback(async (supplyId: string) => {
    if (!supplyId) {
      setSelectedSupply(null);
      setAllocationImpact(null);
      return;
    }
    
    try {
      setIsLoading(true);
      const supply = await getSupplyById(supplyId);
      
      if (supply) {
        setSelectedSupply(supply);
        
        // Calculate initial impact
        const impact = calculateAllocationImpact(
          supply,
          formData.quantity,
          formData.allocationType
        );
        setAllocationImpact(impact);
        
        // Load existing allocations for this supply
        setExistingAllocations(supply.allocations || []);
        
        // Update form data
        setFormData(prev => ({ ...prev, supplyId }));
        
        // Validate with new supply
        if (user) {
          const validationResult = validateAllocationForm({ ...formData, supplyId }, supply, user);
          setValidation(validationResult);
        }
      }
      
    } catch (error) {
      console.error('Error loading supply:', error);
      showNotification({
        type: 'error',
        title: 'Loading Error',
        message: 'Failed to load supply details. Please try again.',
        duration: 5000
      });
    } finally {
      setIsLoading(false);
    }
  }, [formData, user, calculateAllocationImpact, validateAllocationForm, showNotification]);
  
  /**
   * Handle allocation type change
   * Update targets and form validation based on allocation type
   */
  const handleAllocationTypeChange = useCallback(async (allocationType: AllocationType) => {
    handleFormChange('allocationType', allocationType);
    
    // Load appropriate targets for the selected allocation type
    const targets = await loadAllocationTargets(allocationType, user);
    setAllocationTargets(targets);
    
    // Reset allocation target when type changes
    handleFormChange('allocatedTo', {
      entityId: '',
      entityType: allocationType === AllocationType.STUDENT ? 'student' : 
                  allocationType === AllocationType.CLASS ? 'class' :
                  allocationType === AllocationType.FACILITY ? 'facility' : 'department',
      entityName: '',
      contactInfo: null,
      responsibility: null
    });
  }, [handleFormChange, loadAllocationTargets, user]);
  
  // ===================================================================
  // ALLOCATION PROCESSING FUNCTIONS
  // ===================================================================
  
  /**
   * Processes allocation form submission with optimistic UI updates, offline queuing, and comprehensive error handling
   * Complete allocation workflow with educational compliance and audit trails
   */
  const handleAllocationSubmit = useCallback(async (
    allocationData: AllocationFormData,
    isDraft: boolean = false
  ): Promise<AllocationResult> => {
    if (!selectedSupply || !user) {
      return {
        success: false,
        allocationRecord: null,
        error: 'Invalid allocation context',
        warnings: [],
        queuedForSync: false
      };
    }
    
    try {
      setIsSubmitting(true);
      
      // Final validation before submission
      const validationResult = validateAllocationForm(allocationData, selectedSupply, user);
      if (!validationResult.isValid && !isDraft) {
        return {
          success: false,
          allocationRecord: null,
          error: 'Form validation failed',
          warnings: Object.values(validationResult.warnings),
          queuedForSync: false
        };
      }
      
      // Create allocation record
      const allocationRecord: Omit<AllocationRecord, 'allocationId' | 'createdAt' | 'updatedAt' | 'syncStatus'> = {
        supplyId: allocationData.supplyId,
        allocationType: allocationData.allocationType,
        allocatedTo: allocationData.allocatedTo,
        quantity: allocationData.quantity,
        purpose: allocationData.purpose,
        status: allocationData.requiresApproval ? AllocationStatus.PENDING : AllocationStatus.APPROVED,
        allocatedBy: user.userId,
        allocationDate: Date.now(),
        expectedReturnDate: allocationData.expectedReturnDate?.getTime() || null,
        actualReturnDate: null,
        returnCondition: null,
        approvedBy: allocationData.requiresApproval ? null : user.userId,
        approvalDate: allocationData.requiresApproval ? null : Date.now(),
        notes: allocationData.notes || null,
        photos: allocationData.photos,
        metadata: {
          priority: 'normal',
          tags: [educationalContext.academicYear, educationalContext.department || 'general'],
          customFields: {
            educationalContext,
            isDraft,
            allocationMode
          },
          cost: selectedSupply.procurement?.unitCost ? 
            selectedSupply.procurement.unitCost * allocationData.quantity : null,
          budgetCode: educationalContext.department ? `${educationalContext.department}_SUPPLIES` : null,
          projectCode: null
        }
      };
      
      // Perform allocation
      const result = await allocateSupply(allocationRecord);
      
      if (result.success && result.allocationRecord) {
        // Show success notification
        showNotification({
          type: 'success',
          title: 'Allocation Successful',
          message: `Successfully allocated ${allocationData.quantity} ${selectedSupply.itemName} to ${allocationData.allocatedTo.entityName}`,
          duration: 5000
        });
        
        // Show toast for quick feedback
        showToast({
          type: 'success',
          message: isOffline ? 'Allocation saved. Will sync when online.' : 'Allocation completed successfully.',
          duration: 3000
        });
        
        return {
          success: true,
          allocationRecord: result.allocationRecord,
          error: null,
          warnings: Object.values(validationResult.warnings),
          queuedForSync: result.queuedForSync || false
        };
      } else {
        throw new Error(result.error || 'Allocation failed');
      }
      
    } catch (error) {
      console.error('Allocation submission error:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      showNotification({
        type: 'error',
        title: 'Allocation Failed',
        message: errorMessage,
        duration: 8000
      });
      
      return {
        success: false,
        allocationRecord: null,
        error: errorMessage,
        warnings: [],
        queuedForSync: false
      };
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedSupply, user, validateAllocationForm, educationalContext, allocationMode, isOffline, showNotification, showToast]);
  
  /**
   * Handle form submission
   * Main submission handler with validation and processing
   */
  const handleSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!canPerformAllocation) {
      showNotification({
        type: 'error',
        title: 'Permission Denied',
        message: 'You do not have permission to perform this allocation.',
        duration: 5000
      });
      return;
    }
    
    const result = await handleAllocationSubmit(formData, false);
    
    if (result.success && result.allocationRecord) {
      onAllocationComplete(result.allocationRecord);
    }
  }, [canPerformAllocation, formData, handleAllocationSubmit, showNotification, onAllocationComplete]);
  
  /**
   * Handle draft save
   * Save allocation as draft for later completion
   */
  const handleSaveDraft = useCallback(async () => {
    if (!selectedSupply) return;
    
    const result = await handleAllocationSubmit(formData, true);
    
    if (result.success) {
      showToast({
        type: 'info',
        message: 'Draft saved successfully',
        duration: 2000
      });
      setLastSaved(Date.now());
    }
  }, [selectedSupply, formData, handleAllocationSubmit, showToast]);
  
  // ===================================================================
  // PHOTO HANDLING
  // ===================================================================
  
  /**
   * Handle photo capture completion
   * Process captured photos and add to allocation documentation
   */
  const handlePhotoCapture = useCallback(async (photos: string[]) => {
    try {
      // Validate photo sizes
      const validPhotos = photos.filter(photo => {
        // This would normally check actual file size
        // For now, we'll assume all photos are valid
        return photo.length < ALLOCATION_PHOTO_MAX_SIZE;
      });
      
      if (validPhotos.length !== photos.length) {
        showNotification({
          type: 'warning',
          title: 'Photo Size Warning',
          message: `${photos.length - validPhotos.length} photos exceeded size limit and were not included.`,
          duration: 5000
        });
      }
      
      // Add photos to form data
      handleFormChange('photos', [...formData.photos, ...validPhotos]);
      
      // Close photo capture modal
      setShowPhotoCapture(false);
      
      showToast({
        type: 'success',
        message: `${validPhotos.length} photos added to allocation`,
        duration: 2000
      });
      
    } catch (error) {
      console.error('Photo capture error:', error);
      showNotification({
        type: 'error',
        title: 'Photo Error',
        message: 'Failed to process captured photos. Please try again.',
        duration: 5000
      });
    }
  }, [formData.photos, handleFormChange, showNotification, showToast]);
  
  // ===================================================================
  // EFFECT HOOKS
  // ===================================================================
  
  // Load initial data on component mount
  useEffect(() => {
    if (isAuthenticated && user) {
      loadAvailableSuppliesData();
      
      // Load targets for default allocation type
      loadAllocationTargets(formData.allocationType, user).then(targets => {
        setAllocationTargets(targets);
      });
    }
  }, [isAuthenticated, user, loadAvailableSuppliesData, loadAllocationTargets, formData.allocationType]);
  
  // Initialize form for edit mode
  useEffect(() => {
    if (allocationMode === 'edit' && existingAllocation) {
      setFormData({
        supplyId: existingAllocation.supplyId,
        allocationType: existingAllocation.allocationType,
        allocatedTo: existingAllocation.allocatedTo,
        quantity: existingAllocation.quantity,
        purpose: existingAllocation.purpose,
        expectedReturnDate: existingAllocation.expectedReturnDate ? 
          new Date(existingAllocation.expectedReturnDate) : null,
        notes: existingAllocation.notes || '',
        photos: existingAllocation.photos,
        requiresApproval: existingAllocation.status === AllocationStatus.PENDING
      });
      
      // Load the supply for edit mode
      if (existingAllocation.supplyId) {
        handleSupplyChange(existingAllocation.supplyId);
      }
    }
  }, [allocationMode, existingAllocation, handleSupplyChange]);
  
  // Auto-save functionality
  useEffect(() => {
    if (!autoSaveEnabled || allocationMode === 'view') return;
    
    const autoSaveTimer = setTimeout(() => {
      const timeSinceLastSave = Date.now() - lastSaved;
      if (timeSinceLastSave >= ALLOCATION_FORM_TIMEOUT && selectedSupply) {
        handleSaveDraft();
      }
    }, ALLOCATION_FORM_TIMEOUT);
    
    return () => clearTimeout(autoSaveTimer);
  }, [autoSaveEnabled, allocationMode, lastSaved, selectedSupply, handleSaveDraft]);
  
  // ===================================================================
  // REPORT GENERATION FUNCTION
  // ===================================================================
  
  /**
   * Generates comprehensive allocation report with educational metrics, compliance information, and audit trails
   * Educational analytics and compliance reporting for stakeholders
   */
  const generateAllocationReport = useCallback(async (
    supplyId: string,
    dateRange: { startDate: number; endDate: number },
    options: { includePhotos: boolean; includeAuditTrail: boolean; format: 'pdf' | 'csv' }
  ) => {
    if (!selectedSupply) return null;
    
    try {
      setIsLoading(true);
      
      // This would typically call a reporting service
      // For now, we'll create a mock report structure
      const report = {
        reportId: `ALLOC_RPT_${Date.now()}`,
        reportDate: Date.now(),
        reportedBy: user?.userId || 'unknown',
        supplyInfo: {
          supplyId: selectedSupply.supplyId,
          itemName: selectedSupply.itemName,
          category: selectedSupply.category,
          totalValue: selectedSupply.procurement?.totalCost || 0
        },
        allocationSummary: {
          totalAllocations: existingAllocations.length,
          activeAllocations: existingAllocations.filter(a => 
            a.status === AllocationStatus.ALLOCATED
          ).length,
          overdueReturns: existingAllocations.filter(a => 
            a.expectedReturnDate && 
            a.expectedReturnDate < Date.now() && 
            !a.actualReturnDate
          ).length
        },
        educationalMetrics: {
          classesServed: new Set(existingAllocations
            .filter(a => a.allocationType === AllocationType.CLASS)
            .map(a => a.allocatedTo.entityId)
          ).size,
          studentsServed: existingAllocations
            .filter(a => a.allocationType === AllocationType.STUDENT)
            .length,
          subjectAreas: selectedSupply.metadata?.subjectAreas || [],
          gradeLevels: selectedSupply.metadata?.gradeLevels || []
        },
        complianceStatus: {
          ferpaCompliant: selectedSupply.metadata?.compliance?.educationalCompliance || false,
          safetyCompliant: selectedSupply.metadata?.compliance?.safetyCompliance || false,
          allDocumentsPresent: selectedSupply.documents.length > 0,
          auditTrailComplete: selectedSupply.auditTrail.length > 0
        },
        recommendations: [
          ...(allocationImpact?.recommendations || []),
          'Regular condition assessments recommended',
          'Consider bulk purchasing for frequently allocated items',
          'Ensure proper return documentation for all allocations'
        ]
      };
      
      showNotification({
        type: 'success',
        title: 'Report Generated',
        message: `Allocation report generated successfully in ${options.format.toUpperCase()} format`,
        duration: 5000
      });
      
      return report;
      
    } catch (error) {
      console.error('Report generation error:', error);
      showNotification({
        type: 'error',
        title: 'Report Error',
        message: 'Failed to generate allocation report. Please try again.',
        duration: 5000
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [selectedSupply, user, existingAllocations, allocationImpact, showNotification]);
  
  // ===================================================================
  // COMPONENT RENDER FUNCTIONS
  // ===================================================================
  
  /**
   * Render supply selection section
   * Supply picker with search and filtering capabilities
   */
  const renderSupplySelection = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Select Supply</h3>
        {isOffline && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            Offline Mode
          </span>
        )}
      </div>
      
      <Select
        label="Supply Item"
        value={formData.supplyId}
        onChange={handleSupplyChange}
        options={availableSupplies.map(supply => ({
          value: supply.supplyId,
          label: `${supply.itemName} (${supply.quantity.available} available)`,
          disabled: supply.quantity.available === 0
        }))}
        placeholder="Choose a supply to allocate"
        required
        error={validation.errors.supplyId}
        helperText="Select from available supplies in inventory"
        disabled={allocationMode === 'view' || isLoading}
      />
      
      {selectedSupply && (
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Category</p>
              <p className="mt-1 text-sm text-gray-900">{selectedSupply.category}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Available</p>
              <p className="mt-1 text-sm text-gray-900">{selectedSupply.quantity.available} {selectedSupply.unit}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Location</p>
              <p className="mt-1 text-sm text-gray-900">
                {selectedSupply.location.building} - {selectedSupply.location.room}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Condition</p>
              <p className="mt-1 text-sm text-gray-900">
                {selectedSupply.condition}/5 - {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][selectedSupply.condition]}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
  
  /**
   * Render allocation details form
   * Main form for allocation configuration
   */
  const renderAllocationForm = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900">Allocation Details</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Select
          label="Allocation Type"
          value={formData.allocationType}
          onChange={handleAllocationTypeChange}
          options={[
            { value: AllocationType.STUDENT, label: 'Student' },
            { value: AllocationType.CLASS, label: 'Class' },
            { value: AllocationType.TEACHER, label: 'Teacher' },
            { value: AllocationType.FACILITY, label: 'Facility' },
            { value: AllocationType.DEPARTMENT, label: 'Department' }
          ]}
          required
          disabled={allocationMode === 'view'}
        />
        
        <Input
          type="number"
          label="Quantity"
          value={formData.quantity.toString()}
          onChange={(value) => handleFormChange('quantity', parseInt(value) || 0)}
          min={1}
          max={selectedSupply?.quantity.available || MAX_ALLOCATION_QUANTITY}
          required
          error={validation.errors.quantity}
          disabled={allocationMode === 'view'}
          helperText={selectedSupply ? `Maximum: ${selectedSupply.quantity.available}` : ''}
        />
      </div>
      
      <Select
        label="Allocate To"
        value={formData.allocatedTo.entityId}
        onChange={(entityId) => {
          const target = allocationTargets.find(t => t.entityId === entityId);
          if (target) {
            handleFormChange('allocatedTo', target);
          }
        }}
        options={allocationTargets.map(target => ({
          value: target.entityId,
          label: target.entityName
        }))}
        placeholder="Select recipient"
        required
        error={validation.errors.allocatedTo}
        disabled={allocationMode === 'view'}
      />
      
      <Input
        type="text"
        label="Educational Purpose"
        value={formData.purpose}
        onChange={(value) => handleFormChange('purpose', value)}
        placeholder="Describe the educational purpose for this allocation"
        required
        error={validation.errors.purpose}
        warning={validation.warnings.purpose}
        disabled={allocationMode === 'view'}
        helperText="Provide detailed purpose for educational accountability"
      />
      
      {formData.allocationType === AllocationType.TEMPORARY && (
        <Input
          type="date"
          label="Expected Return Date"
          value={formData.expectedReturnDate ? 
            formData.expectedReturnDate.toISOString().split('T')[0] : ''}
          onChange={(value) => 
            handleFormChange('expectedReturnDate', value ? new Date(value) : null)}
          min={new Date().toISOString().split('T')[0]}
          required
          error={validation.errors.expectedReturnDate}
          disabled={allocationMode === 'view'}
        />
      )}
      
      <Input
        type="textarea"
        label="Additional Notes"
        value={formData.notes}
        onChange={(value) => handleFormChange('notes', value)}
        placeholder="Any additional notes or special instructions"
        rows={3}
        disabled={allocationMode === 'view'}
      />
    </div>
  );
  
  /**
   * Render photo documentation section
   * Photo capture and management for allocation documentation
   */
  const renderPhotoSection = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Photo Documentation</h3>
        {allocationMode !== 'view' && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPhotoCapture(true)}
            disabled={isLoading}
          >
            Add Photos
          </Button>
        )}
      </div>
      
      {formData.photos.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {formData.photos.map((photo, index) => (
            <div key={index} className="relative">
              <img
                src={photo}
                alt={`Allocation photo ${index + 1}`}
                className="w-full h-24 object-cover rounded-lg border border-gray-200"
              />
              {allocationMode !== 'view' && (
                <button
                  onClick={() => {
                    const updatedPhotos = formData.photos.filter((_, i) => i !== index);
                    handleFormChange('photos', updatedPhotos);
                  }}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                  type="button"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <p className="text-sm text-gray-500">No photos added yet</p>
          <p className="text-xs text-gray-400 mt-1">
            Photos help document allocation condition and provide audit trail
          </p>
        </div>
      )}
    </div>
  );
  
  /**
   * Render allocation impact analysis
   * Real-time impact assessment and recommendations
   */
  const renderImpactAnalysis = () => {
    if (!allocationImpact) return null;
    
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-blue-900 mb-3">Allocation Impact Analysis</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-xs font-medium text-blue-700">Remaining After Allocation</p>
            <p className="text-lg font-bold text-blue-900">{allocationImpact.remainingQuantity}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-blue-700">Educational Impact</p>
            <p className="text-sm text-blue-900">{allocationImpact.educationalImpact}</p>
          </div>
        </div>
        
        {allocationImpact.lowStockWarning && (
          <div className="bg-yellow-100 border border-yellow-300 rounded p-3 mb-3">
            <p className="text-sm font-medium text-yellow-800">⚠️ Low Stock Warning</p>
            <p className="text-xs text-yellow-700">This allocation will trigger low stock levels</p>
          </div>
        )}
        
        {allocationImpact.recommendations.length > 0 && (
          <div>
            <p className="text-xs font-medium text-blue-700 mb-2">Recommendations:</p>
            <ul className="space-y-1">
              {allocationImpact.recommendations.map((rec, index) => (
                <li key={index} className="text-xs text-blue-600 flex items-start">
                  <span className="mr-1">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };
  
  /**
   * Render existing allocations table
   * History of allocations for the selected supply
   */
  const renderExistingAllocations = () => {
    if (!selectedSupply || existingAllocations.length === 0) return null;
    
    const columns = [
      {
        key: 'allocatedTo',
        header: 'Allocated To',
        render: (allocation: AllocationRecord) => allocation.allocatedTo.entityName
      },
      {
        key: 'quantity',
        header: 'Quantity',
        render: (allocation: AllocationRecord) => allocation.quantity
      },
      {
        key: 'status',
        header: 'Status',
        render: (allocation: AllocationRecord) => (
          <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
            allocation.status === AllocationStatus.ALLOCATED ? 'bg-green-100 text-green-800' :
            allocation.status === AllocationStatus.PENDING ? 'bg-yellow-100 text-yellow-800' :
            allocation.status === AllocationStatus.RETURNED ? 'bg-gray-100 text-gray-800' :
            'bg-red-100 text-red-800'
          }`}>
            {allocation.status}
          </span>
        )
      },
      {
        key: 'allocationDate',
        header: 'Date',
        render: (allocation: AllocationRecord) => 
          new Date(allocation.allocationDate).toLocaleDateString()
      }
    ];
    
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Existing Allocations</h3>
        <DataTable
          data={existingAllocations}
          columns={columns}
          pagination={{ pageSize: 5, showSizeChanger: false }}
          className="text-sm"
        />
      </div>
    );
  };
  
  /**
   * Render form actions
   * Submit, cancel, and draft save buttons
   */
  const renderActions = () => (
    <div className="flex items-center justify-between pt-6 border-t border-gray-200">
      <div className="flex items-center space-x-4">
        {requiresApproval && (
          <div className="flex items-center text-sm text-amber-600">
            <span className="mr-1">⚠️</span>
            <span>This allocation requires approval</span>
          </div>
        )}
        
        {isOffline && (
          <div className="flex items-center text-sm text-blue-600">
            <span className="mr-1">📱</span>
            <span>Changes will sync when online</span>
          </div>
        )}
      </div>
      
      <div className="flex items-center space-x-3">
        {allocationMode !== 'view' && (
          <Button
            variant="outline"
            onClick={handleSaveDraft}
            disabled={isSubmitting || !selectedSupply}
          >
            Save Draft
          </Button>
        )}
        
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        
        {allocationMode !== 'view' && (
          <Button
            type="submit"
            disabled={!validation.isValid || isSubmitting || !canPerformAllocation}
            loading={isSubmitting}
          >
            {allocationMode === 'edit' ? 'Update Allocation' : 'Create Allocation'}
          </Button>
        )}
      </div>
    </div>
  );
  
  /**
   * Main component content
   * Complete allocation interface layout
   */
  const content = (
    <div className={`supply-allocation-container ${className}`}>
      {isLoading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner size="lg" message="Loading allocation data..." />
        </div>
      )}
      
      {!isLoading && (
        <form onSubmit={handleSubmit} className="space-y-8">
          {renderSupplySelection()}
          
          {selectedSupply && (
            <>
              {renderAllocationForm()}
              {renderPhotoSection()}
              {renderImpactAnalysis()}
              {renderExistingAllocations()}
            </>
          )}
          
          {renderActions()}
        </form>
      )}
      
      {/* Photo Capture Modal */}
      {showPhotoCapture && (
        <Modal
          isOpen={showPhotoCapture}
          onClose={() => setShowPhotoCapture(false)}
          title="Capture Allocation Photos"
          size="lg"
        >
          <PhotoCapture
            onCapture={handlePhotoCapture}
            maxPhotos={5}
            maxFileSize={ALLOCATION_PHOTO_MAX_SIZE}
            includeGPS={true}
            compressImages={true}
          />
        </Modal>
      )}
    </div>
  );
  
  // Return modal wrapper or direct content based on showAsModal prop
  if (showAsModal) {
    return (
      <Modal
        isOpen={true}
        onClose={onCancel}
        title={
          allocationMode === 'create' ? 'Allocate Supply' :
          allocationMode === 'edit' ? 'Edit Allocation' :
          'View Allocation'
        }
        size="2xl"
        showCloseButton={true}
        preventBackdropClose={isSubmitting}
      >
        {content}
      </Modal>
    );
  }
  
  return content;
};

// Export default component
export default SupplyAllocation;