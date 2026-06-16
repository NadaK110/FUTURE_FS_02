import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [noteText, setNoteText] = useState('');
  const [selectedLead, setSelectedLead] = useState(null);
  const [showAddLead, setShowAddLead] = useState(false);
  const [newLead, setNewLead] = useState({ name: '', email: '', phone: '', source: 'Website' });
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const username = localStorage.getItem('username');

  const fetchLeads = async () => {
    try {
      const res = await axios.get('http://localhost:8001/api/leads', {
        headers: { Authorization: `Bearer ${token}` }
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
    fetchLeads();
  };

  const addNote = async (id) => {
    if (!noteText.trim()) return;
    await axios.post(`http://localhost:8001/api/leads/${id}/notes`,
      { text: noteText },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    setNoteText('');
    fetchLeads();
  };

  const deleteLead = async (id) => {
    await axios.delete(`http://localhost:8001/api/leads/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    fetchLeads();
  };

  const addLead = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:8001/api/leads', newLead);
    setNewLead({ name: '', email: '', phone: '', source: 'Website' });
    setShowAddLead(false);
    fetchLeads();
  };

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const filtered = filter === 'all' ? leads : leads.filter(l => l.status === filter);

  const statusColor = {
    new: '#a855f7',
    contacted: '#3b82f6',
    converted: '#22c55e',
    lost: '#ef4444'
  };

  return (
    <div className="dash-root">
      {/* Navbar */}
      <nav className="dash-nav">
        <div className="dash-logo">NADAK CRM</div>
        <div className="dash-nav-right">
          <span className="dash-user">👤 {username}</span>
          <button className="dash-logout" onClick={logout}>Logout</button>
        </div>
      </nav>

      {/* Stats */}
      <div className="dash-stats">
        <div className="dash-stat">
          <div className="dash-stat-num">{leads.length}</div>
          <div className="dash-stat-label">Total Leads</div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-num">{leads.filter(l => l.status === 'new').length}</div>
          <div className="dash-stat-label">New</div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-num">{leads.filter(l => l.status === 'contacted').length}</div>
          <div className="dash-stat-label">Contacted</div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-num">{leads.filter(l => l.status === 'converted').length}</div>
          <div className="dash-stat-label">Converted</div>
        </div>
      </div>

      {/* Filters + Add Lead */}
      <div className="dash-toolbar">
        <div className="dash-filters">
          {['all', 'new', 'contacted', 'converted', 'lost'].map(f => (
            <button
              key={f}
              className={`dash-filter-btn ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <button className="dash-add-btn" onClick={() => setShowAddLead(!showAddLead)}>
          + Add Lead
        </button>
      </div>

      {/* Add Lead Form */}
      {showAddLead && (
        <div className="dash-add-form">
          <form onSubmit={addLead}>
            <input placeholder="Name" value={newLead.name} onChange={e => setNewLead({...newLead, name: e.target.value})} required />
            <input placeholder="Email" type="email" value={newLead.email} onChange={e => setNewLead({...newLead, email: e.target.value})} required />
            <input placeholder="Phone" value={newLead.phone} onChange={e => setNewLead({...newLead, phone: e.target.value})} />
            <select value={newLead.source} onChange={e => setNewLead({...newLead, source: e.target.value})}>
              <option>Website</option>
              <option>Referral</option>
              <option>Social Media</option>
              <option>Email</option>
              <option>Other</option>
            </select>
            <button type="submit">Add Lead</button>
            <button type="button" onClick={() => setShowAddLead(false)}>Cancel</button>
          </form>
        </div>
      )}

      {/* Leads Table */}
      <div className="dash-table-wrap">
        {loading ? (
          <div className="dash-loading">Loading leads...</div>
        ) : filtered.length === 0 ? (
          <div className="dash-empty">No leads found</div>
        ) : (
          <table className="dash-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Source</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(lead => (
                <tr key={lead._id}>
                  <td>{lead.name}</td>
                  <td>{lead.email}</td>
                  <td>{lead.phone || '—'}</td>
                  <td>{lead.source}</td>
                  <td>
                    <select
                      className="status-select"
                      value={lead.status}
                      style={{ color: statusColor[lead.status] }}
                      onChange={e => updateStatus(lead._id, e.target.value)}
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="converted">Converted</option>
                      <option value="lost">Lost</option>
                    </select>
                  </td>
                  <td>{new Date(lead.createdAt).toLocaleDateString()}</td>
                  <td className="dash-actions">
                    <button className="btn-notes" onClick={() => setSelectedLead(selectedLead?._id === lead._id ? null : lead)}>
                      Notes ({lead.notes.length})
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
      {selectedLead && (
        <div className="notes-panel">
          <div className="notes-header">
            <div className="notes-title">Notes — {selectedLead.name}</div>
            <button onClick={() => setSelectedLead(null)}>✕</button>
          </div>
          <div className="notes-list">
            {selectedLead.notes.length === 0 ? (
              <div className="notes-empty">No notes yet</div>
            ) : (
              selectedLead.notes.map((note, i) => (
                <div key={i} className="note-item">
                  <div className="note-text">{note.text}</div>
                  <div className="note-date">{new Date(note.createdAt).toLocaleDateString()}</div>
                </div>
              ))
            )}
          </div>
          <div className="notes-add">
            <input
              placeholder="Add a note..."
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
            />
            <button onClick={() => addNote(selectedLead._id)}>Add</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;