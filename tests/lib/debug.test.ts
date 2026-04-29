import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { debugLog, debugError, debugWarn, debugDebug } from '@/lib/debug';

describe('Debug Utilities', () => {
  let consoleLogSpy: any;
  let consoleErrorSpy: any;
  let consoleWarnSpy: any;
  let consoleDebugSpy: any;

  beforeEach(() => {
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleDebugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debugLog should be callable without errors', () => {
    expect(() => {
      debugLog('test message');
      debugLog('message', 123, { key: 'value' });
    }).not.toThrow();
  });

  it('debugError should always log in production mode', () => {
    // In test/production environment (NODE_ENV !== 'development')
    debugError('error message');

    expect(consoleErrorSpy).toHaveBeenCalledWith('An error occurred');
  });

  it('debugWarn should be callable without errors', () => {
    expect(() => {
      debugWarn('warning message');
    }).not.toThrow();
  });

  it('debugDebug should be callable without errors', () => {
    expect(() => {
      debugDebug('debug message');
    }).not.toThrow();
  });

  it('should export all debug functions', () => {
    expect(debugLog).toBeDefined();
    expect(debugError).toBeDefined();
    expect(debugWarn).toBeDefined();
    expect(debugDebug).toBeDefined();

    expect(typeof debugLog).toBe('function');
    expect(typeof debugError).toBe('function');
    expect(typeof debugWarn).toBe('function');
    expect(typeof debugDebug).toBe('function');
  });
});
