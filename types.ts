
export enum FileCategory {
  DOCUMENTS = 'Documents',
  IMAGES = 'Images',
  VIDEOS = 'Videos',
  AUDIO = 'Audio',
  ARCHIVES = 'Archives',
  EXECUTABLES = 'Executables',
  OTHERS = 'Others',
}

export type LogType = 'FS_INIT' | 'IO_READ' | 'FS_CREATE' | 'FS_DELETE' | 'HASH_MATCH' | 'GC_RUN' | 'HEALTH_CHECK';

export interface FileMetadata {
  id: string;
  name: string;
  extension: string;
  mimeType: string;
  size: number; // in bytes
  createdAt: number; // timestamp
  lastAccessed: number; // timestamp
  hash: string;
  category: FileCategory;
  isDuplicate?: boolean;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  type: LogType;
  message: string;
  details?: string;
}

export interface StorageStats {
  totalFiles: number;
  totalSize: number;
  duplicateCount: number;
  duplicateSize: number;
  optimizationScore: number;
  categoryStats: Record<FileCategory, { count: number; size: number }>;
}
