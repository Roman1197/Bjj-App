/** One place for colors and spacing so screens stay consistent as the app grows. */
export const colors = {
  bg: '#0B0B0F',
  surface: '#15151C',
  surfaceAlt: '#1E1E28',
  text: '#F4F4F6',
  textMuted: '#9A9AA8',
  border: '#2A2A36',
  accent: '#D7263D', // mat red
  gold: '#E0B44A', // early access / elite
  success: '#3FBF7F',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/**
 * Minimum size for anything tappable. Apple asks for 44pt, Material for 48dp; 44 is the floor.
 * Rendering the screens showed segmented controls and the assignment "Done" button at 31px —
 * fine with a mouse, a miss with a thumb on a gym floor.
 */
export const TAP_TARGET = 44;
export const radius = { sm: 8, md: 12, lg: 20 } as const;
