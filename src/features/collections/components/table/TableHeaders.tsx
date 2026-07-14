import React from 'react';
import { useTheme } from '@mui/material';
import { TableThemeColors } from '../../../../app/theme';
import { SortConfig, normalizeSortConfig } from '../../store/collectionSlice';

interface TableHeadersProps {
  visibleFields: string[];
  allSelected: boolean;
  someSelected: boolean;
  onSelectAll: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResizeStart: (e: React.MouseEvent, field: string) => void;
  onSortColumn?: (field: string, shiftKey: boolean) => void;
  sortConfig?: SortConfig[];
  cellBorder: string;
  tableColors: TableThemeColors;
}

/**
 * TableHeaders Component
 * Renders the sticky header row for the collection table
 */
const TableHeaders: React.FC<TableHeadersProps> = ({
  visibleFields,
  allSelected,
  someSelected,
  onSelectAll,
  onResizeStart,
  onSortColumn,
  sortConfig = [],
  cellBorder,
  tableColors,
}) => {
  const theme = useTheme();
  const sortLevels = normalizeSortConfig(sortConfig);

  const renderSortBadge = (field: string) => {
    const idx = sortLevels.findIndex((s) => s.field === field);
    if (idx === -1) return null;
    const level = sortLevels[idx];
    const label =
      sortLevels.length > 1
        ? `${idx + 1}${level.direction === 'asc' ? '↑' : '↓'}`
        : level.direction === 'asc'
          ? '↑'
          : '↓';
    return (
      <span
        style={{
          marginLeft: 6,
          fontSize: '0.7rem',
          fontWeight: 700,
          color: theme.palette.primary.main,
          opacity: 0.95,
        }}
      >
        {label}
      </span>
    );
  };

  return (
    <React.Fragment>
      {/* Checkbox header */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          backgroundColor: tableColors.headerBg,
          padding: '8px',
          borderBottom: cellBorder,
          borderRight: cellBorder,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <input
          type="checkbox"
          checked={allSelected}
          ref={(el) => {
            if (el) el.indeterminate = someSelected;
          }}
          onChange={onSelectAll}
          style={{
            cursor: 'pointer',
            width: 16,
            height: 16,
            accentColor: theme.palette.primary.main,
          }}
        />
      </div>

      {/* Document ID Header */}
      <div
        title="Document ID"
        style={{
          position: 'sticky',
          top: 0,
          backgroundColor: tableColors.headerBg,
          padding: '8px 12px',
          fontWeight: 600,
          color: tableColors.headerText,
          fontStyle: 'italic',
          borderBottom: cellBorder,
          borderRight: cellBorder,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          zIndex: 10,
        }}
      >
        <span style={{ opacity: 0.8 }}>Document ID</span>
        <div
          onMouseDown={(e) => onResizeStart(e, '__docId__')}
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 6,
            cursor: 'col-resize',
            zIndex: 20,
            background: 'transparent',
          }}
          onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) =>
            ((e.target as HTMLDivElement).style.background = theme.palette.primary.main + '40')
          }
          onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) =>
            ((e.target as HTMLDivElement).style.background = 'transparent')
          }
        />
      </div>

      {/* Field Headers */}
      {visibleFields.map((f) => {
        const isSorted = sortLevels.some((s) => s.field === f);
        return (
          <div
            key={f}
            title={`${f} — click to sort, Shift+click for multi-sort`}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('[data-resize-handle]')) return;
              onSortColumn?.(f, e.shiftKey);
            }}
            style={{
              position: 'sticky',
              top: 0,
              backgroundColor: isSorted ? theme.palette.action.selected : tableColors.headerBg,
              padding: '8px 12px',
              fontWeight: 600,
              color: tableColors.headerText,
              borderBottom: cellBorder,
              borderRight: cellBorder,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              zIndex: 10,
              cursor: onSortColumn ? 'pointer' : 'default',
              userSelect: 'none',
            }}
          >
            {f}
            {renderSortBadge(f)}
            <div
              data-resize-handle
              onMouseDown={(e) => {
                e.stopPropagation();
                onResizeStart(e, f);
              }}
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                bottom: 0,
                width: 6,
                cursor: 'col-resize',
                zIndex: 20,
                background: 'transparent',
              }}
              onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) =>
                ((e.target as HTMLDivElement).style.background = theme.palette.primary.main + '40')
              }
              onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) =>
                ((e.target as HTMLDivElement).style.background = 'transparent')
              }
            />
          </div>
        );
      })}
    </React.Fragment>
  );
};

export default TableHeaders;
