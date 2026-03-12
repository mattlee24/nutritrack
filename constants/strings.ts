// User-facing strings (i18n-ready)
export const strings = {
  auth: {
    welcomeTitle: 'NutriTrack',
    welcomeSubtitle: 'Premium AI-powered nutrition & wellness tracking.',
    getStarted: 'Get Started',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    forgotPassword: 'Forgot password?',
    backToSignIn: 'Back to sign in',
    emailPlaceholder: 'you@example.com',
    passwordPlaceholder: '••••••••',
  },
  dashboard: {
    today: 'Today',
    macros: 'Macros',
    water: 'Water',
    meals: 'Meals',
    addWater: 'Add water',
  },
  food: {
    addFood: 'Add food',
    searchPlaceholder: 'Search foods...',
    manualEntry: 'Manual entry',
    addToLog: 'Add to log',
  },
  profile: {
    title: 'Profile',
    signOut: 'Sign out',
  },
  common: {
    loading: 'Loading...',
    error: 'Something went wrong.',
    retry: 'Retry',
  },
} as const;
