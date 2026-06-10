import { useState, useEffect } from 'react';

export default function BirdModal({ columns, bird, onSave, onClose }) {
  const isEdit = Boolean(bird);

  // Initialize form from existing bird data or blank
  const [form, setForm] = useState(() => {
    const init = {};
    columns.forEach(col => { init[col.key] = bird?.data?.[col.key] ?? ''; });
    return init;
  });
  const [errors, setErrors]   = useState({});
  const [saving, setSaving]   = useState(false);
  const [apiError, setApiError] = useState('');

  // Re-sync if columns change while modal is open
  useEffect(() => {
    setForm(prev => {
      const next = {};
      columns.forEach(col => { next[col.key] = prev[col.key] ?? bird?.data?.[col.key] ?? ''; });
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
    columns.forEach(col => {
      if (col.required && !form[col.key]?.trim()) {
        errs[col.key] = `${col.label} is required.`;
      }
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setApiError('');
    try {
      await onSave(form);
    } catch (err) {
      setApiError(err?.response?.data?.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-box bird-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-head">
          <h3 className="modal-title">
            {isEdit ? '✏ Edit Bird' : '🐦 Add Bird'}
          </h3>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Form */}
        <form id="bird-form" className="modal-form" onSubmit={handleSubmit}>
          <div className="modal-fields">
            {columns.map(col => (
              <div className="form-group" key={col.key}>
                <label className="form-label" htmlFor={`field-${col.key}`}>
                  {col.label}
                  {col.required && <span className="required-star"> *</span>}
                </label>

                {col.type === 'select' ? (
                  <select
                    id={`field-${col.key}`}
                    className="form-input"
                    value={form[col.key]}
                    onChange={e => handleChange(col.key, e.target.value)}
                  >
                    <option value="">— Select {col.label} —</option>
                    {(col.options ?? []).map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`field-${col.key}`}
                    className="form-input"
                    type={col.type === 'date' ? 'date' : col.type === 'number' ? 'number' : 'text'}
                    value={form[col.key]}
                    onChange={e => handleChange(col.key, e.target.value)}
                    placeholder={col.type !== 'date' ? `Enter ${col.label.toLowerCase()}` : undefined}
                  />
                )}

                {errors[col.key] && (
                  <span className="field-error">{errors[col.key]}</span>
                )}
              </div>
            ))}
          </div>

          {apiError && (
            <div className="form-error" role="alert">
              <span className="error-icon">⚠</span> {apiError}
            </div>
          )}

          {/* Footer */}
          <div className="modal-foot">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button
              id="bird-form-submit"
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving
                ? <><span className="spinner" /> Saving…</>
                : isEdit ? 'Update Bird' : 'Add Bird'
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
