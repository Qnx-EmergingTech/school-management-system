import React, { useState, useEffect, useCallback, useMemo, useId } from 'react'; // ^18.2.0
import { Input } from '../common/Forms/Input';
import { Select } from '../common/Forms/Select';
import { PhotoCapture } from '../common/Forms/PhotoCapture';
import { FormValidation } from '../common/Forms/FormValidation';
import { Button } from '../common/Buttons/Button';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';
import { 
  Supply, 
  SupplyCategory, 
  ConditionStatus, 
  SupplyStatus,
  CreateSupplyRequest,
  UpdateSupplyRequest,
  SupplyPhoto,
  AllocationHistory,
  SupplyWarranty,
  EducationalMetadata
} from '../../types/supply';
import { 
  createSupply, 
  updateSupply, 
  getSupply 
} from '../../services/database/supplyService';
import { validateSupply } from '../../utils/validation';
import { SUPPLY_VALIDATION } from '../../constants/validation';
import { useAuthContext } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useIndexedDB } from '../../hooks/useIndexedDB';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { formatCurrency, formatDate } from '../../utils/formatting';

// Global constants for supply form configuration
const SUPPLY_FORM_AUTO_SAVE_INTERVAL = 30000; // Auto-save form data every 30 seconds for offline reliability
const MAX_PHOTO_COUNT = 10; // Maximum number of photos per supply for documentation
const SUPPLY_ID_PREFIX = 'SUP'; // Prefix for generated supply IDs in offline mode
const DEFAULT_CURRENCY = 'USD'; // Default currency for supply cost fields
const CONDITION_RATING_SCALE = 5; // Maximum condition rating scale (1-5)

// Form validation result interface for comprehensive form validation with educational compliance and completeness tracking
export interface FormValidationResult {
  isValid: boolean;
  errors: Record<string, string[]>;
  warnings: Record<string, string[]>;
  educationalCompliance: boolean;
  missingRequiredFields: string[];
  completionScore: number;
}

// Photo processing result interface for supply documentation with compression metrics and error handling
export interface PhotoProcessingResult {
  processedPhotos: SupplyPhoto[];
  totalSize: number;
  compressionRatio: number;
  errors: string[];
  metadata: PhotoMetadata[];
}

// Form submission result interface with offline support, sync status, audit trail, and educational compliance tracking
export interface SubmissionResult {
  success: boolean;
  supplyId: string;
  isOffline: boolean;
  syncStatus: 'pending' | 'synced' | 'failed';
  errors: string[];
  auditTrailId: string;
  complianceStatus: boolean;
}

// Form completeness result interface for educational progress tracking and user guidance
interface FormCompletenessResult {
  completionPercentage: number;
  missingFields: string[];
  guidance: string[];
  educationalPriorities: string[];
}

// Photo metadata interface for educational context and compliance
interface PhotoMetadata {
  id: string;
  filename: string;
  size: number;
  type: string;
  timestamp: Date;
  gpsCoordinates?: { lat: number; lng: number };
  educationalContext: {
    category: string;
    purpose: string;
    complianceLevel: number;
  };
}

// TypeScript interface defining comprehensive props for SupplyForm component with educational context and accessibility configuration
export interface SupplyFormProps {
  supplyId?: string | null;
  mode: 'create' | 'edit' | 'view';
  onSubmit: (supply: Supply) => Promise<void>;
  onCancel: () => void;
  initialData?: Partial<Supply>;
  className?: string;
  autoSave?: boolean;
  showProgress?: boolean;
  readonly?: boolean;
  educationalContext?: EducationalContext;
}

// Educational context interface for supply categorization and compliance
interface EducationalContext {
  schoolLevel: 'elementary' | 'middle' | 'high' | 'mixed';
  userRole: 'principal' | 'teacher' | 'supply_officer' | 'district_admin';
  complianceLevel: 'basic' | 'standard' | 'strict';
  budgetConstraints?: {
    maxAmount: number;
    approvalRequired: boolean;
    fiscalYear: string;
  };
}

// Internal state interface for SupplyForm component managing form data, validation, photos, and educational compliance status
interface SupplyFormState {
  formData: Partial<Supply>;
  isLoading: boolean;
  isSubmitting: boolean;
  errors: Record<string, string>;
  validationResult: FormValidationResult | null;
  isDirty: boolean;
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error';
  photos: SupplyPhoto[];
  networkStatus: 'online' | 'offline';
  completionPercentage: number;
}

// Comprehensive supply form component for educational supply chain management with offline-first capabilities, photo documentation, role-based access control, and educational compliance features
export const SupplyForm: React.FC<SupplyFormProps> = ({
  supplyId = null,
  mode = 'create',
  onSubmit,
  onCancel,
  initialData = {},
  className = '',
  autoSave = true,
  showProgress = true,
  readonly = false,
  educationalContext
}) => {
  // Unique component ID for accessibility compliance
  const componentId = useId();
  
  // Context and hooks for educational system integration
  const { user, permissions, hasPermission } = useAuthContext();
  const { theme, educationalColors } = useTheme();
  const { storeData, retrieveData, deleteData } = useIndexedDB();
  const { isOnline, connectionQuality } = useNetworkStatus();

  // Component state management
  const [state, setState] = useState<SupplyFormState>({
    formData: initialData,
    isLoading: false,
    isSubmitting: false,
    errors: {},
    validationResult: null,
    isDirty: false,
    autoSaveStatus: 'idle',
    photos: [],
    networkStatus: isOnline ? 'online' : 'offline',
    completionPercentage: 0
  });

  // Alert state for user feedback
  const [alert, setAlert] = useState<{
    type: 'info' | 'success' | 'warning' | 'error' | 'educational';
    message: string;
    visible: boolean;
  }>({ type: 'info', message: '', visible: false });

  // Memoized supply categories with educational context
  const supplyCategories = useMemo(() => {
    return SUPPLY_VALIDATION.CATEGORY.VALID_CATEGORIES.map(category => ({
      value: category,
      label: category.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' '),
      educationalLevel: getEducationalLevel(category),
      priority: getEducationalPriority(category, educationalContext?.schoolLevel)
    })).sort((a, b) => b.priority - a.priority);
  }, [educationalContext?.schoolLevel]);

  // Memoized condition options with educational context
  const conditionOptions = useMemo(() => {
    return SUPPLY_VALIDATION.CONDITION.VALID_CONDITIONS.map(condition => ({
      value: condition,
      label: condition.charAt(0).toUpperCase() + condition.slice(1),
      description: getConditionDescription(condition),
      educationalImpact: getEducationalImpact(condition)
    }));
  }, []);

  // Generates unique supply ID for offline form submission using timestamp and random components with educational prefix
  const generateOfflineSupplyId = useCallback((): string => {
    // Get current timestamp for uniqueness guarantee
    const now = new Date();
    const timestamp = now.toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    
    // Generate random 4-digit suffix for collision avoidance
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    
    // Format timestamp as YYYYMMDD_HHMMSS string
    const formattedTimestamp = timestamp.slice(0, 8) + '_' + timestamp.slice(8);
    
    // Combine SUP prefix with timestamp and random suffix
    // Return complete supply ID for offline operations
    return `${SUPPLY_ID_PREFIX}_${formattedTimestamp}_${randomSuffix}`;
  }, []);

  // Comprehensive form data validation using educational supply validation rules with real-time error feedback
  const validateFormData = useCallback(async (formData: Partial<Supply>): Promise<FormValidationResult> => {
    try {
      // Apply educational supply validation rules from constants
      const validation = await validateSupply(formData);
      
      // Validate required fields for supply creation and editing
      const missingRequiredFields: string[] = [];
      const errors: Record<string, string[]> = {};
      const warnings: Record<string, string[]> = {};
      
      // Check field format and data type compliance
      if (!formData.itemName || formData.itemName.length < SUPPLY_VALIDATION.ITEM_NAME.MIN_LENGTH) {
        missingRequiredFields.push('itemName');
        errors.itemName = ['Item name is required and must be at least 2 characters'];
      }

      if (!formData.category) {
        missingRequiredFields.push('category');
        errors.category = ['Category is required'];
      }

      if (formData.quantity === undefined || formData.quantity < 0) {
        missingRequiredFields.push('quantity');
        errors.quantity = ['Quantity must be a non-negative number'];
      }

      // Validate educational category and grade level requirements
      if (formData.category && educationalContext?.schoolLevel) {
        const isValidForSchoolLevel = validateCategoryForSchoolLevel(
          formData.category as SupplyCategory,
          educationalContext.schoolLevel
        );
        if (!isValidForSchoolLevel) {
          warnings.category = [`This category may not be suitable for ${educationalContext.schoolLevel} level`];
        }
      }

      // Check quantity and cost value ranges and formats
      if (formData.unitCost && formData.unitCost < 0) {
        errors.unitCost = ['Unit cost cannot be negative'];
      }

      if (formData.totalCost && formData.totalCost < 0) {
        errors.totalCost = ['Total cost cannot be negative'];
      }

      // Validate supplier information and procurement data completeness
      if (formData.supplierId && !formData.supplierName) {
        warnings.supplierName = ['Supplier name should be provided when supplier ID is specified'];
      }

      // Apply role-based validation rules for user permissions
      const hasCreatePermission = await hasPermission('supply:create');
      const hasEditPermission = await hasPermission('supply:edit');
      
      if (mode === 'create' && !hasCreatePermission) {
        errors.permission = ['You do not have permission to create supplies'];
      }

      if (mode === 'edit' && !hasEditPermission) {
        errors.permission = ['You do not have permission to edit supplies'];
      }

      // Calculate completion score
      const totalFields = 20; // Total number of form fields
      const completedFields = Object.keys(formData).filter(key => {
        const value = formData[key as keyof Supply];
        return value !== undefined && value !== null && value !== '';
      }).length;
      const completionScore = (completedFields / totalFields) * 100;

      // Return comprehensive validation result with educational context
      return {
        isValid: Object.keys(errors).length === 0,
        errors,
        warnings,
        educationalCompliance: Object.keys(warnings).length === 0,
        missingRequiredFields,
        completionScore
      };
    } catch (error) {
      console.error('Form validation error:', error);
      return {
        isValid: false,
        errors: { general: ['Validation error occurred. Please try again.'] },
        warnings: {},
        educationalCompliance: false,
        missingRequiredFields: [],
        completionScore: 0
      };
    }
  }, [mode, hasPermission, educationalContext]);

  // Handles form submission with optimistic UI updates, offline queueing, and educational audit trail creation
  const handleFormSubmit = useCallback(async (formData: Supply, isDraft: boolean = false): Promise<SubmissionResult> => {
    try {
      // Validate complete form data using educational validation rules
      const validationResult = await validateFormData(formData);
      
      if (!validationResult.isValid && !isDraft) {
        setState(prev => ({ ...prev, validationResult }));
        return {
          success: false,
          supplyId: '',
          isOffline: !isOnline,
          syncStatus: 'failed',
          errors: Object.values(validationResult.errors).flat(),
          auditTrailId: '',
          complianceStatus: false
        };
      }

      // Check user permissions for supply creation or modification
      const hasRequiredPermission = mode === 'create' 
        ? await hasPermission('supply:create')
        : await hasPermission('supply:edit');

      if (!hasRequiredPermission) {
        setAlert({
          type: 'error',
          message: 'You do not have permission to perform this action',
          visible: true
        });
        return {
          success: false,
          supplyId: '',
          isOffline: !isOnline,
          syncStatus: 'failed',
          errors: ['Permission denied'],
          auditTrailId: '',
          complianceStatus: false
        };
      }

      setState(prev => ({ ...prev, isSubmitting: true }));

      let resultSupplyId: string;
      let syncStatus: 'pending' | 'synced' | 'failed' = 'synced';

      if (!isOnline) {
        // Generate offline supply ID if network is unavailable
        resultSupplyId = supplyId || generateOfflineSupplyId();
        syncStatus = 'pending';

        // Store form data in IndexedDB for offline persistence
        const offlineSupplyData = {
          ...formData,
          id: resultSupplyId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          syncStatus: 'pending',
          createdBy: user?.id,
          lastModifiedBy: user?.id,
          offlineCreated: true
        };

        await storeData('supplies', resultSupplyId, offlineSupplyData);

        // Queue submission for background sync when network available
        await storeData('syncQueue', `supply_${resultSupplyId}`, {
          operation: mode === 'create' ? 'CREATE_SUPPLY' : 'UPDATE_SUPPLY',
          data: offlineSupplyData,
          timestamp: Date.now(),
          retryCount: 0
        });
      } else {
        // Online submission
        if (mode === 'create') {
          const createRequest: CreateSupplyRequest = {
            itemName: formData.itemName,
            category: formData.category,
            quantity: formData.quantity,
            unit: formData.unit,
            unitCost: formData.unitCost,
            totalCost: formData.totalCost,
            supplierId: formData.supplierId,
            supplierName: formData.supplierName,
            condition: formData.condition,
            conditionNotes: formData.conditionNotes,
            location: formData.location,
            allocatedTo: formData.allocatedTo,
            allocationType: formData.allocationType,
            photos: state.photos,
            educationalMetadata: formData.educationalMetadata
          };
          
          const result = await createSupply(createRequest);
          resultSupplyId = result.id;
        } else {
          const updateRequest: UpdateSupplyRequest = {
            id: supplyId!,
            itemName: formData.itemName,
            quantity: formData.quantity,
            condition: formData.condition,
            conditionNotes: formData.conditionNotes,
            location: formData.location,
            allocatedTo: formData.allocatedTo,
            allocationType: formData.allocationType,
            photos: state.photos
          };
          
          await updateSupply(updateRequest);
          resultSupplyId = supplyId!;
        }
      }

      // Create educational audit trail entry for compliance
      const auditTrailId = `audit_${resultSupplyId}_${Date.now()}`;
      
      // Update form state with submission result and sync status
      setState(prev => ({ 
        ...prev, 
        isSubmitting: false, 
        isDirty: false,
        autoSaveStatus: 'saved'
      }));

      // Display success message with offline/online status indication
      setAlert({
        type: 'success',
        message: isOnline 
          ? `Supply ${mode === 'create' ? 'created' : 'updated'} successfully`
          : `Supply ${mode === 'create' ? 'created' : 'updated'} offline. Will sync when connection is restored.`,
        visible: true
      });

      // Call onSubmit callback with final supply data
      const finalSupplyData: Supply = {
        ...formData,
        id: resultSupplyId,
        createdAt: formData.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        syncStatus,
        photos: state.photos
      } as Supply;

      await onSubmit(finalSupplyData);

      return {
        success: true,
        supplyId: resultSupplyId,
        isOffline: !isOnline,
        syncStatus,
        errors: [],
        auditTrailId,
        complianceStatus: validationResult.educationalCompliance
      };

    } catch (error) {
      console.error('Form submission error:', error);
      setState(prev => ({ ...prev, isSubmitting: false }));
      
      setAlert({
        type: 'error',
        message: 'An error occurred while saving. Please try again.',
        visible: true
      });

      return {
        success: false,
        supplyId: '',
        isOffline: !isOnline,
        syncStatus: 'failed',
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        auditTrailId: '',
        complianceStatus: false
      };
    }
  }, [mode, supplyId, isOnline, user, hasPermission, onSubmit, validateFormData, generateOfflineSupplyId, storeData, state.photos]);

  // Manages photo capture and documentation for supply condition assessment and educational compliance
  const handlePhotoCapture = useCallback(async (photos: File[], category: 'condition' | 'receipt' | 'documentation'): Promise<PhotoProcessingResult> => {
    try {
      // Validate photo files against educational documentation requirements
      if (photos.length > MAX_PHOTO_COUNT) {
        throw new Error(`Maximum ${MAX_PHOTO_COUNT} photos allowed`);
      }

      const processedPhotos: SupplyPhoto[] = [];
      const errors: string[] = [];
      const metadata: PhotoMetadata[] = [];
      let totalSize = 0;
      let originalTotalSize = 0;

      for (const file of photos) {
        originalTotalSize += file.size;

        // Validate file size and type
        if (file.size > 25 * 1024 * 1024) { // 25MB limit
          errors.push(`Photo ${file.name} is too large. Maximum size is 25MB.`);
          continue;
        }

        if (!file.type.startsWith('image/')) {
          errors.push(`${file.name} is not a valid image file.`);
          continue;
        }

        // Compress photos for optimal storage and bandwidth usage
        const compressedFile = await compressPhoto(file);
        totalSize += compressedFile.size;

        // Extract GPS coordinates and device metadata if available
        const gpsCoordinates = await extractGPSFromImage(compressedFile);

        // Generate unique photo ID for educational audit trail
        const photoId = `photo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Create photo metadata with educational context and compliance
        const photoMetadata: PhotoMetadata = {
          id: photoId,
          filename: file.name,
          size: compressedFile.size,
          type: file.type,
          timestamp: new Date(),
          gpsCoordinates,
          educationalContext: {
            category,
            purpose: getPurposeFromCategory(category),
            complianceLevel: 2 // Internal use level
          }
        };

        metadata.push(photoMetadata);

        // Create supply photo object
        const supplyPhoto: SupplyPhoto = {
          id: photoId,
          filename: file.name,
          mimeType: file.type,
          size: compressedFile.size,
          uploadedAt: new Date().toISOString(),
          uploadedBy: user?.id || 'unknown',
          category,
          compressedData: await fileToBase64(compressedFile),
          gpsCoordinates,
          metadata: photoMetadata.educationalContext
        };

        processedPhotos.push(supplyPhoto);

        // Store photos in IndexedDB for offline availability
        await storeData('photos', photoId, supplyPhoto);
      }

      // Calculate compression ratio
      const compressionRatio = originalTotalSize > 0 ? totalSize / originalTotalSize : 1;

      // Update form state with photo references and thumbnails
      setState(prev => ({
        ...prev,
        photos: [...prev.photos, ...processedPhotos],
        isDirty: true
      }));

      // Queue photos for cloud upload when network becomes available
      if (!isOnline) {
        for (const photo of processedPhotos) {
          await storeData('photoUploadQueue', photo.id, {
            photo,
            timestamp: Date.now(),
            retryCount: 0
          });
        }
      }

      return {
        processedPhotos,
        totalSize,
        compressionRatio,
        errors,
        metadata
      };

    } catch (error) {
      console.error('Photo capture error:', error);
      return {
        processedPhotos: [],
        totalSize: 0,
        compressionRatio: 1,
        errors: [error instanceof Error ? error.message : 'Photo processing failed'],
        metadata: []
      };
    }
  }, [user, isOnline, storeData]);

  // Loads existing supply data for form editing with permission validation and educational context
  const loadSupplyForEditing = useCallback(async (supplyId: string): Promise<Supply | null> => {
    try {
      // Validate user permissions for supply editing access
      const hasReadPermission = await hasPermission('supply:read');
      if (!hasReadPermission) {
        setAlert({
          type: 'error',
          message: 'You do not have permission to view this supply',
          visible: true
        });
        return null;
      }

      setState(prev => ({ ...prev, isLoading: true }));

      // Retrieve supply data from IndexedDB or service
      const supply = await getSupply(supplyId);
      
      if (!supply) {
        setAlert({
          type: 'error',
          message: 'Supply not found',
          visible: true
        });
        return null;
      }

      // Check educational role-based access for specific supply
      const hasEditAccess = await validateSupplyAccess(supply, user?.role, educationalContext);
      if (!hasEditAccess) {
        setAlert({
          type: 'warning',
          message: 'You have read-only access to this supply',
          visible: true
        });
      }

      // Load related photos and documents for complete form population
      if (supply.photos) {
        setState(prev => ({ ...prev, photos: supply.photos || [] }));
      }

      // Transform supply data for form field population
      setState(prev => ({
        ...prev,
        formData: supply,
        isLoading: false,
        completionPercentage: calculateCompleteness(supply).completionPercentage
      }));

      return supply;

    } catch (error) {
      console.error('Load supply error:', error);
      setState(prev => ({ ...prev, isLoading: false }));
      
      setAlert({
        type: 'error',
        message: 'Failed to load supply data. Please try again.',
        visible: true
      });

      return null;
    }
  }, [hasPermission, user, educationalContext]);

  // Automatic form data saving for educational data protection and offline reliability
  const handleAutoSave = useCallback(async (currentFormData: Partial<Supply>): Promise<void> => {
    try {
      // Check if form data has changed since last auto-save
      if (!state.isDirty) return;

      // Validate critical fields before auto-save operation
      const criticalFieldsValid = currentFormData.itemName && 
                                  currentFormData.category && 
                                  currentFormData.quantity !== undefined;

      if (!criticalFieldsValid) return;

      setState(prev => ({ ...prev, autoSaveStatus: 'saving' }));

      // Store form data in browser localStorage with encryption
      const autoSaveKey = `autosave_supply_${supplyId || 'new'}_${user?.id}`;
      const autoSaveData = {
        formData: currentFormData,
        timestamp: Date.now(),
        photos: state.photos
      };

      await storeData('autoSave', autoSaveKey, autoSaveData);

      // Update auto-save timestamp and status indicators
      setState(prev => ({ ...prev, autoSaveStatus: 'saved' }));

      // Handle auto-save errors gracefully without user disruption
    } catch (error) {
      console.error('Auto-save error:', error);
      setState(prev => ({ ...prev, autoSaveStatus: 'error' }));
    }
  }, [state.isDirty, state.photos, supplyId, user, storeData]);

  // Calculates form completion percentage for educational progress tracking and user guidance
  const calculateFormCompleteness = useCallback((formData: Partial<Supply>): FormCompletenessResult => {
    // Identify required fields for educational supply forms
    const requiredFields = [
      'itemName', 'category', 'quantity', 'unit', 'condition', 
      'location', 'supplierId', 'supplierName'
    ];

    const optionalFields = [
      'description', 'unitCost', 'totalCost', 'allocatedTo', 
      'allocationType', 'warrantyInfo', 'educationalMetadata'
    ];

    // Calculate completion percentage based on filled fields
    const completedRequired = requiredFields.filter(field => {
      const value = formData[field as keyof Supply];
      return value !== undefined && value !== null && value !== '';
    }).length;

    const completedOptional = optionalFields.filter(field => {
      const value = formData[field as keyof Supply];
      return value !== undefined && value !== null && value !== '';
    }).length;

    const totalFields = requiredFields.length + optionalFields.length;
    const completedFields = completedRequired + completedOptional;
    const completionPercentage = (completedFields / totalFields) * 100;

    // Determine missing critical fields for educational compliance
    const missingFields = requiredFields.filter(field => {
      const value = formData[field as keyof Supply];
      return value === undefined || value === null || value === '';
    });

    // Generate completion guidance with educational priorities
    const guidance = [];
    if (missingFields.includes('itemName')) {
      guidance.push('Enter a descriptive item name for easy identification');
    }
    if (missingFields.includes('category')) {
      guidance.push('Select appropriate educational category for proper classification');
    }
    if (missingFields.includes('location')) {
      guidance.push('Specify storage location for efficient inventory management');
    }

    // Provide field-specific completion recommendations
    const educationalPriorities = [];
    if (!formData.educationalMetadata) {
      educationalPriorities.push('Add educational metadata for better curriculum alignment');
    }
    if (state.photos.length === 0) {
      educationalPriorities.push('Add photos for condition documentation and auditing');
    }

    // Return comprehensive completeness assessment
    return {
      completionPercentage,
      missingFields,
      guidance,
      educationalPriorities
    };
  }, [state.photos.length]);

  // Load existing supply data on component mount for edit mode
  useEffect(() => {
    if (mode === 'edit' && supplyId) {
      loadSupplyForEditing(supplyId);
    } else if (mode === 'create' && initialData) {
      setState(prev => ({
        ...prev,
        formData: initialData,
        completionPercentage: calculateFormCompleteness(initialData).completionPercentage
      }));
    }
  }, [mode, supplyId, initialData, loadSupplyForEditing, calculateFormCompleteness]);

  // Auto-save functionality with debouncing
  useEffect(() => {
    if (!autoSave || !state.isDirty) return;

    const autoSaveTimer = setTimeout(() => {
      handleAutoSave(state.formData);
    }, SUPPLY_FORM_AUTO_SAVE_INTERVAL);

    return () => clearTimeout(autoSaveTimer);
  }, [autoSave, state.isDirty, state.formData, handleAutoSave]);

  // Update network status
  useEffect(() => {
    setState(prev => ({ 
      ...prev, 
      networkStatus: isOnline ? 'online' : 'offline' 
    }));
  }, [isOnline]);

  // Form field change handler with validation
  const handleFieldChange = useCallback(async (field: string, value: any) => {
    setState(prev => ({
      ...prev,
      formData: { ...prev.formData, [field]: value },
      isDirty: true,
      autoSaveStatus: 'idle'
    }));

    // Update completion percentage
    const newFormData = { ...state.formData, [field]: value };
    const completeness = calculateFormCompleteness(newFormData);
    setState(prev => ({
      ...prev,
      completionPercentage: completeness.completionPercentage
    }));

    // Clear field-specific errors
    if (state.errors[field]) {
      setState(prev => ({
        ...prev,
        errors: { ...prev.errors, [field]: '' }
      }));
    }
  }, [state.formData, state.errors, calculateFormCompleteness]);

  // Form submission handler
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (readonly || state.isSubmitting) return;

    const result = await handleFormSubmit(state.formData as Supply);
    
    if (result.success && mode !== 'view') {
      // Reset form or redirect based on submission type and result
      setState(prev => ({
        ...prev,
        formData: {},
        photos: [],
        isDirty: false,
        completionPercentage: 0,
        validationResult: null
      }));
    }
  }, [readonly, state.isSubmitting, state.formData, handleFormSubmit, mode]);

  // Render loading spinner during data loading
  if (state.isLoading) {
    return (
      <div className={`supply-form-loading ${className}`}>
        <LoadingSpinner
          size="large"
          message="Loading supply data..."
          showProgress={true}
          educationalContext={{
            userRole: educationalContext?.userRole || 'teacher',
            schoolLevel: educationalContext?.schoolLevel || 'elementary',
            loadingContext: 'supply_data'
          }}
        />
      </div>
    );
  }

  return (
    <div className={`supply-form ${className} ${theme.formContainer}`}>
      {/* Alert notification */}
      {alert.visible && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(prev => ({ ...prev, visible: false }))}
          educationalContext={{
            userRole: educationalContext?.userRole || 'teacher',
            schoolLevel: educationalContext?.schoolLevel || 'elementary',
            complianceLevel: educationalContext?.complianceLevel || 'standard',
            emergencyProtocols: false
          }}
        />
      )}

      {/* Form progress indicator */}
      {showProgress && (
        <div className="form-progress mb-6">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-medium text-gray-700">Form Completion</h3>
            <span className="text-sm text-gray-500">
              {Math.round(state.completionPercentage)}% Complete
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                state.completionPercentage < 30 ? 'bg-red-400' :
                state.completionPercentage < 70 ? 'bg-yellow-400' : 'bg-green-400'
              }`}
              style={{ width: `${state.completionPercentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Network status indicator */}
      <div className={`network-status mb-4 p-2 rounded-md ${
        state.networkStatus === 'online' 
          ? 'bg-green-50 text-green-800 border border-green-200' 
          : 'bg-yellow-50 text-yellow-800 border border-yellow-200'
      }`}>
        <div className="flex items-center text-sm">
          <div className={`w-2 h-2 rounded-full mr-2 ${
            state.networkStatus === 'online' ? 'bg-green-400' : 'bg-yellow-400'
          }`} />
          {state.networkStatus === 'online' 
            ? 'Online - Changes will be saved immediately' 
            : 'Offline - Changes will sync when connection is restored'
          }
          {state.autoSaveStatus === 'saving' && (
            <span className="ml-2 text-gray-600">Saving...</span>
          )}
          {state.autoSaveStatus === 'saved' && (
            <span className="ml-2 text-green-600">✓ Saved</span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Basic Information Section */}
        <section className="form-section bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Basic Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              id={`${componentId}-item-name`}
              name="itemName"
              type="text"
              label="Item Name *"
              value={state.formData.itemName || ''}
              onChange={(value) => handleFieldChange('itemName', value)}
              error={state.errors.itemName}
              required={true}
              disabled={readonly}
              maxLength={SUPPLY_VALIDATION.ITEM_NAME.MAX_LENGTH}
              placeholder="Enter descriptive item name"
              educationalContext={{
                fieldType: 'supply_name',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'strict',
                accessibilityLevel: 'high'
              }}
            />

            <Select
              id={`${componentId}-category`}
              name="category"
              label="Category *"
              value={state.formData.category || ''}
              onChange={(value) => handleFieldChange('category', value)}
              options={supplyCategories.map(cat => ({
                value: cat.value,
                label: cat.label
              }))}
              error={state.errors.category}
              required={true}
              disabled={readonly}
              placeholder="Select supply category"
              educationalContext={{
                fieldType: 'supply_category',
                userRole: educationalContext?.userRole || 'teacher',
                schoolLevel: educationalContext?.schoolLevel || 'elementary',
                complianceLevel: educationalContext?.complianceLevel || 'standard'
              }}
            />

            <Input
              id={`${componentId}-quantity`}
              name="quantity"
              type="number"
              label="Quantity *"
              value={state.formData.quantity?.toString() || ''}
              onChange={(value) => handleFieldChange('quantity', parseFloat(value) || 0)}
              error={state.errors.quantity}
              required={true}
              disabled={readonly}
              min={0}
              max={SUPPLY_VALIDATION.QUANTITY.MAX_QUANTITY}
              step="0.01"
              placeholder="Enter quantity"
              educationalContext={{
                fieldType: 'quantity',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'strict',
                accessibilityLevel: 'high'
              }}
            />

            <Input
              id={`${componentId}-unit`}
              name="unit"
              type="text"
              label="Unit of Measurement"
              value={state.formData.unit || ''}
              onChange={(value) => handleFieldChange('unit', value)}
              error={state.errors.unit}
              disabled={readonly}
              placeholder="e.g., each, box, set"
              educationalContext={{
                fieldType: 'unit_measure',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'standard',
                accessibilityLevel: 'medium'
              }}
            />
          </div>

          <div className="mt-6">
            <Input
              id={`${componentId}-description`}
              name="description"
              type="textarea"
              label="Description"
              value={state.formData.description || ''}
              onChange={(value) => handleFieldChange('description', value)}
              error={state.errors.description}
              disabled={readonly}
              rows={3}
              maxLength={1000}
              placeholder="Enter detailed description of the supply item"
              educationalContext={{
                fieldType: 'description',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'standard',
                accessibilityLevel: 'medium'
              }}
            />
          </div>
        </section>

        {/* Condition and Location Section */}
        <section className="form-section bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Condition & Location
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select
              id={`${componentId}-condition`}
              name="condition"
              label="Condition *"
              value={state.formData.condition || ''}
              onChange={(value) => handleFieldChange('condition', value)}
              options={conditionOptions.map(option => ({
                value: option.value,
                label: option.label,
                description: option.description
              }))}
              error={state.errors.condition}
              required={true}
              disabled={readonly}
              placeholder="Select current condition"
              educationalContext={{
                fieldType: 'condition_status',
                userRole: educationalContext?.userRole || 'teacher',
                schoolLevel: educationalContext?.schoolLevel || 'elementary',
                complianceLevel: educationalContext?.complianceLevel || 'standard'
              }}
            />

            <Input
              id={`${componentId}-location`}
              name="location"
              type="text"
              label="Storage Location *"
              value={state.formData.location || ''}
              onChange={(value) => handleFieldChange('location', value)}
              error={state.errors.location}
              required={true}
              disabled={readonly}
              placeholder="Building, Room, Storage Unit"
              educationalContext={{
                fieldType: 'location',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'strict',
                accessibilityLevel: 'high'
              }}
            />
          </div>

          <div className="mt-6">
            <Input
              id={`${componentId}-condition-notes`}
              name="conditionNotes"
              type="textarea"
              label="Condition Notes"
              value={state.formData.conditionNotes || ''}
              onChange={(value) => handleFieldChange('conditionNotes', value)}
              error={state.errors.conditionNotes}
              disabled={readonly}
              rows={3}
              maxLength={500}
              placeholder="Additional notes about the item's condition"
              educationalContext={{
                fieldType: 'condition_notes',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'standard',
                accessibilityLevel: 'medium'
              }}
            />
          </div>
        </section>

        {/* Photo Documentation Section */}
        <section className="form-section bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Photo Documentation
          </h2>
          
          <PhotoCapture
            id={`${componentId}-photos`}
            onPhotosCapture={(photos) => handlePhotoCapture(photos, 'condition')}
            maxFiles={MAX_PHOTO_COUNT}
            acceptedTypes={['image/jpeg', 'image/png', 'image/webp']}
            maxFileSize={25 * 1024 * 1024}
            disabled={readonly}
            currentPhotos={state.photos}
            educationalContext={{
              documentationType: 'supply_condition',
              userRole: educationalContext?.userRole || 'teacher',
              complianceLevel: educationalContext?.complianceLevel || 'standard',
              auditRequired: true
            }}
          />
        </section>

        {/* Supplier Information Section */}
        <section className="form-section bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Supplier Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              id={`${componentId}-supplier-name`}
              name="supplierName"
              type="text"
              label="Supplier Name"
              value={state.formData.supplierName || ''}
              onChange={(value) => handleFieldChange('supplierName', value)}
              error={state.errors.supplierName}
              disabled={readonly}
              maxLength={200}
              placeholder="Enter supplier/vendor name"
              educationalContext={{
                fieldType: 'supplier_name',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'standard',
                accessibilityLevel: 'medium'
              }}
            />

            <Input
              id={`${componentId}-supplier-id`}
              name="supplierId"
              type="text"
              label="Supplier ID"
              value={state.formData.supplierId || ''}
              onChange={(value) => handleFieldChange('supplierId', value)}
              error={state.errors.supplierId}
              disabled={readonly}
              placeholder="Vendor account or reference number"
              educationalContext={{
                fieldType: 'supplier_id',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'standard',
                accessibilityLevel: 'medium'
              }}
            />

            <Input
              id={`${componentId}-unit-cost`}
              name="unitCost"
              type="number"
              label="Unit Cost"
              value={state.formData.unitCost?.toString() || ''}
              onChange={(value) => handleFieldChange('unitCost', parseFloat(value) || 0)}
              error={state.errors.unitCost}
              disabled={readonly}
              min={0}
              step="0.01"
              placeholder="Cost per unit"
              educationalContext={{
                fieldType: 'unit_cost',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'standard',
                accessibilityLevel: 'medium',
                currency: DEFAULT_CURRENCY
              }}
            />

            <Input
              id={`${componentId}-total-cost`}
              name="totalCost"
              type="number"
              label="Total Cost"
              value={state.formData.totalCost?.toString() || ''}
              onChange={(value) => handleFieldChange('totalCost', parseFloat(value) || 0)}
              error={state.errors.totalCost}
              disabled={readonly}
              min={0}
              step="0.01"
              placeholder="Total purchase cost"
              educationalContext={{
                fieldType: 'total_cost',
                userRole: educationalContext?.userRole || 'teacher',
                validationLevel: 'standard',
                accessibilityLevel: 'medium',
                currency: DEFAULT_CURRENCY
              }}
            />
          </div>
        </section>

        {/* Form Validation Summary */}
        <FormValidation
          validationResult={state.validationResult}
          showSummary={true}
          educationalContext={{
            validationType: 'supply_form',
            userRole: educationalContext?.userRole || 'teacher',
            complianceLevel: educationalContext?.complianceLevel || 'standard',
            realTimeValidation: true
          }}
        />

        {/* Form Actions */}
        <div className="form-actions flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-200">
          <Button
            type="submit"
            variant="primary"
            size="medium"
            disabled={state.isSubmitting || readonly}
            loading={state.isSubmitting}
            className="flex-1 sm:flex-none"
            educationalContext={{
              actionType: mode === 'create' ? 'create_supply' : 'update_supply',
              userRole: educationalContext?.userRole || 'teacher',
              permissionRequired: mode === 'create' ? 'supply:create' : 'supply:edit',
              auditRequired: true
            }}
          >
            {state.isSubmitting 
              ? `${mode === 'create' ? 'Creating' : 'Updating'}...` 
              : `${mode === 'create' ? 'Create' : 'Update'} Supply`
            }
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="medium"
            onClick={onCancel}
            disabled={state.isSubmitting}
            className="flex-1 sm:flex-none"
            educationalContext={{
              actionType: 'cancel_form',
              userRole: educationalContext?.userRole || 'teacher',
              permissionRequired: '',
              auditRequired: false
            }}
          >
            Cancel
          </Button>

          {mode === 'create' && state.isDirty && (
            <Button
              type="button"
              variant="outline"
              size="medium"
              onClick={() => handleFormSubmit(state.formData as Supply, true)}
              disabled={state.isSubmitting}
              className="flex-1 sm:flex-none"
              educationalContext={{
                actionType: 'save_draft',
                userRole: educationalContext?.userRole || 'teacher',
                permissionRequired: 'supply:create',
                auditRequired: false
              }}
            >
              Save Draft
            </Button>
          )}
        </div>
      </form>
    </div>
  );
};

// Helper functions for educational context and validation
function getEducationalLevel(category: string): string {
  const levelMapping: Record<string, string> = {
    'textbooks': 'all',
    'workbooks': 'all',
    'classroom_supplies': 'all',
    'art_supplies': 'elementary',
    'science_equipment': 'middle_high',
    'sports_equipment': 'all',
    'technology': 'middle_high',
    'furniture': 'all',
    'maintenance_supplies': 'all',
    'food_service': 'all',
    'medical_supplies': 'all',
    'office_supplies': 'all',
    'cleaning_supplies': 'all',
    'safety_equipment': 'all',
    'library_materials': 'all',
    'musical_instruments': 'all'
  };
  return levelMapping[category] || 'all';
}

function getEducationalPriority(category: string, schoolLevel?: string): number {
  const priorityMapping: Record<string, number> = {
    'textbooks': 10,
    'classroom_supplies': 9,
    'technology': 8,
    'safety_equipment': 10,
    'furniture': 7,
    'art_supplies': 6,
    'science_equipment': 7,
    'sports_equipment': 6,
    'library_materials': 8,
    'musical_instruments': 5
  };
  
  const basePriority = priorityMapping[category] || 5;
  
  // Adjust priority based on school level
  if (schoolLevel === 'elementary' && category === 'art_supplies') return basePriority + 2;
  if (schoolLevel === 'high' && category === 'science_equipment') return basePriority + 2;
  
  return basePriority;
}

function getConditionDescription(condition: string): string {
  const descriptions: Record<string, string> = {
    'new': 'Brand new, unused item',
    'excellent': 'Like new with minimal wear',
    'good': 'Good condition with normal wear',
    'fair': 'Usable with moderate wear',
    'poor': 'Heavy wear but functional',
    'damaged': 'Damaged, may need repair',
    'obsolete': 'No longer suitable for use'
  };
  return descriptions[condition] || '';
}

function getEducationalImpact(condition: string): string {
  const impacts: Record<string, string> = {
    'new': 'Optimal for educational use',
    'excellent': 'Excellent for classroom activities',
    'good': 'Suitable for most educational purposes',
    'fair': 'May limit some educational activities',
    'poor': 'Limited educational effectiveness',
    'damaged': 'Not recommended for student use',
    'obsolete': 'Should be replaced for effective education'
  };
  return impacts[condition] || '';
}

function getPurposeFromCategory(category: string): string {
  const purposes: Record<string, string> = {
    'condition': 'Document current item condition for audit trail',
    'receipt': 'Provide proof of purchase for financial records',
    'documentation': 'General documentation for educational compliance'
  };
  return purposes[category] || 'Educational documentation';
}

function validateCategoryForSchoolLevel(category: SupplyCategory, schoolLevel: string): boolean {
  const restrictions: Record<string, string[]> = {
    'elementary': ['science_equipment'],
    'middle': [],
    'high': []
  };
  
  return !restrictions[schoolLevel]?.includes(category);
}

function calculateCompleteness(data: Partial<Supply>): FormCompletenessResult {
  const totalFields = 15;
  const completedFields = Object.values(data).filter(value => 
    value !== undefined && value !== null && value !== ''
  ).length;
  
  return {
    completionPercentage: (completedFields / totalFields) * 100,
    missingFields: [],
    guidance: [],
    educationalPriorities: []
  };
}

async function compressPhoto(file: File): Promise<File> {
  // Implementation would use canvas or image compression library
  return file; // Placeholder
}

async function extractGPSFromImage(file: File): Promise<{ lat: number; lng: number } | undefined> {
  // Implementation would extract EXIF GPS data
  return undefined; // Placeholder
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
}

async function validateSupplyAccess(supply: Supply, userRole?: string, context?: EducationalContext): Promise<boolean> {
  // Implementation would check role-based access permissions
  return true; // Placeholder
}

export default SupplyForm;