import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Settings, ShieldCheck, AlertCircle, RefreshCw, Layers, Sliders, Play, Trash2, Edit 
} from 'lucide-react';
import { AuditLog, User } from '../types';

interface AdminDashboardProps {
  token: string;
  user: { id: string; name: string; email: string; role: string };
  triggerNotification: (msg: string, type: 'success' | 'info' | 'warning') => void;
  devReloadTrigger: number;
}

export default function AdminDashboard({ token, user, triggerNotification, devReloadTrigger }: AdminDashboardProps) {
  // Navigation tabs of admin
  type SubTab = 'users' | 'weights' | 'audit' | 'roles';
  const [subTab, setSubTab] = useState<SubTab>('users');

  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Configure weights form
  const [skillWeight, setSkillWeight] = useState(70);
  const [levelWeight, setLevelWeight] = useState(30);

  // Search filter options
  const [searchQuery, setSearchQuery] = useState('');
  const [logActionFilter, setLogActionFilter] = useState('All');

  // Career Roles Catalogs Creator (Admin-only creation workflow!)
  const [careerRoles, setCareerRoles] = useState<any[]>([]);
  const [newRoleTitle, setNewRoleTitle] = useState('');
  const [newRoleDept, setNewRoleDept] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  
  // Custom requirements skills list creator
  const [reqSkills, setReqSkills] = useState<{ skillName: string; minLevel: 'Beginner' | 'Intermediate' | 'Advanced' }[]>([]);
  const [tempSkillName, setTempSkillName] = useState('');
  const [tempSkillLevel, setTempSkillLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');

  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  useEffect(() => {
    fetchAdminInformation();
  }, [subTab, devReloadTrigger]);

  const fetchAdminInformation = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (subTab === 'users') {
        const usersRes = await axios.get('/api/admin/users', axiosConfig);
        setUsers(usersRes.data.data || []);
      } else if (subTab === 'weights') {
        const weightsRes = await axios.get('/api/admin/weights', axiosConfig);
        if (weightsRes.data.data) {
          setSkillWeight(weightsRes.data.data.skillMatchPercent);
          setLevelWeight(weightsRes.data.data.levelMatchPercent);
        }
      } else if (subTab === 'audit') {
        const logsRes = await axios.get('/api/admin/logs', axiosConfig);
        setLogs(logsRes.data.data || []);
      } else if (subTab === 'roles') {
        const rolesRes = await axios.get('/api/roles', axiosConfig);
        setCareerRoles(rolesRes.data.data || []);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.error?.message || 'Failed to sync Admin dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateWeights = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (skillWeight + levelWeight !== 100) {
      triggerNotification('Evaluation weights sum variables must equate precisely to 100%', 'warning');
      return;
    }

    try {
      await axios.post('/api/admin/weights', {
        skillMatchPercent: skillWeight,
        levelMatchPercent: levelWeight
      }, axiosConfig);
      triggerNotification('Deterministic Matching Config Weights updated successfully!', 'success');
      fetchAdminInformation();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to save config weights');
    }
  };

  const handleToggleUserSuspension = async (userId: string, currentStatus: string) => {
    try {
      const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
      await axios.put(`/api/admin/users/${userId}`, {
        status: nextStatus
      }, axiosConfig);
      
      triggerNotification(`User account state successfully changed to ${nextStatus}`, 'success');
      fetchAdminInformation();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to modify account state');
    }
  };

  const handleUserRoleChange = async (userId: string, nextRole: any) => {
    try {
      await axios.put(`/api/admin/users/${userId}`, {
        role: nextRole
      }, axiosConfig);
      
      triggerNotification(`Role changed to ${nextRole} successfully!`, 'success');
      fetchAdminInformation();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to modify user role');
    }
  };

  // Add temporary skill to catalog creator form
  const handleAddTempSkill = () => {
    if (!tempSkillName.trim()) {
      triggerNotification('Specify skill name', 'warning');
      return;
    }
    setReqSkills(prev => [...prev, { skillName: tempSkillName.trim(), minLevel: tempSkillLevel }]);
    setTempSkillName('');
  };

  const handleRemoveTempSkill = (idx: number) => {
    setReqSkills(prev => prev.filter((_, i) => i !== idx));
  };

  // Submit new Career Role Target
  const handleCreateCareerRoleObj = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleTitle || !newRoleDept || reqSkills.length === 0) {
      triggerNotification('Specify title, department, and add at least one required skill', 'warning');
      return;
    }

    setErrorMsg(null);
    try {
      await axios.post('/api/roles', {
        title: newRoleTitle.trim(),
        department: newRoleDept.trim(),
        description: newRoleDesc.trim(),
        requiredSkills: reqSkills
      }, axiosConfig);

      triggerNotification(`Career Target: ${newRoleTitle} successfully generated!`, 'success');
      
      // Reset forms
      setNewRoleTitle('');
      setNewRoleDept('');
      setNewRoleDesc('');
      setReqSkills([]);

      fetchAdminInformation();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to deploy career target role catalog');
    }
  };

  const handleDeleteCareerRoleObj = async (id: string, name: string) => {
    try {
      await axios.delete(`/api/roles/${id}`, axiosConfig);
      triggerNotification(`Successfully deleted career target: ${name}`, 'info');
      fetchAdminInformation();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to delete career catalog');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-green-700 bg-green-50 px-2.5 py-1 rounded-full">
            Active System Admin credentials log
          </span>
          <h1 className="text-3xl font-bold font-display text-gray-900 mt-2">{user.name}</h1>
          <p className="text-sm text-gray-500 mt-1">Configure weights, inspect security audit lists, and deploy career target templates.</p>
        </div>
        
        <button 
          onClick={fetchAdminInformation}
          className="p-2 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-500 transition-colors"
          title="Refresh statistics"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-4">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <div className="text-xs">
            <span className="font-semibold text-sm">System Conflict Code:</span>
            <p>{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Sub tabs of Admin Panel */}
      <div className="flex border-b border-gray-200 gap-1 overflow-x-auto">
        <button
          onClick={() => setSubTab('users')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            subTab === 'users' ? 'border-indigo-650 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Users className="w-4 h-4 inline-block mr-1.5" />
          User Accounts Directory
        </button>

        <button
          onClick={() => setSubTab('roles')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            subTab === 'roles' ? 'border-indigo-650 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Layers className="w-4 h-4 inline-block mr-1.5" />
          Build Career Target Roles
        </button>

        <button
          onClick={() => setSubTab('weights')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            subTab === 'weights' ? 'border-indigo-650 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Sliders className="w-4 h-4 inline-block mr-1.5" />
          Matching Weights Calibration
        </button>

        <button
          onClick={() => setSubTab('audit')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            subTab === 'audit' ? 'border-indigo-650 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <ShieldCheck className="w-4 h-4 inline-block mr-1.5" />
          System Audit log
        </button>
      </div>

      <div className="min-h-[400px]">
        {/* ================= USERS PANEL ================= */}
        {subTab === 'users' && (
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold font-display text-gray-950 mb-4">User Accounts Registry</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-4 font-semibold">User details</th>
                    <th className="py-3 px-4 font-semibold">Designated Role</th>
                    <th className="py-3 px-4 font-semibold">Verification status</th>
                    <th className="py-3 px-4 font-semibold">Status state</th>
                    <th className="py-3 px-4 font-semibold text-right">Interactive Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-y-gray-50">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50/50">
                      <td className="py-3.5 px-4 font-medium">
                        <div>
                          <p className="font-semibold text-gray-800 text-sm">{u.name}</p>
                          <p className="text-gray-400 text-xs font-mono">{u.email}</p>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={u.role}
                          onChange={(e) => handleUserRoleChange(u.id, e.target.value as any)}
                          className="bg-transparent text-xs hover:bg-gray-100 p-1 rounded font-semibold border border-transparent hover:border-gray-200 transition-all font-display focus:outline-none focus:ring-1 focus:ring-indigo-600 text-indigo-700"
                        >
                          <option value="Student">Student</option>
                          <option value="Mentor">Mentor</option>
                          <option value="Placement Officer">Placement Officer</option>
                          <option value="Admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          u.isEmailVerified ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-650'
                        }`}>
                          {u.isEmailVerified ? 'Verified OTP' : 'Pending OTP'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          u.status === 'active' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleToggleUserSuspension(u.id, u.status)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                            u.status === 'active' 
                              ? 'text-red-700 bg-red-50 hover:bg-red-150' 
                              : 'text-indigo-750 bg-indigo-50 hover:bg-indigo-100'
                          }`}
                        >
                          {u.status === 'active' ? 'Suspend Account' : 'Activate Account'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= CAREER ROLE BUILDER PANEL ================= */}
        {subTab === 'roles' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm h-fit space-y-4">
              <h3 className="font-display font-bold text-lg text-gray-900 mb-2">Build New Career Target role</h3>
              
              <form onSubmit={handleCreateCareerRoleObj} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Target Role Title</label>
                  <input 
                    type="text" 
                    value={newRoleTitle}
                    onChange={(e) => setNewRoleTitle(e.target.value)}
                    placeholder="e.g. Frontend React Developer"
                    className="w-full text-xs bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Department Scope</label>
                  <input 
                    type="text" 
                    value={newRoleDept}
                    onChange={(e) => setNewRoleDept(e.target.value)}
                    placeholder="e.g. Computer Science / Info Tech"
                    className="w-full text-xs bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Role Description / Scope</label>
                  <textarea 
                    value={newRoleDesc}
                    onChange={(e) => setNewRoleDesc(e.target.value)}
                    placeholder="Describe tasks, responsibilities, career options..."
                    rows={2}
                    className="w-full text-xs bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    required
                  />
                </div>

                {/* Requirements skills compiler */}
                <div className="border border-indigo-100/50 rounded-xl p-3 bg-indigo-50/20 space-y-3">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Compile Required Skills sheet:</span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <input 
                      type="text" 
                      placeholder="e.g. React" 
                      value={tempSkillName}
                      onChange={(e) => setTempSkillName(e.target.value)}
                      className="text-xs bg-white border border-gray-200 rounded p-1.5 focus:outline-none"
                    />
                    <select
                      value={tempSkillLevel}
                      onChange={(e) => setTempSkillLevel(e.target.value as any)}
                      className="text-xs bg-white border border-gray-200 rounded p-1.5 focus:outline-none"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddTempSkill}
                    className="w-full text-[10px] font-bold py-1 bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 rounded transition-all"
                  >
                    + Add skill to Role sheet
                  </button>

                  {reqSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {reqSkills.map((sk, idx) => (
                        <div key={idx} className="flex items-center gap-1 bg-white border border-gray-150 text-[10px] text-gray-700 px-2 py-0.5 rounded-full font-semibold">
                          <span>{sk.skillName} ({sk.minLevel})</span>
                          <button type="button" onClick={() => handleRemoveTempSkill(idx)} className="text-red-500 hover:text-red-700 font-bold ml-1">x</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all text-center"
                >
                  Generate Career role listing
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
              <h3 className="font-display font-semibold text-sm text-gray-900 border-b border-gray-100 pb-3 mb-4">Current Career target catalog listings</h3>
              
              <div className="space-y-4">
                {careerRoles.map((role) => (
                  <div key={role.id} className="p-4 border border-gray-100 rounded-xl space-y-2 relative hover:border-gray-250 transition-colors">
                    <button
                      onClick={() => handleDeleteCareerRoleObj(role.id, role.title)}
                      className="absolute top-4 right-4 text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-all"
                      title="Delete target Role"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                      {role.department}
                    </span>
                    <h4 className="font-display font-bold text-sm text-gray-950 mt-1">{role.title}</h4>
                    <p className="text-xs text-gray-500 leading-relaxed italic">{role.description}</p>
                    
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {role.requiredSkills.map((s: any, i: number) => (
                        <span key={i} className="text-[10px] font-semibold bg-gray-50 border border-gray-150 text-gray-700 px-2 py-1 rounded">
                          {s.skillName} • min level {s.minLevel}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= CALIBRATION WEIGHTS PANEL ================= */}
        {subTab === 'weights' && (
          <div className="max-w-xl bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h3 className="font-display font-medium text-lg text-gray-900 mb-1">Gap Analysis Matcher Calibrator</h3>
              <p className="text-xs text-gray-500">Tune the deterministic score calculations directly from here. The total proportion weight variables sum must always equal exactly 100%.</p>
            </div>

            <form onSubmit={handleUpdateWeights} className="space-y-5 pt-2">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-gray-600">Skill Presence Weight Proportion:</span>
                  <span className="text-indigo-600 font-bold">{skillWeight}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  step="5"
                  value={skillWeight}
                  onChange={(e) => {
                    const sk = parseInt(e.target.value);
                    setSkillWeight(sk);
                    setLevelWeight(100 - sk);
                  }}
                  className="w-full accent-indigo-650 h-2 bg-gray-100 rounded-lg cursor-pointer"
                />
                <span className="text-[10px] text-gray-400 leading-relaxed block italic">Focus on whether the student possesses verified evidence matching the required skill name in portfolio logs.</span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-gray-600">Proficiency Levels Metric Weight Proportion:</span>
                  <span className="text-indigo-600 font-bold">{levelWeight}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  step="5"
                  value={levelWeight}
                  onChange={(e) => {
                    const lv = parseInt(e.target.value);
                    setLevelWeight(lv);
                    setSkillWeight(100 - lv);
                  }}
                  className="w-full accent-indigo-650 h-2 bg-gray-100 rounded-lg cursor-pointer"
                />
                <span className="text-[10px] text-gray-400 leading-relaxed block italic">Refines score calculations depending on how closely the student's verified proficiency level matches or exceeds target specs.</span>
              </div>

              <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-150 text-xs">
                <span className="text-gray-500 font-medium">Verify sum parameters:</span>
                <span className={`font-bold ${skillWeight + levelWeight === 100 ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'} px-2 py-0.5 rounded`}>
                  {skillWeight + levelWeight}% total
                </span>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold text-white bg-indigo-650 hover:bg-indigo-700 rounded-xl transition-all shadow-sm"
              >
                Save Matching Weights
              </button>
            </form>
          </div>
        )}

        {/* ================= AUDIT LOG PANEL ================= */}
        {subTab === 'audit' && (
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h3 className="font-display font-medium text-lg text-gray-900 mb-1">System Audit Logger</h3>
                <p className="text-xs text-gray-400">Strict chronological logs of destructives, system config modifications, and logins.</p>
              </div>

              {/* Filters */}
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Search logs changes..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="text-xs bg-gray-50 border border-gray-180 rounded-lg px-3 py-1.5 focus:outline-none focus:bg-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3 font-semibold">Log ID</th>
                    <th className="py-2.5 px-3 font-semibold">User info</th>
                    <th className="py-2.5 px-3 font-semibold">Action</th>
                    <th className="py-2.5 px-3 font-semibold">Changes &amp; details</th>
                    <th className="py-2.5 px-3 font-semibold">IP / User Agent</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-y-gray-50 font-sans">
                  {logs
                    .filter(l => 
                      searchQuery === '' || 
                      l.changes.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      l.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      l.userName.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map((l) => (
                      <tr key={l.id} className="hover:bg-gray-50/50">
                        <td className="py-3 px-3 font-mono text-[10px] text-gray-450">{l.id}</td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-gray-800">{l.userName}</p>
                          <p className="text-gray-400 text-[10px] font-mono">{l.userEmail}</p>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-semibold text-[10px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                            {l.action}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-gray-600 max-w-xs truncate" title={l.changes}>{l.changes}</td>
                        <td className="py-3 px-3 text-[10px] text-gray-400 font-mono">
                          <p>{l.ipAddress}</p>
                          <p className="max-w-[124px] truncate" title={l.userAgent}>{l.userAgent}</p>
                        </td>
                        <td className="py-3 px-3 text-right text-gray-400 shrink-0 text-[10px]">
                          {new Date(l.timestamp).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
