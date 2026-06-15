import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  User, BookOpen, Award, FileText, Play, CheckCircle2, AlertTriangle, HelpCircle, 
  Trash2, Upload, Send, RefreshCw, ChevronRight, AlertCircle, CheckCircle, Flame
} from 'lucide-react';
import { StudentProfile, SkillEvidence, CareerRole, GapAnalysis, Roadmap } from '../types';

interface StudentDashboardProps {
  token: string;
  user: { id: string; name: string; email: string; role: string };
  triggerNotification: (msg: string, type: 'success' | 'info' | 'warning') => void;
  devReloadTrigger: number;
}

export default function StudentDashboard({ token, user, triggerNotification, devReloadTrigger }: StudentDashboardProps) {
  // Navigation tabs
  type Tab = 'profile' | 'evidence' | 'career' | 'roadmap' | 'ai-resume';
  const [activeTab, setActiveTab] = useState<Tab>('profile');

  // Loading & State variables
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [evidences, setEvidences] = useState<SkillEvidence[]>([]);
  const [careerRoles, setCareerRoles] = useState<CareerRole[]>([]);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [analysisHistory, setAnalysisHistory] = useState<GapAnalysis[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  // Profile Draft edits
  const [editEnrollment, setEditEnrollment] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editSem, setEditSem] = useState('');
  const [editBio, setEditBio] = useState('');

  // Skill Evidence form
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [newEventype, setNewEventype] = useState<'Certificate' | 'Project' | 'Internship'>('Project');
  const [newSkillDesc, setNewSkillDesc] = useState('');
  const [evidenceFileBase64, setEvidenceFileBase64] = useState<string>('');
  const [evidenceFileName, setEvidenceFileName] = useState<string>('');

  // AI Extraction state
  const [aiFileBase64, setAiFileBase64] = useState<string>('');
  const [aiFileName, setAiFileName] = useState<string>('');
  const [aiExtracting, setAiExtracting] = useState(false);
  const [resumeInputMode, setResumeInputMode] = useState<'upload' | 'text'>('upload');
  const [rawResumeText, setRawResumeText] = useState<string>('');
  const [aiResults, setAiResults] = useState<{
    extractedSkills: { name: string; proficiency: 'Beginner' | 'Intermediate' | 'Advanced'; reason: string }[];
    wasFallbackUsed: boolean;
    confidence: number;
    limitations: string;
    keyStatus?: string;
    debugError?: { message: string; stack?: string } | null;
    modelUsed?: string;
  } | null>(null);

  // Active Gap Analysis Result View
  const [activeAnalysis, setActiveAnalysis] = useState<GapAnalysis | null>(null);

  // Scoring Weights reference
  const [weights, setWeights] = useState({ skillMatchPercent: 70, levelMatchPercent: 30 });

  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  useEffect(() => {
    fetchInitialData();
  }, [devReloadTrigger]);

  const fetchInitialData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      // 1. Fetch Student Profile
      const profileRes = await axios.get('/api/student/profile', axiosConfig);
      if (profileRes.data.data) {
        setProfile(profileRes.data.data);
        setEditEnrollment(profileRes.data.data.enrollmentId || '');
        setEditDept(profileRes.data.data.department || '');
        setEditSem(profileRes.data.data.semester || '');
        setEditBio(profileRes.data.data.bio || '');
      }

      // 2. Fetch Skill Evidences
      const evidenceRes = await axios.get('/api/student/skills', axiosConfig);
      setEvidences(evidenceRes.data.data || []);

      // 3. Fetch Career Roles
      const rolesRes = await axios.get('/api/roles', axiosConfig);
      setCareerRoles(rolesRes.data.data || []);

      // 4. Fetch Roadmap
      const roadmapRes = await axios.get('/api/roadmaps', axiosConfig);
      setRoadmap(roadmapRes.data.data);

      // 5. Fetch Analyses History
      const analysisRes = await axios.get('/api/analysis', axiosConfig);
      setAnalysisHistory(analysisRes.data.data || []);

      // 6. Fetch Scoring weights for reference
      const weightsRes = await axios.get('/api/admin/weights', axiosConfig);
      if (weightsRes.data.data) {
        setWeights(weightsRes.data.data);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.error?.message || 'Failed to fetch student data from API server');
    } finally {
      setLoading(false);
    }
  };

  // Profile Draft Submission
  const handleSaveProfileDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await axios.post('/api/student/profile', {
        enrollmentId: editEnrollment,
        department: editDept,
        semester: editSem,
        bio: editBio,
        skills: profile?.skills || [] // preserve current approved skills
      }, axiosConfig);
      
      setProfile(res.data.data);
      triggerNotification('Profile draft saved successfully!', 'success');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to save profile changes');
    }
  };

  const handleSubmitProfileForReview = async () => {
    setErrorMsg(null);
    try {
      await axios.post('/api/student/profile/submit', {}, axiosConfig);
      triggerNotification('Profile submitted for admin approval!', 'success');
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to submit profile for review');
    }
  };

  // Upload/Add Skill Evidence File
  const handleEvidenceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEvidenceFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setEvidenceFileBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleAddSkillEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim() || !newSkillDesc.trim()) {
      triggerNotification('Please fill in skill name and desc', 'warning');
      return;
    }

    setErrorMsg(null);
    try {
      const payload = {
        skillName: newSkillName.trim(),
        proficiencyLevel: newSkillLevel,
        evidenceType: newEventype,
        description: newSkillDesc.trim(),
        fileUrl: evidenceFileBase64,
        fileName: evidenceFileName || 'attachment.pdf'
      };

      await axios.post('/api/student/skills', payload, axiosConfig);
      triggerNotification(`Submitted ${newSkillName} evidence for verification review!`, 'success');
      
      // Reset form variables
      setNewSkillName('');
      setNewSkillDesc('');
      setEvidenceFileBase64('');
      setEvidenceFileName('');
      
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to submit skill evidence');
    }
  };

  const handleDeleteEvidence = async (id: string, name: string) => {
    setErrorMsg(null);
    try {
      await axios.delete(`/api/student/skills/${id}`, axiosConfig);
      triggerNotification(`Deleted ${name} evidence`, 'info');
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to delete evidence');
    }
  };

  // Run Gap Analysis
  const handleRunAnalysis = async (roleId: string, title: string) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await axios.post('/api/analysis', { roleId }, axiosConfig);
      setActiveAnalysis(res.data.data.analysis);
      setRoadmap(res.data.data.roadmap);
      triggerNotification(`Gap Analysis computed successfully for ${title}!`, 'success');
      setActiveTab('career'); // Stay on career to show result
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to compute Gap Analysis');
    } finally {
      setLoading(false);
    }
  };

  // Toggle Task Checklist
  const handleToggleTask = async (roadmapId: string, milestoneId: string, taskId: string) => {
    try {
      const res = await axios.post('/api/roadmaps/tasks/toggle', {
        roadmapId,
        milestoneId,
        taskId
      }, axiosConfig);
      setRoadmap(res.data.data);
      triggerNotification('Roadmap checklist progress updated!', 'success');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to toggle milestone progress');
    }
  };

  // Handle AI Resume file upload
  const handleAiResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAiFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setAiFileBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleExtractResumeSkills = async () => {
    let payloadBase64 = aiFileBase64;
    let payloadName = aiFileName;
    let payloadMime = aiFileName.endsWith('.pdf') ? 'application/pdf' : (aiFileName.endsWith('.txt') ? 'text/plain' : 'image/jpeg');

    if (resumeInputMode === 'text') {
      if (!rawResumeText.trim()) {
        triggerNotification('Please select or paste some resume text first.', 'warning');
        return;
      }
      try {
        payloadBase64 = btoa(encodeURIComponent(rawResumeText).replace(/%([0-9A-F]{2})/g, (match, p1) => {
          return String.fromCharCode(parseInt(p1, 16));
        }));
      } catch (b64err) {
        payloadBase64 = btoa(rawResumeText.replace(/[^\x00-\xFF]/g, ''));
      }
      payloadName = 'pasted-resume.txt';
      payloadMime = 'text/plain';
    } else {
      if (!payloadBase64) {
        triggerNotification('Please select a file to extract first', 'warning');
        return;
      }
    }

    setAiExtracting(true);
    setErrorMsg(null);
    setAiResults(null);

    try {
      const res = await axios.post('/api/ai/extract-resume', {
        fileContentBase64: payloadBase64,
        fileName: payloadName,
        mimeType: payloadMime
      }, axiosConfig);

      setAiResults(res.data.data);
      triggerNotification('AI Agent complete: skills extracted with confidence score!', 'success');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to parse resume content');
    } finally {
      setAiExtracting(false);
    }
  };

  // Let student quickly pre-populate one of the extracted skills into draft evidence
  const applyExtractedSkillToForm = (name: string, level: 'Beginner' | 'Intermediate' | 'Advanced') => {
    setNewSkillName(name);
    setNewSkillLevel(level);
    setActiveTab('evidence');
    triggerNotification(`Copied ${name} to skill evidence creator form!`, 'info');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Student summary */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-green-600 bg-green-50 px-2.5 py-1 rounded-full">
            Active Student Account
          </span>
          <h1 className="text-3xl font-bold font-display text-gray-900 mt-2">{user.name}</h1>
          <p className="text-sm text-gray-500 mt-1">Enrollment ID: {profile?.enrollmentId || 'Generating...'} | Department: {profile?.department || 'Set Draft'}</p>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={() => { fetchInitialData(); triggerNotification('Refreshing student metrics...', 'info'); }}
            className="p-2 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-500 transition-colors"
            title="Refresh Server Sync"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex flex-wrap border-b border-gray-200 gap-1">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-all ${
            activeTab === 'profile'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          <User className="w-4 h-4 inline-block mr-2" />
          My Profile Draft
        </button>

        <button
          onClick={() => setActiveTab('evidence')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-all relative ${
            activeTab === 'evidence'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          <Award className="w-4 h-4 inline-block mr-2" />
          Skill Evidence Logs
          {evidences.filter(e => e.verificationStatus === 'pending').length > 0 && (
            <span className="ml-1.5 px-2 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-full">
              {evidences.filter(e => e.verificationStatus === 'pending').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('career')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-all ${
            activeTab === 'career'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          <BookOpen className="w-4 h-4 inline-block mr-2" />
          Career Roles &amp; Gap Analyzer
        </button>

        <button
          onClick={() => setActiveTab('roadmap')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-all ${
            activeTab === 'roadmap'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          <Flame className="w-4 h-4 inline-block mr-2" />
          My Career Roadmap
          {roadmap && (
            <span className="ml-1.5 px-2 py-0.5 text-[10px] font-semibold bg-gray-100 text-gray-800 rounded-full">
              {roadmap.overallProgress}%
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('ai-resume')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-all ${
            activeTab === 'ai-resume'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          <FileText className="w-4 h-4 inline-block mr-2" />
          AI Resume Extractor
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-sm">System Conflict Detected:</span>
            <p className="text-xs">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Main tab content */}
      <div className="min-h-[400px]">
        {/* ================= PROFILE TAB ================= */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                <h2 className="text-xl font-bold font-display text-gray-900 mb-4">Edit Profile Draft</h2>
                
                <form onSubmit={handleSaveProfileDraft} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Enrollment ID</label>
                      <input 
                        type="text" 
                        value={editEnrollment} 
                        onChange={(e) => setEditEnrollment(e.target.value)}
                        className="w-full text-sm bg-gray-50 hover:bg-gray-100/50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Department</label>
                      <input 
                        type="text" 
                        value={editDept} 
                        onChange={(e) => setEditDept(e.target.value)}
                        className="w-full text-sm bg-gray-50 hover:bg-gray-100/50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Semester</label>
                      <select 
                        value={editSem} 
                        onChange={(e) => setEditSem(e.target.value)}
                        className="w-full text-sm bg-gray-50 hover:bg-gray-100/50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                      >
                        {['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'].map(sem => (
                          <option key={sem} value={sem}>{sem} Semester</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Short Professional Bio</label>
                    <textarea 
                      value={editBio} 
                      onChange={(e) => setEditBio(e.target.value)}
                      rows={4}
                      placeholder="About yourself, aspirations..."
                      className="w-full text-sm bg-gray-50 hover:bg-gray-100/50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    />
                  </div>

                  <div className="flex gap-3 justify-end pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm"
                    >
                      Save Draft Updates
                    </button>
                    
                    {profile?.status !== 'submitted' && (
                      <button
                        type="button"
                        onClick={handleSubmitProfileForReview}
                        className="px-5 py-2.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all"
                      >
                        Submit Profile for Verification
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {/* Verified profile state (Read Only) */}
              <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                <h3 className="text-md font-semibold text-gray-900 border-b border-gray-100 pb-3 mb-4">My Verified Portfolio Skills</h3>
                {profile?.skills && profile.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((s, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 text-indigo-900 px-3 py-1.5 rounded-xl text-xs font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{s.name}</span>
                        <span className="text-[10px] bg-indigo-200/50 px-1.5 py-0.5 rounded text-indigo-700 font-bold">{s.proficiency}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-400 text-xs">
                    No verified skills listed. Add some under "Skill Evidence" and request Mentor approvals!
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              {/* Geometric Balance: Career Readiness Score Card */}
              {(() => {
                const currentMatchScore = activeAnalysis ? activeAnalysis.matchScore : (analysisHistory.length > 0 ? Math.max(...analysisHistory.map(h => h.matchScore)) : 0);
                const strokeDashoffset = 364.4 - (364.4 * currentMatchScore) / 100;
                const maxMatchTitle = activeAnalysis 
                  ? careerRoles.find(r => r.id === activeAnalysis.roleId)?.title 
                  : (analysisHistory.length > 0 ? analysisHistory[0].roleTitle : 'No target selected');

                return (
                  <section className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Career Readiness Score</h3>
                    <div className="flex items-center justify-center py-4">
                      <div className="relative flex items-center justify-center">
                        <svg className="w-32 h-32 transform -rotate-90">
                          <circle cx="64" cy="64" r="58" stroke="#f1f5f9" strokeWidth="12" fill="transparent" />
                          <circle 
                            cx="64" 
                            cy="64" 
                            r="58" 
                            stroke="#3b82f6" 
                            strokeWidth="12" 
                            fill="transparent" 
                            strokeDasharray="364.4" 
                            strokeDashoffset={strokeDashoffset} 
                            className="transition-all duration-700"
                          />
                        </svg>
                        <div className="absolute text-3xl font-black text-slate-800 italic">{currentMatchScore}%</div>
                      </div>
                    </div>
                    <div className="mt-4 text-center">
                      <div className="text-xs text-slate-500">
                        Target: <span className="font-bold text-slate-800">{maxMatchTitle}</span>
                      </div>
                    </div>
                  </section>
                );
              })()}

              {/* Geometric Balance: Verification Stats Card */}
              {(() => {
                const verifiedCount = evidences.filter(e => e.verificationStatus === 'verified').length;
                const pendingCount = evidences.filter(e => e.verificationStatus === 'pending').length;
                const totalCount = verifiedCount + pendingCount;
                const verifiedPercent = totalCount > 0 ? (verifiedCount / totalCount) * 100 : 0;

                return (
                  <section className="bg-[#0f172a] p-6 border border-slate-800 rounded-xl text-white shadow-lg space-y-4">
                    <h3 className="text-xs font-bold text-blue-400 uppercase tracking-widest">Verification Stats</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <div className="text-3xl font-black italic text-white">{String(verifiedCount).padStart(2, '0')}</div>
                          <div className="text-[10px] text-slate-400 uppercase font-semibold">Skills Verified</div>
                        </div>
                        <div>
                          <div className="text-3xl font-black italic text-slate-500">{String(pendingCount).padStart(2, '0')}</div>
                          <div className="text-[10px] text-slate-400 uppercase text-right font-semibold">Pending</div>
                        </div>
                      </div>
                      <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-500 transition-all duration-750" 
                          style={{ width: `${verifiedPercent || 10}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed italic">
                        {verifiedCount > 0 
                          ? `Your portfolio has ${verifiedCount} fully verified skills in current database.` 
                          : "Submit skill evidence logs and credentials files to get approved by mentors."}
                      </p>
                    </div>
                  </section>
                );
              })()}

              {/* Profile status Box */}
              <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Workflow State</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Current Status:</span>
                    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full uppercase ${
                      profile?.status === 'approved' ? 'bg-green-100 text-green-700' :
                      profile?.status === 'submitted' ? 'bg-amber-100 text-amber-700' :
                      profile?.status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {profile?.status || 'draft'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 italic mt-2">
                    {profile?.status === 'approved' && "Your profile has been approved! Ready for official placement activities."}
                    {profile?.status === 'submitted' && "An Admin is currently reviewing your department registration Details."}
                    {profile?.status === 'rejected' && "Your profile credentials was rejected. Please review fields and save to retry."}
                    {(profile?.status === 'draft' || !profile?.status) && "Your profile info is in Draft mode. Fill out and submit for approval."}
                  </p>
                </div>
              </div>

              {/* Tips & Guidance */}
              <div className="bg-[#0f172a] text-indigo-100 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="font-display font-bold text-lg text-white">Need a dynamic jump start?</h3>
                <p className="text-xs text-indigo-200 leading-relaxed">
                  Avoid typing manually! Go to the <span className="font-semibold text-white underline cursor-pointer" onClick={() => setActiveTab('ai-resume')}>AI Resume Extractor</span> tab, drag &amp; drop any mock resume, let Gemini extract the credentials, and instantly trigger skill evidence logs submission!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================= SKILL EVIDENCE TAB ================= */}
        {activeTab === 'evidence' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm h-fit">
              <h2 className="text-xl font-bold font-display text-gray-900 mb-4">Add Skill Evidence</h2>
              
              <form onSubmit={handleAddSkillEvidence} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Skill Title/Name</label>
                  <input 
                    type="text"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="e.g. React, Python, SQL"
                    className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Proficiency</label>
                    <select
                      value={newSkillLevel}
                      onChange={(e) => setNewSkillLevel(e.target.value as any)}
                      className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Evidence Type</label>
                    <select
                      value={newEventype}
                      onChange={(e) => setNewEventype(e.target.value as any)}
                      className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    >
                      <option value="Certificate">Certificate</option>
                      <option value="Project">Project</option>
                      <option value="Internship">Internship</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Description</label>
                  <textarea
                    value={newSkillDesc}
                    onChange={(e) => setNewSkillDesc(e.target.value)}
                    placeholder="What did you build, where, and what modules did you complete?"
                    rows={3}
                    className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Upload File Proof (PDF/Image)</label>
                  <label className="flex flex-col items-center justify-center p-4 bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg hover:bg-gray-100/50 cursor-pointer transition-all">
                    <Upload className="w-6 h-6 text-gray-400 mb-1" />
                    <span className="text-xs text-gray-500 font-medium">
                      {evidenceFileName ? evidenceFileName : 'Select proof document'}
                    </span>
                    <input 
                      type="file"
                      accept=".pdf,image/*"
                      onChange={handleEvidenceFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Submit File for Review
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                <h2 className="text-xl font-bold font-display text-gray-900 mb-4">My Submitted Skill Evidences</h2>
                
                {evidences.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-gray-100 rounded-xl space-y-2">
                    <Award className="w-8 h-8 text-gray-300 mx-auto" />
                    <p className="text-sm font-semibold text-gray-700">No skill evidence logged yet</p>
                    <p className="text-xs text-gray-400">Fill in the creator form on the left to submit a credential file for review.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {evidences.map((e) => (
                      <div key={e.id} className="border border-gray-100 rounded-xl p-4 hover:border-gray-250 transition-all flex justify-between gap-4">
                        <div className="space-y-2 max-w-[80%]">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-medium text-gray-900 text-sm">{e.skillName}</span>
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                              {e.proficiencyLevel}
                            </span>
                            <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                              {e.evidenceType}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 leading-relaxed">{e.description}</p>
                          <div className="text-[10px] text-gray-400 flex items-center gap-1.5 flex-wrap">
                            <span>Proof file: <span className="font-mono text-gray-600 font-semibold">{e.fileName}</span></span>
                            {e.verifiedAt && <span>• Approved on: {new Date(e.verifiedAt).toLocaleDateString()}</span>}
                          </div>
                          
                          {/* Mentor Comment feedback */}
                          {e.comment && (
                            <div className="bg-gray-50 border-l-2 border-indigo-500 p-2 text-[11px] text-gray-600 mt-2 rounded">
                              <strong>Mentor feedback:</strong> {e.comment}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col items-end justify-between shrink-0">
                          <span className={`px-2 py-1 text-[10px] font-bold tracking-wider uppercase rounded-full ${
                            e.verificationStatus === 'verified' ? 'bg-green-100 text-green-700' :
                            e.verificationStatus === 'rejected' ? 'bg-red-100 text-red-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {e.verificationStatus}
                          </span>

                          {e.verificationStatus !== 'verified' && (
                            <button
                              onClick={() => handleDeleteEvidence(e.id, e.skillName)}
                              className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-all mt-2"
                              title="Delete Pending Log"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= CAREER ROLE & GAP ANALYZER TAB ================= */}
        {activeTab === 'career' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm h-fit space-y-4">
              <h2 className="text-xl font-bold font-display text-gray-900">Career Targets catalog</h2>
              <p className="text-xs text-gray-500">Select any career target requirement sheet to compute a real-time deterministic match score against your verified skill portfolio.</p>
              
              <div className="space-y-3 pt-2">
                {careerRoles.map((role) => (
                  <div 
                    key={role.id} 
                    className={`p-4 border rounded-xl cursor-pointer hover:border-indigo-300 transition-all space-y-2 ${
                      activeAnalysis?.roleId === role.id ? 'border-2 border-indigo-600 bg-indigo-50/50' : 'border-gray-100'
                    }`}
                    onClick={() => handleRunAnalysis(role.id, role.title)}
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-display font-medium text-xs text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">{role.department}</span>
                    </div>
                    <h3 className="font-display font-bold text-sm text-gray-900">{role.title}</h3>
                    <p className="text-xs text-gray-400 line-clamp-2">{role.description}</p>
                    
                    <div className="pt-2 border-t border-gray-100/50 flex justify-between items-center text-xs">
                      <span className="text-gray-400 font-semibold">{role.requiredSkills.length} required skills</span>
                      <span className="text-indigo-600 font-bold flex items-center gap-1 hover:underline">
                        Analyze Gaps
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              {/* If an analysis result is loaded, display it beautifully! */}
              {activeAnalysis ? (
                <div className="space-y-6">
                  {/* Match score card */}
                  <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">Score Calculated</span>
                      <h2 className="text-2xl font-bold font-display text-gray-950">
                        {careerRoles.find(r => r.id === activeAnalysis.roleId)?.title} Gap Report
                      </h2>
                      <p className="text-xs text-gray-400 italic">Score computed based on weights config: Skills Presence = {weights.skillMatchPercent}%, Proficiencies Match = {weights.levelMatchPercent}%</p>
                    </div>

                    <div className="relative flex flex-col items-center">
                      <div className="w-24 h-24 rounded-full border-4 border-indigo-100 flex items-center justify-center">
                        <span className="text-3xl font-extrabold font-display text-indigo-700">{activeAnalysis.matchScore}%</span>
                      </div>
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-2">Overall Match</span>
                    </div>
                  </div>

                  {/* Skills matchup evaluation breakdown */}
                  <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                    <h3 className="font-display font-semibold text-sm text-gray-900 border-b border-gray-100 pb-3 mb-4">Verification Skills Matchup Matrix</h3>
                    
                    <div className="space-y-4">
                      {/* Matched skills */}
                      <div>
                        <h4 className="text-xs font-bold text-green-700 bg-green-50 px-2 py-1.5 rounded-lg w-fit mb-2">Verified Skills Present</h4>
                        {activeAnalysis.currentSkillsMatched.length === 0 ? (
                          <p className="text-xs text-gray-400 italic pl-2">No verified skills fit standard criteria.</p>
                        ) : (
                          <div className="space-y-2">
                            {activeAnalysis.currentSkillsMatched.map((c, i) => (
                              <div key={i} className="flex justify-between items-center text-xs py-1.5 border-b border-gray-50">
                                <span className="font-medium text-gray-800">{c.skillName}</span>
                                <div className="flex gap-2 items-center text-[11px]">
                                  <span className="text-gray-400">Target level: <strong>{c.requiredLevel}</strong></span>
                                  <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                    c.status === 'Met' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                                  }`}>
                                    Your Level: {c.studentLevel} ({c.status === 'Met' ? 'Met' : 'Below'})
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Missing skills */}
                      <div className="pt-2">
                        <h4 className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-1.5 rounded-lg w-fit mb-2">Completely Missing Portfolio Gaps</h4>
                        {activeAnalysis.missingSkills.length === 0 ? (
                          <p className="text-xs text-green-600 italic pl-2">None! You possess verified proof templates for all requirements.</p>
                        ) : (
                          <div className="space-y-2">
                            {activeAnalysis.missingSkills.map((m, i) => (
                              <div key={i} className="flex justify-between items-center text-xs py-1.5 border-b border-gray-50 pl-2 text-gray-700">
                                <span className="font-medium font-mono text-gray-800">• {m.skillName}</span>
                                <span className="text-[11px] text-gray-400">Requires minimum level: <span className="font-bold text-gray-600">{m.requiredLevel}</span></span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                    <h3 className="font-display font-semibold text-sm text-gray-900 border-b border-gray-100 pb-3 mb-4">Personalized Roadmap bridging Recommendations</h3>
                    <ul className="space-y-2 max-w-full">
                      {activeAnalysis.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-xs text-gray-600 leading-relaxed flex items-start gap-2 pl-1 bg-yellow-50/50 p-2.5 rounded-xl border border-yellow-100">
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] text-indigo-600 font-medium italic mt-4 bg-indigo-50 px-3 py-2 rounded-xl">
                      A customized Milestone Roadmap was automatically generated based on these gaps! Complete sub-tasks under "My Career Roadmap" to bridge these deficits.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm space-y-4">
                  <BookOpen className="w-12 h-12 text-gray-200 mx-auto" />
                  <h3 className="text-lg font-bold font-display text-gray-900">Run Career Gap Analysis</h3>
                  <p className="text-xs text-gray-500 max-w-md mx-auto">Select any career target requirement sheet on the left catalog sidebar to calculate matched scores and generate roadmaps instantly.</p>
                  {analysisHistory.length > 0 && (
                    <div className="pt-4 max-w-md mx-auto text-left">
                      <span className="text-xs font-semibold text-gray-400 block mb-2">Previous Analyses History</span>
                      <div className="space-y-2">
                        {analysisHistory.slice(0, 3).map((hist, i) => (
                          <div 
                            key={i} 
                            onClick={() => handleRunAnalysis(hist.roleId, hist.roleTitle || 'Target Role')}
                            className="bg-gray-50 hover:bg-gray-100 border border-gray-150 p-2.5 rounded-xl cursor-pointer flex justify-between items-center text-xs transition-all"
                          >
                            <span className="font-medium text-gray-800">{hist.roleTitle}</span>
                            <div className="flex gap-2 items-center">
                              <span className="font-bold text-indigo-600 bg-white px-2 py-0.5 border border-indigo-100 rounded">{hist.matchScore}%</span>
                              <span className="text-[10px] text-gray-400">{new Date(hist.timestamp).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= ROADMAP TAB ================= */}
        {activeTab === 'roadmap' && (
          <div className="space-y-6">
            {roadmap ? (
              <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-100 pb-4 mb-6 gap-4">
                  <div>
                    <span className="text-xs font-semibold uppercase bg-indigo-50 text-indigo-600 px-2 py-1 rounded">Actively Tracking Roadmap</span>
                    <h2 className="text-2xl font-bold font-display text-gray-900 mt-2">Personal Roadmap Milestones</h2>
                    <p className="text-xs text-gray-400">Bridging missing skills for your latest target role target gap analyzer.</p>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full md:w-64 space-y-1.5 shrink-0">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-500">Overall Progress</span>
                      <span className="text-indigo-600 font-bold">{roadmap.overallProgress}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-650 transition-all rounded-full" style={{ width: `${roadmap.overallProgress}%` }} />
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  {roadmap.milestones.map((ms, msIdx) => (
                    <div key={ms.id} className="border border-gray-100 rounded-xl p-5 hover:border-indigo-150 transition-colors">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 mb-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-bold text-sm text-gray-900">{ms.title}</span>
                            {ms.completed ? (
                              <CheckCircle className="w-4 h-4 text-green-500 fill-green-50 mt-0.5" />
                            ) : (
                              <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded">In Progress</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 leading-relaxed">{ms.description}</p>
                        </div>
                        
                        <div className="text-[11px] text-gray-400 shrink-0 font-medium">
                          Expected deadline: <span className="font-mono text-gray-700 bg-gray-50 px-2 py-1 rounded border border-gray-150">{ms.deadline}</span>
                        </div>
                      </div>

                      {/* Sub-tasks checklist */}
                      <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100/50 space-y-2">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Learning checklist tasks</span>
                        {ms.tasks.map((task) => (
                          <label key={task.id} className="flex items-center gap-3 cursor-pointer select-none group text-xs text-gray-600 hover:text-gray-950">
                            <input 
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => handleToggleTask(roadmap.id, ms.id, task.id)}
                              className="checkbox w-4.5 h-4.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                            <span className={task.completed ? 'line-through text-gray-400' : 'group-hover:translate-x-0.5 transition-transform'}>
                              {task.name}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm space-y-4">
                <p className="text-md text-gray-400">No active Roadmap found.</p>
                <p className="text-xs text-gray-500 max-w-md mx-auto">Please go to the <span className="font-semibold text-indigo-600 underline cursor-pointer" onClick={() => setActiveTab('career')}>Career Catalog</span>, select a target role, and click "Run Gap Analysis". SGIP will automatically construct visual roadmaps based on your profile gaps!</p>
              </div>
            )}
          </div>
        )}

        {/* ================= AI RESUME EXTRACTOR TAB ================= */}
        {activeTab === 'ai-resume' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm h-fit space-y-5">
              <div>
                <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded font-display">Gemini Multimodal parser</span>
                <h2 className="text-xl font-bold font-display text-gray-900 mt-2">AI Resume skill extractor</h2>
                <p className="text-xs text-gray-500 mt-1">Upload an unstructured PDF, image, or text file, or use the interactive paste field with quick mock resume blueprints to test extraction accuracy instantly.</p>
              </div>

              {/* Mode Toggle Switch */}
              <div className="flex border-b border-gray-100 pb-1">
                <button
                  type="button"
                  onClick={() => setResumeInputMode('upload')}
                  className={`flex-1 pb-2 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition-all ${
                    resumeInputMode === 'upload'
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Upload Document File
                </button>
                <button
                  type="button"
                  onClick={() => setResumeInputMode('text')}
                  className={`flex-1 pb-2 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition-all ${
                    resumeInputMode === 'text'
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Paste Text / Use Samples
                </button>
              </div>

              {resumeInputMode === 'upload' ? (
                /* Upload Box */
                <div>
                  <label className="flex flex-col items-center justify-center p-8 bg-gray-50 border-2 border-dashed border-gray-205 rounded-xl hover:bg-gray-100/50 cursor-pointer transition-all">
                    <FileText className="w-10 h-10 text-gray-400 mb-2" />
                    <span className="text-xs text-gray-700 font-semibold text-center">
                      {aiFileName ? aiFileName : 'Click or drop PDF, TXT or photo resume'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-1">Supports application/pdf, image/*, .txt</span>
                    <input 
                      type="file"
                      accept=".pdf,image/*,.txt"
                      onChange={handleAiResumeChange}
                      className="hidden"
                    />
                  </label>
                </div>
              ) : (
                /* Paste Text Box with Interactive Blueprints */
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">Type / Paste Resume details:</label>
                    <textarea 
                      className="w-full h-40 p-3 border border-gray-200 rounded-xl font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-500" 
                      placeholder="Type or paste unstructured resume summaries, details, or project logs..." 
                      value={rawResumeText} 
                      onChange={e => setRawResumeText(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-[10px] font-bold text-gray-450 uppercase tracking-widest">Or Select an Interactive testing blueprint:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        {
                          title: "🚀 Full-Stack Web Dev Blueprint",
                          sub: "React, TypeScript, NodeJS, SQL",
                          text: `JOHN DOE - SENIOR FULL-STACK DEVELOPER
5+ years crafting high-fidelity modular user interfaces and secure backends.

Highly experienced in:
- React: Built 3 client-side dashboards using responsive Tailwind CSS.
- TypeScript: Integrated robust static types and strict interface boundaries.
- NodeJS & Express: Engineered fast JSON APIs, OAuth flows, and databases.
- SQL Database: Designed complex postgres databases and sql querying schemas.`
                        },
                        {
                          title: "📊 Data Analyst & Visualization Blueprint",
                          sub: "Python, SQL, Recharts & D3",
                          text: `JANE MILLER - REVENUE DATA ANALYST
Specialist in metric forecasting, database schemas, and graphic visualizers.

Competency highlights:
- Python: Built custom metrics and analytical models.
- SQL Database: Structured analytic database architectures for big datasets.
- Data Visualization: Built gorgeous interactive graphs using Recharts and D3.`
                        }
                      ].map((blueprint, bIdx) => (
                        <button
                          key={bIdx}
                          type="button"
                          onClick={() => {
                            setRawResumeText(blueprint.text);
                            triggerNotification(`Instantly pre-loaded ${blueprint.title} blueprint!`, 'info');
                          }}
                          className="text-left p-3 bg-gray-50 hover:bg-indigo-50/40 border border-gray-150 rounded-xl transition-all cursor-pointer hover:border-indigo-300"
                        >
                          <div className="text-xs font-bold text-gray-800">{blueprint.title}</div>
                          <div className="text-[10px] text-gray-400 mt-0.5">{blueprint.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleExtractResumeSkills}
                  disabled={aiExtracting || (resumeInputMode === 'upload' ? !aiFileBase64 : !rawResumeText.trim())}
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:bg-gray-350 disabled:cursor-not-allowed cursor-pointer"
                >
                  {aiExtracting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Extracting & Parsing...
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4" />
                      Extract Skills & Proficiency
                    </>
                  )}
                </button>
              </div>

              {/* Custom limitations caution block */}
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-semibold text-xs text-amber-800">Assisted Skill Extraction Guidance:</span>
                  <p className="text-[11px] leading-relaxed text-amber-700">
                    If Gemini is not configured, we run a local keyword fallback parser. Use the <strong>Paste Text / Use Samples</strong> tab above to perfectly check custom matching competencies on this platform!
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm min-h-[300px]">
              <h3 className="font-display font-semibold text-sm text-gray-900 border-b border-gray-100 pb-3 mb-4">Extracted Skills result Set</h3>
              
              {aiResults ? (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 bg-gray-50 p-3 rounded-xl border border-gray-150">
                    <div className="text-[11px] text-gray-500 space-y-1">
                      <div>
                        Was Fallback Engaged? <strong className="text-gray-800">{aiResults.wasFallbackUsed ? 'Yes (Local scanned regex keyword fallback)' : 'No'}</strong>
                      </div>
                      {aiResults.modelUsed && (
                        <div>
                          Resolved via: <strong className="text-indigo-600 font-mono">{aiResults.modelUsed}</strong>
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded font-bold w-fit">
                      Confidence: {Math.round(aiResults.confidence * 100)}%
                    </span>
                  </div>

                  {aiResults.wasFallbackUsed && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-red-800 font-bold text-xs">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <span>Gemini Access Warning</span>
                      </div>
                      {aiResults.keyStatus !== 'configured' ? (
                        <p className="text-[11px] text-red-700 leading-relaxed">
                          The server detected that <strong>GEMINI_API_KEY</strong> environment variable is unconfigured or set to the default placeholder in <code>.env.example</code> (detected key status: <code>{aiResults.keyStatus}</code>).
                          <br />
                          <br />
                          <strong>To enable real Gemini extraction:</strong>
                          <ol className="list-decimal list-inside mt-1 space-y-1">
                            <li>Open the <strong>Settings</strong> gear icon in the bottom-left of Google AI Studio.</li>
                            <li>Add your real API Key under <strong>Secrets</strong> with the name <code>GEMINI_API_KEY</code>.</li>
                            <li>Retry extraction!</li>
                          </ol>
                        </p>
                      ) : (
                        <p className="text-[11px] text-red-700 leading-relaxed font-mono whitespace-pre-wrap break-all bg-white/70 p-2 rounded border border-red-100">
                          Error Message: {aiResults.debugError?.message || 'Unknown network error. Check model permissions/quota.'}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-3">
                    {aiResults.extractedSkills.map((sk, index) => (
                      <div key={index} className="flex justify-between items-start gap-4 p-3 border border-gray-100/50 hover:bg-gray-50/20 rounded-xl transition-all">
                        <div className="space-y-1 max-w-[70%]">
                          <span className="font-display font-medium text-xs text-gray-900">{sk.name}</span>
                          <p className="text-[11px] text-gray-400 italic leading-relaxed">{sk.reason}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="text-[10px] bg-indigo-150 text-indigo-800 px-2 py-0.5 rounded font-bold uppercase">
                            {sk.proficiency}
                          </span>
                          <button
                            onClick={() => applyExtractedSkillToForm(sk.name, sk.proficiency)}
                            className="text-[10px] text-indigo-600 hover:underline hover:text-indigo-800 font-semibold"
                          >
                            Apply Skill &rarr;
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 text-gray-400 text-xs">
                  Upload file and trigger extraction to view proposed portfolios items.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
