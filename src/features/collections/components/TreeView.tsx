import React, { useEffect, useState } from 'react';
import {
  Box,
  IconButton,
  Typography,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  useTheme,
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightIcon,
  Storage as CollectionIcon,
  Description as DocumentIcon,
  DeleteOutline as DeleteIcon,
} from '@mui/icons-material';
import { FirestoreValue } from '../../../shared/utils/firestoreUtils';
import { Document } from '../store/collectionSlice';

interface TreeViewProps {
  collectionPath: string;
  documents: Document[];
  expandedNodes: Record<string, boolean>;
  toggleNode: (path: string) => void;
  editingCell: { docId: string; field: string } | null;
  editValue: string;
  setEditValue: (value: string) => void;
  onCellEdit: (docId: string | null, field: string | null, value: FirestoreValue) => void;
  onCellSave: () => void;
  onCellKeyDown: (e: React.KeyboardEvent) => void;
  getType: (value: FirestoreValue) => string;
  getTypeColor: (type: string, isDark: boolean) => string;
  formatValue: (value: FirestoreValue, type: string) => string;
  onLoadSubcollections: (documentPath: string) => Promise<string[]>;
  onNavigateToCollection: (collectionPath: string) => void;
  onDeleteField?: (docId: string, fieldPath: string) => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}

const TreeView: React.FC<TreeViewProps> = ({
  collectionPath,
  documents,
  expandedNodes,
  toggleNode,
  editingCell,
  editValue,
  setEditValue,
  onCellEdit,
  onCellSave,
  onCellKeyDown,
  getType,
  getTypeColor,
  formatValue,
  onLoadSubcollections,
  onNavigateToCollection,
  onDeleteField,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [subcollectionsByDoc, setSubcollectionsByDoc] = useState<Record<string, string[]>>({});
  const [loadingSubs, setLoadingSubs] = useState<Record<string, boolean>>({});
  const loadedPathsRef = React.useRef<Set<string>>(new Set());
  const loadMoreRef = React.useRef<HTMLDivElement | null>(null);
  const scrollRootRef = React.useRef<HTMLDivElement | null>(null);

  // Lazy-load subcollections when a document node is expanded
  useEffect(() => {
    let cancelled = false;

    const loadForExpandedDocs = async () => {
      for (const doc of documents) {
        const docPath = `${collectionPath}/${doc.id}`;
        if (!expandedNodes[docPath]) continue;
        if (loadedPathsRef.current.has(docPath)) continue;
        loadedPathsRef.current.add(docPath);

        setLoadingSubs((prev) => ({ ...prev, [docPath]: true }));
        try {
          const subs = await onLoadSubcollections(docPath);
          if (!cancelled) {
            setSubcollectionsByDoc((prev) => ({ ...prev, [docPath]: subs }));
          }
        } catch {
          if (!cancelled) {
            setSubcollectionsByDoc((prev) => ({ ...prev, [docPath]: [] }));
          }
        } finally {
          if (!cancelled) {
            setLoadingSubs((prev) => ({ ...prev, [docPath]: false }));
          }
        }
      }
    };

    loadForExpandedDocs();
    return () => {
      cancelled = true;
    };
  }, [expandedNodes, documents, collectionPath, onLoadSubcollections]);

  // Reset cache when collection path changes
  useEffect(() => {
    setSubcollectionsByDoc({});
    setLoadingSubs({});
    loadedPathsRef.current = new Set();
  }, [collectionPath]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !onLoadMore || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMore) onLoadMore();
      },
      { root: scrollRootRef.current, rootMargin: '120px', threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onLoadMore, hasMore, loadingMore, documents.length]);

  const fieldPathFromNode = (docId: string | undefined, path: string): string | null => {
    if (!docId) return null;
    const prefix = `${collectionPath}/${docId}.`;
    if (path.startsWith(prefix)) return path.slice(prefix.length);
    return null;
  };

  interface TreeRowProps {
    nodeKey: string;
    value: FirestoreValue;
    path: string;
    docId?: string;
    depth?: number;
    isDoc?: boolean;
    isCollection?: boolean;
    isSubcollection?: boolean;
    targetCollectionPath?: string;
  }

  const TreeRow: React.FC<TreeRowProps> = ({
    nodeKey,
    value,
    path,
    docId,
    depth = 0,
    isDoc = false,
    isCollection = false,
    isSubcollection = false,
    targetCollectionPath,
  }) => {
    const nodeType = isCollection || isSubcollection ? 'Collection' : isDoc ? 'Document' : getType(value);
    const isExpandable = isCollection || isDoc || (!isSubcollection && (nodeType === 'Array' || nodeType === 'Map'));
    const isExpanded = expandedNodes[path];
    const displayValue = isExpandable || isSubcollection ? '' : formatValue(value, nodeType);
    const fieldPath = fieldPathFromNode(docId, path);
    const isFieldRow = !isCollection && !isDoc && !isSubcollection;
    const isEditing =
      isFieldRow && !isExpandable && editingCell?.docId === docId && editingCell?.field === (fieldPath || nodeKey);

    const handleRowClick = () => {
      if (isSubcollection && targetCollectionPath) {
        onNavigateToCollection(targetCollectionPath);
        return;
      }
      if (isExpandable) toggleNode(path);
    };

    return (
      <>
        <TableRow
          sx={{
            '&:hover': { bgcolor: 'action.hover' },
            cursor: isExpandable || isSubcollection ? 'pointer' : 'default',
          }}
        >
          <TableCell
            sx={{
              py: 0.25,
              pl: depth * 2 + 1,
              borderBottom: 1,
              borderColor: 'divider',
              color: 'text.primary',
              width: '40%',
            }}
            onClick={handleRowClick}
          >
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {isExpandable ? (
                <IconButton size="small" sx={{ p: 0, mr: 0.5, color: 'text.secondary' }}>
                  {isExpanded ? <ExpandMoreIcon sx={{ fontSize: 16 }} /> : <ChevronRightIcon sx={{ fontSize: 16 }} />}
                </IconButton>
              ) : (
                <Box sx={{ width: 20, mr: 0.5 }} />
              )}
              {(isCollection || isSubcollection) && <CollectionIcon sx={{ fontSize: 14, color: '#1976d2', mr: 0.5 }} />}
              {isDoc && <DocumentIcon sx={{ fontSize: 14, color: '#ff9800', mr: 0.5 }} />}
              <Typography
                sx={{
                  fontSize: '0.8rem',
                  color: isSubcollection ? 'primary.main' : 'text.primary',
                  textDecoration: isSubcollection ? 'underline' : 'none',
                  textUnderlineOffset: 2,
                  flex: 1,
                }}
              >
                {nodeKey}
              </Typography>
              {isFieldRow && fieldPath && onDeleteField && docId && (
                <IconButton
                  size="small"
                  title={`Delete field ${fieldPath}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteField(docId, fieldPath);
                  }}
                  sx={{
                    p: 0.25,
                    ml: 0.5,
                    color: 'text.secondary',
                    opacity: 0.7,
                    '&:hover': { opacity: 1, color: 'error.main' },
                  }}
                >
                  <DeleteIcon sx={{ fontSize: 14 }} />
                </IconButton>
              )}
            </Box>
          </TableCell>
          <TableCell sx={{ py: 0.25, borderBottom: 1, borderColor: 'divider', width: '40%' }}>
            {isFieldRow && !isExpandable ? (
              isEditing ? (
                <TextField
                  size="small"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={onCellSave}
                  onKeyDown={onCellKeyDown}
                  autoFocus
                  sx={{
                    '& .MuiInputBase-input': {
                      fontFamily: 'monospace',
                      fontSize: '0.8rem',
                      py: 0.5,
                    },
                  }}
                />
              ) : (
                <Typography
                  onClick={() => docId && onCellEdit(docId, fieldPath || nodeKey, value)}
                  sx={{
                    fontSize: '0.8rem',
                    color: getTypeColor(nodeType, isDark),
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover', borderRadius: 0.5 },
                    p: 0.5,
                  }}
                >
                  {displayValue}
                </Typography>
              )
            ) : isSubcollection ? (
              <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>Open collection</Typography>
            ) : (
              <Typography sx={{ fontSize: '0.8rem', color: 'text.primary' }}>{displayValue}</Typography>
            )}
          </TableCell>
          <TableCell sx={{ py: 0.25, borderBottom: 1, borderColor: 'divider', width: '20%' }}>
            <Typography sx={{ fontSize: '0.75rem', color: getTypeColor(nodeType, isDark) }}>{nodeType}</Typography>
          </TableCell>
        </TableRow>
        {isExpanded && (
          <>
            {isCollection &&
              documents.map((doc) => (
                <TreeRow
                  key={doc.id}
                  nodeKey={doc.id}
                  value={doc.data}
                  path={`${collectionPath}/${doc.id}`}
                  docId={doc.id}
                  isDoc
                  depth={depth + 1}
                />
              ))}

            {!isCollection && !isDoc && isExpandable && value && typeof value === 'object'
              ? Object.entries(value as Record<string, FirestoreValue>).map(([k, v]) => (
                  <TreeRow
                    key={`${path}.${k}`}
                    nodeKey={k}
                    value={v}
                    path={`${path}.${k}`}
                    docId={docId}
                    depth={depth + 1}
                  />
                ))
              : null}

            {isDoc && (
              <>
                {loadingSubs[path] && (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      sx={{ py: 0.5, pl: (depth + 1) * 2 + 1, borderBottom: 1, borderColor: 'divider' }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CircularProgress size={12} />
                        <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                          Loading subcollections…
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                )}
                {(subcollectionsByDoc[path] || []).map((subId) => (
                  <TreeRow
                    key={`${path}/${subId}`}
                    nodeKey={subId}
                    value={null}
                    path={`${path}/${subId}`}
                    depth={depth + 1}
                    isSubcollection
                    targetCollectionPath={`${path}/${subId}`}
                  />
                ))}
                {value &&
                  typeof value === 'object' &&
                  Object.entries(value as Record<string, FirestoreValue>).map(([k, v]) => (
                    <TreeRow
                      key={`${path}.${k}`}
                      nodeKey={k}
                      value={v}
                      path={`${path}.${k}`}
                      docId={docId}
                      depth={depth + 1}
                    />
                  ))}
              </>
            )}
          </>
        )}
      </>
    );
  };

  return (
    <TableContainer ref={scrollRootRef} sx={{ flexGrow: 1, overflow: 'auto' }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 600, bgcolor: 'background.default', width: '40%', color: 'text.primary' }}>
              Key
            </TableCell>
            <TableCell sx={{ fontWeight: 600, bgcolor: 'background.default', width: '40%', color: 'text.primary' }}>
              Value
            </TableCell>
            <TableCell sx={{ fontWeight: 600, bgcolor: 'background.default', width: '20%', color: 'text.primary' }}>
              Type
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TreeRow
            nodeKey={collectionPath.split('/').pop() || collectionPath}
            value={null}
            path={collectionPath}
            isCollection
            depth={0}
          />
        </TableBody>
      </Table>
      <Box ref={loadMoreRef} sx={{ py: 1, textAlign: 'center', minHeight: 28 }}>
        {loadingMore && <CircularProgress size={18} />}
        {!loadingMore && hasMore && (
          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>Scroll for more…</Typography>
        )}
        {!hasMore && documents.length > 0 && (
          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>End of results</Typography>
        )}
      </Box>
    </TableContainer>
  );
};

export default TreeView;
