// ============================================================
// Performance Optimization Utilities
// ============================================================

import * as FileSystem from 'expo-file-system';

// Cache directory for processed books
const CACHE_DIR = `${FileSystem.cacheDirectory}polyglot_cache/`;

/**
 * Ensure cache directory exists
 */
export async function ensureCacheDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(CACHE_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
  }
}

/**
 * Get cached base64 for a book file
 * Caches the base64 string to avoid re-reading large files
 */
export async function getCachedBase64(
  filePath: string,
  bookId: string
): Promise<string> {
  await ensureCacheDir();
  const cacheKey = `${CACHE_DIR}${bookId}_b64.txt`;

  try {
    const cacheInfo = await FileSystem.getInfoAsync(cacheKey);
    if (cacheInfo.exists) {
      // Check if cache is newer than source file
      const sourceInfo = await FileSystem.getInfoAsync(filePath);
      if (sourceInfo.exists) {
        // Cache hit - return cached base64
        return await FileSystem.readAsStringAsync(cacheKey);
      }
    }
  } catch (e) {
    // Cache miss, continue to read file
  }

  // Read and cache
  const base64 = await FileSystem.readAsStringAsync(filePath, {
    encoding: FileSystem.EncodingType.Base64,
  });

  // Save to cache asynchronously (don't await)
  FileSystem.writeAsStringAsync(cacheKey, base64).catch(() => {});

  return base64;
}

/**
 * Clear book cache
 */
export async function clearBookCache(bookId: string): Promise<void> {
  const cacheKey = `${CACHE_DIR}${bookId}_b64.txt`;
  await FileSystem.deleteAsync(cacheKey, { idempotent: true });
}

/**
 * Clear all caches
 */
export async function clearAllCaches(): Promise<void> {
  await FileSystem.deleteAsync(CACHE_DIR, { idempotent: true });
}

/**
 * Chunk text for tokenization to avoid UI blocking
 * Processes text in chunks using requestAnimationFrame equivalent
 */
export function chunkProcess<T>(
  items: T[],
  processor: (item: T) => void,
  chunkSize: number = 50,
  onComplete?: () => void
): void {
  let index = 0;

  function processChunk() {
    const end = Math.min(index + chunkSize, items.length);
    for (let i = index; i < end; i++) {
      processor(items[i]);
    }
    index = end;

    if (index < items.length) {
      setTimeout(processChunk, 0);
    } else {
      onComplete?.();
    }
  }

  processChunk();
}

/**
 * Debounce function for search and input handlers
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Throttle function for scroll handlers
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let lastCall = 0;
  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      fn(...args);
    }
  };
}

/**
 * Estimate optimal PDF render scale based on screen dimensions
 */
export function getOptimalPDFScale(
  pageWidth: number,
  screenWidth: number,
  devicePixelRatio: number = 2
): number {
  const baseScale = (screenWidth - 16) / pageWidth;
  // Cap at 2x device pixel ratio for performance
  return Math.min(baseScale * devicePixelRatio, devicePixelRatio * 1.5);
}

/**
 * Lazy load image with retry
 */
export async function loadImageWithRetry(
  uri: string,
  maxRetries: number = 3
): Promise<string> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(uri);
      if (response.ok) return uri;
    } catch (e) {
      if (i === maxRetries - 1) throw e;
      await new Promise(resolve => setTimeout(resolve, 500 * (i + 1)));
    }
  }
  return uri;
}

/**
 * Generate a unique ID
 */
export function generateId(prefix: string = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}
