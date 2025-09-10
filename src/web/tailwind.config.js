// TailwindCSS 3.4+ configuration for School Management System Progressive Web Application
// Implements educational design system with offline-first PWA styling, role-based theming,
// WCAG 2.1 AA accessibility compliance, and responsive breakpoints for educational devices

/** @type {import('tailwindcss').Config} */
module.exports = {
  // Content sources for CSS purging - covers all React components, pages, and utilities
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    './public/index.html',
    './src/pages/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
    './src/routing/**/*.{js,ts,jsx,tsx}',
    './src/contexts/**/*.{js,ts,jsx,tsx}',
    './src/hooks/**/*.{js,ts,jsx,tsx}'
  ],

  // Enable class-based dark mode for educational themes
  darkMode: 'class',

  theme: {
    extend: {
      // Educational color palette with WCAG 2.1 AA compliance (4.5:1 contrast ratios)
      colors: {
        // Primary Trust Blue - Professional educational branding
        primary: {
          50: '#E3F2FD',   // Light background tints
          100: '#BBDEFB',   // Hover states
          200: '#90CAF9',   // Disabled states
          300: '#64B5F6',   // Subtle accents
          400: '#42A5F5',   // Interactive elements
          500: '#1976D2',   // Primary brand color - Trust Blue
          600: '#1565C0',   // Active states
          700: '#0D47A1',   // High contrast elements
          800: '#0A3D91',   // Dark theme primary
          900: '#062E6F',   // Darkest shade
          DEFAULT: '#1976D2' // Default primary reference
        },

        // Secondary Achievement Green - Success and growth indicators
        secondary: {
          50: '#E8F5E8',    // Success background
          100: '#C8E6C9',   // Light success states
          200: '#A5D6A7',   // Success hover
          300: '#81C784',   // Success active
          400: '#66BB6A',   // Success interactive
          500: '#388E3C',   // Achievement Green
          600: '#2E7D32',   // Success emphasis
          700: '#1B5E20',   // Dark success
          800: '#145017',   // High contrast success
          900: '#0D3E0E',   // Darkest success
          DEFAULT: '#388E3C'
        },

        // Accent Orange - Attention and highlight elements
        accent: {
          50: '#FFF8E1',    // Light accent background
          100: '#FFECB3',   // Accent tints
          200: '#FFE082',   // Accent hover
          300: '#FFD54F',   // Accent active
          400: '#FFCA28',   // Accent interactive
          500: '#F57C00',   // Primary accent orange
          600: '#FB8C00',   // Accent emphasis
          700: '#EF6C00',   // Strong accent
          800: '#E65100',   // High contrast accent
          900: '#BF360C',   // Darkest accent
          DEFAULT: '#F57C00'
        },

        // Error Red - Critical alerts and validation errors
        error: {
          50: '#FFEBEE',    // Error background
          100: '#FFCDD2',   // Light error
          200: '#EF9A9A',   // Error hover
          300: '#E57373',   // Error active
          400: '#EF5350',   // Error interactive
          500: '#D32F2F',   // Primary error red
          600: '#C62828',   // Error emphasis
          700: '#B71C1C',   // Strong error
          800: '#AD1C1C',   // High contrast error
          900: '#8B0000',   // Darkest error
          DEFAULT: '#D32F2F'
        },

        // Success Green - Confirmation and completion states
        success: {
          50: '#E8F5E8',    // Success background
          100: '#C8E6C9',   // Light success
          200: '#A5D6A7',   // Success hover
          300: '#81C784',   // Success active
          400: '#66BB6A',   // Success interactive
          500: '#4CAF50',   // Primary success green
          600: '#43A047',   // Success emphasis
          700: '#388E3C',   // Strong success
          800: '#2E7D32',   // High contrast success
          900: '#1B5E20',   // Darkest success
          DEFAULT: '#4CAF50'
        },

        // Warning Orange - Caution and attention states
        warning: {
          50: '#FFF8E1',    // Warning background
          100: '#FFECB3',   // Light warning
          200: '#FFE082',   // Warning hover
          300: '#FFD54F',   // Warning active
          400: '#FFCA28',   // Warning interactive
          500: '#FFC107',   // Primary warning amber
          600: '#FFB300',   // Warning emphasis
          700: '#FFA000',   // Strong warning
          800: '#FF8F00',   // High contrast warning
          900: '#FF6F00',   // Darkest warning
          DEFAULT: '#FFC107'
        },

        // Info Blue - Informational content and help text
        info: {
          50: '#E3F2FD',    // Info background
          100: '#BBDEFB',   // Light info
          200: '#90CAF9',   // Info hover
          300: '#64B5F6',   // Info active
          400: '#42A5F5',   // Info interactive
          500: '#2196F3',   // Primary info blue
          600: '#1E88E5',   // Info emphasis
          700: '#1976D2',   // Strong info
          800: '#1565C0',   // High contrast info
          900: '#0D47A1',   // Darkest info
          DEFAULT: '#2196F3'
        },

        // Role-based educational theming for different user types
        educational: {
          // Principal interface - Purple accent for administrative authority
          principal: {
            50: '#F3E5F5',   // Principal light background
            500: '#6A1B9A',  // Principal primary color
            600: '#4A148C',  // Principal emphasis
            DEFAULT: '#6A1B9A'
          },
          // Teacher interface - Teal accent for educational leadership
          teacher: {
            50: '#E0F2F1',   // Teacher light background
            500: '#00838F',  // Teacher primary color
            600: '#006064',  // Teacher emphasis
            DEFAULT: '#00838F'
          },
          // Supply Officer interface - Green accent for resource management
          supply: {
            50: '#F1F8E9',   // Supply light background
            500: '#689F38',  // Supply primary color
            600: '#558B2F',  // Supply emphasis
            DEFAULT: '#689F38'
          },
          // District Administrator interface - Orange accent for district oversight
          district: {
            50: '#FFF8E1',   // District light background
            500: '#FF8F00',  // District primary color
            600: '#F57C00',  // District emphasis
            DEFAULT: '#FF8F00'
          }
        },

        // Neutral grays for professional educational interface
        neutral: {
          50: '#FAFAFA',    // Lightest background
          100: '#F5F5F5',   // Background surfaces
          200: '#EEEEEE',   // Border colors
          300: '#E0E0E0',   // Dividers
          400: '#BDBDBD',   // Disabled text
          500: '#9E9E9E',   // Secondary text
          600: '#757575',   // Primary text light
          700: '#616161',   // Primary text
          800: '#424242',   // Emphasis text
          900: '#212121',   // Highest contrast text
          DEFAULT: '#616161'
        }
      },

      // Educational spacing system using 8-point grid for consistent layouts
      spacing: {
        'xs': '4px',      // Tight spacing for compact elements
        'sm': '8px',      // Standard small spacing
        'md': '16px',     // Medium spacing for components
        'lg': '24px',     // Large spacing for sections
        'xl': '32px',     // Extra large spacing
        '2xl': '48px',    // Section spacing
        '3xl': '64px',    // Major section breaks
        '4xl': '80px',    // Large layout spacing
        '5xl': '96px',    // Extra large layouts
        '6xl': '128px',   // Maximum spacing
        
        // PWA safe area insets for standalone mode and notched devices
        'safe-top': 'env(safe-area-inset-top)',
        'safe-right': 'env(safe-area-inset-right)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
        'safe-left': 'env(safe-area-inset-left)'
      },

      // Typography system optimized for educational content readability
      fontSize: {
        'xs': ['12px', { lineHeight: '16px' }],    // Small captions, metadata
        'sm': ['14px', { lineHeight: '20px' }],    // Form labels, secondary text
        'base': ['16px', { lineHeight: '24px' }],  // Body text, optimal reading size
        'lg': ['18px', { lineHeight: '28px' }],    // Emphasized body text
        'xl': ['20px', { lineHeight: '28px' }],    // Large body text
        '2xl': ['24px', { lineHeight: '32px' }],   // Section headings
        '3xl': ['30px', { lineHeight: '36px' }],   // Page headings
        '4xl': ['36px', { lineHeight: '40px' }],   // Large headings
        '5xl': ['48px', { lineHeight: '52px' }],   // Display headings
        '6xl': ['60px', { lineHeight: '64px' }]    // Hero headings
      },

      // Educational font stack prioritizing system fonts for performance
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Oxygen',
          'Ubuntu',
          'Cantarell',
          'Open Sans',
          'Helvetica Neue',
          'sans-serif'
        ],
        mono: [
          'SF Mono',
          'Monaco',
          'Inconsolata',
          'Roboto Mono',
          'Source Code Pro',
          'monospace'
        ]
      },

      // Responsive breakpoints optimized for educational device ecosystem
      screens: {
        'xs': '320px',    // Small smartphones - students and parents
        'sm': '640px',    // Large smartphones and small tablets
        'md': '768px',    // Standard tablets used in classrooms
        'lg': '1024px',   // Laptops and desktop computers in offices
        'xl': '1280px',   // Large desktop monitors in administration
        '2xl': '1536px',  // Ultra-wide displays and interactive whiteboards
        
        // Custom educational device breakpoints
        'tablet': '768px',   // Tablet devices commonly used by teachers
        'laptop': '1024px',  // Laptop devices in administrative offices
        'desktop': '1280px'  // Desktop computers in principal offices
      },

      // Border radius system for modern, friendly educational interface
      borderRadius: {
        'none': '0',
        'sm': '4px',      // Small elements like buttons, inputs
        'DEFAULT': '8px', // Standard component radius
        'md': '12px',     // Medium components like cards
        'lg': '16px',     // Large components like modals
        'xl': '24px',     // Extra large components
        '2xl': '32px',    // Hero elements
        'full': '9999px'  // Circular elements
      },

      // Educational shadow system for depth and focus
      boxShadow: {
        'sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'DEFAULT': '0 2px 4px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        'md': '0 4px 8px 0 rgba(0, 0, 0, 0.12), 0 2px 4px 0 rgba(0, 0, 0, 0.08)',
        'lg': '0 8px 16px 0 rgba(0, 0, 0, 0.15), 0 4px 8px 0 rgba(0, 0, 0, 0.10)',
        'xl': '0 16px 32px 0 rgba(0, 0, 0, 0.18), 0 8px 16px 0 rgba(0, 0, 0, 0.12)',
        
        // Educational-specific shadows
        'educational': '0 2px 8px 0 rgba(25, 118, 210, 0.1)',  // Trust blue tint
        'focus': '0 0 0 3px rgba(25, 118, 210, 0.2)'           // Accessibility focus ring
      },

      // Animation system for educational micro-interactions
      animation: {
        'spin-slow': 'spin 3s linear infinite',                    // Slow loading indicators
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite', // Gentle attention
        'bounce-gentle': 'bounce 2s infinite',                     // Friendly notifications
        'fade-in': 'fadeIn 0.3s ease-in-out',                     // Content transitions
        'slide-up': 'slideUp 0.3s ease-out',                      // Modal entrances
        'slide-down': 'slideDown 0.3s ease-out'                   // Dropdown menus
      },

      // Custom keyframes for educational animations
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        },
        slideDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        }
      },

      // Z-index scale for educational interface layering
      zIndex: {
        'dropdown': '1000',      // Dropdown menus
        'sticky': '1020',        // Sticky navigation
        'fixed': '1030',         // Fixed positioning
        'modal-backdrop': '1040', // Modal backdrops
        'modal': '1050',         // Modal dialogs
        'popover': '1060',       // Popovers and tooltips
        'tooltip': '1070'        // Highest priority tooltips
      }
    }
  },

  plugins: [
    // TailwindCSS Forms plugin for enhanced educational form styling
    require('@tailwindcss/forms')({
      strategy: 'class' // Use .form-* classes for controlled styling
    }),
    
    // Typography plugin for educational content and reports
    require('@tailwindcss/typography'),
    
    // Aspect ratio utilities for educational media content
    require('@tailwindcss/aspect-ratio'),
    
    // Custom plugin for educational utilities and components
    function({ addUtilities, addComponents, theme }) {
      // Educational role-based styling utilities
      addUtilities({
        // Principal interface styling with purple accent
        '.edu-principal': {
          '--tw-bg-opacity': '1',
          backgroundColor: 'rgb(106 27 154 / var(--tw-bg-opacity))',
          '--tw-text-opacity': '1',
          color: 'rgb(255 255 255 / var(--tw-text-opacity))'
        },
        
        // Teacher interface styling with teal accent
        '.edu-teacher': {
          '--tw-bg-opacity': '1',
          backgroundColor: 'rgb(0 131 143 / var(--tw-bg-opacity))',
          '--tw-text-opacity': '1',
          color: 'rgb(255 255 255 / var(--tw-text-opacity))'
        },
        
        // Supply officer interface styling with green accent
        '.edu-supply': {
          '--tw-bg-opacity': '1',
          backgroundColor: 'rgb(104 159 56 / var(--tw-bg-opacity))',
          '--tw-text-opacity': '1',
          color: 'rgb(255 255 255 / var(--tw-text-opacity))'
        },
        
        // District admin interface styling with orange accent
        '.edu-district': {
          '--tw-bg-opacity': '1',
          backgroundColor: 'rgb(255 143 0 / var(--tw-bg-opacity))',
          '--tw-text-opacity': '1',
          color: 'rgb(255 255 255 / var(--tw-text-opacity))'
        }
      });

      // Accessibility utilities for WCAG 2.1 AA compliance
      addUtilities({
        // Minimum 44px touch target for educational accessibility
        '.edu-touch-target': {
          minWidth: '44px',
          minHeight: '44px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center'
        },
        
        // Educational focus ring with brand color and high visibility
        '.edu-focus-ring': {
          '&:focus': {
            outline: '2px solid',
            outlineColor: theme('colors.primary.500'),
            outlineOffset: '2px'
          }
        },
        
        // Screen reader only content for accessibility
        '.edu-sr-only': {
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: '0',
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          borderWidth: '0'
        },
        
        // Skip navigation link for keyboard users
        '.edu-skip-link': {
          position: 'absolute',
          top: '-40px',
          left: '6px',
          zIndex: '1000',
          padding: '8px',
          backgroundColor: theme('colors.primary.600'),
          color: theme('colors.white'),
          textDecoration: 'none',
          borderRadius: '4px',
          '&:focus': {
            top: '6px'
          }
        }
      });

      // PWA-specific utilities for offline and standalone mode
      addUtilities({
        // PWA safe area utilities for notched devices
        '.pwa-safe-area': {
          paddingTop: 'env(safe-area-inset-top)',
          paddingRight: 'env(safe-area-inset-right)',
          paddingBottom: 'env(safe-area-inset-bottom)',
          paddingLeft: 'env(safe-area-inset-left)'
        },
        
        // Offline mode styling indicators
        '.pwa-offline': {
          position: 'relative',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: '0',
            right: '0',
            width: '8px',
            height: '8px',
            backgroundColor: theme('colors.warning.500'),
            borderRadius: '50%',
            zIndex: '10'
          }
        },
        
        // Sync status indicators for background operations
        '.pwa-sync': {
          position: 'relative',
          '&.syncing::after': {
            content: '""',
            position: 'absolute',
            top: '50%',
            right: '-24px',
            width: '16px',
            height: '16px',
            border: '2px solid',
            borderColor: `${theme('colors.primary.200')} ${theme('colors.primary.200')} ${theme('colors.primary.500')} ${theme('colors.primary.500')}`,
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            transform: 'translateY(-50%)'
          }
        },
        
        // Installation prompt styling for PWA features
        '.pwa-install': {
          backgroundColor: theme('colors.primary.600'),
          color: theme('colors.white'),
          padding: '12px 24px',
          borderRadius: theme('borderRadius.lg'),
          border: 'none',
          cursor: 'pointer',
          fontSize: theme('fontSize.sm[0]'),
          fontWeight: '500',
          transition: 'all 0.2s ease',
          '&:hover': {
            backgroundColor: theme('colors.primary.700'),
            transform: 'translateY(-1px)',
            boxShadow: theme('boxShadow.md')
          }
        }
      });

      // Educational component base styles
      addComponents({
        // Educational card component with professional styling
        '.edu-card': {
          backgroundColor: theme('colors.white'),
          borderRadius: theme('borderRadius.lg'),
          boxShadow: theme('boxShadow.sm'),
          padding: theme('spacing.md'),
          border: `1px solid ${theme('colors.neutral.200')}`,
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: theme('boxShadow.md'),
            borderColor: theme('colors.primary.200')
          }
        },
        
        // Educational form styling with validation states
        '.edu-form': {
          '& .form-input': {
            borderRadius: theme('borderRadius.sm'),
            borderColor: theme('colors.neutral.300'),
            fontSize: theme('fontSize.base[0]'),
            lineHeight: theme('fontSize.base[1].lineHeight'),
            '&:focus': {
              borderColor: theme('colors.primary.500'),
              boxShadow: theme('boxShadow.focus')
            },
            '&.error': {
              borderColor: theme('colors.error.500'),
              boxShadow: `0 0 0 1px ${theme('colors.error.500')}`
            },
            '&.success': {
              borderColor: theme('colors.success.500'),
              boxShadow: `0 0 0 1px ${theme('colors.success.500')}`
            }
          },
          '& .form-label': {
            fontSize: theme('fontSize.sm[0]'),
            fontWeight: '500',
            color: theme('colors.neutral.700'),
            marginBottom: theme('spacing.xs')
          }
        },
        
        // Educational button component with accessibility
        '.edu-button': {
          minHeight: '44px',
          padding: `${theme('spacing.sm')} ${theme('spacing.md')}`,
          borderRadius: theme('borderRadius.sm'),
          fontSize: theme('fontSize.base[0]'),
          fontWeight: '500',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          textDecoration: 'none',
          '&:focus': {
            outline: `2px solid ${theme('colors.primary.500')}`,
            outlineOffset: '2px'
          },
          '&.primary': {
            backgroundColor: theme('colors.primary.600'),
            color: theme('colors.white'),
            '&:hover': {
              backgroundColor: theme('colors.primary.700')
            }
          },
          '&.secondary': {
            backgroundColor: theme('colors.neutral.100'),
            color: theme('colors.neutral.700'),
            border: `1px solid ${theme('colors.neutral.300')}`,
            '&:hover': {
              backgroundColor: theme('colors.neutral.200')
            }
          }
        },
        
        // Educational navigation styling with role-based theming
        '.edu-nav': {
          backgroundColor: theme('colors.white'),
          borderBottom: `1px solid ${theme('colors.neutral.200')}`,
          padding: `${theme('spacing.sm')} ${theme('spacing.md')}`,
          '& .nav-item': {
            padding: `${theme('spacing.xs')} ${theme('spacing.sm')}`,
            borderRadius: theme('borderRadius.sm'),
            color: theme('colors.neutral.700'),
            textDecoration: 'none',
            transition: 'all 0.2s ease',
            '&:hover': {
              backgroundColor: theme('colors.neutral.100')
            },
            '&.active': {
              backgroundColor: theme('colors.primary.50'),
              color: theme('colors.primary.600')
            }
          }
        }
      });
    }
  ]
};