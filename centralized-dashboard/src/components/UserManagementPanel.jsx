import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Shield, Key, Mail, Building, Trash2, CheckCircle2, UserCheck, ShieldCheck, Lock } from 'lucide-react';

const INITIAL_USERS = [
  {
    id: 'user-001',
    name: 'Nithyananthan',
    username: 'admin',
    email: 'admin@nitechspark.com',
    department: 'Executive Management',
    role: 'Super Admin',
    createdAt: '2026-11-01',
    status: 'Active',
    twoFactor: true
  },
  {
    id: 'user-002',
    name: 'DLP Security Officer',
    username: 'secops',
    email: 'secops@nitechspark.com',
    department: 'Information Security / DLP',
    role: 'DLP Security Officer',
    createdAt: '2026-11-10',
    status: 'Active',
    twoFactor: true
  },
  {
    id: 'user-003',
    name: 'Compliance Auditor',
    username: 'auditor',
    email: 'audit@nitechspark.com',
    department: 'Finance & Compliance',
    role: 'Auditor (Read-Only)',
    createdAt: '2026-11-12',
    status: 'Active',
    twoFactor: false
  }
];

export default function UserManagementPanel() {
  const [users, setUsers] = useState(() => {
    try {
      const saved = localStorage.getItem('niteops_portal_users');
      return saved ? JSON.parse(saved) : INITIAL_USERS;
    } catch {
      return INITIAL_USERS;
    }
  });

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Information Security / DLP');
  const [role, setRole] = useState('DLP Security Officer');
  const [password, setPassword] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    localStorage.setItem('niteops_portal_users', JSON.stringify(users));
  }, [users]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleCreateUser = (e) => {
    e.preventDefault();
    if (!name.trim() || !username.trim() || !email.trim()) {
      alert('Please fill in all required fields.');
      return;
    }

    const newUser = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      department,
      role,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'Active',
      twoFactor: true
    };

    setUsers([newUser, ...users]);
    setName('');
    setUsername('');
    setEmail('');
    setPassword('');
    showToast(`User ${newUser.name} created successfully!`);
  };

  const handleDeleteUser = (id, uName) => {
    if (users.length <= 1) {
      alert('Cannot delete the primary administrator account.');
      return;
    }
    if (confirm(`Are you sure you want to delete user ${uName}?`)) {
      setUsers(users.filter((u) => u.id !== id));
      showToast(`User ${uName} removed.`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {toast && (
        <div
          style={{
            background: 'rgba(0, 245, 212, 0.15)',
            border: '1px solid #00f5d4',
            color: '#00f5d4',
            padding: '10px 16px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.9rem'
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Grid: Create User Form + User Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Create User Card */}
        <div className="glass-panel">
          <div className="section-header" style={{ marginBottom: '14px' }}>
            <h3 className="section-title" style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <UserPlus size={18} color="#00f5d4" /> Create New Portal User
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>RBAC Privileged Access</span>
          </div>

          <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Full Name *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Arun Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Username *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. arun.sec"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Email *</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="arun@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Department</label>
                <select className="input-field" value={department} onChange={(e) => setDepartment(e.target.value)}>
                  <option value="Information Security / DLP">Information Security / DLP</option>
                  <option value="Finance & Accounting">Finance & Accounting</option>
                  <option value="Marketing & Sales">Marketing & Sales</option>
                  <option value="Engineering & IT">Engineering & IT</option>
                  <option value="Executive Management">Executive Management</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Role (RBAC)</label>
                <select className="input-field" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="Super Admin">Super Admin (Full Access)</option>
                  <option value="DLP Security Officer">DLP Security Officer (Policy & Logs)</option>
                  <option value="Auditor (Read-Only)">Auditor (Read-Only Telemetry)</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Initial Temporary Password</label>
              <input
                type="password"
                className="input-field"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: '8px', justifyContent: 'center' }}>
              <UserPlus size={15} /> Add User to NiteOps™
            </button>
          </form>
        </div>

        {/* Roles & Privilege Matrix */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="section-header" style={{ marginBottom: '14px' }}>
              <h3 className="section-title" style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="#38bdf8" /> Role-Based Access Control (RBAC)
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
                <span style={{ fontWeight: 700, color: '#f59e0b' }}>👑 Super Admin:</span>
                <p style={{ color: '#94a3b8', margin: '4px 0 0 0' }}>Full system authority. Manage clients, generate RSA-4096 licenses, push policies, create users, trigger fleet updates.</p>
              </div>
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(0, 245, 212, 0.08)', border: '1px solid rgba(0, 245, 212, 0.25)' }}>
                <span style={{ fontWeight: 700, color: '#00f5d4' }}>🛡️ DLP Security Officer:</span>
                <p style={{ color: '#94a3b8', margin: '4px 0 0 0' }}>Configure DLP Guard, web blocklists, process restrictions, and review live security incident logs.</p>
              </div>
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(168, 85, 247, 0.08)', border: '1px solid rgba(168, 85, 247, 0.25)' }}>
                <span style={{ fontWeight: 700, color: '#c084fc' }}>👁️ Auditor (Read-Only):</span>
                <p style={{ color: '#94a3b8', margin: '4px 0 0 0' }}>Read-only access to live fleet telemetry, idle monitoring charts, and compliance exports. No policy mutation.</p>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '16px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.8rem', color: '#94a3b8' }}>
            <Lock size={15} color="#00f5d4" />
            <span>All sessions protected with Zero-Leak cryptographic token verification.</span>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-panel">
        <div className="section-header" style={{ marginBottom: '14px' }}>
          <h3 className="section-title" style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} color="#00f5d4" /> Active Portal Accounts ({users.length})
          </h3>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)', color: '#64748b', textAlign: 'left' }}>
                <th style={{ padding: '10px' }}>User</th>
                <th style={{ padding: '10px' }}>Department</th>
                <th style={{ padding: '10px' }}>Role</th>
                <th style={{ padding: '10px' }}>Created</th>
                <th style={{ padding: '10px' }}>Security</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                  <td style={{ padding: '12px 10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, rgba(0, 245, 212, 0.25), rgba(59, 130, 246, 0.25))',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          color: '#00f5d4'
                        }}
                      >
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#f8fafc' }}>{u.name}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '10px', color: '#cbd5e1' }}>{u.department}</td>
                  <td style={{ padding: '10px' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        background:
                          u.role === 'Super Admin'
                            ? 'rgba(245, 158, 11, 0.15)'
                            : u.role === 'DLP Security Officer'
                            ? 'rgba(0, 245, 212, 0.15)'
                            : 'rgba(168, 85, 247, 0.15)',
                        color:
                          u.role === 'Super Admin'
                            ? '#f59e0b'
                            : u.role === 'DLP Security Officer'
                            ? '#00f5d4'
                            : '#c084fc',
                        border: `1px solid ${
                          u.role === 'Super Admin'
                            ? 'rgba(245, 158, 11, 0.3)'
                            : u.role === 'DLP Security Officer'
                            ? 'rgba(0, 245, 212, 0.3)'
                            : 'rgba(168, 85, 247, 0.3)'
                        }`
                      }}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td style={{ padding: '10px', color: '#94a3b8' }}>{u.createdAt}</td>
                  <td style={{ padding: '10px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#10b981', fontSize: '0.76rem' }}>
                      <CheckCircle2 size={13} /> {u.twoFactor ? '2FA Enabled' : 'Standard'}
                    </span>
                  </td>
                  <td style={{ padding: '10px', textAlign: 'right' }}>
                    {u.username !== 'admin' && (
                      <button
                        onClick={() => handleDeleteUser(u.id, u.name)}
                        className="btn btn-secondary"
                        style={{ padding: '4px 8px', color: '#f87171' }}
                        title="Remove user"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
