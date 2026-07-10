import { useState, useCallback, memo } from 'react';
import './ColumnManager.css';

/* ═══════════════════════════════════════════════════════════════════════════════
   Constants & helpers
   ═══════════════════════════════════════════════════════════════════════════════ */

const COLUMN_TYPES = ['text', 'date', 'number', 'select'];

/** Next safe integer ID, unique across super + sub IDs. */
function nextId(groups) {
  let max = 0;
  for (const g of groups) {
    if (g.id > max) max = g.id;
    for (const s of g.subColumns ?? []) {
      if (s.id > max) max = s.id;
    }
  }
  return max + 1;
}

function blankSubCol(id) {
  return { id, label: '', type: 'text', required: false, options: undefined, width: '' };
}

/* ═══════════════════════════════════════════════════════════════════════════════
   SubColumnRow  –  a single sub-column editing card
   ═══════════════════════════════════════════════════════════════════════════════ */

const SubColumnRow = memo(function SubColumnRow({ sub, groupId, onUpdate, onRemove }) {
  const set = (field, value) => onUpdate(groupId, sub.id, field, value);

  return (
    <div className="col-mgr-sub-row">

      {/* Row 1 — label | type | width | required | delete */}
      <div className="col-mgr-sub-row-top">
        <input
          className="form-input col-mgr-sub-label"
          placeholder="Column label"
          value={sub.label}
          onChange={e => set('label', e.target.value)}
        />

        <select
          className="form-input col-mgr-sub-type"
          value={sub.type}
          onChange={e => set('type', e.target.value)}
        >
          {COLUMN_TYPES.map(t => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>

        <label className="col-mgr-sub-width-label" title="Column width (e.g. 120px, 10%)">
          <span className="col-mgr-field-tag">W</span>
          <input
            className="form-input col-mgr-sub-width"
            placeholder="Width"
            value={sub.width ?? ''}
            onChange={e => set('width', e.target.value)}
          />
        </label>

        <label className="col-mgr-sub-req" title="Mark as required">
          <input
            type="checkbox"
            checked={sub.required ?? false}
            onChange={e => set('required', e.target.checked)}
          />
          Required
        </label>

        <button
          className="col-mgr-sub-del"
          title="Remove this column"
          onClick={() => onRemove(groupId, sub.id)}
        >
          ✕
        </button>
      </div>

      {/* Row 2 — options (only for select type) */}
      {sub.type === 'select' && (
        <div className="col-mgr-sub-row-bottom">
          <span className="col-mgr-options-label">Options:</span>
          <input
            className="form-input col-mgr-sub-options"
            placeholder="e.g. Good, Fair, Critical"
            value={
              Array.isArray(sub.options)
                ? sub.options.join(', ')
                : (sub.options ?? '')
            }
            onChange={e =>
              set('options',
                e.target.value.split(',').map(o => o.trim()).filter(Boolean)
              )
            }
          />
        </div>
      )}
    </div>
  );
});

/* ═══════════════════════════════════════════════════════════════════════════════
   SuperColumnCard  –  one accordion card (super-column + its sub-columns)
   ═══════════════════════════════════════════════════════════════════════════════ */

const SuperColumnCard = memo(function SuperColumnCard({
  group,
  isOpen,
  onToggle,
  onUpdateTitle,
  onUpdateWidth,
  onRemoveGroup,
  onAddSubCol,
  onUpdateSubCol,
  onRemoveSubCol,
}) {
  const subCount = group.subColumns?.length ?? 0;

  return (
    <div className={`col-mgr-card${isOpen ? ' is-open' : ''}`}>

      {/* ── Card header ── */}
      <div className="col-mgr-card-head" onClick={() => onToggle(group.id)}>
        <span className="col-mgr-chevron">{isOpen ? '▾' : '▸'}</span>

        <input
          className="col-mgr-group-title"
          value={group.title}
          placeholder="Super column title…"
          onClick={e => e.stopPropagation()}
          onChange={e => onUpdateTitle(group.id, e.target.value)}
        />

        {/* <label className="col-mgr-super-width-label" onClick={e => e.stopPropagation()}>
          <span className="col-mgr-field-tag">W</span>
          <input
            className="col-mgr-super-width-input"
            value={group.width ?? ''}
            placeholder="e.g. 200px"
            onClick={e => e.stopPropagation()}
            onChange={e => onUpdateWidth(group.id, e.target.value)}
            title="Column group width (e.g. 200px, 1fr, 20%)"
          />
        </label> */}

        <span className="col-mgr-badge">
          {subCount} col{subCount !== 1 ? 's' : ''}
        </span>

        <button
          className="col-mgr-remove-btn"
          title="Remove this super column"
          onClick={e => { e.stopPropagation(); onRemoveGroup(group.id); }}
        >
          ✕
        </button>
      </div>

      {/* ── Card body (sub-columns list) ── */}
      {isOpen && (
        <div className="col-mgr-card-body">
          {subCount === 0 && (
            <p className="col-mgr-sub-empty">
              No columns in this group yet. Click "+ Add Column" below.
            </p>
          )}

          {(group.subColumns ?? []).map(sub => (
            <SubColumnRow
              key={sub.id}
              sub={sub}
              groupId={group.id}
              onUpdate={onUpdateSubCol}
              onRemove={onRemoveSubCol}
            />
          ))}

          <button
            className="btn btn-outline col-mgr-add-sub"
            onClick={() => onAddSubCol(group.id)}
          >
            + Add Column
          </button>
        </div>
      )}
    </div>
  );
});

/* ═══════════════════════════════════════════════════════════════════════════════
   ColumnManager  –  the main modal
   ═══════════════════════════════════════════════════════════════════════════════

   Props:
     columns : BirdColumnDefinition[]  — super-columns with .subColumns[]
     onSave  : (updatedColumns) => Promise<void>
     onClose : () => void
*/
export default function ColumnManager({ columns: initialColumns, onSave, onClose }) {

  /* ── state ───────────────────────────────────────────────────────────────── */

  const [groups, setGroups] = useState(() =>
    initialColumns.map(g => ({
      ...g,
      subColumns: (g.subColumns ?? []).map(s => ({ ...s })),
    }))
  );

  const [expanded, setExpanded] = useState(
    () => new Set(initialColumns.map(g => g.id))
  );

  const [saving, setSaving]             = useState(false);
  const [error, setError]               = useState('');
  const [removedSubIds, setRemovedSubIds] = useState([]);

  // Original sub-column IDs (for data-loss warning)
  const [originalSubIds] = useState(
    () => new Set(initialColumns.flatMap(g => (g.subColumns ?? []).map(s => s.id)))
  );

  /* ── accordion ───────────────────────────────────────────────────────────── */

  const toggleExpand = useCallback(id => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  /* ── super-column operations ─────────────────────────────────────────────── */

  const addGroup = useCallback(() => {
    // Read current groups to compute the next id synchronously.
    // We use a functional update but also capture the id for setExpanded.
    let newId;
    setGroups(prev => {
      newId = nextId(prev);
      return [...prev, { id: newId, title: '', width: '', subColumns: [] }];
    });
    // React batches these — setExpanded runs after setGroups in the same tick.
    setExpanded(prev => new Set([...prev, newId]));
  }, []);

  const updateGroupTitle = useCallback((id, title) => {
    setGroups(prev => prev.map(g => (g.id === id ? { ...g, title } : g)));
  }, []);

  const updateGroupWidth = useCallback((id, width) => {
    setGroups(prev => prev.map(g => (g.id === id ? { ...g, width } : g)));
  }, []);

  const removeGroup = useCallback(id => {
    setGroups(prev => {
      const target = prev.find(g => g.id === id);
      if (target) {
        const lost = (target.subColumns ?? [])
          .filter(s => originalSubIds.has(s.id))
          .map(s => s.id);
        if (lost.length > 0) {
          setRemovedSubIds(r => [...new Set([...r, ...lost])]);
        }
      }
      return prev.filter(g => g.id !== id);
    });
    setError('');
  }, [originalSubIds]);

  /* ── sub-column operations ───────────────────────────────────────────────── */

  const addSubCol = useCallback(groupId => {
    setGroups(prev => {
      const id = nextId(prev);
      return prev.map(g =>
        g.id === groupId
          ? { ...g, subColumns: [...(g.subColumns ?? []), blankSubCol(id)] }
          : g
      );
    });
  }, []);

  const updateSubCol = useCallback((groupId, subId, field, value) => {
    setGroups(prev =>
      prev.map(g =>
        g.id === groupId
          ? {
              ...g,
              subColumns: (g.subColumns ?? []).map(s =>
                s.id === subId ? { ...s, [field]: value } : s
              ),
            }
          : g
      )
    );
  }, []);

  const removeSubCol = useCallback((groupId, subId) => {
    if (originalSubIds.has(subId)) {
      setRemovedSubIds(prev => [...new Set([...prev, subId])]);
    }
    setGroups(prev =>
      prev.map(g =>
        g.id === groupId
          ? { ...g, subColumns: (g.subColumns ?? []).filter(s => s.id !== subId) }
          : g
      )
    );
  }, [originalSubIds]);

  /* ── save ─────────────────────────────────────────────────────────────────── */

  const handleSave = useCallback(async () => {
    setError('');

    // Validate
    for (const g of groups) {
      if (!g.title?.trim())
        return setError('Every group needs a title.');
      for (const s of g.subColumns ?? []) {
        if (!s.label?.trim())
          return setError(`A column in "${g.title || 'unnamed group'}" is missing a label.`);
      }
    }

    // Confirm data loss
    if (removedSubIds.length > 0) {
      const ok = window.confirm(
        `⚠ Removing these columns will permanently delete their data from ALL bird records.\n\nAffected column IDs: ${removedSubIds.join(', ')}\n\nProceed?`
      );
      if (!ok) return;
    }

    setSaving(true);
    try { await onSave(groups); }
    finally { setSaving(false); }
  }, [groups, removedSubIds, onSave]);

  /* ── derived values ──────────────────────────────────────────────────────── */

  const totalCols = groups.reduce((n, g) => n + (g.subColumns?.length ?? 0), 0);

  /* ── render ──────────────────────────────────────────────────────────────── */

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="col-mgr" onClick={e => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className="col-mgr-head">
          <div>
            <h3 className="col-mgr-title">⚙ Manage Columns</h3>
            <p className="col-mgr-subtitle">
              {groups.length} group{groups.length !== 1 ? 's' : ''} &middot;{' '}
              {totalCols} column{totalCols !== 1 ? 's' : ''} total
            </p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* ── Scrollable body ── */}
        <div className="col-mgr-body">

          {/* Empty state */}
          {groups.length === 0 && (
            <div className="col-mgr-empty">
              <div className="col-mgr-empty-icon">📋</div>
              <p className="col-mgr-empty-text">No groups yet.</p>
              <p className="col-mgr-empty-sub">
                Click "+ Add Super Column" below to create your first column group.
              </p>
            </div>
          )}

          {/* Group cards */}
          {groups.map(group => (
            <SuperColumnCard
              key={group.id}
              group={group}
              isOpen={expanded.has(group.id)}
              onToggle={toggleExpand}
              onUpdateTitle={updateGroupTitle}
              onUpdateWidth={updateGroupWidth}
              onRemoveGroup={removeGroup}
              onAddSubCol={addSubCol}
              onUpdateSubCol={updateSubCol}
              onRemoveSubCol={removeSubCol}
            />
          ))}

          {/* Add super column */}
          <button className="btn btn-outline col-mgr-add-group" onClick={addGroup}>
            + Add Super Column
          </button>

          {/* Data-loss warning */}
          {removedSubIds.length > 0 && (
            <div className="col-danger-banner">
              <span>⚠</span>
              <div>
                <strong>Data will be permanently deleted on save</strong> for the following
                column ID{removedSubIds.length > 1 ? 's' : ''}:{' '}
                <span className="removed-keys">{removedSubIds.join(', ')}</span>
              </div>
            </div>
          )}

          {/* Validation error */}
          {error && (
            <div className="form-error" role="alert">
              <span className="error-icon">⚠</span> {error}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="col-mgr-foot">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button
            id="save-cols-btn"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving}
          >    
            {saving ? <><span className="spinner" /> Saving…</> : 'Save Columns'}
          </button>
        </div>
      </div>
    </div>
  );
}
