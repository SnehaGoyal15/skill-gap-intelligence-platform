import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Award, Gift, Check, X, RefreshCw, AlertCircle, FileText, ExternalLink, Calendar 
} from 'lucide-react';
import { SkillEvidence } from '../types';

interface MentorDashboardProps {
  token: string;
  user: { id: string; name: string; email: string; role: string };
  triggerNotification: (msg: string, type: 'success' | 'info' | 'warning') => void;
  devReloadTrigger: number;
}

export default function MentorDashboard({ token, user, triggerNotification, devReloadTrigger }: MentorDashboardProps) {
  const [pendingEvidences, setPendingEvidences] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Verification feedbacks state mapped by evidence Id
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});

  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  useEffect(() => {
    fetchPendingQueue();
  }, [devReloadTrigger]);

  const fetchPendingQueue = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await axios.get('/api/mentor/pending-evidences', axiosConfig);
      setPendingEvidences(res.data.data || []);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.error?.message || 'Failed to load pending queue logs');
    } finally {
      setLoading(false);
    }
  };

  const handleVerificationDecision = async (id: string, decision: 'verified' | 'rejected') => {
    const comment = feedbacks[id] || '';
    if (decision === 'rejected' && !comment.trim()) {
      triggerNotification('Please provide a feedback comment specifying rejection reasons', 'warning');
      return;
    }

    try {
      await axios.post('/api/mentor/verify-evidence', {
        id,
        status: decision,
        comment: comment.trim()
      }, axiosConfig);

      triggerNotification(`Skill evidence marked as ${decision === 'verified' ? 'verified' : 'rejected'} successfully!`, 'success');
      
      // Clear specific feedback
      const updatedFeedbacks = { ...feedbacks };
      delete updatedFeedbacks[id];
      setFeedbacks(updatedFeedbacks);
      
      fetchPendingQueue();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to process verification decision');
    }
  };

  const handleFeedbackChange = (id: string, text: string) => {
    setFeedbacks(prev => ({
      ...prev,
      [id]: text
    }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
            Active Mentor Account
          </span>
          <h1 className="text-3xl font-bold font-display text-gray-900 mt-2">{user.name}</h1>
          <p className="text-sm text-gray-500 mt-1">Review student evidence logs, certificates, and provide feedback on skill gaps.</p>
        </div>
        
        <button 
          onClick={fetchPendingQueue}
          className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all flex items-center gap-2 shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Queue Logs
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <div>
            <span className="font-semibold text-sm">System Error:</span>
            <p className="text-xs">{errorMsg}</p>
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
        <div className="mb-4 flex justify-between items-center pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold font-display text-gray-950">Pending Verifications Queue</h2>
          <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
            {pendingEvidences.length} items pending evaluation
          </span>
        </div>

        {pendingEvidences.length === 0 ? (
          <div className="text-center py-16 space-y-4">
            <Award className="w-12 h-12 text-gray-200 mx-auto" />
            <h3 className="font-display font-medium text-gray-600 text-sm">Review Queue completely empty!</h3>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">Splendid! All student files, badge certificate logs and project credentials was successfully processed.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {pendingEvidences.map((e) => (
              <div key={e.id} className="border border-gray-100 rounded-xl p-5 hover:border-indigo-100 transition-colors bg-gray-50/20 space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-900 text-sm">{e.studentName}</span>
                      <span className="text-[11px] text-gray-400">({e.studentEmail})</span>
                      <span className="text-xs font-display font-semibold px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700">
                        {e.skillName} • {e.proficiencyLevel}
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase rounded bg-indigo-50 text-indigo-600 border border-indigo-100 font-mono">
                    {e.evidenceType} proof
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                  <div className="md:col-span-2 space-y-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Description / accomplishments details:</span>
                    <p className="text-xs text-gray-650 leading-relaxed bg-white border border-gray-100 p-3 rounded-lg">
                      {e.description}
                    </p>
                    
                    {e.fileName && (
                      <div className="text-xs text-indigo-600 font-medium flex items-center gap-1.5 mt-2 bg-indigo-50/50 p-2 rounded-lg border border-indigo-100/30 w-fit">
                        <FileText className="w-4 h-4 shrink-0" />
                        <span>Attached: <span className="font-mono font-bold text-gray-700">{e.fileName}</span></span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 shrink-0 flex flex-col justify-between">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Review feedback comments:</label>
                      <textarea
                        value={feedbacks[e.id] || ''}
                        onChange={(e) => handleFeedbackChange(e.target.id, e.target.value)}
                        id={e.id}
                        placeholder={e.evidenceType === 'Certificate' ? 'Valid credentials...' : 'Enter constructive feedback details...'}
                        rows={3}
                        className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleVerificationDecision(e.id, 'rejected')}
                        className="px-3.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-150 rounded-lg transition-all flex items-center gap-1 border border-red-105"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject Evidence
                      </button>

                      <button
                        onClick={() => handleVerificationDecision(e.id, 'verified')}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-650 hover:bg-indigo-700 rounded-lg transition-all flex items-center gap-1 shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Verify Skill
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
