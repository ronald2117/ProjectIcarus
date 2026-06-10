import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { getColumns, updateColumns, getBirds, createBird, updateBird, deleteBird } from '../api/birds';
import BirdModal from './BirdModal';
import ColumnManager from './ColumnManager';

// ── Cell renderer ────────────────────────────────────────────────────────────────
const STATUS_COLORS = {
  'In Care':  'badge-blue',
  'Released': 'badge-green',
  'Deceased': 'badge-red',
  'Good':     'badge-green',
  'Fair':     'badge-yellow',
  'Critical': 'badge-red',
};

function CellValue({ value, col }) {
  if (!value) return <span className="cell-empty">—</span>;

  if (col.type === 'date') {
    const d = new Date(value);
    return isNaN(d) ? value : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
  if (col.type === 'select') {
    const cls = STATUS_COLORS[value] || 'badge-default';
    return <span className={`badge ${cls}`}>{value}</span>;
  }
  return value;
}

// ── Sort icon ────────────────────────────────────────────────────────────────────
function SortIcon({ active, direction }) {
  if (!active) return <span className="sort-icon sort-idle">↕</span>;
  return <span className="sort-icon sort-active">{direction === 'asc' ? '↑' : '↓'}</span>;
}

// ── Main component ────────────────────────────────────────────────────────────────
export default function DynamicBirdTable() {
  const [columns, setColumns]           = useState([]);
  const [birds, setBirds]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [search, setSearch]             = useState('');
  const [sort, setSort]                 = useState({ key: null, dir: 'asc' });
  const [modalOpen, setModalOpen]       = useState(false);
  const [editingBird, setEditingBird]   = useState(null);   // null = adding
  const [colMgrOpen, setColMgrOpen]     = useState(false);
  const [deleteId, setDeleteId]         = useState(null);   // pending delete confirmation
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Data fetching ──────────────────────────────────────────────────────────────
  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [cols, birdList] = await Promise.all([getColumns(), getBirds()]);
      setColumns(cols);
      setBirds(birdList);
    } catch {
      setError('Failed to load data. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── Filter + sort ──────────────────────────────────────────────────────────────
  const displayed = useMemo(() => {
    let list = [...birds];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(b =>
        columns.some(col => (b.data[col.key] ?? '').toLowerCase().includes(q))
      );
    }
    if (sort.key) {
      list.sort((a, b) => {
        const av = (a.data[sort.key] ?? '').toLowerCase();
        const bv = (b.data[sort.key] ?? '').toLowerCase();
        return sort.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      });
    }
    return list;
  }, [birds, columns, search, sort]);

  // ── Sort toggle ────────────────────────────────────────────────────────────────
  const handleSort = (key) => {
    setSort(prev =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  // ── CRUD handlers ──────────────────────────────────────────────────────────────
  const handleSaveBird = async (data) => {
    if (editingBird) {
      await updateBird(editingBird.id, data);
    } else {
      await createBird(data);
    }
    setModalOpen(false);
    setEditingBird(null);
    fetchAll();
  };

  const handleDeleteConfirm = async () => {
    setDeleteLoading(true);
    try {
      await deleteBird(deleteId);
      setDeleteId(null);
      fetchAll();
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleColumnsUpdate = async (newCols) => {
    const saved = await updateColumns(newCols);
    setColumns(saved);
    setColMgrOpen(false);
    fetchAll(); // Refresh birds since some data may have been purged
  };

  // ── Render ─────────────────────────────────────────────────────────────────────
  return (
    <section className="bird-section">
      {/* Header bar */}
      <div className="bird-header">
        <div className="bird-header-left">
          <span className="bird-section-icon">🦅</span>
          <div>
            <h2 className="bird-section-title">Rescued Birds</h2>
            <p className="bird-section-sub">
              {loading ? 'Loading…' : `${birds.length} record${birds.length !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>
        <div className="bird-header-right">
          <div className="search-wrap">
            <span className="search-icon">🔍</span>
            <input
              id="bird-search"
              className="search-input"
              type="text"
              placeholder="Search birds…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <button
            id="manage-cols-btn"
            className="btn btn-ghost"
            onClick={() => setColMgrOpen(true)}
            title="Manage Columns"
          >
            ⚙ Columns
          </button>
          <button
            id="add-bird-btn"
            className="btn btn-primary btn-sm"
            onClick={() => { setEditingBird(null); setModalOpen(true); }}
          >
            + Add Bird
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bird-error">
          <span>⚠</span> {error}
        </div>
      )}

      {/* Table */}
      <div className="bird-table-wrapper">
        {loading ? (
          <div className="bird-loading">
            <span className="spinner spinner-lg" />
            <p>Loading birds…</p>
          </div>
        ) : columns.length === 0 ? (
          <div className="bird-empty">
            <div className="empty-icon">📋</div>
            <p className="empty-title">No columns configured</p>
            <p className="empty-sub">Click <strong>⚙ Columns</strong> to add your first column.</p>
          </div>
        ) : (
          <table className="bird-table">
            <thead>
              <tr>
                <th className="col-num">#</th>
                {columns.map(col => (
                  <th
                    key={col.key}
                    className="col-sortable"
                    onClick={() => handleSort(col.key)}
                  >
                    <span>{col.label}</span>
                    <SortIcon active={sort.key === col.key} direction={sort.dir} />
                  </th>
                ))}
                <th className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayed.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 2} className="empty-row">
                    <div className="bird-empty">
                      <div className="empty-icon">🐦</div>
                      <p className="empty-title">No birds found</p>
                      <p className="empty-sub">
                        {search ? 'Try a different search term.' : 'Click "+ Add Bird" to record the first one.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                displayed.map((bird, idx) => (
                  <tr key={bird.id} className={deleteId === bird.id ? 'row-deleting' : ''}>
                    <td className="col-num">{idx + 1}</td>
                    {columns.map(col => (
                      <td key={col.key}>
                        <CellValue value={bird.data[col.key]} col={col} />
                      </td>
                    ))}
                    <td className="col-actions">
                      {deleteId === bird.id ? (
                        <div className="delete-confirm-inline">
                          <span className="confirm-text">Delete?</span>
                          <button
                            className="btn-icon btn-confirm-yes"
                            onClick={handleDeleteConfirm}
                            disabled={deleteLoading}
                            title="Confirm delete"
                          >
                            {deleteLoading ? '…' : '✓'}
                          </button>
                          <button
                            className="btn-icon btn-confirm-no"
                            onClick={() => setDeleteId(null)}
                            title="Cancel"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div className="row-actions">
                          <button
                            className="btn-icon btn-edit"
                            title="Edit"
                            onClick={() => { setEditingBird(bird); setModalOpen(true); }}
                          >
                            ✏
                          </button>
                          <button
                            className="btn-icon btn-delete"
                            title="Delete"
                            onClick={() => setDeleteId(bird.id)}
                          >
                            🗑
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Modals — rendered at document.body via portal to escape the
          bird-section's CSS transform stacking context */}
      {modalOpen && createPortal(
        <BirdModal
          columns={columns}
          bird={editingBird}
          onSave={handleSaveBird}
          onClose={() => { setModalOpen(false); setEditingBird(null); }}
        />,
        document.body
      )}

      {colMgrOpen && createPortal(
        <ColumnManager
          columns={columns}
          onSave={handleColumnsUpdate}
          onClose={() => setColMgrOpen(false)}
        />,
        document.body
      )}
    </section>
  );
}
