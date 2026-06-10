import { useState } from 'react';

// Convert a label like "Date Rescued" → camelCase key "dateRescued"
const toCamelKey = (label) => {
  return label
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
};

const COLUMN_TYPES = ['text', 'date', 'number', 'select'];

export default function ColumnManager({ columns: initialColumns, onSave, onClose }) {
  const [columns, setColumns]     = useState(initialColumns);
  const [removedKeys, setRemovedKeys] = useState([]);
  const [saving, setSaving]       = useState(false);
  const [addError, setAddError]   = useState('');

  // New column form state
  const [newCol, setNewCol] = useState({
    label: '', key: '', type: 'text', required: false, options: '',
  });

  // ── Remove column ──────────────────────────────────────────────────────────────
  const handleRemove = (key) => {
    setColumns(prev => prev.filter(c => c.key !== key));
    // Only track removed if it was an existing key (not newly added & then removed)
    if (initialColumns.some(c => c.key === key)) {
      setRemovedKeys(prev => [...prev, key]);
    }
  };

  // ── Add column ─────────────────────────────────────────────────────────────────
  const handleLabelChange = (label) => {
    setNewCol(prev => ({ ...prev, label, key: toCamelKey(label) }));
    setAddError('');
  };

  const handleAddColumn = () => {
    const label = newCol.label.trim();
    const key   = newCol.key.trim();

    if (!label) return setAddError('Label is required.');
    if (!key)   return setAddError('Key cannot be empty.');
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key))
      return setAddError('Key must start with a letter and contain only letters/numbers.');
    if (columns.some(c => c.key === key))
      return setAddError(`Key "${key}" already exists.`);

    const options =
      newCol.type === 'select'
        ? newCol.options.split(',').map(o => o.trim()).filter(Boolean)
        : undefined;

    setColumns(prev => [
      ...prev,
      { key, label, type: newCol.type, required: newCol.required, options },
    ]);
    setNewCol({ label: '', key: '', type: 'text', required: false, options: '' });
    setAddError('');
  };

  // ── Save ───────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (removedKeys.length > 0) {
      const ok = window.confirm(
        `⚠ Warning: Removing these columns will permanently delete their data from ALL bird records:\n\n  ${removedKeys.join(', ')}\n\nThis cannot be undone. Proceed?`
      );
      if (!ok) return;
    }
    setSaving(true);
    try {
      await onSave(columns);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="col-manager-box" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-head">
          <h3 className="modal-title">⚙ Manage Columns</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="col-manager-body">
          {/* ── Current columns ── */}
          <div className="col-section">
            <p className="col-section-label">Current Columns ({columns.length})</p>
            {columns.length === 0 ? (
              <p className="col-empty-hint">No columns. Add one below.</p>
            ) : (
              <div className="col-list">
                {columns.map(col => (
                  <div key={col.key} className="col-item">
                    <div className="col-item-info">
                      <span className="col-item-label">{col.label}</span>
                      <span className="col-item-meta">
                        {col.key} · {col.type}
                        {col.required && ' · required'}
                        {col.options?.length ? ` · [${col.options.join(', ')}]` : ''}
                      </span>
                    </div>
                    <button
                      className="col-remove-btn"
                      onClick={() => handleRemove(col.key)}
                      title={`Remove "${col.label}" column`}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Add new column ── */}
          <div className="col-section col-add-section">
            <p className="col-section-label">Add New Column</p>
            <div className="col-add-grid">
              <div className="form-group">
                <label className="form-label">Label</label>
                <input
                  id="new-col-label"
                  className="form-input"
                  placeholder='e.g. "Date Rescued"'
                  value={newCol.label}
                  onChange={e => handleLabelChange(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Key (auto)</label>
                <input
                  id="new-col-key"
                  className="form-input"
                  placeholder="e.g. dateRescued"
                  value={newCol.key}
                  onChange={e => setNewCol(p => ({ ...p, key: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select
                  id="new-col-type"
                  className="form-input"
                  value={newCol.type}
                  onChange={e => setNewCol(p => ({ ...p, type: e.target.value }))}
                >
                  {COLUMN_TYPES.map(t => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group col-required-check">
                <label className="form-label checkbox-label">
                  <input
                    type="checkbox"
                    checked={newCol.required}
                    onChange={e => setNewCol(p => ({ ...p, required: e.target.checked }))}
                  />
                  Required
                </label>
              </div>
            </div>

            {newCol.type === 'select' && (
              <div className="form-group">
                <label className="form-label">Options <span className="form-hint">(comma-separated)</span></label>
                <input
                  id="new-col-options"
                  className="form-input"
                  placeholder='e.g. "In Care, Released, Deceased"'
                  value={newCol.options}
                  onChange={e => setNewCol(p => ({ ...p, options: e.target.value }))}
                />
              </div>
            )}

            {addError && (
              <div className="form-error" style={{ marginBottom: '0.5rem' }}>
                <span className="error-icon">⚠</span> {addError}
              </div>
            )}

            <button
              id="add-col-btn"
              className="btn btn-outline btn-add-col"
              onClick={handleAddColumn}
            >
              + Add Column
            </button>
          </div>

          {/* ── Deletion warning ── */}
          {removedKeys.length > 0 && (
            <div className="col-danger-banner">
              <span>⚠</span>
              <div>
                <strong>Data will be deleted on save:</strong>
                <span className="removed-keys"> {removedKeys.join(', ')}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-foot col-manager-foot">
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
