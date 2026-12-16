import React, { useState, useEffect } from 'react';
import { FileText, Download, Send, Building2, CheckCircle2, ShieldCheck, AlertCircle, RefreshCw, Landmark, Shield, Radio, FileCheck, Sparkles, PieChart as PieIcon, Zap } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

export default function ReportGeneratorView({ user }) {
  const [selectedDept, setSelectedDept] = useState('Municipal Public Works Department (PWD)');
  const [priority, setPriority] = useState('High Priority / Emergency');
  const [officerNotes, setOfficerNotes] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [transmissionReceipt, setTransmissionReceipt] = useState(null);
  const [isN8nSubmitting, setIsN8nSubmitting] = useState(false);
  const [n8nReceipt, setN8nReceipt] = useState(null);
  const [n8nWebhookUrl, setN8nWebhookUrl] = useState('');
  const [showWebhookEditor, setShowWebhookEditor] = useState(false);
  const [webhookSaveStatus, setWebhookSaveStatus] = useState('');

  // Add state for database maintenance
  const [dbPasscode, setDbPasscode] = useState('');
  const [dbMessage, setDbMessage] = useState('');
  const [dbStatus, setDbStatus] = useState(null);
  const [isClearing, setIsClearing] = useState(false);

  const fetchDbStatus = async () => {
    try {
      const res = await fetch('/api/stats/summary');
      if (res.ok) {
        const data = await res.json();
        setDbStatus(data.db_status);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchN8nStatus = async () => {
    try {
      const res = await fetch('/api/workflows/n8n/status');
      if (res.ok) {
        const data = await res.json();
        if (data.webhook_url) setN8nWebhookUrl(data.webhook_url);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDbStatus();
    fetchN8nStatus();
  }, []);

  const handleSaveN8nWebhook = async () => {
    const clean = n8nWebhookUrl.trim();
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      setWebhookSaveStatus('Webhook URL must start with https:// or http://');
      return;
    }
    try {
      const res = await fetch('/api/workflows/n8n/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhook_url: clean })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Save failed');
      setWebhookSaveStatus('✅ Saved new n8n Webhook URL.');
      setShowWebhookEditor(false);
    } catch (err) {
      setWebhookSaveStatus(`❌ ${err.message}`);
    }
  };

  const handleClearDb = async () => {
    if (!window.confirm('Are you SURE you want to permanently delete ALL hazard records from the database? This cannot be undone.')) {
      return;
    }
    setIsClearing(true);
    setDbMessage('');
    try {
      const token = localStorage.getItem('road_guardian_token') || localStorage.getItem('rg_token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/admin/clear-db', {
        method: 'POST',
        headers,
        body: JSON.stringify({ passcode: dbPasscode || '' })
      });
      const data = await res.json();
      if (res.ok) {
        setDbMessage('✅ Database cleared successfully.');
        fetchDbStatus();
        setDbPasscode('');
      } else {
        setDbMessage(`❌ Error: ${data.detail || 'Clear database failed'}`);
      }
    } catch (err) {
      setDbMessage('❌ Failed to connect to server.');
    } finally {
      setIsClearing(false);
    }
  };

  const departmentsList = [
    {
      id: 'pwd',
      name: 'Municipal Public Works Department (PWD)',
      icon: Building2,
      color: '#00E6B4',
      description: 'Urban road maintenance, local pothole patching & municipal jurisdiction.'
    },
    {
      id: 'nhai',
      name: 'National Highways Authority of India (NHAI)',
      icon: Landmark,
      color: '#38BDF8',
      description: 'Expressway surveillance, heavy transport corridors & structural pavement audit.'
    },
    {
      id: 'morth',
      name: 'Ministry of Road Transport & Highways (MoRTH)',
      icon: ShieldCheck,
      color: '#A855F7',
      description: 'Federal road safety compliance, policy standard audit & regional infrastructure.'
    },
    {
      id: 'uda',
      name: 'Urban Development Authority (UDA)',
      icon: Landmark,
      color: '#F59E0B',
      description: 'Smart city master plan infrastructure & urban gridlock prevention.'
    },
    {
      id: 'emergency',
      name: 'Emergency Disaster & Traffic Management Cell',
      icon: AlertCircle,
      color: '#EF4444',
      description: 'Critical road failure hazard response & immediate emergency traffic rerouting.'
    }
  ];

  // Audit breakdown chart data
  const auditDistribution = [
    { name: 'Critical Repairs', value: 8, color: '#EF4444' },
    { name: 'High Priority', value: 14, color: '#F59E0B' },
    { name: 'Medium Patching', value: 17, color: '#38BDF8' },
    { name: 'Routine Surveillance', value: 103, color: '#10B981' }
  ];

  const getPayload = () => {
    let sessionEmail = '';
    try {
      const stored = JSON.parse(localStorage.getItem('road_guardian_auth_session') || 'null');
      sessionEmail = stored?.user?.email || '';
    } catch {}
    const activeEmail = user?.email || sessionEmail || localStorage.getItem('road_guardian_reporter_email') || '';
    return {
      target_department: selectedDept,
      priority: priority,
      officer_notes: officerNotes || 'Routine automated infrastructure audit transmission.',
      reporter_email: activeEmail,
      user_email: activeEmail,
      email: activeEmail,
      user_gmail: activeEmail
    };
  };

  const [alertBanner, setAlertBanner] = useState(null);

  const handleDownloadPDF = async () => {
    setIsGenerating(true);
    setAlertBanner(null);
    const payload = getPayload();

    try {
      const response = await fetch('/api/report/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response || !response.ok) {
        const errData = await response.json().catch(() => ({}));
        if (errData?.alert || errData?.detail?.includes('⚠️')) {
          setAlertBanner(errData.detail || '⚠️ Alert: Zero critical potholes exist in the network. Emergency PDF report skipped.');
          return;
        }
        throw new Error(errData?.detail || 'PDF Generation Failed');
      }

      const rawBlob = await response.blob();
      const pdfBlob = new Blob([rawBlob], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `Road_Guardian_AI_Report_${selectedDept.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 18)}_${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 1000);
    } catch (err) {
      console.error(err);
      setAlertBanner(err.message || 'Failed to generate PDF report.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDirectTransmit = async () => {
    setIsTransmitting(true);
    setTransmissionReceipt(null);
    const payload = getPayload();

    try {
      const response = await fetch('/api/report/transmit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response || !response.ok) {
        throw new Error('Transmission Failed');
      }

      const receipt = await response.json();
      setTransmissionReceipt(receipt);
    } catch (err) {
      console.error(err);
      alert('Transmission failed. Ensure backend server is running.');
    } finally {
      setIsTransmitting(false);
    }
  };

  const handleN8nDispatch = async () => {
    setIsN8nSubmitting(true);
    setN8nReceipt(null);
    const payload = getPayload();

    try {
      const res = await fetch('/api/workflows/n8n/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setN8nReceipt(data);
    } catch (err) {
      console.error(err);
      alert('n8n dispatch failed. Ensure n8n cloud webhook is active.');
    } finally {
      setIsN8nSubmitting(false);
    }
  };

  return (
    <div>
      {/* 1. Target Government Authority Portal Selection Section */}
      <div className="glass-card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <h3 style={{ fontSize: '1.05rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Landmark size={18} color="#00E6B4" /> Recipient Government Authority (Addressed To)
          </h3>
          <span style={{ fontSize: '0.72rem', color: '#00E6B4', background: 'rgba(0, 230, 180, 0.1)', padding: '2px 8px', borderRadius: '6px', border: '1px solid rgba(0, 230, 180, 0.25)' }}>
            Official Addressee Directive
          </span>
        </div>
        <p style={{ fontSize: '0.82rem', color: '#a1a1aa', marginBottom: '16px' }}>
          Select the designated authority department to prominently address in the <strong>Road Guardian AI Report</strong> header and direct official work orders.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '12px' }}>
          {departmentsList.map((dept) => {
            const Icon = dept.icon;
            const isSelected = selectedDept === dept.name;
            return (
              <div
                key={dept.id}
                onClick={() => setSelectedDept(dept.name)}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  background: isSelected ? 'rgba(0, 230, 180, 0.06)' : '#18181b',
                  border: isSelected ? `2px solid ${dept.color}` : '1px solid var(--border-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.04)', color: dept.color }}>
                    <Icon size={18} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>{dept.name}</span>
                      {isSelected && <CheckCircle2 size={16} color={dept.color} />}
                    </div>
                    <p style={{ fontSize: '0.75rem', color: '#71717a', marginTop: '4px', lineHeight: 1.35 }}>
                      {dept.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2" style={{ gap: '20px' }}>
        {/* 2. Dispatch Configuration & Direct Action Controls */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1.05rem', color: '#fff', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} color="#00E6B4" /> PDF Export & n8n Automated Dispatch
          </h3>

          <div style={{ padding: '14px', background: '#18181b', border: '1px solid var(--border-muted)', borderRadius: '10px', marginBottom: '16px' }}>
            <div style={{ fontSize: '0.72rem', color: '#00E6B4', fontWeight: 600, textTransform: 'uppercase' }}>TARGET PORTAL</div>
            <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#fff', marginTop: '3px' }}>
              {selectedDept}
            </div>

            <div style={{ height: '1px', background: 'var(--border-muted)', margin: '12px 0' }} />

            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '0.78rem', color: '#a1a1aa', display: 'block', marginBottom: '6px' }}>DISPATCH PRIORITY</label>
              <select
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="High Priority / Emergency">High Priority / Emergency (SLA: 24h)</option>
                <option value="Standard Priority">Standard Priority (SLA: 48h)</option>
                <option value="Scheduled Maintenance">Scheduled Maintenance (SLA: 7 Days)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: '#a1a1aa', display: 'block', marginBottom: '6px' }}>OFFICER / CONTRACTOR DIRECTIVE NOTES</label>
              <textarea
                className="form-input"
                value={officerNotes}
                onChange={(e) => setOfficerNotes(e.target.value)}
                placeholder="Enter specialized instructions, contractor dispatch codes, or traffic rerouting notes..."
                rows={3}
                style={{ resize: 'none' }}
              />
            </div>

            {alertBanner && (
              <div style={{ marginTop: '12px', padding: '10px 14px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid #EF4444', borderRadius: '8px', color: '#EF4444', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={18} />
                <span>{alertBanner}</span>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <button
              className="btn-primary"
              onClick={handleDownloadPDF}
              disabled={isGenerating}
              style={{ justifyContent: 'center', padding: '11px 16px', fontSize: '0.86rem' }}
            >
              {isGenerating ? <RefreshCw className="spin" size={16} /> : <Download size={16} />}
              {isGenerating ? 'Generating PDF...' : 'Download PDF Report'}
            </button>

            <button
              className="btn-primary"
              onClick={handleN8nDispatch}
              disabled={isN8nSubmitting}
              style={{
                justifyContent: 'center',
                padding: '11px 16px',
                fontSize: '0.86rem',
                background: 'linear-gradient(135deg, #EA580C 0%, #F97316 100%)',
                color: '#fff',
                fontWeight: 700,
                border: 'none',
                boxShadow: '0 4px 14px rgba(234, 88, 12, 0.35)'
              }}
            >
              {isN8nSubmitting ? <RefreshCw className="spin" size={16} /> : <Zap size={16} />}
              {isN8nSubmitting ? 'Dispatching via n8n...' : 'Dispatch via n8n Automation'}
            </button>
          </div>

          <div style={{ marginTop: '12px', padding: '10px 12px', background: '#18181b', borderRadius: '8px', border: '1px solid var(--border-muted)', fontSize: '0.76rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ color: '#a1a1aa', wordBreak: 'break-all' }}>
                n8n Webhook: <code style={{ color: '#EA580C' }}>{n8nWebhookUrl || 'Loading...'}</code>
              </span>
              <button
                type="button"
                onClick={() => setShowWebhookEditor((v) => !v)}
                style={{ background: 'transparent', border: 'none', color: '#00E6B4', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, padding: 0 }}
              >
                {showWebhookEditor ? 'Close' : 'Change n8n URL'}
              </button>
            </div>
            {showWebhookEditor && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                <input
                  type="url"
                  className="form-input"
                  value={n8nWebhookUrl}
                  onChange={(e) => setN8nWebhookUrl(e.target.value)}
                  placeholder="https://your-new-id.app.n8n.cloud/webhook/road-guardian"
                  style={{ flex: 1, padding: '6px 10px', fontSize: '0.78rem', fontFamily: 'monospace' }}
                />
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSaveN8nWebhook}
                  style={{ padding: '6px 12px', fontSize: '0.78rem', background: '#EA580C', border: 'none', color: '#fff' }}
                >
                  Save
                </button>
              </div>
            )}
            {webhookSaveStatus && (
              <div style={{ marginTop: '6px', color: webhookSaveStatus.startsWith('✅') ? '#22c55e' : '#ef4444', fontWeight: 600 }}>
                {webhookSaveStatus}
              </div>
            )}
          </div>
        </div>

        {/* 3. Executive Audit Preview & Official Verification Card with Visual Chart */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '1.05rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={18} color="#F59E0B" /> Executive Audit Summary & Graph Breakdown
            </h3>
            <span style={{ fontSize: '0.72rem', color: '#71717a' }}>City Infrastructure</span>
          </div>

          {/* Audit Donut Chart */}
          <div style={{ position: 'relative', height: '170px', width: '100%', marginBottom: '12px' }}>
            <div style={{ position: 'absolute', top: '44%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fff', lineHeight: 1 }}>{dbStatus?.count ?? 0}</div>
              <div style={{ fontSize: '0.62rem', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '3px' }}>Total Scans</div>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={auditDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={66}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {auditDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#09090b" strokeWidth={1.5} />
                  ))}
                </Pie>
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div style={{ background: '#09090b', border: '1px solid #27272a', borderRadius: '8px', padding: '8px 12px', boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: data.color }} />
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>{data.name}</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#a1a1aa' }}>
                            Count: <b style={{ color: '#fff' }}>{data.value}</b>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend 
                  iconType="circle" 
                  wrapperStyle={{ fontSize: '0.72rem', color: '#a1a1aa' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ padding: '12px', background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.25)', borderRadius: '10px', color: '#38BDF8', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={20} />
            <span>Official digital twin audit document. Engineered for municipal road inspection and forensic work order routing.</span>
          </div>
        </div>
      </div>


      {/* 4.5 n8n Automation Webhook Receipt */}
      {n8nReceipt && (
        <div style={{ marginTop: '20px' }} className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '1.05rem', color: n8nReceipt.success ? '#EA580C' : '#EF4444', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Zap size={20} color={n8nReceipt.success ? '#EA580C' : '#EF4444'} /> n8n Automation Webhook Receipt
            </h3>
            <span className="badge" style={{ fontSize: '0.8rem', background: n8nReceipt.success ? 'rgba(234, 88, 12, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: n8nReceipt.success ? '#EA580C' : '#EF4444', border: `1px solid ${n8nReceipt.success ? 'rgba(234, 88, 12, 0.3)' : 'rgba(239, 68, 68, 0.3)'}` }}>
              ID: {n8nReceipt.submission_id || 'DISPATCH-ACK'}
            </span>
          </div>

          <div style={{ padding: '16px', background: '#18181b', border: `1px solid ${n8nReceipt.success ? 'rgba(234, 88, 12, 0.3)' : 'rgba(239, 68, 68, 0.35)'}`, borderRadius: '10px' }}>
            <div className="grid-2" style={{ gap: '12px', fontSize: '0.85rem', marginBottom: '14px' }}>
              <div>
                <span style={{ color: '#71717a' }}>Webhook Status:</span>
                <p style={{ color: n8nReceipt.success ? '#22c55e' : '#ef4444', fontWeight: 700 }}>
                  HTTP {n8nReceipt.webhook_status || 500} ({n8nReceipt.success ? 'OK - Delivered' : 'Failed'})
                </p>
              </div>
              <div>
                <span style={{ color: '#71717a' }}>Target n8n Cloud Webhook:</span>
                <p style={{ color: '#EA580C', fontWeight: 600, fontFamily: 'monospace', fontSize: '0.78rem', wordBreak: 'break-all' }}>
                  {n8nReceipt.webhook_url || n8nWebhookUrl}
                </p>
              </div>
              <div>
                <span style={{ color: '#71717a' }}>Automated Targets:</span>
                <p style={{ color: '#38BDF8', fontWeight: 600 }}>Google Sheets Row Sync & PWD Emergency Alert</p>
              </div>
              <div>
                <span style={{ color: '#71717a' }}>Mode:</span>
                <p style={{ color: '#fff', fontWeight: 600 }}>Active Production Dispatch</p>
              </div>
            </div>

            {n8nReceipt.success ? (
              <div style={{ padding: '10px 14px', background: 'rgba(234, 88, 12, 0.08)', borderRadius: '8px', borderLeft: '3px solid #EA580C', color: '#fff', fontSize: '0.82rem' }}>
                ⚡ <strong>n8n Pipeline Execution:</strong> Successfully triggered Google Sheets row insertion and PWD notification workflow.
              </div>
            ) : (
              <div style={{ padding: '10px 14px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', borderLeft: '3px solid #EF4444', color: '#fca5a5', fontSize: '0.82rem' }}>
                ❌ <strong>n8n Dispatch Failed:</strong> {n8nReceipt.error_detail || 'Ensure your new n8n workflow is Published/Active and update the Webhook URL above.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Database Maintenance Section */}
      <div className="glass-card" style={{ marginTop: '20px', border: '1.5px solid rgba(239, 68, 68, 0.45)' }}>
        <h3 style={{ fontSize: '1.05rem', color: '#EF4444', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={18} color="#EF4444" /> Database Maintenance & Cleanup (Restricted)
        </h3>
        <p style={{ fontSize: '0.82rem', color: '#a1a1aa', marginBottom: '16px' }}>
          Authorized operations to inspect the active database driver and purge collected records from the system.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
          {/* DB Status */}
          <div style={{ padding: '14px', background: '#18181b', borderRadius: '10px', border: '1px solid var(--border-muted)' }}>
            <div style={{ fontSize: '0.72rem', color: '#38BDF8', fontWeight: 600, textTransform: 'uppercase' }}>Database Engine Status</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff', marginTop: '6px' }}>
              Engine Type: <span style={{ color: '#00E6B4' }}>{dbStatus?.type || 'SQLite'}</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#a1a1aa', marginTop: '4px' }}>
              Host: {dbStatus?.host || 'Local SQLite File'}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#a1a1aa', marginTop: '4px' }}>
              Total Logged Records: {dbStatus?.count ?? 0}
            </div>
          </div>

          {/* Purge controls */}
          <div style={{ padding: '14px', background: '#18181b', borderRadius: '10px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
            <div style={{ fontSize: '0.72rem', color: '#EF4444', fontWeight: 600, textTransform: 'uppercase' }}>Purge Records</div>
            
            <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
              <input
                type="password"
                className="form-input"
                placeholder="Authority Passcode"
                value={dbPasscode}
                onChange={(e) => setDbPasscode(e.target.value)}
                style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem' }}
              />
              <button
                className="btn-primary"
                onClick={handleClearDb}
                disabled={isClearing}
                style={{
                  background: '#EF4444',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  padding: '8px 16px',
                  justifyContent: 'center'
                }}
              >
                {isClearing ? <RefreshCw className="spin" size={14} /> : 'Purge DB'}
              </button>
            </div>
            {dbMessage && (
              <p style={{ fontSize: '0.78rem', marginTop: '8px', fontWeight: 600, color: dbMessage.startsWith('✅') ? '#00E6B4' : '#EF4444' }}>
                {dbMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
