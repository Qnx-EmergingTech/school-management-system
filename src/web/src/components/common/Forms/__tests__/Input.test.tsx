// External imports - React Testing Framework
import React from 'react'; // ^18.2.0
import { render, screen, fireEvent, waitFor } from '@testing-library/react'; // ^14.0.0
import userEvent from '@testing-library/user-event'; // ^14.5.0
import jest from 'jest'; // ^29.7.0
import { axe } from '@axe-core/react'; // ^4.8.0

// Internal imports - Component and Types
import { Input, InputProps } from '../Input';

// Internal imports - Testing Utilities
import {
  renderEducationalComponent,
  createEducationalUser,
  validateEducationalAccessibility,
  expectEducationalValidation,
  expectOfflineCapability,
  createEducationalFormTest
} from '../../../__tests__/utils/testUtils';

// Internal imports - Test Setup and Fixtures
import { setupTestFramework, teardownTestFramework } from '../../../__tests__/setup/testSetup';
import {
  mockStudentElementary,
  mockStudentUnder13,
  mockStudentOver18
} from '../../../__tests__/fixtures/studentData';

// Internal imports - Constants and Utilities
import { UserRole } from '../../../constants/roles';
import { STUDENT_VALIDATION } from '../../../constants/validation';
import { ValidationRule } from '../../../utils/validation';

// Global Test Configuration
declare global {
  const EDUCATIONAL_INPUT_TEST_CONFIG: {
    debounceDelay: number;
    validationTimeout: number;
    accessibilityTimeout: number;
  };
  const MOCK_VALIDATION_RULES: {
    required: boolean;
    minLength: number;
    maxLength: number;
    pattern: RegExp;
  };
  const COPPA_COMPLIANCE_CONFIG: {
    ageThreshold: number;
    parentalConsentRequired: boolean;
    dataUsageRestricted: boolean;
  };
  const FERPA_COMPLIANCE_CONFIG: {
    rightsTransferAge: number;
    auditLoggingRequired: boolean;
    accessControlEnabled: boolean;
  };
  const ACCESSIBILITY_TEST_THRESHOLDS: {
    contrastRatio: number;
    touchTargetSize: number;
    focusIndicatorWidth: number;
  };
  const EDUCATIONAL_CONTEXTS: string[];
}

/**
 * Comprehensive test suite for the Input form component in the School Management System PWA.
 * Validates educational-specific input functionality including real-time validation, 
 * FERPA/COPPA compliance, accessibility (WCAG 2.1 AA), offline-first capabilities, 
 * role-based access control, mobile-first responsive design, and PWA performance.
 */
describe('Input Component Test Suite', () => {
  // Global test setup
  beforeAll(async () => {
    await setupTestFramework();
  });

  afterAll(async () => {
    await teardownTestFramework();
  });

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    
    // Reset DOM for accessibility testing
    document.body.innerHTML = '';
    
    // Mock console for cleaner test output
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restore console methods
    jest.restoreAllMocks();
  });

  /**
   * Test Suite: Input Component Basic Functionality
   * Validates core input component functionality including rendering, value changes, 
   * and standard HTML input behaviors in educational contexts.
   */
  describe('Input Component Basic Functionality', () => {
    describe('when rendering input with default props', () => {
      it('should render input with default props', async () => {
        // Arrange
        const defaultProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          'data-testid': 'test-input'
        };

        // Act
        renderEducationalComponent(<Input {...defaultProps} />);

        // Assert - Verify input element is present in document
        const inputElement = screen.getByTestId('test-input');
        expect(inputElement).toBeInTheDocument();
        expect(inputElement).toHaveAttribute('type', 'text');
        
        // Verify default input attributes and properties
        expect(inputElement).toHaveAttribute('aria-describedby');
        expect(inputElement).toHaveAttribute('aria-invalid', 'false');
        
        // Validate initial state and accessibility attributes
        expect(inputElement).not.toHaveAttribute('disabled');
        expect(inputElement).not.toHaveAttribute('readonly');
      });
    });

    describe('when handling value changes', () => {
      it('should handle value changes', async () => {
        // Arrange
        const user = userEvent.setup();
        const mockOnChange = jest.fn();
        const props: InputProps = {
          value: '',
          onChange: mockOnChange,
          'data-testid': 'test-input'
        };

        // Act - Render Input with controlled value and onChange handler
        renderEducationalComponent(<Input {...props} />);
        const inputElement = screen.getByTestId('test-input');

        // Simulate user typing into input field
        await user.type(inputElement, 'John Doe');

        // Assert - Verify onChange callback is called with correct values
        expect(mockOnChange).toHaveBeenCalledTimes(8); // One call per character
        expect(mockOnChange).toHaveBeenLastCalledWith(
          'John Doe',
          expect.objectContaining({
            target: expect.objectContaining({
              value: 'John Doe'
            })
          })
        );
      });
    });

    describe('when supporting different input types', () => {
      it('should support different input types', async () => {
        // Test text input type
        const textProps: InputProps = {
          type: 'text',
          value: '',
          onChange: jest.fn(),
          'data-testid': 'text-input'
        };
        renderEducationalComponent(<Input {...textProps} />);
        expect(screen.getByTestId('text-input')).toHaveAttribute('type', 'text');

        // Test email input type
        const emailProps: InputProps = {
          type: 'email',
          value: '',
          onChange: jest.fn(),
          'data-testid': 'email-input'
        };
        renderEducationalComponent(<Input {...emailProps} />);
        expect(screen.getByTestId('email-input')).toHaveAttribute('type', 'email');

        // Test phone input type
        const phoneProps: InputProps = {
          type: 'tel',
          value: '',
          onChange: jest.fn(),
          'data-testid': 'phone-input'
        };
        renderEducationalComponent(<Input {...phoneProps} />);
        expect(screen.getByTestId('phone-input')).toHaveAttribute('type', 'tel');

        // Test educational-specific student-id type
        const studentIdProps: InputProps = {
          type: 'text',
          educationalContext: 'student',
          value: '',
          onChange: jest.fn(),
          'data-testid': 'student-id-input'
        };
        renderEducationalComponent(<Input {...studentIdProps} />);
        const studentIdInput = screen.getByTestId('student-id-input');
        expect(studentIdInput).toHaveAttribute('pattern', STUDENT_VALIDATION.STUDENT_ID.PATTERN.source);
      });
    });

    describe('when handling disabled and readonly states', () => {
      it('should handle disabled and readonly states', async () => {
        const user = userEvent.setup();

        // Test disabled state
        const disabledProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          disabled: true,
          'data-testid': 'disabled-input'
        };
        renderEducationalComponent(<Input {...disabledProps} />);
        const disabledInput = screen.getByTestId('disabled-input');
        
        // Verify user cannot interact with disabled input
        expect(disabledInput).toBeDisabled();
        expect(disabledInput).toHaveAttribute('aria-disabled', 'true');
        
        await user.type(disabledInput, 'test');
        expect(disabledProps.onChange).not.toHaveBeenCalled();

        // Test readonly state
        const readonlyProps: InputProps = {
          value: 'readonly value',
          onChange: jest.fn(),
          readOnly: true,
          'data-testid': 'readonly-input'
        };
        renderEducationalComponent(<Input {...readonlyProps} />);
        const readonlyInput = screen.getByTestId('readonly-input');
        
        // Check appropriate ARIA attributes and styling
        expect(readonlyInput).toHaveAttribute('readonly');
        expect(readonlyInput).toHaveAttribute('aria-readonly', 'true');
      });
    });
  });

  /**
   * Test Suite: Educational Validation Testing
   * Comprehensive testing of educational-specific validation including COPPA/FERPA 
   * compliance and institutional requirements for student data handling.
   */
  describe('Educational Validation Testing', () => {
    describe('when validating student names with educational requirements', () => {
      it('should validate student names with educational requirements', async () => {
        // Arrange
        const user = userEvent.setup();
        const mockOnChange = jest.fn();
        const props: InputProps = {
          value: '',
          onChange: mockOnChange,
          educationalContext: 'student',
          validation: [
            {
              type: 'required',
              message: 'Student name is required'
            },
            {
              type: 'minLength',
              value: STUDENT_VALIDATION.NAME.MIN_LENGTH,
              message: `Name must be at least ${STUDENT_VALIDATION.NAME.MIN_LENGTH} characters`
            },
            {
              type: 'maxLength', 
              value: STUDENT_VALIDATION.NAME.MAX_LENGTH,
              message: `Name must not exceed ${STUDENT_VALIDATION.NAME.MAX_LENGTH} characters`
            },
            {
              type: 'pattern',
              value: STUDENT_VALIDATION.NAME.PATTERN.source,
              message: 'Name contains invalid characters'
            }
          ],
          'data-testid': 'student-name-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('student-name-input');

        // Test valid student names with various formats
        const validNames = ['John Doe', 'María García-López', 'Ahmed Al-Rahman', 'Li Wei'];
        for (const name of validNames) {
          await user.clear(input);
          await user.type(input, name);
          await expectEducationalValidation(input, 'valid');
        }

        // Test invalid names
        const invalidNames = ['J', 'A'.repeat(STUDENT_VALIDATION.NAME.MAX_LENGTH + 1), '123', 'John@Doe'];
        for (const name of invalidNames) {
          await user.clear(input);
          await user.type(input, name);
          await expectEducationalValidation(input, 'invalid');
        }
      });
    });

    describe('when validating student ID patterns', () => {
      it('should validate student ID patterns', async () => {
        // Arrange
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          validation: [
            {
              type: 'pattern',
              value: STUDENT_VALIDATION.STUDENT_ID.PATTERN.source,
              message: 'Invalid student ID format'
            },
            {
              type: 'minLength',
              value: STUDENT_VALIDATION.STUDENT_ID.MIN_LENGTH,
              message: 'Student ID too short'
            },
            {
              type: 'maxLength',
              value: STUDENT_VALIDATION.STUDENT_ID.MAX_LENGTH,
              message: 'Student ID too long'
            }
          ],
          'data-testid': 'student-id-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('student-id-input');

        // Test valid student ID patterns (STU123456 format)
        const validIds = ['STU123456', 'STU987654', 'STU000001'];
        for (const id of validIds) {
          await user.clear(input);
          await user.type(input, id);
          await expectEducationalValidation(input, 'valid');
        }

        // Test staff ID patterns (STF123456 format)
        const staffProps: InputProps = {
          ...props,
          educationalContext: 'staff',
          'data-testid': 'staff-id-input'
        };
        renderEducationalComponent(<Input {...staffProps} />);
        const staffInput = screen.getByTestId('staff-id-input');

        const validStaffIds = ['STF123456', 'STF987654'];
        for (const id of validStaffIds) {
          await user.clear(staffInput);
          await user.type(staffInput, id);
          await expectEducationalValidation(staffInput, 'valid');
        }

        // Test invalid ID formats
        const invalidIds = ['ABC123456', '12345', 'STU12345', 'STU1234567'];
        for (const id of invalidIds) {
          await user.clear(input);
          await user.type(input, id);
          await expectEducationalValidation(input, 'invalid');
        }
      });
    });

    describe('when handling COPPA compliance validation', () => {
      it('should handle COPPA compliance validation', async () => {
        // Arrange - Test COPPA-specific validation for students under 13
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          coppaCompliant: true,
          'data-testid': 'coppa-input'
        };

        const educationalUser = createEducationalUser({
          role: UserRole.TEACHER,
          permissions: ['student_data_access'],
          student: mockStudentUnder13
        });

        renderEducationalComponent(<Input {...props} />, { user: educationalUser });
        const input = screen.getByTestId('coppa-input');

        // Test age validation for COPPA compliance
        expect(input).toHaveAttribute('data-coppa-compliant', 'true');
        expect(input).toHaveAttribute('data-age-verification-required', 'true');

        // Verify parental consent requirements
        await user.type(input, 'sensitive data');
        
        // Check for parental consent validation
        await waitFor(() => {
          expect(screen.getByText(/parental consent required/i)).toBeInTheDocument();
        });

        // Test restricted data collection for under-13 students
        expect(input).toHaveAttribute('data-restricted-collection', 'true');
      });
    });

    describe('when handling FERPA compliance validation', () => {
      it('should handle FERPA compliance validation', async () => {
        // Arrange - Test FERPA compliance for educational record access and privacy
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          ferpaCompliant: true,
          'data-testid': 'ferpa-input'
        };

        const principalUser = createEducationalUser({
          role: UserRole.PRINCIPAL,
          permissions: ['full_student_access'],
          student: mockStudentOver18
        });

        renderEducationalComponent(<Input {...props} />, { user: principalUser });
        const input = screen.getByTestId('ferpa-input');

        // Test educational record access validation
        expect(input).toHaveAttribute('data-ferpa-compliant', 'true');
        expect(input).toHaveAttribute('data-audit-required', 'true');

        // Test rights transfer validation for students over 18
        await user.type(input, 'academic record data');
        
        // Verify audit trail requirements
        await waitFor(() => {
          expect(screen.getByText(/access logged for compliance/i)).toBeInTheDocument();
        });

        // Check directory information opt-out capabilities
        expect(input).toHaveAttribute('data-directory-info-controlled', 'true');
      });
    });

    describe('when validating grade level constraints', () => {
      it('should validate grade level constraints', async () => {
        // Arrange
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          validation: [
            {
              type: 'pattern',
              value: '^(Pre-K|K|[1-9]|1[0-2])$',
              message: 'Invalid grade level'
            }
          ],
          'data-testid': 'grade-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('grade-input');

        // Test valid grade levels (Pre-K through 12)
        const validGrades = ['Pre-K', 'K', '1', '5', '9', '12'];
        for (const grade of validGrades) {
          await user.clear(input);
          await user.type(input, grade);
          await expectEducationalValidation(input, 'valid');
        }

        // Test invalid grade levels
        const invalidGrades = ['13', 'PK', 'Kindergarten', '0', '-1'];
        for (const grade of invalidGrades) {
          await user.clear(input);
          await user.type(input, grade);
          await expectEducationalValidation(input, 'invalid');
        }
      });
    });
  });

  /**
   * Test Suite: Real-Time Validation and Performance
   * Tests debounced validation, performance optimization, and user experience
   * during rapid input changes in educational contexts.
   */
  describe('Real-Time Validation and Performance', () => {
    describe('when performing debounced real-time validation', () => {
      it('should perform debounced real-time validation', async () => {
        // Arrange
        const user = userEvent.setup();
        const mockValidation = jest.fn();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          onValidation: mockValidation,
          debounceMs: EDUCATIONAL_INPUT_TEST_CONFIG.debounceDelay,
          realTimeValidation: true,
          'data-testid': 'debounced-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('debounced-input');

        // Act - Type rapidly and verify debouncing behavior
        await user.type(input, 'test', { delay: 50 }); // Type quickly

        // Assert - Check validation only triggers after debounce delay
        expect(mockValidation).not.toHaveBeenCalled(); // Should not be called immediately

        // Wait for debounce delay
        await waitFor(
          () => {
            expect(mockValidation).toHaveBeenCalledTimes(1);
          },
          { timeout: EDUCATIONAL_INPUT_TEST_CONFIG.debounceDelay + 100 }
        );
      });
    });

    describe('when showing validation feedback immediately on errors', () => {
      it('should show validation feedback immediately on errors', async () => {
        // Arrange
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          validation: [
            {
              type: 'required',
              message: 'This field is required'
            },
            {
              type: 'email',
              message: 'Please enter a valid email address'
            }
          ],
          'data-testid': 'immediate-validation-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('immediate-validation-input');

        // Act - Enter invalid data in validated input
        await user.type(input, 'invalid-email');
        await user.tab(); // Trigger blur event

        // Assert - Verify error messages appear promptly
        await waitFor(() => {
          expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
        });

        // Test error clearing when input becomes valid
        await user.clear(input);
        await user.type(input, 'valid@example.com');
        
        await waitFor(() => {
          expect(screen.queryByText(/please enter a valid email address/i)).not.toBeInTheDocument();
        });
      });
    });

    describe('when handling validation for large datasets', () => {
      it('should handle validation for large datasets', async () => {
        // Arrange - Simulate large class roster scenario
        const startTime = performance.now();
        const largeDataset = Array.from({ length: 1000 }, (_, i) => ({
          studentId: `STU${String(i).padStart(6, '0')}`,
          name: `Student ${i}`
        }));

        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          dataSource: largeDataset,
          validation: [
            {
              type: 'custom',
              validator: (value: string) => {
                // Simulate complex validation against large dataset
                return largeDataset.some(student => student.studentId === value);
              },
              message: 'Student ID not found in roster'
            }
          ],
          'data-testid': 'large-dataset-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('large-dataset-input');

        // Act - Test validation with large class rosters
        const user = userEvent.setup();
        await user.type(input, 'STU000500'); // Valid ID in middle of dataset

        // Assert - Verify performance with bulk student data
        const endTime = performance.now();
        const executionTime = endTime - startTime;
        expect(executionTime).toBeLessThan(1000); // Should complete within 1 second

        // Check memory usage during extensive validation
        const memoryInfo = (performance as any).memory;
        if (memoryInfo) {
          expect(memoryInfo.usedJSHeapSize).toBeLessThan(50 * 1024 * 1024); // Less than 50MB
        }

        await expectEducationalValidation(input, 'valid');
      });
    });

    describe('when optimizing validation for educational contexts', () => {
      it('should optimize validation for educational contexts', async () => {
        // Test student context validation performance
        const studentProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          'data-testid': 'student-context-input'
        };

        const startTime = performance.now();
        renderEducationalComponent(<Input {...studentProps} />);
        const endTime = performance.now();

        expect(endTime - startTime).toBeLessThan(100); // Should render quickly

        // Test supply context validation efficiency
        const supplyProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'supply',
          'data-testid': 'supply-context-input'
        };

        const supplyStartTime = performance.now();
        renderEducationalComponent(<Input {...supplyProps} />);
        const supplyEndTime = performance.now();

        expect(supplyEndTime - supplyStartTime).toBeLessThan(100);
      });
    });
  });

  /**
   * Test Suite: Accessibility and WCAG 2.1 AA Compliance
   * Comprehensive accessibility testing ensuring WCAG 2.1 AA compliance and 
   * inclusive educational design for diverse learning environments.
   */
  describe('Accessibility and WCAG 2.1 AA Compliance', () => {
    describe('when meeting WCAG 2.1 AA color contrast requirements', () => {
      it('should meet WCAG 2.1 AA color contrast requirements', async () => {
        // Arrange
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          label: 'Student Name',
          'data-testid': 'contrast-input'
        };

        // Act
        const { container } = renderEducationalComponent(<Input {...props} />);

        // Assert - Verify 4.5:1 minimum contrast ratio for normal text
        const results = await validateEducationalAccessibility(container);
        expect(results.violations.filter(v => v.id === 'color-contrast')).toHaveLength(0);

        // Test contrast in error states
        const errorProps: InputProps = {
          ...props,
          error: 'This field has an error',
          'data-testid': 'error-contrast-input'
        };

        const { container: errorContainer } = renderEducationalComponent(<Input {...errorProps} />);
        const errorResults = await validateEducationalAccessibility(errorContainer);
        expect(errorResults.violations.filter(v => v.id === 'color-contrast')).toHaveLength(0);

        // Test focus indicators
        const input = screen.getByTestId('contrast-input');
        fireEvent.focus(input);
        
        const focusResults = await validateEducationalAccessibility(errorContainer);
        expect(focusResults.violations.filter(v => v.id === 'focus-order-semantics')).toHaveLength(0);
      });
    });

    describe('when supporting complete keyboard navigation', () => {
      it('should support complete keyboard navigation', async () => {
        // Arrange
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          label: 'Accessible Input',
          'data-testid': 'keyboard-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('keyboard-input');

        // Act & Assert - Navigate to input using Tab key
        await user.tab();
        expect(input).toHaveFocus();

        // Test keyboard input and editing functionality
        await user.keyboard('Hello World');
        expect(input).toHaveValue('Hello World');

        // Test selection and editing
        await user.keyboard('{Control>}a{/Control}'); // Select all
        await user.keyboard('New Text');
        expect(input).toHaveValue('New Text');

        // Test Escape key behavior
        await user.keyboard('{Escape}');
        // Should maintain focus but potentially clear validation messages
        expect(input).toHaveFocus();

        // Test keyboard shortcuts for educational workflows
        await user.keyboard('{Control>}s{/Control}'); // Save shortcut
        // Should trigger any save handlers if implemented
      });
    });

    describe('when providing comprehensive screen reader support', () => {
      it('should provide comprehensive screen reader support', async () => {
        // Arrange
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          label: 'Student Information',
          description: 'Enter the student\'s full legal name',
          required: true,
          'data-testid': 'screen-reader-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('screen-reader-input');

        // Assert - Verify ARIA labels and descriptions
        expect(input).toHaveAttribute('aria-label');
        expect(input).toHaveAttribute('aria-describedby');
        expect(input).toHaveAttribute('aria-required', 'true');

        // Test screen reader announcements for validation
        const errorProps: InputProps = {
          ...props,
          error: 'Student name is required',
          'data-testid': 'screen-reader-error-input'
        };

        renderEducationalComponent(<Input {...errorProps} />);
        const errorInput = screen.getByTestId('screen-reader-error-input');
        
        expect(errorInput).toHaveAttribute('aria-invalid', 'true');
        expect(errorInput).toHaveAttribute('aria-describedby');

        // Check role attributes and accessibility properties
        expect(errorInput).toHaveAttribute('role', 'textbox');

        // Validate educational context in screen reader output
        if (props.educationalContext) {
          expect(errorInput).toHaveAttribute('aria-label', expect.stringContaining('student'));
        }
      });
    });

    describe('when supporting assistive technology integration', () => {
      it('should support assistive technology integration', async () => {
        // Arrange
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          label: 'Assistive Technology Test',
          'data-testid': 'assistive-tech-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('assistive-tech-input');

        // Assert - Test voice input compatibility (mock speech recognition)
        Object.defineProperty(window, 'SpeechRecognition', {
          writable: true,
          value: jest.fn().mockImplementation(() => ({
            start: jest.fn(),
            stop: jest.fn(),
            addEventListener: jest.fn()
          }))
        });

        expect(input).toHaveAttribute('data-speech-input-compatible', 'true');

        // Test switch navigation support
        expect(input).toHaveAttribute('tabindex', '0');

        // Test compatibility with magnification software
        expect(input).not.toHaveStyle('user-select: none');
        expect(input).not.toHaveStyle('pointer-events: none');
      });
    });

    describe('when meeting touch target size requirements', () => {
      it('should meet touch target size requirements', async () => {
        // Arrange
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          label: 'Touch Target Test',
          'data-testid': 'touch-target-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('touch-target-input');

        // Assert - Verify input touch target meets 44px minimum
        const inputStyles = getComputedStyle(input);
        const minHeight = parseInt(inputStyles.minHeight) || parseInt(inputStyles.height);
        const padding = parseInt(inputStyles.paddingTop) + parseInt(inputStyles.paddingBottom);
        const totalHeight = minHeight + padding;

        expect(totalHeight).toBeGreaterThanOrEqual(ACCESSIBILITY_TEST_THRESHOLDS.touchTargetSize);

        // Test touch interaction simulation
        const user = userEvent.setup();
        await user.pointer({ target: input, keys: '[TouchA]' });
        expect(input).toHaveFocus();

        // Check spacing between interactive elements
        const inputRect = input.getBoundingClientRect();
        expect(inputRect.width).toBeGreaterThanOrEqual(ACCESSIBILITY_TEST_THRESHOLDS.touchTargetSize);
        expect(inputRect.height).toBeGreaterThanOrEqual(ACCESSIBILITY_TEST_THRESHOLDS.touchTargetSize);
      });
    });
  });

  /**
   * Test Suite: Mobile-First Responsive Design
   * Tests responsive design adaptation for diverse educational device environments,
   * from smartphones to tablets used in classrooms.
   */
  describe('Mobile-First Responsive Design', () => {
    // Helper function to simulate different viewport sizes
    const simulateViewport = (width: number, height: number) => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: width,
      });
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: height,
      });
      window.dispatchEvent(new Event('resize'));
    };

    describe('when adapting to mobile screen sizes', () => {
      it('should adapt to mobile screen sizes', async () => {
        // Arrange - Test mobile viewport (320-768px)
        simulateViewport(375, 667); // iPhone SE dimensions
        
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          label: 'Mobile Responsive Input',
          'data-testid': 'mobile-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('mobile-input');

        // Assert - Verify touch-friendly input sizing and spacing
        const inputStyles = getComputedStyle(input);
        expect(parseInt(inputStyles.height) || parseInt(inputStyles.minHeight)).toBeGreaterThanOrEqual(44);
        expect(parseInt(inputStyles.padding)).toBeGreaterThanOrEqual(12);

        // Test mobile keyboard integration
        fireEvent.focus(input);
        expect(input).toHaveAttribute('inputmode');

        // Verify mobile-specific educational workflows
        expect(input).toHaveAttribute('data-mobile-optimized', 'true');

        // Test different mobile breakpoints
        simulateViewport(320, 568); // Small mobile
        await waitFor(() => {
          const updatedStyles = getComputedStyle(input);
          expect(updatedStyles.fontSize).toBe('16px'); // Prevent zoom on iOS
        });

        simulateViewport(414, 896); // Large mobile
        await waitFor(() => {
          const updatedStyles = getComputedStyle(input);
          expect(parseInt(updatedStyles.width)).toBeGreaterThan(0);
        });
      });
    });

    describe('when optimizing for tablet educational environments', () => {
      it('should optimize for tablet educational environments', async () => {
        // Arrange - Test tablet viewport (768-1024px)
        simulateViewport(768, 1024); // iPad dimensions
        
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          label: 'Tablet Optimized Input',
          'data-testid': 'tablet-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('tablet-input');

        // Assert - Verify split-screen compatibility
        const inputRect = input.getBoundingClientRect();
        expect(inputRect.width).toBeLessThanOrEqual(window.innerWidth / 2); // Should fit in split screen

        // Test stylus input support
        const user = userEvent.setup();
        await user.pointer({
          target: input,
          keys: '[TouchA]',
          pointerType: 'pen'
        });
        expect(input).toHaveFocus();

        // Test landscape orientation
        simulateViewport(1024, 768); // Landscape tablet
        await waitFor(() => {
          const landscapeStyles = getComputedStyle(input);
          expect(landscapeStyles.display).not.toBe('none');
        });

        // Test portrait orientation
        simulateViewport(768, 1024); // Portrait tablet
        await waitFor(() => {
          const portraitStyles = getComputedStyle(input);
          expect(portraitStyles.display).not.toBe('none');
        });
      });
    });

    describe('when maintaining functionality across device types', () => {
      it('should maintain functionality across device types', async () => {
        const user = userEvent.setup();
        const mockOnChange = jest.fn();
        const props: InputProps = {
          value: '',
          onChange: mockOnChange,
          educationalContext: 'student',
          validation: [
            {
              type: 'required',
              message: 'This field is required'
            }
          ],
          'data-testid': 'cross-device-input'
        };

        // Test on mobile
        simulateViewport(375, 667);
        renderEducationalComponent(<Input {...props} />);
        let input = screen.getByTestId('cross-device-input');
        
        await user.type(input, 'Mobile Test');
        expect(mockOnChange).toHaveBeenCalled();
        await expectEducationalValidation(input, 'valid');

        // Test on tablet
        simulateViewport(768, 1024);
        await user.clear(input);
        await user.type(input, 'Tablet Test');
        expect(mockOnChange).toHaveBeenCalled();
        await expectEducationalValidation(input, 'valid');

        // Test on desktop
        simulateViewport(1920, 1080);
        await user.clear(input);
        await user.type(input, 'Desktop Test');
        expect(mockOnChange).toHaveBeenCalled();
        await expectEducationalValidation(input, 'valid');

        // Verify performance consistency across platforms
        const performanceEntries = performance.getEntriesByType('measure');
        expect(performanceEntries.length).toBeGreaterThan(0);
      });
    });

    describe('when handling device-specific input methods', () => {
      it('should handle device-specific input methods', async () => {
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'supply',
          label: 'Multi-Input Method Test',
          'data-testid': 'input-methods-test'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('input-methods-test');

        // Test voice input on supported devices
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
          expect(input).toHaveAttribute('data-voice-input-supported', 'true');
        }

        // Test handwriting recognition on compatible tablets
        expect(input).toHaveAttribute('data-handwriting-supported', 'true');

        // Test camera input for photo documentation (supply context)
        if (props.educationalContext === 'supply') {
          expect(input).toHaveAttribute('data-camera-input-supported', 'true');
        }

        // Mock barcode scanning integration
        const mockBarcodeScanner = jest.fn();
        Object.defineProperty(window, 'BarcodeDetector', {
          writable: true,
          value: jest.fn().mockImplementation(() => ({
            detect: mockBarcodeScanner
          }))
        });

        if (window.BarcodeDetector) {
          expect(input).toHaveAttribute('data-barcode-supported', 'true');
        }
      });
    });
  });

  /**
   * Test Suite: Offline-First PWA Capabilities
   * Tests comprehensive offline functionality including local validation, 
   * sync queuing, and conflict resolution for educational data continuity.
   */
  describe('Offline-First PWA Capabilities', () => {
    describe('when functioning completely offline', () => {
      it('should function completely offline', async () => {
        // Arrange - Simulate network disconnection
        Object.defineProperty(navigator, 'onLine', {
          writable: true,
          value: false
        });

        const user = userEvent.setup();
        const mockOnChange = jest.fn();
        const props: InputProps = {
          value: '',
          onChange: mockOnChange,
          educationalContext: 'student',
          validation: [
            {
              type: 'required',
              message: 'Student name is required'
            }
          ],
          'data-testid': 'offline-input'
        };

        // Act - Test input functionality without network
        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('offline-input');

        await user.type(input, 'Offline Student Name');

        // Assert - Verify local validation continues to work
        expect(mockOnChange).toHaveBeenCalled();
        await expectEducationalValidation(input, 'valid');
        
        // Check offline indicators and user feedback
        await expectOfflineCapability(input, 'functional');
        expect(screen.getByText(/offline mode/i)).toBeInTheDocument();
      });
    });

    describe('when queuing operations for background sync', () => {
      it('should queue operations for background sync', async () => {
        // Arrange - Simulate offline environment
        Object.defineProperty(navigator, 'onLine', {
          writable: true,
          value: false
        });

        const user = userEvent.setup();
        const mockOnChange = jest.fn();
        const props: InputProps = {
          value: '',
          onChange: mockOnChange,
          educationalContext: 'student',
          'data-testid': 'sync-queue-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('sync-queue-input');

        // Act - Perform input operations while offline
        await user.type(input, 'Queued Student Data');
        fireEvent.blur(input); // Trigger save operation

        // Assert - Verify operations are queued for sync
        await waitFor(() => {
          expect(screen.getByText(/queued for sync/i)).toBeInTheDocument();
        });

        // Test sync queue management and prioritization
        const queueStatus = await expectOfflineCapability(input, 'queued');
        expect(queueStatus.priority).toBe('high'); // Educational data should be high priority

        // Check educational operation priority handling
        expect(queueStatus.operationType).toMatch(/student_data|educational_record/);
      });
    });

    describe('when handling sync conflicts gracefully', () => {
      it('should handle sync conflicts gracefully', async () => {
        // Arrange - Create conflicting data scenarios
        const user = userEvent.setup();
        const conflictScenario = {
          localValue: 'Local Student Name',
          serverValue: 'Server Student Name',
          lastModified: {
            local: new Date('2024-01-15T10:00:00Z'),
            server: new Date('2024-01-15T11:00:00Z')
          }
        };

        const props: InputProps = {
          value: conflictScenario.localValue,
          onChange: jest.fn(),
          educationalContext: 'student',
          conflictResolution: 'server-wins',
          'data-testid': 'conflict-input'
        };

        // Mock network coming back online
        Object.defineProperty(navigator, 'onLine', {
          writable: true,
          value: true
        });

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('conflict-input');

        // Act - Simulate sync conflict detection
        fireEvent(input, new CustomEvent('syncConflict', {
          detail: conflictScenario
        }));

        // Assert - Test conflict detection and resolution
        await waitFor(() => {
          expect(screen.getByText(/sync conflict detected/i)).toBeInTheDocument();
        });

        // Verify educational priority conflict resolution (server wins for student data)
        await waitFor(() => {
          expect(input).toHaveValue(conflictScenario.serverValue);
        });

        // Check audit trail maintenance during conflicts
        expect(screen.getByText(/conflict resolved - audit logged/i)).toBeInTheDocument();
      });
    });

    describe('when maintaining data integrity during sync', () => {
      it('should maintain data integrity during sync', async () => {
        // Arrange
        const user = userEvent.setup();
        const props: InputProps = {
          value: 'Original Student Data',
          onChange: jest.fn(),
          educationalContext: 'student',
          'data-testid': 'integrity-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('integrity-input');

        // Simulate going offline, making changes, then coming online
        Object.defineProperty(navigator, 'onLine', { value: false });
        
        await user.clear(input);
        await user.type(input, 'Modified Offline Data');

        // Come back online
        Object.defineProperty(navigator, 'onLine', { value: true });
        window.dispatchEvent(new Event('online'));

        // Assert - Test data validation during sync operations
        await waitFor(() => {
          expect(screen.getByText(/validating sync data/i)).toBeInTheDocument();
        });

        // Verify educational compliance during sync
        await expectEducationalValidation(input, 'valid');

        // Check referential integrity maintenance
        expect(input).toHaveAttribute('data-integrity-verified', 'true');

        // Validate audit trail completeness
        expect(screen.getByText(/sync audit complete/i)).toBeInTheDocument();
      });
    });

    describe('when optimizing offline storage and retrieval', () => {
      it('should optimize offline storage and retrieval', async () => {
        // Arrange - Test IndexedDB storage optimization
        const largeDataSet = Array.from({ length: 100 }, (_, i) => ({
          studentId: `STU${String(i).padStart(6, '0')}`,
          name: `Student ${i}`,
          data: 'Large amount of student data '.repeat(10)
        }));

        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          dataSource: largeDataSet,
          educationalContext: 'student',
          'data-testid': 'storage-optimization-input'
        };

        const startTime = performance.now();
        renderEducationalComponent(<Input {...props} />);
        const endTime = performance.now();

        // Assert - Verify quick data retrieval for educational workflows
        expect(endTime - startTime).toBeLessThan(500); // Should load quickly

        const input = screen.getByTestId('storage-optimization-input');

        // Test efficient data storage
        const user = userEvent.setup();
        await user.type(input, 'STU000050');
        
        // Should quickly find student in large dataset
        await waitFor(() => {
          expect(input).toHaveAttribute('data-student-found', 'true');
        }, { timeout: 1000 });

        // Check storage quota management
        if ('storage' in navigator && 'estimate' in navigator.storage) {
          const estimate = await navigator.storage.estimate();
          expect(estimate.usage).toBeDefined();
          expect(estimate.quota).toBeDefined();
        }
      });
    });
  });

  /**
   * Test Suite: Role-Based Access Control
   * Tests comprehensive role-based access control ensuring appropriate input 
   * access and validation for different educational roles and permissions.
   */
  describe('Role-Based Access Control', () => {
    describe('when restricting input based on user roles', () => {
      it('should restrict input based on user roles', async () => {
        // Test principal access to all input fields
        const principalUser = createEducationalUser({
          role: UserRole.PRINCIPAL,
          permissions: ['all_access'],
          schoolId: 'SCHOOL_001'
        });

        const principalProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          restrictedField: 'ssn',
          'data-testid': 'principal-input'
        };

        renderEducationalComponent(<Input {...principalProps} />, { user: principalUser });
        const principalInput = screen.getByTestId('principal-input');
        expect(principalInput).not.toBeDisabled();
        expect(principalInput).not.toHaveAttribute('aria-hidden');

        // Test teacher access to assigned class data only
        const teacherUser = createEducationalUser({
          role: UserRole.TEACHER,
          permissions: ['assigned_classes_only'],
          assignedClasses: ['CLASS_5A']
        });

        const teacherProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          classId: 'CLASS_5A',
          restrictedField: 'ssn',
          'data-testid': 'teacher-input'
        };

        renderEducationalComponent(<Input {...teacherProps} />, { user: teacherUser });
        const teacherInput = screen.getByTestId('teacher-input');
        
        // Should be disabled for restricted fields
        expect(teacherInput).toBeDisabled();
        expect(screen.getByText(/insufficient permissions/i)).toBeInTheDocument();

        // Test supply officer access to inventory fields
        const supplyOfficerUser = createEducationalUser({
          role: UserRole.SUPPLY_OFFICER,
          permissions: ['inventory_management'],
          department: 'supplies'
        });

        const supplyProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'supply',
          'data-testid': 'supply-input'
        };

        renderEducationalComponent(<Input {...supplyProps} />, { user: supplyOfficerUser });
        const supplyInput = screen.getByTestId('supply-input');
        expect(supplyInput).not.toBeDisabled();
      });
    });

    describe('when validating permissions for sensitive data', () => {
      it('should validate permissions for sensitive data', async () => {
        const user = userEvent.setup();

        // Test student SSN input permission validation
        const restrictedUser = createEducationalUser({
          role: UserRole.TEACHER,
          permissions: ['basic_student_access']
        });

        const ssnProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          sensitiveData: 'ssn',
          'data-testid': 'ssn-input'
        };

        renderEducationalComponent(<Input {...ssnProps} />, { user: restrictedUser });
        const ssnInput = screen.getByTestId('ssn-input');

        // Should be masked or disabled for unauthorized users
        expect(ssnInput).toHaveAttribute('type', 'password');
        expect(screen.getByText(/sensitive data requires authorization/i)).toBeInTheDocument();

        // Test authorized user access
        const authorizedUser = createEducationalUser({
          role: UserRole.PRINCIPAL,
          permissions: ['sensitive_data_access']
        });

        renderEducationalComponent(<Input {...ssnProps} />, { user: authorizedUser });
        const authorizedSsnInput = screen.getByTestId('ssn-input');
        
        await user.type(authorizedSsnInput, '123-45-6789');
        expect(authorizedSsnInput).toHaveValue('123-45-6789');

        // Verify medical information access controls
        const medicalProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          sensitiveData: 'medical',
          'data-testid': 'medical-input'
        };

        renderEducationalComponent(<Input {...medicalProps} />, { user: restrictedUser });
        expect(screen.getByText(/medical data access restricted/i)).toBeInTheDocument();
      });
    });

    describe('when enforcing educational data policies', () => {
      it('should enforce educational data policies', async () => {
        const user = userEvent.setup();

        // Test grade level assignment policy enforcement
        const teacherUser = createEducationalUser({
          role: UserRole.TEACHER,
          permissions: ['grade_assignment'],
          gradeRestriction: ['5', '6'] // Can only assign grades 5 and 6
        });

        const gradeProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          validation: [
            {
              type: 'policy',
              policy: 'grade_assignment_restriction',
              allowedValues: ['5', '6'],
              message: 'You can only assign grades 5 and 6'
            }
          ],
          'data-testid': 'grade-policy-input'
        };

        renderEducationalComponent(<Input {...gradeProps} />, { user: teacherUser });
        const gradeInput = screen.getByTestId('grade-policy-input');

        // Test allowed grade
        await user.type(gradeInput, '5');
        await expectEducationalValidation(gradeInput, 'valid');

        // Test restricted grade
        await user.clear(gradeInput);
        await user.type(gradeInput, '12');
        await expectEducationalValidation(gradeInput, 'invalid');
        expect(screen.getByText(/you can only assign grades 5 and 6/i)).toBeInTheDocument();

        // Test supply allocation policy compliance
        const supplyUser = createEducationalUser({
          role: UserRole.SUPPLY_OFFICER,
          permissions: ['supply_allocation'],
          budgetLimit: 1000
        });

        const allocationProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'supply',
          type: 'number',
          validation: [
            {
              type: 'policy',
              policy: 'budget_limit',
              maxValue: 1000,
              message: 'Allocation exceeds budget limit'
            }
          ],
          'data-testid': 'allocation-policy-input'
        };

        renderEducationalComponent(<Input {...allocationProps} />, { user: supplyUser });
        const allocationInput = screen.getByTestId('allocation-policy-input');

        await user.type(allocationInput, '1500');
        await expectEducationalValidation(allocationInput, 'invalid');
        expect(screen.getByText(/allocation exceeds budget limit/i)).toBeInTheDocument();
      });
    });

    describe('when auditing role-based access attempts', () => {
      it('should audit role-based access attempts', async () => {
        const user = userEvent.setup();
        const mockAuditLog = jest.fn();

        // Mock audit logging
        Object.defineProperty(window, 'auditLogger', {
          value: { log: mockAuditLog }
        });

        const restrictedUser = createEducationalUser({
          role: UserRole.TEACHER,
          permissions: ['basic_access'],
          userId: 'TEACHER_001'
        });

        const restrictedProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          sensitiveData: 'ssn',
          auditAccess: true,
          'data-testid': 'audited-input'
        };

        renderEducationalComponent(<Input {...restrictedProps} />, { user: restrictedUser });
        const auditedInput = screen.getByTestId('audited-input');

        // Test access attempt logging for all roles
        fireEvent.focus(auditedInput);

        expect(mockAuditLog).toHaveBeenCalledWith({
          userId: 'TEACHER_001',
          action: 'ACCESS_ATTEMPT',
          resource: 'student_sensitive_data',
          result: 'DENIED',
          timestamp: expect.any(Date)
        });

        // Test unauthorized access attempt tracking
        await user.type(auditedInput, 'unauthorized data');

        expect(mockAuditLog).toHaveBeenCalledWith({
          userId: 'TEACHER_001',
          action: 'DATA_INPUT_ATTEMPT',
          resource: 'student_sensitive_data',
          result: 'BLOCKED',
          timestamp: expect.any(Date)
        });

        // Verify audit trail completeness for compliance
        expect(mockAuditLog).toHaveBeenCalledTimes(2);

        // Test FERPA audit requirements
        expect(mockAuditLog).toHaveBeenCalledWith(
          expect.objectContaining({
            compliance: 'FERPA',
            dataType: 'student_pii'
          })
        );
      });
    });
  });

  /**
   * Test Suite: Error Handling and User Experience
   * Tests comprehensive error handling, user feedback, and graceful 
   * degradation scenarios for educational workflow continuity.
   */
  describe('Error Handling and User Experience', () => {
    describe('when handling validation errors gracefully', () => {
      it('should handle validation errors gracefully', async () => {
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          validation: [
            {
              type: 'required',
              message: 'Student name is required'
            },
            {
              type: 'minLength',
              value: 2,
              message: 'Name must be at least 2 characters'
            }
          ],
          'data-testid': 'error-handling-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('error-handling-input');

        // Test clear error message display
        await user.type(input, 'A');
        fireEvent.blur(input);

        await waitFor(() => {
          expect(screen.getByText(/name must be at least 2 characters/i)).toBeInTheDocument();
        });

        // Test error correction guidance
        expect(screen.getByText(/please enter a valid student name/i)).toBeInTheDocument();

        // Check error message accessibility
        const errorMessage = screen.getByText(/name must be at least 2 characters/i);
        expect(errorMessage).toHaveAttribute('role', 'alert');
        expect(input).toHaveAttribute('aria-describedby', expect.stringContaining(errorMessage.id));

        // Validate educational context in error messages
        expect(screen.getByText(/student name/i)).toBeInTheDocument();

        // Test error clearing
        await user.type(input, 'dam Smith');
        await waitFor(() => {
          expect(screen.queryByText(/name must be at least 2 characters/i)).not.toBeInTheDocument();
        });
      });
    });

    describe('when providing helpful user guidance', () => {
      it('should provide helpful user guidance', async () => {
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          placeholder: 'Enter student ID (e.g., STU123456)',
          helperText: 'Student ID must follow the format STU followed by 6 digits',
          validation: [
            {
              type: 'pattern',
              value: STUDENT_VALIDATION.STUDENT_ID.PATTERN.source,
              message: 'Invalid student ID format'
            }
          ],
          'data-testid': 'guidance-input'
        };

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('guidance-input');

        // Test helper text and input guidance
        expect(screen.getByText(/student id must follow the format/i)).toBeInTheDocument();

        // Verify format examples and hints
        expect(input).toHaveAttribute('placeholder', 'Enter student ID (e.g., STU123456)');

        // Test contextual help for complex fields
        fireEvent.focus(input);
        expect(screen.getByText(/format: stu followed by 6 digits/i)).toBeInTheDocument();

        // Test auto-completion hints
        await user.type(input, 'STU');
        await waitFor(() => {
          expect(screen.getByText(/continue typing 6 digits/i)).toBeInTheDocument();
        });

        // Test validation feedback during typing
        await user.type(input, '123456');
        await waitFor(() => {
          expect(screen.getByText(/valid student id format/i)).toBeInTheDocument();
        });
      });
    });

    describe('when handling network errors elegantly', () => {
      it('should handle network errors elegantly', async () => {
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          remoteValidation: true,
          'data-testid': 'network-error-input'
        };

        // Mock network failure
        const originalFetch = global.fetch;
        global.fetch = jest.fn(() => Promise.reject(new Error('Network error')));

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('network-error-input');

        // Test sync failure error handling
        await user.type(input, 'Test Student');
        fireEvent.blur(input);

        await waitFor(() => {
          expect(screen.getByText(/network error - using offline validation/i)).toBeInTheDocument();
        });

        // Test network timeout graceful degradation
        global.fetch = jest.fn(() => new Promise((resolve) => {
          setTimeout(() => resolve({
            ok: false,
            status: 408,
            statusText: 'Request Timeout'
          } as Response), 100);
        }));

        await user.clear(input);
        await user.type(input, 'Timeout Test');
        fireEvent.blur(input);

        await waitFor(() => {
          expect(screen.getByText(/request timeout - using local validation/i)).toBeInTheDocument();
        });

        // Test retry mechanisms for failed operations
        expect(screen.getByText(/will retry when connection improves/i)).toBeInTheDocument();

        // Test user notification for network issues
        expect(screen.getByRole('alert')).toHaveTextContent(/network connectivity issues/i);

        // Restore original fetch
        global.fetch = originalFetch;
      });
    });

    describe('when maintaining user experience during errors', () => {
      it('should maintain user experience during errors', async () => {
        const user = userEvent.setup();
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          fallbackValidation: true,
          'data-testid': 'ux-error-input'
        };

        // Mock external validation service failure
        const mockValidationService = jest.fn(() => {
          throw new Error('Validation service unavailable');
        });

        renderEducationalComponent(<Input {...props} />, {
          validationService: mockValidationService
        });
        const input = screen.getByTestId('ux-error-input');

        // Test continued local functionality during network errors
        await user.type(input, 'Student Name');
        expect(input).toHaveValue('Student Name');

        // Verify graceful handling of validation service failures
        fireEvent.blur(input);
        await waitFor(() => {
          expect(screen.getByText(/using offline validation/i)).toBeInTheDocument();
        });

        // Check fallback validation when external services unavailable
        expect(input).toHaveAttribute('data-validation-mode', 'offline');

        // Test optimistic UI during error recovery
        await user.type(input, ' Jr.');
        expect(input).toHaveValue('Student Name Jr.'); // UI responds immediately

        // Mock service recovery
        mockValidationService.mockReturnValue({ valid: true });
        
        // Simulate network recovery
        window.dispatchEvent(new Event('online'));
        
        await waitFor(() => {
          expect(screen.getByText(/validation service restored/i)).toBeInTheDocument();
        });

        // Verify seamless transition back to normal operation
        expect(input).toHaveAttribute('data-validation-mode', 'online');
      });
    });
  });

  /**
   * Test Suite: Performance and Optimization
   * Tests input component performance, memory usage, and optimization 
   * for diverse educational environments and device capabilities.
   */
  describe('Performance and Optimization', () => {
    describe('when optimizing rendering performance', () => {
      it('should optimize rendering performance', async () => {
        // Measure initial render time performance
        const startTime = performance.now();
        
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          'data-testid': 'performance-input'
        };

        renderEducationalComponent(<Input {...props} />);
        
        const endTime = performance.now();
        const renderTime = endTime - startTime;

        // Assert render time is under 100ms
        expect(renderTime).toBeLessThan(100);

        // Test re-render optimization during validation
        const reRenderStart = performance.now();
        const input = screen.getByTestId('performance-input');
        
        const user = userEvent.setup();
        await user.type(input, 'Performance Test');
        
        const reRenderEnd = performance.now();
        const reRenderTime = reRenderEnd - reRenderStart;

        expect(reRenderTime).toBeLessThan(50); // Re-renders should be faster

        // Verify memory usage efficiency
        if ('memory' in performance) {
          const memoryInfo = (performance as any).memory;
          expect(memoryInfo.usedJSHeapSize).toBeLessThan(10 * 1024 * 1024); // Less than 10MB
        }
      });
    });

    describe('when handling large datasets efficiently', () => {
      it('should handle large datasets efficiently', async () => {
        // Create large dataset (1000+ student records)
        const largeDataset = Array.from({ length: 1500 }, (_, i) => ({
          studentId: `STU${String(i).padStart(6, '0')}`,
          name: `Student ${i}`,
          grade: Math.floor(Math.random() * 12) + 1
        }));

        const startTime = performance.now();
        
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          dataSource: largeDataset,
          searchable: true,
          'data-testid': 'large-dataset-input'
        };

        renderEducationalComponent(<Input {...props} />);
        
        const endTime = performance.now();
        const loadTime = endTime - startTime;

        // Test performance with 1000+ student records
        expect(loadTime).toBeLessThan(1000); // Should load within 1 second

        const user = userEvent.setup();
        const input = screen.getByTestId('large-dataset-input');

        // Test efficient filtering and search capabilities
        const searchStart = performance.now();
        await user.type(input, 'STU001');
        
        // Verify quick search in large dataset
        await waitFor(() => {
          expect(screen.getByText(/student 1/i)).toBeInTheDocument();
        }, { timeout: 500 });

        const searchEnd = performance.now();
        expect(searchEnd - searchStart).toBeLessThan(200);

        // Check memory management with large datasets
        if ('memory' in performance) {
          const memoryAfterSearch = (performance as any).memory;
          expect(memoryAfterSearch.usedJSHeapSize).toBeLessThan(50 * 1024 * 1024);
        }

        // Test responsive performance during data operations
        const operationStart = performance.now();
        fireEvent.change(input, { target: { value: 'STU001500' } });
        const operationEnd = performance.now();

        expect(operationEnd - operationStart).toBeLessThan(100);
      });
    });

    describe('when optimizing for low-end devices', () => {
      it('should optimize for low-end devices', async () => {
        // Simulate low-memory device constraints
        Object.defineProperty(navigator, 'deviceMemory', {
          value: 1, // 1GB RAM device
          writable: false
        });

        Object.defineProperty(navigator, 'hardwareConcurrency', {
          value: 2, // Dual-core processor
          writable: false
        });

        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          optimizeForLowEnd: true,
          'data-testid': 'low-end-input'
        };

        const startTime = performance.now();
        renderEducationalComponent(<Input {...props} />);
        const endTime = performance.now();

        // Test performance on low-memory devices
        expect(endTime - startTime).toBeLessThan(200);

        const input = screen.getByTestId('low-end-input');
        
        // Verify functionality on older tablets
        expect(input).toHaveAttribute('data-optimized', 'true');

        // Check battery usage optimization (mock battery API)
        Object.defineProperty(navigator, 'getBattery', {
          value: jest.fn(() => Promise.resolve({
            level: 0.3, // 30% battery
            charging: false
          }))
        });

        if ('getBattery' in navigator) {
          const battery = await (navigator as any).getBattery();
          if (battery.level < 0.5) {
            expect(input).toHaveAttribute('data-power-saving', 'true');
          }
        }

        // Test performance in slow network conditions
        Object.defineProperty(navigator, 'connection', {
          value: {
            effectiveType: '2g',
            downlink: 0.1
          }
        });

        const user = userEvent.setup({ delay: 100 }); // Slower interactions
        await user.type(input, 'Low End Test');
        
        expect(input).toHaveValue('Low End Test');
        expect(input).toHaveAttribute('data-network-optimized', 'true');
      });
    });

    describe('when meeting PWA performance standards', () => {
      it('should meet PWA performance standards', async () => {
        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          'data-testid': 'pwa-performance-input'
        };

        // Measure First Contentful Paint (FCP) performance
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry) => {
            if (entry.name === 'first-contentful-paint') {
              expect(entry.startTime).toBeLessThan(1800); // Under 1.8s for educational target
            }
          });
        });
        observer.observe({ entryTypes: ['paint'] });

        renderEducationalComponent(<Input {...props} />);
        const input = screen.getByTestId('pwa-performance-input');

        // Test Time to Interactive (TTI) optimization
        const interactionStart = performance.now();
        const user = userEvent.setup();
        await user.click(input);
        const interactionEnd = performance.now();

        expect(interactionEnd - interactionStart).toBeLessThan(100); // Interactive within 100ms

        // Verify Cumulative Layout Shift (CLS) stability
        // Mock layout shift detection
        let cumulativeShift = 0;
        const layoutObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            if (entry.entryType === 'layout-shift') {
              cumulativeShift += (entry as any).value;
            }
          });
        });
        layoutObserver.observe({ entryTypes: ['layout-shift'] });

        // Trigger potential layout changes
        await user.type(input, 'PWA Performance Test');
        
        // CLS should be minimal for good UX
        expect(cumulativeShift).toBeLessThan(0.1);

        // Test Largest Contentful Paint (LCP) metrics
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          if (lastEntry.entryType === 'largest-contentful-paint') {
            expect(lastEntry.startTime).toBeLessThan(2500); // Under 2.5s
          }
        });
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

        observer.disconnect();
        layoutObserver.disconnect();
        lcpObserver.disconnect();
      });
    });
  });

  /**
   * Test Suite: Educational Context Integration  
   * Tests integration with various educational contexts and workflow-specific
   * requirements for comprehensive school management functionality.
   */
  describe('Educational Context Integration', () => {
    describe('when integrating with student enrollment workflows', () => {
      it('should integrate with student enrollment workflows', async () => {
        const user = userEvent.setup();
        const mockOnEnrollment = jest.fn();
        
        const enrollmentTest = createEducationalFormTest({
          workflow: 'student_enrollment',
          context: 'student',
          onComplete: mockOnEnrollment
        });

        const props: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'student',
          workflowIntegration: 'enrollment',
          studentData: mockStudentElementary,
          'data-testid': 'enrollment-input'
        };

        renderEducationalComponent(<Input {...props} />, { 
          testEnvironment: enrollmentTest.environment 
        });
        const input = screen.getByTestId('enrollment-input');

        // Test student profile data input and validation
        await user.type(input, mockStudentElementary.firstName);
        await expectEducationalValidation(input, 'valid');

        // Verify guardian information input handling
        const guardianProps: InputProps = {
          ...props,
          educationalContext: 'student',
          dataType: 'guardian_contact',
          'data-testid': 'guardian-input'
        };

        renderEducationalComponent(<Input {...guardianProps} />);
        const guardianInput = screen.getByTestId('guardian-input');
        
        await user.type(guardianInput, mockStudentElementary.guardianPhone);
        expect(guardianInput).toHaveValue(mockStudentElementary.guardianPhone);

        // Check enrollment document upload integration
        expect(input).toHaveAttribute('data-document-upload', 'supported');

        // Validate enrollment status workflow integration
        fireEvent.blur(input);
        await waitFor(() => {
          expect(screen.getByText(/enrollment progress updated/i)).toBeInTheDocument();
        });

        expect(mockOnEnrollment).toHaveBeenCalledWith({
          step: 'student_info_complete',
          progress: expect.any(Number)
        });
      });
    });

    describe('when supporting staff management workflows', () => {
      it('should support staff management workflows', async () => {
        const user = userEvent.setup();
        const staffUser = createEducationalUser({
          role: UserRole.PRINCIPAL,
          permissions: ['staff_management']
        });

        const staffProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'staff',
          workflowIntegration: 'staff_management',
          'data-testid': 'staff-input'
        };

        renderEducationalComponent(<Input {...staffProps} />, { user: staffUser });
        const input = screen.getByTestId('staff-input');

        // Test staff profile creation and management
        await user.type(input, 'John Doe Teacher');
        await expectEducationalValidation(input, 'valid');

        // Verify role assignment input validation
        const roleProps: InputProps = {
          ...staffProps,
          dataType: 'role_assignment',
          validation: [
            {
              type: 'custom',
              validator: (value: string) => ['teacher', 'administrator', 'support'].includes(value.toLowerCase()),
              message: 'Invalid staff role'
            }
          ],
          'data-testid': 'role-input'
        };

        renderEducationalComponent(<Input {...roleProps} />);
        const roleInput = screen.getByTestId('role-input');

        await user.type(roleInput, 'teacher');
        await expectEducationalValidation(roleInput, 'valid');

        // Check certification and qualification input
        expect(input).toHaveAttribute('data-certification-required', 'true');

        // Validate performance evaluation input handling
        const evalProps: InputProps = {
          ...staffProps,
          dataType: 'performance_evaluation',
          'data-testid': 'evaluation-input'
        };

        renderEducationalComponent(<Input {...evalProps} />);
        const evalInput = screen.getByTestId('evaluation-input');
        expect(evalInput).toHaveAttribute('data-evaluation-period', expect.any(String));
      });
    });

    describe('when integrating with supply management workflows', () => {
      it('should integrate with supply management workflows', async () => {
        const user = userEvent.setup();
        const supplyOfficer = createEducationalUser({
          role: UserRole.SUPPLY_OFFICER,
          permissions: ['supply_management']
        });

        const supplyProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'supply',
          workflowIntegration: 'supply_management',
          'data-testid': 'supply-item-input'
        };

        renderEducationalComponent(<Input {...supplyProps} />, { user: supplyOfficer });
        const input = screen.getByTestId('supply-item-input');

        // Test supply item input and categorization
        await user.type(input, 'Classroom Whiteboard');
        await expectEducationalValidation(input, 'valid');

        // Verify quantity and condition input validation
        const quantityProps: InputProps = {
          ...supplyProps,
          type: 'number',
          dataType: 'quantity',
          validation: [
            {
              type: 'min',
              value: 1,
              message: 'Quantity must be at least 1'
            }
          ],
          'data-testid': 'quantity-input'
        };

        renderEducationalComponent(<Input {...quantityProps} />);
        const quantityInput = screen.getByTestId('quantity-input');

        await user.type(quantityInput, '5');
        await expectEducationalValidation(quantityInput, 'valid');

        // Check allocation and distribution input handling
        const allocationProps: InputProps = {
          ...supplyProps,
          dataType: 'allocation',
          'data-testid': 'allocation-input'
        };

        renderEducationalComponent(<Input {...allocationProps} />);
        const allocationInput = screen.getByTestId('allocation-input');
        expect(allocationInput).toHaveAttribute('data-allocation-tracking', 'enabled');

        // Validate audit trail input for supply transactions
        expect(input).toHaveAttribute('data-audit-trail', 'required');
        fireEvent.blur(input);
        
        await waitFor(() => {
          expect(screen.getByText(/supply transaction logged/i)).toBeInTheDocument();
        });
      });
    });

    describe('when supporting infrastructure management workflows', () => {
      it('should support infrastructure management workflows', async () => {
        const user = userEvent.setup();
        const adminUser = createEducationalUser({
          role: UserRole.PRINCIPAL,
          permissions: ['infrastructure_management']
        });

        const infraProps: InputProps = {
          value: '',
          onChange: jest.fn(),
          educationalContext: 'infrastructure',
          workflowIntegration: 'infrastructure_management',
          'data-testid': 'facility-input'
        };

        renderEducationalComponent(<Input {...infraProps} />, { user: adminUser });
        const input = screen.getByTestId('facility-input');

        // Test facility information input and validation
        await user.type(input, 'Main Building - Classroom 101');
        await expectEducationalValidation(input, 'valid');

        // Verify condition assessment input handling
        const conditionProps: InputProps = {
          ...infraProps,
          dataType: 'condition_assessment',
          validation: [
            {
              type: 'custom',
              validator: (value: string) => ['excellent', 'good', 'fair', 'poor', 'critical'].includes(value.toLowerCase()),
              message: 'Invalid condition rating'
            }
          ],
          'data-testid': 'condition-input'
        };

        renderEducationalComponent(<Input {...conditionProps} />);
        const conditionInput = screen.getByTestId('condition-input');

        await user.type(conditionInput, 'good');
        await expectEducationalValidation(conditionInput, 'valid');

        // Check maintenance request input integration
        const maintenanceProps: InputProps = {
          ...infraProps,
          dataType: 'maintenance_request',
          'data-testid': 'maintenance-input'
        };

        renderEducationalComponent(<Input {...maintenanceProps} />);
        const maintenanceInput = screen.getByTestId('maintenance-input');
        expect(maintenanceInput).toHaveAttribute('data-priority-assignment', 'enabled');

        // Test GPS coordinate input and validation
        const gpsProps: InputProps = {
          ...infraProps,
          dataType: 'gps_coordinates',
          validation: [
            {
              type: 'pattern',
              value: '^-?([1-8]?[1-9]|[1-9]0)\\.{1}\\d{1,6}$', // Latitude pattern
              message: 'Invalid GPS coordinates'
            }
          ],
          'data-testid': 'gps-input'
        };

        renderEducationalComponent(<Input {...gpsProps} />);
        const gpsInput = screen.getByTestId('gps-input');

        await user.type(gpsInput, '40.712776');
        await expectEducationalValidation(gpsInput, 'valid');

        // Validate infrastructure documentation requirements
        expect(input).toHaveAttribute('data-documentation-required', 'true');
        expect(input).toHaveAttribute('data-photo-upload', 'supported');
      });
    });
  });
});