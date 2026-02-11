
import { FileCategory } from './types';

export const CATEGORY_MAP: Record<string, FileCategory> = {
  // Documents
  'pdf': FileCategory.DOCUMENTS,
  'docx': FileCategory.DOCUMENTS,
  'doc': FileCategory.DOCUMENTS,
  'txt': FileCategory.DOCUMENTS,
  'ppt': FileCategory.DOCUMENTS,
  'pptx': FileCategory.DOCUMENTS,
  'xls': FileCategory.DOCUMENTS,
  'xlsx': FileCategory.DOCUMENTS,
  'md': FileCategory.DOCUMENTS,
  // Images
  'jpg': FileCategory.IMAGES,
  'jpeg': FileCategory.IMAGES,
  'png': FileCategory.IMAGES,
  'webp': FileCategory.IMAGES,
  'svg': FileCategory.IMAGES,
  'gif': FileCategory.IMAGES,
  // Videos
  'mp4': FileCategory.VIDEOS,
  'mkv': FileCategory.VIDEOS,
  'avi': FileCategory.VIDEOS,
  'mov': FileCategory.VIDEOS,
  // Audio
  'mp3': FileCategory.AUDIO,
  'wav': FileCategory.AUDIO,
  'flac': FileCategory.AUDIO,
  'ogg': FileCategory.AUDIO,
  // Archives
  'zip': FileCategory.ARCHIVES,
  'rar': FileCategory.ARCHIVES,
  '7z': FileCategory.ARCHIVES,
  'tar': FileCategory.ARCHIVES,
  'gz': FileCategory.ARCHIVES,
  // Executables
  'exe': FileCategory.EXECUTABLES,
  'sh': FileCategory.EXECUTABLES,
  'bat': FileCategory.EXECUTABLES,
  'app': FileCategory.EXECUTABLES,
};

export const MIME_TO_CATEGORY: Record<string, FileCategory> = {
  'application/pdf': FileCategory.DOCUMENTS,
  'text/plain': FileCategory.DOCUMENTS,
  'image/jpeg': FileCategory.IMAGES,
  'image/png': FileCategory.IMAGES,
  'image/webp': FileCategory.IMAGES,
  'video/mp4': FileCategory.VIDEOS,
  'audio/mpeg': FileCategory.AUDIO,
  'application/zip': FileCategory.ARCHIVES,
  'application/x-executable': FileCategory.EXECUTABLES,
};

export const INITIAL_STORAGE_CAPACITY = 1024 * 1024 * 500; // 500MB simulation
