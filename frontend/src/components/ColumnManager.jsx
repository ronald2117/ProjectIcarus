import { useState } from 'react';
import './ColumnManager.css';

const COLUMN_TYPES = ['text', 'date', 'number', 'select'];

/** Generate next safe integer ID (globally unique across super + sub IDs) */
function nextId(groups) {
  const all = groups.flatMap(g => [g.id, ...(g.subColumns ?? []).map(s => s.id)]);
  return all.length > 0 ? Math.max(...all) + 1 : 1;
}

function blankSubCol(id) {
  return { id, label: '', type: 'text', required: false, options: undefined };
}

/**
 * ColumnManager — full super-column / sub-column management UI.
 *
 * Props:
 *   columns : BirdColumnDefinition[]  — super-columns with .subColumns[]
 *   onSave  : (updatedColumns) => Promise<void>
 *   onClose : () => void
 */
export default function ColumnManager({ columns: initialColumns, onSave, onClose }) {

  /* ── state ── */
  const [groups, setGroups] = useState(() =>
    initialColumns.map(g => ({
      ...g,
      subColumns: (g.subColumns ?? []).map(s => ({ ...s })),
    }))
  );
  const [expanded, setExpanded] = useState(
    () => new Set(initialColumns.map(g => g.id))
  );
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState('');
  const [removedSubIds, setRemovedSubIds] = useState([]);

  // original sub-column IDs (for data-loss warning)
  const originalSubIds = new Set(
    initialColumns.flatMap(g => (g.subColumns ?? []).map(s => s.id))
  );

  /* ── accordion ── */
  const toggleExpand = (id) =>
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  /* ── super-column ops ── */
  const addGroup = () => {
    const id = nextId(groups);
    setGroups(prev => [...prev, { id, title: '', width: '1fr', subColumns: [] }]);
    setExpanded(prev => new Set([...prev, id]));
  };

  const updateGroupTitle = (id, title) =>
    setGroups(prev => prev.map(g => (g.id === id ? { ...g, title } : g)));

  const removeGroup = (id) => {
    const target = groups.find(g => g.id === id);
    const lost = (target?.subColumns ?? [])
      .filter(s => originalSubIds.has(s.id))
      .map(s => s.id);
    setRemovedSubIds(prev => [...new Set([...prev, ...lost])]);
    setGroups(prev => prev.filter(g => g.id !== id));
    setError('');
  };

  /* ── sub-column ops ── */
  const addSubCol = (groupId) => {
    const id = nextId(groups);
    setGroups(prev =>
      prev.map(g =>
        g.id === groupId
          ? { ...g, subColumns: [...(g.subColumns ?? []), blankSubCol(id)] }
          : g
      )
    );
  };

  const updateSubCol = (groupId, subId, field, value) =>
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

  const removeSubCol = (groupId, subId) => {
    if (originalSubIds.has(subId))
      setRemovedSubIds(prev => [...new Set([...prev, subId])]);
    setGroups(prev =>
      prev.map(g =>
        g.id === groupId
          ? { ...g, subColumns: (g.subColumns ?? []).filter(s => s.id !== subId) }
          : g
      )
    );
  };

  /* ── save ── */
  const handleSave = async () => {
    setError('');
    for (const g of groups) {
      if (!g.title?.trim())
        return setError('Every group needs a title.');
      for (const s of g.subColumns ?? []) {
        if (!s.label?.trim())
          return setError(`A column in "${g.title || 'unnamed group'}" is missing a label.`);
      }
    }
    if (removedSubIds.length > 0) {
      const ok = window.confirm(
        `⚠ Removing these columns will permanently delete their data from ALL bird records.\n\nAffected column IDs: ${removedSubIds.join(', ')}\n\nProceed?`
      );
      if (!ok) return;
    }
    setSaving(true);
    try { await onSave(groups); }
    finally { setSaving(false); }
  };

  const totalCols = groups.reduce((n, g) => n + (g.subColumns?.length ?? 0), 0);

  /* ── render ── */
  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="col-mgr" onClick={e => e.stopPropagation()}>

        {/* Header */}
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

        {/* Scrollable body */}
        <div className="col-mgr-body">

          {/* Empty state */}
          {groups.length === 0 && (
            <div className="col-mgr-empty">
              <div className="col-mgr-empty-icon">📋</div>
              <p className="col-mgr-empty-text">No groups yet.</p>
              <p className="col-mgr-empty-sub">Click "+ Add Group" below to create your first column group.</p>
            </div>
          )}

          {/* Accordion group cards */}
          {groups.map(group => {
            const isOpen   = expanded.has(group.id);
            const subCount = group.subColumns?.length ?? 0;

            return (
              <div key={group.id} className={`col-mgr-card${isOpen ? ' is-open' : ''}`}>

                {/* ── Card header ── */}
                <div className="col-mgr-card-head" onClick={() => toggleExpand(group.id)}>
                  <span className="col-mgr-chevron">{isOpen ? '▾' : '▸'}</span>

                  <input
                    className="col-mgr-group-title"
                    value={group.title}
                    placeholder="Group title…"
                    onClick={e => e.stopPropagation()}
                    onChange={e => updateGroupTitle(group.id, e.target.value)}
                  />

                  <span className="col-mgr-badge">
                    {subCount} col{subCount !== 1 ? 's' : ''}
                  </span>

                  <button
                    className="col-mgr-remove-btn"
                    title="Remove this group"
                    onClick={e => { e.stopPropagation(); removeGroup(group.id); }}
                  >
                    ✕
                  </button>
                </div>

                {/* ── Card body ── */}
                {isOpen && (
                  <div className="col-mgr-card-body">
                    {subCount === 0 && (
                      <p className="col-mgr-sub-empty">
                        No columns in this group yet. Click "+ Add Column" below.
                      </p>
                    )}

                    {/* Sub-column cards */}
                    {(group.subColumns ?? []).map(sub => (
                      <div key={sub.id} className="col-mgr-sub-row">

                        {/* Row 1 — label | type | required | delete */}
                        <div className="col-mgr-sub-row-top">
                          <input
                            className="form-input col-mgr-sub-label"
                            placeholder="Column label"
                            value={sub.label}
                            onChange={e => updateSubCol(group.id, sub.id, 'label', e.target.value)}
                          />

                          <select
                            className="form-input col-mgr-sub-type"
                            value={sub.type}
                            onChange={e => updateSubCol(group.id, sub.id, 'type', e.target.value)}
                          >
                            {COLUMN_TYPES.map(t => (
                              <option key={t} value={t}>
                                {t.charAt(0).toUpperCase() + t.slice(1)}
                              </option>
                            ))}
                          </select>

                          <label className="col-mgr-sub-req" title="Mark as required">
                            <input
                              type="checkbox"
                              checked={sub.required ?? false}
                              onChange={e => updateSubCol(group.id, sub.id, 'required', e.target.checked)}
                            />
                            Required
                          </label>

                          <button
                            className="col-mgr-sub-del"
                            title="Remove this column"
                            onClick={() => removeSubCol(group.id, sub.id)}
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
                                updateSubCol(group.id, sub.id, 'options',
                                  e.target.value.split(',').map(o => o.trim()).filter(Boolean)
                                )
                              }
                            />
                          </div>
                        )}
                      </div>
                    ))}

                    <button
                      className="btn btn-outline col-mgr-add-sub"
                      onClick={() => addSubCol(group.id)}
                    >
                      + Add Column
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {/* Add group */}
          <button className="btn btn-outline col-mgr-add-group" onClick={addGroup}>
            + Add Group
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

        {/* Footer */}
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
