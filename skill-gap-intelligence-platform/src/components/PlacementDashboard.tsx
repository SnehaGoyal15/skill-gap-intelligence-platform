import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Award, BarChart3, Download, RefreshCw, AlertCircle, FileText, CheckCircle2 
} from 'lucide-react';

interface PlacementDashboardProps {
  token: string;
  user: { id: string; name: string; email: string; role: string };
  triggerNotification: (msg: string, type: 'success' | 'info' | 'warning') => void;
  devReloadTrigger: number;
}

export default function PlacementDashboard({ token, user, triggerNotification, devReloadTrigger }: PlacementDashboardProps) {
  const [reportData, setReportData] = useState<{
    totalStudentsReg: number;
    totalVerifiedEvidences: number;
    skillDistribution: { name: string; count: number }[];
    rolesReadiness: { roleTitle: string; avgScore: number }[];
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter option is draft for student department list
  const [deptFilter, setDeptFilter] = useState('All');

  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  useEffect(() => {
    fetchPlacementReport();
  }, [devReloadTrigger]);

  const fetchPlacementReport = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await axios.get('/api/placement/report', axiosConfig);
      setReportData(res.data.data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.error?.message || 'Failed to generate placement intelligence reports');
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerExport = () => {
    triggerNotification('Generating printable placement report... (Check print parameters)', 'success');
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
            Active Placement Officer Log
          </span>
          <h1 className="text-3xl font-bold font-display text-gray-900 mt-2">{user.name}</h1>
          <p className="text-sm text-gray-500 mt-1">Review average student readiness metrics, evaluate scarcity, and export analytical printouts.</p>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={fetchPlacementReport}
            className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4 animate-spin-once" />
            Refresh Graphs
          </button>

          <button 
            onClick={handleTriggerExport}
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-650 hover:bg-indigo-700 rounded-xl transition-all shadow-sm flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Printable Report
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <div>
            <span className="font-semibold text-sm">System Conflict:</span>
            <p className="text-xs">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Metrics board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-400 block uppercase tracking-wider">Registered Student Population</span>
            <span className="text-2xl font-bold font-display text-gray-950">{reportData?.totalStudentsReg || 0} students</span>
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-green-50 rounded-xl text-green-600">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-400 block uppercase tracking-wider">Verified Skill Evidences</span>
            <span className="text-2xl font-bold font-display text-gray-950">{reportData?.totalVerifiedEvidences || 0} certifications</span>
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-400 block uppercase tracking-wider">Identified Unique Skills</span>
            <span className="text-2xl font-bold font-display text-gray-950">{reportData?.skillDistribution.length || 0} unique items</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Career Targets Average Readiness Chart */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <h3 className="font-display font-medium text-lg text-gray-900">Career Targets Average Student Readiness</h3>
            <p className="text-xs text-gray-400">Match score aggregation computed deterministically across students.</p>
          </div>

          <div className="space-y-4 pt-2">
            {reportData?.rolesReadiness && reportData.rolesReadiness.length > 0 ? (
              reportData.rolesReadiness.map((role, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-gray-800">{role.roleTitle}</span>
                    <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">{role.avgScore}% avg match</span>
                  </div>
                  <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-600 rounded-full transition-all duration-500" 
                      style={{ width: `${role.avgScore}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-400 italic text-center py-10">No career target evaluations completed yet.</p>
            )}
          </div>
        </div>

        {/* Scarcity / Skill distribution panel */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <h3 className="font-display font-medium text-lg text-gray-900">Verified Campus Skills Distribution</h3>
            <p className="text-xs text-gray-400 font-medium">Tracking verified student counts for curriculum gaps identification.</p>
          </div>

          <div className="space-y-3 pt-2">
            {reportData?.skillDistribution && reportData.skillDistribution.length > 0 ? (
              reportData.skillDistribution.map((skill, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs border-b border-gray-50 pb-2.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    <span className="font-semibold text-gray-800">{skill.name}</span>
                  </div>
                  <span className="font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded font-mono">
                    {skill.count} verified student{skill.count > 1 ? 's' : ''}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-400 italic text-center py-10">No verified student skills registered yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Hidden printable report layout for window.print() */}
      <div className="hidden print:block bg-white p-8 space-y-6 text-black">
        <div className="border-b-2 border-black pb-4">
          <h1 className="text-3xl font-bold">SGIP Campus Readiness &amp; Gaps Intelligence Report</h1>
          <p className="text-sm">Generated on: {new Date().toLocaleDateString()} | Author: Campus Placement Officer</p>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center border-b pb-4">
          <div>
            <span className="text-xs uppercase font-semibold text-gray-500 block">Students</span>
            <span className="text-xl font-bold">{reportData?.totalStudentsReg}</span>
          </div>
          <div>
            <span className="text-xs uppercase font-semibold text-gray-500 block">Verified Evidences</span>
            <span className="text-xl font-bold">{reportData?.totalVerifiedEvidences}</span>
          </div>
          <div>
            <span className="text-xs uppercase font-semibold text-gray-500 block">Prevalent Skills</span>
            <span className="text-xl font-bold">{reportData?.skillDistribution.length}</span>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-bold border-b">Role Readiness Scoreboards</h2>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="py-2 font-semibold">Career Role Title</th>
                <th className="py-2 text-right font-semibold">Average Student Readiness Match</th>
              </tr>
            </thead>
            <tbody>
              {reportData?.rolesReadiness.map((role, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2 font-medium">{role.roleTitle}</td>
                  <td className="py-2 text-right font-bold font-mono">{role.avgScore}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-4 pt-4">
          <h2 className="text-lg font-bold border-b">Skill Distribution scarcity analytics</h2>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="py-2 font-semibold">Skill Name</th>
                <th className="py-2 text-right font-semibold">Verified Students count</th>
              </tr>
            </thead>
            <tbody>
              {reportData?.skillDistribution.map((s, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2 font-medium">{s.name}</td>
                  <td className="py-2 text-right font-semibold font-mono">{s.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
