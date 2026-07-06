import { useState, useEffect } from 'react';
import './BirdModal.css';

/**
 * BirdModal — Add / Edit a bird record.
 * columns: BirdColumnDefinition[]  (super-columns with .subColumns[])
 * bird:    existing BirdDto for edit, null for add
 * Data is keyed by sub-column id (as string), e.g. { "1": "Eagle", "5": "Brown" }
 */
export default function BirdModal({ columns, bird, onSave, onClose }) {
  const isEdit = Boolean(bird);

  // Flatten sub-columns from all super-columns
  const subCols = columns.flatMap(sc => sc.subColumns ?? []);

  // Form state keyed by String(subCol.id)
  const [form, setForm] = useState(() => {
    const init = {};
    subCols.forEach(sc => { init[String(sc.id)] = bird?.data?.[String(sc.id)] ?? ''; });
    return init;
  });
  const [errors, setErrors]     = useState({});
  const [saving, setSaving]     = useState(false);
  const [apiError, setApiError] = useState('');

  // Re-sync form keys if columns change while modal is open
  useEffect(() => {
    setForm(prev => {
      const next = {};
      subCols.forEach(sc => {
        const k = String(sc.id);
        next[k] = prev[k] ?? bird?.data?.[k] ?? '';
      });
      return next;
    });
  }, [columns]);

  const handleChange = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: '' }));
    setApiError('');
  };

  const validate = () => {
    const errs = {};
    subCols.forEach(sc => {
      const k = String(sc.id);
      if (sc.required && !form[k]?.trim())
        errs[k] = `${sc.label} is required.`;
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setApiError('');
    try { await onSave(form); }
    catch (err) { setApiError(err?.response?.data?.message || 'Failed to save. Please try again.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-box bird-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-head">
          <h3 className="modal-title">{isEdit ? '✏ Edit Bird' : '🐦 Add Bird'}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Form — grouped by super-column */}
        <form id="bird-form" className="modal-form" onSubmit={handleSubmit}>
          <div className="modal-fields">
            {columns.map(superCol => (
              <div key={superCol.id} className="modal-super-group">
                <div className="modal-super-label">{superCol.title}</div>
                <div className="modal-sub-grid">
                  {(superCol.subColumns ?? []).map(sc => {
                    const key = String(sc.id);
                    return (
                      <div className="form-group" key={key}>
                        <label className="form-label" htmlFor={`field-${key}`}>
                          {sc.label}
                          {sc.required && <span className="required-star"> *</span>}
                        </label>

                        {sc.type === 'select' ? (
                          <select id={`field-${key}`} className="form-input"
                            value={form[key]} onChange={e => handleChange(key, e.target.value)}>
                            <option value="">— Select {sc.label} —</option>
                            {(sc.options ?? []).map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <input id={`field-${key}`} className="form-input"
                            type={sc.type === 'date' ? 'date' : sc.type === 'number' ? 'number' : 'text'}
                            value={form[key]} onChange={e => handleChange(key, e.target.value)}
                            placeholder={sc.type !== 'date' ? `Enter ${sc.label.toLowerCase()}` : undefined}
                          />
                        )}

                        {errors[key] && <span className="field-error">{errors[key]}</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {apiError && (
            <div className="form-error" role="alert">
              <span className="error-icon">⚠</span> {apiError}
            </div>
          )}

          <div className="modal-foot">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button id="bird-form-submit" type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner" /> Saving…</> : isEdit ? 'Update Bird' : 'Add Bird'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
