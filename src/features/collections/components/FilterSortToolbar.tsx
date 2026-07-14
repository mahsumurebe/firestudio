import React, { useRef, useEffect } from 'react';
import { Box, Button, IconButton, Typography } from '@mui/material';
import { FilterList as FilterIcon, Sort as SortIcon } from '@mui/icons-material';
import { Filter, SortConfig, normalizeSortConfig } from '../store/collectionSlice';

interface FilterSortToolbarProps {
  filters: Filter[];
  setFilters: (filters: Filter[]) => void;
  sortConfig: SortConfig[];
  setSortConfig: (config: SortConfig[]) => void;
  allFields: string[];
  onApply?: () => void;
}

const FilterSortToolbar: React.FC<FilterSortToolbarProps> = ({
  filters,
  setFilters,
  sortConfig,
  setSortConfig,
  allFields,
  onApply,
}) => {
  const [filterMenuOpen, setFilterMenuOpen] = React.useState(false);
  const [sortMenuOpen, setSortMenuOpen] = React.useState(false);

  const filterMenuRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const sortLevels = normalizeSortConfig(sortConfig);

  // Close popups when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setFilterMenuOpen(false);
      }
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };

    if (filterMenuOpen || sortMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [filterMenuOpen, sortMenuOpen]);

  const sortSummary =
    sortLevels.length === 0
      ? ''
      : sortLevels.length === 1
        ? `(${sortLevels[0].field} ${sortLevels[0].direction === 'asc' ? '↑' : '↓'})`
        : `(${sortLevels.length})`;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', p: 0.5, borderBottom: 1, borderColor: 'divider', gap: 1 }}>
      {/* Filter Button */}
      <Box sx={{ position: 'relative' }} ref={filterMenuRef}>
        <Button
          size="small"
          onClick={() => setFilterMenuOpen(!filterMenuOpen)}
          startIcon={<FilterIcon sx={{ fontSize: 16 }} />}
          sx={{
            textTransform: 'none',
            fontSize: '0.75rem',
            bgcolor: filters.length > 0 ? 'action.selected' : 'transparent',
          }}
        >
          Filter {filters.length > 0 && `(${filters.length})`}
        </Button>
        {filterMenuOpen && (
          <Box
            sx={{
              position: 'absolute',
              top: '100%',
              left: 0,
              mt: 0.5,
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              boxShadow: 3,
              zIndex: 1000,
              minWidth: 320,
              p: 1.5,
            }}
          >
            <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, mb: 1, color: 'text.primary' }}>
              Add Filter
            </Typography>
            {filters.map((filter, idx) => (
              <Box key={idx} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
                <select
                  value={filter.field}
                  onChange={(e) => {
                    setFilters(filters.map((f, i) => (i === idx ? { ...f, field: e.target.value } : f)));
                  }}
                  className="filter-select"
                  style={{ flex: 1, padding: '4px 8px', fontSize: '0.8rem', borderRadius: 4 }}
                >
                  <option value="">Select field</option>
                  {allFields.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <select
                  value={filter.operator}
                  onChange={(e) => {
                    setFilters(filters.map((f, i) => (i === idx ? { ...f, operator: e.target.value } : f)));
                  }}
                  style={{ width: 70, padding: '4px 8px', fontSize: '0.8rem', borderRadius: 4 }}
                >
                  <option value="==">==</option>
                  <option value="!=">!=</option>
                  <option value="<">&lt;</option>
                  <option value=">">&gt;</option>
                  <option value="<=">≤</option>
                  <option value=">=">≥</option>
                </select>
                <input
                  value={filter.value === null || filter.value === undefined ? '' : String(filter.value)}
                  onChange={(e) => {
                    setFilters(filters.map((f, i) => (i === idx ? { ...f, value: e.target.value } : f)));
                  }}
                  placeholder="Value (ISO date for timestamps)"
                  style={{ flex: 1, padding: '4px 8px', fontSize: '0.8rem', borderRadius: 4 }}
                />
                <IconButton size="small" onClick={() => setFilters(filters.filter((_, i) => i !== idx))}>
                  ×
                </IconButton>
              </Box>
            ))}
            <Button
              size="small"
              onClick={() => setFilters([...filters, { field: '', operator: '==', value: '' }])}
              sx={{ fontSize: '0.75rem', textTransform: 'none' }}
            >
              + Add Filter
            </Button>
            {filters.length > 0 && (
              <Button
                size="small"
                variant="contained"
                onClick={() => {
                  setFilterMenuOpen(false);
                  setTimeout(() => onApply?.(), 50);
                }}
                sx={{ fontSize: '0.75rem', ml: 1 }}
              >
                Apply
              </Button>
            )}
          </Box>
        )}
      </Box>

      {/* Sort Button */}
      <Box sx={{ position: 'relative' }} ref={sortMenuRef}>
        <Button
          size="small"
          onClick={() => setSortMenuOpen(!sortMenuOpen)}
          startIcon={<SortIcon sx={{ fontSize: 16 }} />}
          sx={{
            textTransform: 'none',
            fontSize: '0.75rem',
            bgcolor: sortLevels.length > 0 ? 'action.selected' : 'transparent',
          }}
        >
          Sort {sortSummary}
        </Button>
        {sortMenuOpen && (
          <Box
            sx={{
              position: 'absolute',
              top: '100%',
              left: 0,
              mt: 0.5,
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              boxShadow: 3,
              zIndex: 1000,
              minWidth: 240,
              p: 1,
            }}
          >
            <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, mb: 0.5, color: 'text.primary' }}>
              Sort By
            </Typography>
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 1 }}>
              Click replaces · Shift+click adds multi-sort
            </Typography>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                maxHeight: 220,
                overflow: 'auto',
              }}
            >
              <Box
                onClick={() => {
                  setSortConfig([]);
                  setSortMenuOpen(false);
                  setTimeout(() => onApply?.(), 50);
                }}
                sx={{
                  px: 1,
                  py: 0.5,
                  cursor: 'pointer',
                  borderRadius: 0.5,
                  '&:hover': { bgcolor: 'action.hover' },
                  color: sortLevels.length === 0 ? 'primary.main' : 'text.primary',
                }}
              >
                None
              </Box>
              {allFields.map((f) => {
                const levelIdx = sortLevels.findIndex((s) => s.field === f);
                const active = levelIdx !== -1;
                const level = active ? sortLevels[levelIdx] : null;
                return (
                  <Box
                    key={f}
                    onClick={(e) => {
                      if (e.shiftKey) {
                        if (!active) {
                          setSortConfig([...sortLevels, { field: f, direction: 'asc' }]);
                        } else {
                          setSortConfig(
                            sortLevels.map((s, i) =>
                              i === levelIdx ? { ...s, direction: s.direction === 'asc' ? 'desc' : 'asc' } : s,
                            ),
                          );
                        }
                      } else if (active && sortLevels.length === 1) {
                        setSortConfig([{ field: f, direction: level!.direction === 'asc' ? 'desc' : 'asc' }]);
                      } else {
                        setSortConfig([{ field: f, direction: 'asc' }]);
                      }
                      setSortMenuOpen(false);
                      setTimeout(() => onApply?.(), 50);
                    }}
                    sx={{
                      px: 1,
                      py: 0.5,
                      cursor: 'pointer',
                      borderRadius: 0.5,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                      '&:hover': { bgcolor: 'action.hover' },
                      color: active ? 'primary.main' : 'text.primary',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <span style={{ fontSize: '0.8rem' }}>{f}</span>
                    {active && (
                      <span style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                        {sortLevels.length > 1 ? `${levelIdx + 1}. ` : ''}
                        {level!.direction === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default FilterSortToolbar;
