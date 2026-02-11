
import { FileMetadata, FileCategory, SystemLog, LogType } from '../types';
import { CATEGORY_MAP, MIME_TO_CATEGORY } from '../constants';

/**
 * OS Internal Mapping: File System Engine
 * Functions as the kernel layer for disk I/O and File Control Block (FCB) management.
 */

export const generateId = () => Math.random().toString(36).substring(2, 15);

export const getCategory = (filename: string, mimeType: string): FileCategory => {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (MIME_TO_CATEGORY[mimeType]) return MIME_TO_CATEGORY[mimeType];
  return CATEGORY_MAP[ext] || FileCategory.OTHERS;
};

// Simulation of SHA-256 for browser-side hashing
export const computeHash = async (file: File | string): Promise<string> => {
  if (typeof file === 'string') {
    // For manual text input, we simulate a hash based on the string content
    const msgUint8 = new TextEncoder().encode(file + Date.now());
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } else {
    // For real files
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
};

export const createLog = (type: LogType, message: string, details?: string): SystemLog => ({
  id: generateId(),
  timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
  type,
  message,
  details
});

export const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
