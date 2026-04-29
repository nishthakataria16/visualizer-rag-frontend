/**
 * Debug utilities for development-only logging
 * All debug statements are automatically removed in production builds
 */

const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * Development-only console.log
 * Automatically removed in production
 */
export const debugLog = (...args: unknown[]): void => {
  if (isDevelopment) {
    console.log(...args);
  }
};

/**
 * Development-only console.error
 * Always logged but with dev prefix in development
 */
export const debugError = (...args: unknown[]): void => {
  if (isDevelopment) {
    console.error('[DEV]', ...args);
  } else {
    // In production, still log errors but without details
    console.error('An error occurred');
  }
};

/**
 * Development-only console.warn
 */
export const debugWarn = (...args: unknown[]): void => {
  if (isDevelopment) {
    console.warn('[DEV]', ...args);
  }
};

/**
 * Development-only console.debug
 */
export const debugDebug = (...args: unknown[]): void => {
  if (isDevelopment) {
    console.debug(...args);
  }
};
