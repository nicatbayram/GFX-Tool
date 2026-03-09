import { NativeModules, Platform, PermissionsAndroid } from 'react-native';

// Error Codes
export const GFX_ERROR = {
  PERMISSION_DENIED:    'ERROR_PERMISSION_DENIED',
  DISK_FULL:            'ERROR_DISK_FULL',
  VALIDATION_FAILED:    'ERROR_VALIDATION_FAILED',
  INTEGRITY_MISMATCH:   'ERROR_INTEGRITY_MISMATCH',
  ATOMIC_SWAP_FAILED:   'ERROR_ATOMIC_SWAP_FAILED',
  IO_ERROR:             'ERROR_IO_ERROR',
  FILE_NOT_FOUND:       'ERROR_FILE_NOT_FOUND',
  UNSUPPORTED_PLATFORM: 'ERROR_UNSUPPORTED_PLATFORM',
} as const;

// User-Facing Messages
const ERROR_MESSAGES: Record<GFXErrorCode, string> = {
  [GFX_ERROR.PERMISSION_DENIED]: 'Storage permission denied. Please grant access to modify config files.',
  [GFX_ERROR.DISK_FULL]: 'Not enough storage space. Free up space and retry.',
  [GFX_ERROR.VALIDATION_FAILED]: 'One or more settings have invalid values. Check your inputs.',
  [GFX_ERROR.INTEGRITY_MISMATCH]: 'File integrity check failed. The write was aborted safely.',
  [GFX_ERROR.ATOMIC_SWAP_FAILED]: 'Failed to apply changes. Original file has been restored from backup.',
  [GFX_ERROR.IO_ERROR]: 'An unexpected I/O error occurred. Please try again.',
  [GFX_ERROR.FILE_NOT_FOUND]: 'Config file not found. Please select a valid file.',
  [GFX_ERROR.UNSUPPORTED_PLATFORM]: 'This feature is only available on Android.',
};

// Types
export type GFXErrorCode = typeof GFX_ERROR[keyof typeof GFX_ERROR];

export type GFXSettings = Record<string, string>;

export interface GFXSuccess {
  success: true;
  keysModified: string[];
}

export interface GFXFailure {
  success: false;
  code: GFXErrorCode;
  message: string;
  userMessage: string;
}

export type GFXResult = GFXSuccess | GFXFailure;

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

// Native module reference
const GFXSafeWriterNative = NativeModules.GFXSafeWriter;

/**
 * Applies GFX settings to the specified config file using atomic write operations.
 */
export function applyGfxSettings(
  fileUri: string,
  settings: GFXSettings
): Promise<GFXResult> {
  if (Platform.OS !== 'android') {
    return Promise.resolve({
      success: false,
      code: GFX_ERROR.UNSUPPORTED_PLATFORM,
      message: 'GFX Tool is only supported on Android',
      userMessage: ERROR_MESSAGES[GFX_ERROR.UNSUPPORTED_PLATFORM],
    });
  }

  if (!GFXSafeWriterNative) {
    return Promise.resolve({
      success: false,
      code: GFX_ERROR.IO_ERROR,
      message: 'Native module GFXSafeWriter is not available',
      userMessage: ERROR_MESSAGES[GFX_ERROR.IO_ERROR],
    });
  }

  // Pre-validate for instant feedback
  return validateSettings(settings).then((validation: ValidationResult): Promise<GFXResult> => {
    if (!validation.valid) {
      return Promise.resolve({
        success: false,
        code: GFX_ERROR.VALIDATION_FAILED,
        message: validation.error || 'Validation failed',
        userMessage: ERROR_MESSAGES[GFX_ERROR.VALIDATION_FAILED],
      });
    }

    // Wrap callback-based native call in a Promise
    return new Promise<GFXResult>((resolve) => {
      GFXSafeWriterNative.applyGfxSettings(
        fileUri,
        settings,
        (keysModified: string[]) => {
          resolve({
            success: true,
            keysModified: Array.isArray(keysModified) ? keysModified : [],
          });
        },
        (code: string, message: string) => {
          const errorCode = (Object.values(GFX_ERROR).includes(code as GFXErrorCode)
            ? code
            : GFX_ERROR.IO_ERROR) as GFXErrorCode;
          resolve({
            success: false,
            code: errorCode,
            message: message,
            userMessage: ERROR_MESSAGES[errorCode],
          });
        }
      );
    });
  });
}

/**
 * Validates settings against sensitive key patterns and ban-trigger guards.
 */
export function validateSettings(settings: GFXSettings): Promise<ValidationResult> {
  if (Platform.OS !== 'android' || !GFXSafeWriterNative) {
    return Promise.resolve({ valid: true });
  }

  return GFXSafeWriterNative.validateSettings(settings);
}

/**
 * Requests storage permission for file access.
 * Android 11+ uses SAF (no dangerous permission needed).
 * Android 10 and below requires READ/WRITE_EXTERNAL_STORAGE.
 */
export async function requestStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }

  // Android 11+ (API 30+): SAF doesn't need dangerous permissions
  if (Platform.Version >= 30) {
    return true;
  }

  // Android 10 and below
  try {
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    ]);

    const readGranted =
      granted[PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE] ===
      PermissionsAndroid.RESULTS.GRANTED;
    const writeGranted =
      granted[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE] ===
      PermissionsAndroid.RESULTS.GRANTED;

    return readGranted && writeGranted;
  } catch (_error: unknown) {
    return false;
  }
}
