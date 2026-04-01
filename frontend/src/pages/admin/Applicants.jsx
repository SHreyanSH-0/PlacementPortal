import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Download, Search, Filter, Users } from 'lucide-react';

const statusMap = {
  Pending:    'badge-blue',
  Shortlisted:'badge-yellow',
  Selected:   'badge-green',
  Rejected:   'badge-red',
};

const Applicants = () => {
  const [applications, setApplications] = useState([]);
  const [selectedApps, setSelectedApps] = useState([]);
  const [filterCompany, setFilterCompany] = useState('');
  const [filterCgpa, setFilterCgpa] = useState('');
  const [bulkStatus, setBulkStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const fetchApps = async () => {
    const res = await axios.get('/admin/applicants');
    setApplications(res.data);
    setLoading(false);
  };

  useEffect(() => { fetchApps(); }, []);

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedApps(filteredApps.map(a => a._id));
    else setSelectedApps([]);
  };
  const toggleSelect = (id) => setSelectedApps(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  const handleBulkUpdate = async () => {
    if (!bulkStatus || selectedApps.length === 0) return;
    setUpdating(true);
    try {
      await axios.post('/admin/applications/bulk-update', { applicationIds: selectedApps, status: bulkStatus });
      setMsg({ type: 'success', text: `✅ Updated ${selectedApps.length} application(s) to "${bulkStatus}"` });
      setSelectedApps([]);
      setBulkStatus('');
      fetchApps();
    } catch {
      setMsg({ type: 'error', text: '❌ Failed to update applications.' });
    } finally {
      setUpdating(false);
      setTimeout(() => setMsg({ type: '', text: '' }), 4000);
    }
  };

  const companies = [...new Set(applications.map(a => a.internshipId?.companyName).filter(Boolean))];
  const filteredApps = applications.filter(a => {
    const matchCompany = filterCompany ? a.internshipId?.companyName === filterCompany : true;
    const matchCgpa = filterCgpa ? (a.studentId?.cgpa || 0) >= parseFloat(filterCgpa) : true;
    return matchCompany && matchCgpa;
  });

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <span className="spinner w-8 h-8 border-primary text-primary" />
    </div>
  );

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="page-header">
        <h1 className="page-title">Applicants</h1>
        <p className="page-subtitle">Review and manage student applications in bulk</p>
      </div>

      {msg.text && (
        <div className={msg.type === 'success' ? 'alert-success' : 'alert-error'}>
          <p>{msg.text}</p>
        </div>
      )}

      {/* Filters & Actions */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Filter size={15} className="text-slate-400 shrink-0" />
            <select
              value={filterCompany}
              onChange={e => setFilterCompany(e.target.value)}
              className="input-field max-w-xs text-sm"
            >
              <option value="">All Companies</option>
              {companies.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              type="number"
              min="0"
              max="10"
              step="0.1"
              placeholder="Min CGPA"
              value={filterCgpa}
              onChange={e => setFilterCgpa(e.target.value)}
              className="input-field max-w-xs text-sm w-32"
            />
          </div>

          {/* Bulk action */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {selectedApps.length > 0 && (
              <span className="badge-indigo shrink-0">{selectedApps.length} selected</span>
            )}
            <select
              value={bulkStatus}
              onChange={e => setBulkStatus(e.target.value)}
              className="input-field w-36 text-sm"
            >
              <option value="">Bulk Action</option>
              <option value="Shortlisted">Shortlist</option>
              <option value="Rejected">Reject</option>
              <option value="Selected">Select / Hire</option>
            </select>
            <button
              onClick={handleBulkUpdate}
              disabled={!bulkStatus || selectedApps.length === 0 || updating}
              className="btn-primary text-sm shrink-0"
            >
              {updating ? <><span className="spinner w-3 h-3" /> Updating...</> : 'Update'}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      {filteredApps.length === 0 ? (
        <div className="card empty-state">
          <p className="empty-state-icon"><Users size={40} /></p>
          <p className="empty-state-title">No applications found</p>
          <p className="empty-state-desc">Try changing the company filter.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="table-base">
            <thead className="table-head">
              <tr>
                <th className="table-th">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded accent-primary cursor-pointer"
                    onChange={handleSelectAll}
                    checked={selectedApps.length === filteredApps.length && filteredApps.length > 0}
                  />
                </th>
                <th className="table-th">Student</th>
                <th className="table-th">Company / Role</th>
                <th className="table-th">CGPA / Branch</th>
                <th className="table-th">Status</th>
                <th className="table-th">Resume</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {filteredApps.map(app => (
                <tr key={app._id} className={`table-row ${selectedApps.includes(app._id) ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''}`}>
                  <td className="table-td">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded accent-primary cursor-pointer"
                      checked={selectedApps.includes(app._id)}
                      onChange={() => toggleSelect(app._id)}
                    />
                  </td>
                  <td className="table-td">
                    <p className="font-semibold text-slate-900 dark:text-white capitalize">{app.studentId?.name || 'Unknown'}</p>
                    <p className="text-xs text-slate-400 dark:text-darkmuted">{app.studentId?.rollNumber}</p>
                  </td>
                  <td className="table-td">
                    <p className="font-semibold text-primary">{app.internshipId?.companyName}</p>
                    <p className="text-xs text-slate-500 dark:text-darkmuted">{app.internshipId?.role}</p>
                  </td>
                  <td className="table-td">
                    <span className="font-bold text-slate-700 dark:text-slate-200">{app.studentId?.cgpa}</span>
                    <span className="text-slate-400 mx-1">/</span>
                    <span className="text-slate-500 dark:text-darkmuted">{app.studentId?.branch}</span>
                  </td>
                  <td className="table-td">
                    <span className={statusMap[app.status] || 'badge-gray'}>{app.status}</span>
                  </td>
                  <td className="table-td">
                    {app.studentId?.resume ? (
                      <a
                        href={app.studentId.resume}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-primary hover:underline font-semibold text-sm"
                      >
                        <Download size={14} /> PDF
                      </a>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600 text-sm">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Applicants;
