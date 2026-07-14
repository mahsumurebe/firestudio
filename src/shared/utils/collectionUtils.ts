/**
 * Collection Utilities
 * Handles document filtering, sorting, and field extraction
 */

import { isFirestoreTimestamp } from './dateUtils';
import { FirestoreValue } from './firestoreUtils';

/**
 * Filter operators and their comparison functions
 */
const FILTER_COMPARATORS: Record<string, (a: FirestoreValue, b: FirestoreValue) => boolean> = {
  '==': (a, b) => compareSortableValues(a, b) === 0,
  '!=': (a, b) => compareSortableValues(a, b) !== 0,
  '<': (a, b) => compareSortableValues(a, b) < 0,
  '>': (a, b) => compareSortableValues(a, b) > 0,
  '<=': (a, b) => compareSortableValues(a, b) <= 0,
  '>=': (a, b) => compareSortableValues(a, b) >= 0,
};

export interface Document {
  id: string;
  data: Record<string, FirestoreValue>;
}

export interface Filter {
  field: string;
  operator: string;
  value: FirestoreValue;
}

export interface SortConfig {
  field: string;
  direction: 'asc' | 'desc';
}

export interface ProcessOptions {
  filters?: Filter[];
  searchText?: string;
  sortConfig?: SortConfig | SortConfig[] | null;
}

/** Convert Firestore-ish values into a comparable primitive for client-side sort/filter. */
export const toComparable = (value: FirestoreValue): number | string | boolean | null => {
  if (value == null) return null;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      const t = Date.parse(value);
      if (!isNaN(t)) return t;
    }
    return value;
  }
  if (value instanceof Date) return value.getTime();
  if (isFirestoreTimestamp(value)) {
    const seconds = value._seconds ?? value.seconds ?? 0;
    const nanos = (value as { _nanoseconds?: number; nanoseconds?: number })._nanoseconds ?? value.nanoseconds ?? 0;
    return seconds * 1000 + nanos / 1e6;
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
};

export const compareSortableValues = (a: FirestoreValue, b: FirestoreValue): number => {
  const aVal = toComparable(a);
  const bVal = toComparable(b);
  if (aVal == null && bVal == null) return 0;
  if (aVal == null) return 1;
  if (bVal == null) return -1;
  if (typeof aVal === 'number' && typeof bVal === 'number') return aVal - bVal;
  if (typeof aVal === 'boolean' && typeof bVal === 'boolean') return Number(aVal) - Number(bVal);
  return String(aVal).localeCompare(String(bVal));
};

/**
 * Extracts all unique field names from a list of documents
 */
export const extractAllFields = (documents: Document[]): string[] => {
  const fields = new Set<string>();

  documents.forEach((doc) => {
    if (doc.data) {
      Object.keys(doc.data).forEach((key) => fields.add(key));
    }
  });

  return Array.from(fields).sort();
};

/**
 * Filters documents based on an array of filter conditions
 */
export const filterDocumentsByConditions = (documents: Document[], filters: Filter[]): Document[] => {
  if (!filters || filters.length === 0) return documents;

  return documents.filter((doc) => {
    return filters.every((filter) => {
      // Skip incomplete filters
      if (!filter.field || filter.value === undefined || filter.value === '') {
        return true;
      }

      const docValue = doc.data?.[filter.field];
      let compareValue: FirestoreValue = filter.value;

      // Auto-convert filter value to number if document value is numeric
      if (typeof docValue === 'number' && typeof filter.value === 'string') {
        const parsed = parseFloat(filter.value);
        if (!isNaN(parsed)) {
          compareValue = parsed;
        }
      }

      const comparator = FILTER_COMPARATORS[filter.operator];
      return comparator ? comparator(docValue, compareValue) : true;
    });
  });
};

/**
 * Filters documents by text search across all fields
 */
export const filterDocumentsByText = (documents: Document[], searchText: string): Document[] => {
  if (!searchText || !searchText.trim()) return documents;

  const search = searchText.toLowerCase().trim();

  return documents.filter((doc) => {
    // Check document ID
    if (doc.id.toLowerCase().includes(search)) return true;

    // Check all field values
    if (doc.data) {
      for (const [key, value] of Object.entries(doc.data)) {
        const keyLower = key.toLowerCase();
        const valueLower = String(value).toLowerCase();

        if (keyLower.includes(search) || valueLower.includes(search)) {
          return true;
        }
      }
    }

    return false;
  });
};

/**
 * Sorts documents by one or more fields (stable multi-sort).
 */
export const sortDocuments = (documents: Document[], sortConfig: SortConfig | SortConfig[] | null): Document[] => {
  const levels = Array.isArray(sortConfig) ? sortConfig.filter((s) => s?.field) : sortConfig?.field ? [sortConfig] : [];
  if (levels.length === 0) return documents;

  return [...documents].sort((a, b) => {
    for (const level of levels) {
      const comparison = compareSortableValues(a.data?.[level.field], b.data?.[level.field]);
      if (comparison !== 0) {
        return level.direction === 'desc' ? -comparison : comparison;
      }
    }
    return 0;
  });
};

/**
 * Applies all filtering and sorting to documents
 */
export const processDocuments = (documents: Document[], options: ProcessOptions = {}): Document[] => {
  const { filters = [], searchText = '', sortConfig = null } = options;

  let result = documents;

  // Apply field filters
  result = filterDocumentsByConditions(result, filters);

  // Apply text search
  result = filterDocumentsByText(result, searchText);

  // Apply sorting
  result = sortDocuments(result, sortConfig);

  return result;
};

/**
 * Filters visible fields based on hidden columns configuration
 */
export const getVisibleFields = (allFields: string[], hiddenColumns: Record<string, boolean>): string[] => {
  return allFields.filter((field) => !hiddenColumns[field]);
};

/**
 * Converts documents to a JSON object keyed by document ID
 */
export const documentsToJson = (documents: Document[]): Record<string, Record<string, FirestoreValue>> => {
  const result: Record<string, Record<string, FirestoreValue>> = {};
  documents.forEach((doc) => {
    result[doc.id] = doc.data;
  });
  return result;
};

/**
 * Creates a new filter object with default values
 */
export const createEmptyFilter = (): Filter => ({
  field: '',
  operator: '==',
  value: '',
});

/**
 * Creates default sort configuration (no sort)
 */
export const createDefaultSortConfig = (): SortConfig[] => [];
