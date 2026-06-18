import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const STATUS_COLORS = {
  new: '#b5935a',
  contacted: '#7aabf4',
  converted: '#6abf8a',
  lost: '#f47a7a',
};

const SOURCES = ['Website', 'Referral', 'Social Media', 'Email', 'Other'];

function scoreColor(s) {
  if (s >= 80) return '#6abf8a';
  if (s >= 55) return '#b5935a';
  return '#f47a7a';
}

function Toast({ message, visible }) {
  return <div className={`toast ${visible ? 'toast-show' : ''}`}>{message}</div>;
}

function StatCard({ icon, num, label, fillPct }) {
  return (
    <div className="dash-stat">
      <div className="dash-stat-icon">{icon}</div>
      <div className="dash-stat-num">{num}</div>
      <div className="dash-stat-label">{label}</div>
      <div className="dash-stat-bar">
        <div className="dash-stat-fill" style={{ width: `${fillPct}%` }} />
      </div>
    </div>
  );
}

function NotesPanel({ lead, onClose, onAddNote }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (lead) {
      setText('');
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [lead]);

  const handleAdd = () => {
    if (!text.trim()) return;
    onAddNote(lead._id, text.trim());
    setText('');
  };

  return (
    <div className={`notes-panel ${lead ? 'notes-panel-open' : ''}`}>
      <div className="notes-header">
        <div>
          <div className="notes-label">NOTES</div>
          <div className="notes-title">{lead?.name ?? ''}</div>
        </div>
        <button className="notes-close" onClick={onClose} aria-label="Close notes">✕</button>
      </div>

      <div className="notes-list">
        {lead && lead.notes.length === 0 && (
          <div className="notes-empty">No notes yet — add the first one below.</div>
        )}
        {lead && lead.notes.map((note, i) => (
          <div key={i} className="note-item">
            <div className="note-text">{note.text}</div>
            <div className="note-date">{new Date(note.createdAt).toLocaleDateString()}</div>
          </div>
        ))}
      </div>

      <div className="notes-add">
        <input
          ref={inputRef}
          placeholder="Add a note…"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
        />
        <button onClick={handleAdd}>Add</button>
      </div>
    </div>
  );
}

function AddLeadModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', source: 'Website' });

  const handleSubmit = (e) => {
    e.preventDefault();
    onAdd(form);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">New Lead</div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <label>
            <span>Name</span>
            <input
              placeholder="Full name"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            <span>Email</span>
            <input
              type="email"
              placeholder="email@company.com"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label>
            <span>Phone</span>
            <input
              placeholder="+1 000 000 0000"
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label>
            <span>Source</span>
            <select value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>
              {SOURCES.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <div className="modal-actions">
            <button type="button" className="modal-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="modal-submit">Add Lead</button>
          </div>
        </form>
      </div>
    </div>
  );
}

const Dashboard = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedLead, setSelectedLead] = useState(null);
  const [showAddLead, setShowAddLead] = useState(false);
  const [sortKey, setSortKey] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState({ msg: '', visible: false });
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const username = localStorage.getItem('username');

  const showToast = (msg) => {
    setToast({ msg, visible: true });
    setTimeout(() => setToast(t => ({ ...t, visible: false })), 2200);
  };

  const fetchLeads = async () => {
    try {
      const res = await axios.get('http://localhost:8001/api/leads', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLeads(res.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        navigate('/login');
      }
    }
    setLoading(false);
  };

  useEffect(() => { fetchLeads(); }, []);

  const updateStatus = async (id, status) => {
    await axios.put(`http://localhost:8001/api/leads/${id}/status`,
      { status },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    showToast('Status updated');
    fetchLeads();
  };

  const addNote = async (id, text) => {
    await axios.post(`http://localhost:8001/api/leads/${id}/notes`,
      { text },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    showToast('Note saved');
    await fetchLeads();
    setSelectedLead(prev => leads.find(l => l._id === id) ?? prev);
  };

  const deleteLead = async (id) => {
    await axios.delete(`http://localhost:8001/api/leads/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (selectedLead?._id === id) setSelectedLead(null);
    showToast('Lead deleted');
    fetchLeads();
  };

  const addLead = async (form) => {
    await axios.post('http://localhost:8001/api/leads', form, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setShowAddLead(false);
    showToast('Lead added ✦');
    fetchLeads();
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = '/login';
  };

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const initials = username
    ? username.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'NK';

  const total = leads.length || 1;
  const counts = {
    new: leads.filter(l => l.status === 'new').length,
    contacted: leads.filter(l => l.status === 'contacted').length,
    converted: leads.filter(l => l.status === 'converted').length,
    lost: leads.filter(l => l.status === 'lost').length,
  };

  const filtered = leads
    .filter(l => filter === 'all' || l.status === filter)
    .filter(l => {
      const q = search.toLowerCase();
      return !q || l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey];
      if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase(); }
      return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });

  const SortIcon = ({ k }) => (
    <span className={`sort-icon ${sortKey === k ? 'sort-active' : ''}`}>
      {sortKey === k ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
    </span>
  );

  return (
    <div className={`dash-root ${selectedLead ? 'panel-open' : ''}`}>
      {/* Navbar */}
      <nav className="dash-nav">
        <div className="dash-logo">NEX<span>US</span> CRM</div>
        <div className="dash-nav-center">
          <input
            className="dash-search"
            placeholder="Search leads…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="dash-nav-right">
          <div className="dash-user">
            <div className="dash-avatar">{initials}</div>
            <span>{username}</span>
          </div>
          <button className="dash-logout" onClick={logout}>Logout</button>
        </div>
      </nav>

      {/* Stats */}
      <div className="dash-stats">
        <StatCard icon="◈" num={leads.length} label="Total Leads" fillPct={100} />
        <StatCard icon="✦" num={counts.new} label="New" fillPct={Math.round(counts.new / total * 100)} />
        <StatCard icon="◎" num={counts.contacted} label="Contacted" fillPct={Math.round(counts.contacted / total * 100)} />
        <StatCard icon="❋" num={counts.converted} label="Converted" fillPct={Math.round(counts.converted / total * 100)} />
      </div>

      <div className="dash-divider" />

      {/* Toolbar */}
      <div className="dash-toolbar">
        <div className="dash-filters">
          {['all', 'new', 'contacted', 'converted', 'lost'].map(f => (
            <button
              key={f}
              className={`dash-filter-btn ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
              {f !== 'all' && (
                <span className="filter-count">{counts[f]}</span>
              )}
            </button>
          ))}
        </div>
        <button className="dash-add-btn" onClick={() => setShowAddLead(true)}>
          + Add Lead
        </button>
      </div>

      {/* Table */}
      <div className="dash-table-wrap">
        {loading ? (
          <div className="dash-loading">
            <div className="loading-dots"><span /><span /><span /></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="dash-empty">
            {search ? `No leads match "${search}"` : 'No leads found'}
          </div>
        ) : (
          <table className="dash-table">
            <thead>
              <tr>
                <th onClick={() => toggleSort('name')} className="sortable">Name <SortIcon k="name" /></th>
                <th>Email</th>
                <th>Phone</th>
                <th>Source</th>
                <th onClick={() => toggleSort('score')} className="sortable">Score <SortIcon k="score" /></th>
                <th>Status</th>
                <th onClick={() => toggleSort('createdAt')} className="sortable">Date <SortIcon k="createdAt" /></th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(lead => (
                <tr
                  key={lead._id}
                  className={selectedLead?._id === lead._id ? 'row-selected' : ''}
                >
                  <td className="td-name">{lead.name}</td>
                  <td className="td-muted">{lead.email}</td>
                  <td className="td-muted">{lead.phone || '—'}</td>
                  <td><span className="source-tag">{lead.source}</span></td>
                  <td>
                    {lead.score != null ? (
                      <div className="score-cell">
                        <span className="score-num" style={{ color: scoreColor(lead.score) }}>
                          {lead.score}
                        </span>
                        <div className="score-track">
                          <div
                            className="score-fill"
                            style={{ width: `${lead.score}%`, background: scoreColor(lead.score) }}
                          />
                        </div>
                      </div>
                    ) : <span className="td-muted">—</span>}
                  </td>
                  <td>
                    <select
                      className="status-select"
                      value={lead.status}
                      style={{ color: STATUS_COLORS[lead.status] }}
                      onChange={e => updateStatus(lead._id, e.target.value)}
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="converted">Converted</option>
                      <option value="lost">Lost</option>
                    </select>
                  </td>
                  <td className="td-muted td-date">
                    {new Date(lead.createdAt).toLocaleDateString()}
                  </td>
                  <td className="dash-actions">
                    <button
                      className={`btn-notes ${selectedLead?._id === lead._id ? 'btn-notes-active' : ''}`}
                      onClick={() => setSelectedLead(selectedLead?._id === lead._id ? null : lead)}
                    >
                      Notes {lead.notes.length > 0 && <span className="note-badge">{lead.notes.length}</span>}
                    </button>
                    <button className="btn-delete" onClick={() => deleteLead(lead._id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Notes Panel */}
      <NotesPanel
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onAddNote={addNote}
      />

      {/* Add Lead Modal */}
      {showAddLead && (
        <AddLeadModal onAdd={addLead} onClose={() => setShowAddLead(false)} />
      )}

      {/* Toast */}
      <Toast message={toast.msg} visible={toast.visible} />
    </div>
  );
};

export default Dashboard;