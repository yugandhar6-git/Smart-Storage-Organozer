
import { FileMetadata, StorageStats, FileCategory } from '../types';

/**
 * OS Internal Mapping: Storage Optimization & Analytics
 * Logic for calculating disk usage, duplicate waste, and optimization scores.
 */

export const calculateStorageStats = (files: FileMetadata[]): StorageStats => {
  const initialCategoryStats: Record<FileCategory, { count: number; size: number }> = {
    [FileCategory.DOCUMENTS]: { count: 0, size: 0 },
    [FileCategory.IMAGES]: { count: 0, size: 0 },
    [FileCategory.VIDEOS]: { count: 0, size: 0 },
    [FileCategory.AUDIO]: { count: 0, size: 0 },
    [FileCategory.ARCHIVES]: { count: 0, size: 0 },
    [FileCategory.EXECUTABLES]: { count: 0, size: 0 },
    [FileCategory.OTHERS]: { count: 0, size: 0 },
  };

  const totalFiles = files.length;
  const totalSize = files.reduce((acc, f) => acc + f.size, 0);

  // Group by hash to identify duplicates
  const hashGroups: Record<string, FileMetadata[]> = {};
  files.forEach(f => {
    if (!hashGroups[f.hash]) hashGroups[f.hash] = [];
    hashGroups[f.hash].push(f);
  });

  let duplicateCount = 0;
  let duplicateSize = 0;

  Object.values(hashGroups).forEach(group => {
    if (group.length > 1) {
      // The first one is the "canonical", the rest are duplicates
      duplicateCount += group.length - 1;
      duplicateSize += group.slice(1).reduce((acc, f) => acc + f.size, 0);
    }
  });

  const categoryStats = files.reduce((acc, f) => {
    acc[f.category].count++;
    acc[f.category].size += f.size;
    return acc;
  }, initialCategoryStats);

  // Optimization Score calculation
  // 100 base, minus penalty for duplicates (max 40) and "bloat" (large files)
  const duplicatePenalty = Math.min((duplicateSize / (totalSize || 1)) * 100, 40);
  const fragmentationPenalty = totalFiles > 100 ? 5 : 0;
  const optimizationScore = Math.max(0, Math.floor(100 - duplicatePenalty - fragmentationPenalty));

  return {
    totalFiles,
    totalSize,
    duplicateCount,
    duplicateSize,
    optimizationScore,
    categoryStats,
  };
};
