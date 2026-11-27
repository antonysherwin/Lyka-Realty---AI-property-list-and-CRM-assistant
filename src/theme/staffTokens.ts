/**
 * Lyka Realty Staff Portal Design Tokens
 * Centralized color tokens for charts, canvases, and inline styling.
 * Matches CSS variables defined in src/styles/staff-portal.css.
 */

export const staffTokens = {
  // Surfaces
  bgPage: '#FFFFFF',
  bgSection: '#FAF7F9',
  bgCard: '#FFFFFF',
  bgCardHover: '#FDFBFC',
  bgSubtle: '#F6EFF4',
  border: '#EDE3EA',
  borderStrong: '#DEC9D7',

  // Typography
  textPrimary: '#2B0F22',
  textSecondary: '#6B5563',
  textMuted: '#9A8794',
  textInverse: '#FFFFFF',

  // Maroon Brand
  maroon900: '#2E0D25',
  maroon800: '#3B1230',
  maroon700: '#4E1A3D',
  maroon600: '#662450',
  maroon100: '#F3E6EE',
  maroon50: '#FAF2F7',

  // Gold Brand
  gold700: '#9B7020',
  gold600: '#B98A2E',
  gold500: '#D4A24C',
  gold400: '#E6C27A',
  gold200: '#F3DCB0',
  gold100: '#FBF3E0',
  gold50: '#FDFBF5',

  // Status & Funnel
  statusHot: '#E5484D',
  statusHotBg: '#FEECEE',
  statusHotBorder: '#FDB8BF',

  statusWarm: '#F5A524',
  statusWarmBg: '#FEF7EC',
  statusWarmBorder: '#FCE1B6',

  statusCold: '#6B8AFD',
  statusColdBg: '#EEF3FF',
  statusColdBorder: '#C8D7FE',

  statusQualified: '#1FA971',
  statusQualifiedBg: '#E8F8F0',
  statusQualifiedBorder: '#A6E8C8',

  statusOptout: '#D6336C',
  statusOptoutBg: '#FDF0F5',
  statusOptoutBorder: '#F7BFD7',

  statusBlocked: '#7A1F3D',
  statusBlockedBg: '#F8E8EE',
  statusBlockedBorder: '#E8B9C8',

  statusNoAnswer: '#8E7D8A',
  statusWrongNumber: '#B3A1AF',

  // Chart Gradients & Fills
  chartGoldGradient: ['#E6C27A', '#D4A24C'],
  chartMaroonGradient: ['#662450', '#3B1230'],
  chartQualifiedGradient: ['#34D399', '#1FA971'],
  chartHotGradient: ['#FB7185', '#E5484D'],

  // Targets
  targetLatencyLine: '#D4A24C',
  targetDurationLine: '#B98A2E',
} as const;

export type StaffTokens = typeof staffTokens;
