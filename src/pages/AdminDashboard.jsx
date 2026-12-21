import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { fetchWithAuth } from '../utils/api';
import { useLanguage } from '../contexts/LanguageContext';
import { Trash2, Edit, Plus, Eye, Check, X, UserPlus, Megaphone, MessageSquare, SlidersHorizontal, AlertTriangle, TrainFront } from 'lucide-react';
import Layout from '../components/Layout';
import AdminEnterprisePanel from '../components/AdminEnterprisePanel';
import Swal from 'sweetalert2';
import '../index.css';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [proRequests, setProRequests] = useState([]);
  const [enterpriseRequests, setEnterpriseRequests] = useState([]);
  const [enterpriseCompanies, setEnterpriseCompanies] = useState([]);
  const [activeTab, setActiveTab] = useState('users');
  const [loading, setLoading] = useState(true);
  const [showCoPayPanel, setShowCoPayPanel] = useState(false);
  const [coPayEnabled, setCoPayEnabled] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('fintrack_system_settings') || '{}');
      return cached.coPayEnabled !== undefined ? Boolean(cached.coPayEnabled) : true;
    } catch {
      return true;
    }
  });
  const [coPayWarningText, setCoPayWarningText] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('fintrack_system_settings') || '{}');
      return cached.coPayWarningText || '';
    } catch {
      return '';
    }
  });
  const [transitEnabled, setTransitEnabled] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('fintrack_system_settings') || '{}');
      return cached.transitEnabled !== undefined ? Boolean(cached.transitEnabled) : true;
    } catch {
      return true;
    }
  });
  const [transitFareMode, setTransitFareMode] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('fintrack_system_settings') || '{}');
      return cached.transitFareMode === 'separate' ? 'separate' : 'combined';
    } catch {
      return 'combined';
    }
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [userModalMode, setUserModalMode] = useState(null); // 'edit' | 'create' | null
  const [editingUserId, setEditingUserId] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    isPro: false,
    themeColor: '#0a2540',
    customLogoUrl: '',
    customAppName: ''
  });
  const [savingUserModal, setSavingUserModal] = useState(false);
  const { language } = useLanguage();
  const navigate = useNavigate();

  // Redirect if not admin
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!user?.isAdmin) {
      navigate('/');
    } else {
      loadSystemSettings();
      loadEnterpriseData(false);
      if (activeTab === 'users') loadUsers();
      else if (activeTab === 'requests') loadProRequests();
      else if (activeTab === 'enterprise_requests' || activeTab === 'enterprise_companies') loadEnterpriseData(true);
    }
  }, [navigate, activeTab]);

  const loadEnterpriseData = async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const [reqRes, compRes] = await Promise.all([
        fetchWithAuth('/api/enterprise/admin/requests'),
        fetchWithAuth('/api/enterprise/admin/companies'),
      ]);
      if (reqRes.ok) {
        const reqData = await reqRes.json();
        setEnterpriseRequests(Array.isArray(reqData) ? reqData : []);
      }
      if (compRes.ok) {
        const compData = await compRes.json();
        setEnterpriseCompanies(Array.isArray(compData) ? compData : []);
      }
    } catch (e) {
      console.error('Failed to load enterprise data', e);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const loadSystemSettings = async () => {
    try {
      const res = await fetchWithAuth('/api/system-settings');
      if (res.ok) {
        const data = await res.json();
        let cached = {};
        try { cached = JSON.parse(localStorage.getItem('fintrack_system_settings') || '{}'); } catch {}
        const enabled = data.coPayEnabled !== undefined ? Boolean(data.coPayEnabled) : (cached.coPayEnabled !== undefined ? Boolean(cached.coPayEnabled) : true);
        const warning = data.coPayWarningText !== undefined ? (data.coPayWarningText || '') : (cached.coPayWarningText || '');
        const transit = data.transitEnabled !== undefined ? Boolean(data.transitEnabled) : (cached.transitEnabled !== undefined ? Boolean(cached.transitEnabled) : true);
        const fareMode = data.transitFareMode !== undefined
          ? (data.transitFareMode === 'separate' ? 'separate' : 'combined')
          : (cached.transitFareMode === 'separate' ? 'separate' : 'combined');
        setCoPayEnabled(enabled);
        setCoPayWarningText(warning);
        setTransitEnabled(transit);
        setTransitFareMode(fareMode);
        localStorage.setItem('fintrack_system_settings', JSON.stringify({ coPayEnabled: enabled, coPayWarningText: warning, transitEnabled: transit, transitFareMode: fareMode }));
      }
    } catch (e) {
      console.error('Failed to load system settings', e);
    }
  };

  const handleSaveCoPaySettings = async (e) => {
    if (e) e.preventDefault();
    setSavingSettings(true);
    try {
      const payload = {
        coPayEnabled: Boolean(coPayEnabled),
        coPayWarningText: coPayWarningText.trim(),
        transitEnabled: Boolean(transitEnabled),
        transitFareMode
      };
      const res = await fetchWithAuth('/api/admin/system-settings', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to save settings');
      const data = await res.json();
      const savedTransitEnabled = data.transitEnabled !== undefined ? Boolean(data.transitEnabled) : payload.transitEnabled;
      const savedFareMode = data.transitFareMode !== undefined ? data.transitFareMode : payload.transitFareMode;
      localStorage.setItem('fintrack_system_settings', JSON.stringify({
        coPayEnabled: data.coPayEnabled !== undefined ? Boolean(data.coPayEnabled) : payload.coPayEnabled,
        coPayWarningText: data.coPayWarningText !== undefined ? data.coPayWarningText : payload.coPayWarningText,
        transitEnabled: savedTransitEnabled,
        transitFareMode: savedFareMode
      }));
      window.dispatchEvent(new Event('systemSettingsUpdated'));
      Swal.fire({
        icon: 'success',
        title: language === 'th' ? 'บันทึกการตั้งค่าสำเร็จ' : 'Settings Saved',
        text: language === 'th'
          ? `ไทยช่วยไทย: ${payload.coPayEnabled ? 'เปิด' : 'ปิด'} | ค่ารถไฟฟ้า: ${savedTransitEnabled ? (savedFareMode === 'separate' ? 'เปิด (แยก BTS/MRT)' : 'เปิด (คิดรวมตัน ฿45)') : 'ปิด'}`
          : `Co-Pay: ${payload.coPayEnabled ? 'On' : 'Off'} | Transit: ${savedTransitEnabled ? savedFareMode : 'Off'}`,
        confirmButtonColor: 'var(--primary-main)'
      });
      setShowCoPayPanel(false);
    } catch (error) {
      Swal.fire('Error', error.message || 'Failed to update settings', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth(`/api/admin/users?t=${new Date().getTime()}`);
      if (!res.ok) throw new Error('Failed to load users');
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error('Failed to load users', error);
      Swal.fire('Error', 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadProRequests = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth('/api/admin/pro-requests');
      if (!res.ok) throw new Error('Failed to load pro requests');
      const data = await res.json();
      setProRequests(data);
    } catch (error) {
      console.error('Failed to load pro requests', error);
      Swal.fire('Error', 'Failed to load pro requests', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePro = async (id) => {
    try {
      const res = await fetchWithAuth(`/api/admin/pro-requests/${id}/approve`, { method: 'POST' });
      if (res.ok) {
        Swal.fire('Success', 'User has been approved for PRO', 'success');
        loadProRequests();
      } else {
        Swal.fire('Error', 'Failed to approve', 'error');
      }
    } catch (e) {
      Swal.fire('Error', 'Connection error', 'error');
    }
  };

  const handleRejectPro = async (id) => {
    try {
      const res = await fetchWithAuth(`/api/admin/pro-requests/${id}/reject`, { method: 'POST' });
      if (res.ok) {
        Swal.fire('Success', 'User has been rejected', 'success');
        loadProRequests();
      } else {
        Swal.fire('Error', 'Failed to reject', 'error');
      }
    } catch (e) {
      Swal.fire('Error', 'Connection error', 'error');
    }
  };

  const handleDeleteUser = async (id, name) => {
    const result = await Swal.fire({
      title: language === 'th' ? `ลบผู้ใช้ ${name}?` : `Delete ${name}?`,
      text: language === 'th' ? 'ข้อมูลธุรกรรมทั้งหมดของผู้ใช้นี้จะถูกลบด้วย (ไม่สามารถกู้คืนได้)' : 'All transactions for this user will also be deleted (irreversible)',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: language === 'th' ? 'ยืนยันการลบ' : 'Yes, delete',
      cancelButtonText: language === 'th' ? 'ยกเลิก' : 'Cancel'
    });

    if (result.isConfirmed) {
      try {
        const res = await fetchWithAuth(`/api/admin/users/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete user');
        Swal.fire('Deleted!', 'User deleted successfully.', 'success');
        loadUsers();
      } catch (error) {
        Swal.fire('Error', 'Failed to delete user', 'error');
      }
    }
  };

  const handleEditUser = (user) => {
    setEditingUserId(user.id);
    setUserForm({
      name: user.name || '',
      email: user.email || '',
      password: '',
      isPro: Boolean(user.isPro),
      themeColor: user.themeColor || '#0a2540',
      customLogoUrl: user.customLogoUrl || '',
      customAppName: user.customAppName || ''
    });
    setUserModalMode('edit');
  };

  const handleCreateUser = () => {
    setEditingUserId(null);
    setUserForm({
      name: '',
      email: '',
      password: '',
      isPro: false,
      themeColor: '#0a2540',
      customLogoUrl: '',
      customAppName: ''
    });
    setUserModalMode('create');
  };

  const handleUserLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setUserForm(prev => ({ ...prev, customLogoUrl: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitUserModal = async (e) => {
    e.preventDefault();
    if (!userForm.email.trim()) {
      Swal.fire('Warning', language === 'th' ? 'กรุณากรอกอีเมล' : 'Email is required', 'warning');
      return;
    }
    if (userModalMode === 'create' && !userForm.password) {
      Swal.fire('Warning', language === 'th' ? 'กรุณากรอกรหัสผ่าน' : 'Password is required', 'warning');
      return;
    }

    setSavingUserModal(true);
    try {
      if (userModalMode === 'edit') {
        const payload = {
          name: userForm.name.trim(),
          email: userForm.email.trim(),
          isPro: Boolean(userForm.isPro),
          themeColor: userForm.themeColor,
          customLogoUrl: userForm.customLogoUrl || null,
          customAppName: userForm.customAppName.trim()
        };
        const res = await fetchWithAuth(`/api/admin/users/${editingUserId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || data.error || 'Failed to update user');
        }
        const currentUserStr = localStorage.getItem('user');
        if (currentUserStr) {
          const currentUser = JSON.parse(currentUserStr);
          if (currentUser.id === editingUserId) {
            localStorage.setItem('user', JSON.stringify({ ...currentUser, ...data.user }));
            window.dispatchEvent(new Event('userUpdated'));
          }
        }
        setUserModalMode(null);
        Swal.fire(language === 'th' ? 'บันทึกสำเร็จ' : 'Saved!', language === 'th' ? 'อัปเดตข้อมูลผู้ใช้เรียบร้อยแล้ว' : 'User updated successfully.', 'success');
        loadUsers();
      } else {
        const res = await fetchWithAuth('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            name: userForm.name.trim(),
            email: userForm.email.trim(),
            password: userForm.password,
            isPro: Boolean(userForm.isPro)
          })
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || data.error || 'Failed to create user');
        }
        setUserModalMode(null);
        Swal.fire(language === 'th' ? 'สร้างสำเร็จ' : 'Created!', language === 'th' ? 'สร้างบัญชีผู้ใช้ใหม่เรียบร้อยแล้ว' : 'User created successfully.', 'success');
        loadUsers();
      }
    } catch (error) {
      Swal.fire('Error', error.message || 'Operation failed', 'error');
    } finally {
      setSavingUserModal(false);
    }
  };

  const showSlip = (url) => {
    Swal.fire({
      imageUrl: url,
      imageAlt: 'Transfer Slip',
      width: 'auto',
      showConfirmButton: false,
      showCloseButton: true
    });
  };

  return (
    <Layout>
      <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
        <div className="header-title" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h1>{language === 'th' ? 'แอดมิน แดชบอร์ด' : 'Admin Dashboard'}</h1>
            <p style={{ color: 'var(--text-muted)' }}>{language === 'th' ? 'จัดการผู้ใช้และดูภาพรวมของระบบ' : 'Manage users and system overview'}</p>
          </div>
          <div className="admin-header-actions">
            <button onClick={() => navigate('/admin/chat')} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid var(--border)', background: 'var(--bg-card)' }}>
              <MessageSquare size={18} />
              <span>{language === 'th' ? 'แชทกับผู้ใช้' : 'User Chats'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCoPayPanel(!showCoPayPanel)}
              className="btn btn-outline"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                border: showCoPayPanel ? '1.5px solid var(--primary-main)' : '1px solid var(--border)',
                background: showCoPayPanel ? 'rgba(0, 168, 232, 0.08)' : 'var(--bg-card)',
                color: 'var(--text-main)'
              }}
            >
              <SlidersHorizontal size={17} style={{ flexShrink: 0 }} />
              <span>{language === 'th' ? 'ตั้งค่าฟังก์ชันระบบ' : 'Feature Controls'}</span>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: coPayEnabled && transitEnabled ? '#22c55e' : '#f59e0b',
                  flexShrink: 0
                }}
                title={coPayEnabled && transitEnabled ? 'เปิดใช้งานทั้งหมด' : 'มีฟังก์ชันที่ปิดใช้งาน'}
              />
            </button>
            <button onClick={() => navigate('/admin/ads')} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Megaphone size={18} />
              <span>{language === 'th' ? 'จัดการโฆษณา' : 'Manage Ads'}</span>
            </button>
            <button onClick={handleCreateUser} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <UserPlus size={18} />
              <span>{language === 'th' ? 'เพิ่มผู้ใช้' : 'Add User'}</span>
            </button>
          </div>
        </div>

        {/* Responsive Co-Pay Admin Control Card inside Admin Dashboard */}
        {showCoPayPanel && (
          <div className="card admin-copay-card">
            <div className="admin-copay-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <SlidersHorizontal size={20} color="var(--primary-main)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-main)' }}>
                    {language === 'th' ? 'ควบคุมฟังก์ชันระบบ (ไทยช่วยไทย & ค่ารถไฟฟ้า)' : 'System Feature Controls (Co-Pay & Transit)'}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {language === 'th'
                      ? 'เปิดหรือปิดฟังก์ชันสำหรับผู้ใช้ทุกคนรวมถึงแอดมินได้จากที่นี่'
                      : 'Enable or disable system features for all users including Admins.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCoPayPanel(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', flexShrink: 0 }}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCoPaySettings} className="admin-copay-body">
              <div
                className="admin-copay-toggle-row"
                onClick={() => setCoPayEnabled(!coPayEnabled)}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span>{language === 'th' ? 'สถานะฟังก์ชันไทยช่วยไทย' : 'Function Status'}</span>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontWeight: 700,
                        background: coPayEnabled ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                        color: coPayEnabled ? '#16a34a' : '#dc2626'
                      }}
                    >
                      {coPayEnabled
                        ? (language === 'th' ? 'เปิดใช้งาน (Enabled)' : 'Enabled')
                        : (language === 'th' ? 'ปิดใช้งานทั้งหมด (Disabled)' : 'Disabled')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {language === 'th'
                      ? 'คลิกเพื่อสลับเปิดหรือปิดการใช้งานทั้งระบบ (มีผลกับแอดมินด้วย)'
                      : 'Click to toggle system-wide availability (affects Admins as well)'}
                  </div>
                </div>
                <div
                  style={{
                    width: '44px',
                    height: '24px',
                    borderRadius: '12px',
                    background: coPayEnabled ? 'var(--primary-main)' : 'var(--text-muted)',
                    position: 'relative',
                    transition: 'background 0.25s ease',
                    flexShrink: 0
                  }}
                >
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: '#fff',
                      position: 'absolute',
                      top: '2px',
                      left: coPayEnabled ? '22px' : '2px',
                      transition: 'left 0.25s ease',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                    }}
                  />
                </div>
              </div>

              <div className="admin-copay-input-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)', marginBottom: '6px' }}>
                  <AlertTriangle size={15} color="var(--danger)" />
                  <span>{language === 'th' ? 'ข้อความคำเตือน (แสดงเป็นข้อความเล็กๆ ตรงปุ่มใช้ไทยช่วยไทย)' : 'Warning Message (shown on the Thai Chuy Thai button)'}</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={coPayWarningText}
                  onChange={(e) => setCoPayWarningText(e.target.value)}
                  placeholder={
                    language === 'th'
                      ? 'เช่น ปิดใช้งานชั่วคราวเนื่องจากสิทธิ์โครงการเต็มแล้ว หรือ เฉพาะร้านค้าที่ร่วมรายการ'
                      : 'e.g. Temporarily disabled due to quota limit'
                  }
                />
              </div>

              <div
                className="admin-copay-toggle-row"
                onClick={() => setTransitEnabled(!transitEnabled)}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <TrainFront size={16} color="var(--primary-main)" />
                    <span>{language === 'th' ? 'ฟังก์ชันคำนวณค่ารถไฟฟ้า (BTS / MRT)' : 'BTS / MRT Transit Fare Feature'}</span>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontWeight: 700,
                        background: transitEnabled ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                        color: transitEnabled ? '#16a34a' : '#dc2626'
                      }}
                    >
                      {transitEnabled
                        ? (language === 'th' ? 'เปิดใช้งาน (Enabled)' : 'Enabled')
                        : (language === 'th' ? 'ปิดใช้งาน (Disabled)' : 'Disabled')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {language === 'th'
                      ? 'เมื่อปิด หมวดหมู่ "ค่ารถไฟฟ้า" ในหน้าเพิ่มรายจ่ายจะถูกซ่อนไม่ให้ใช้งานทั้งระบบ'
                      : 'When disabled, the BTS/MRT category and fare calculator are hidden system-wide'}
                  </div>
                </div>
                <div
                  style={{
                    width: '44px',
                    height: '24px',
                    borderRadius: '12px',
                    background: transitEnabled ? 'var(--primary-main)' : 'var(--text-muted)',
                    position: 'relative',
                    transition: 'background 0.25s ease',
                    flexShrink: 0
                  }}
                >
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: '#fff',
                      position: 'absolute',
                      top: '2px',
                      left: transitEnabled ? '22px' : '2px',
                      transition: 'left 0.25s ease',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                    }}
                  />
                </div>
              </div>

              {transitEnabled && (
                <div
                  className="admin-copay-toggle-row"
                  onClick={() => setTransitFareMode(prev => (prev === 'combined' ? 'separate' : 'combined'))}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span>{language === 'th' ? 'โหมดคิดค่าโดยสารข้ามสาย (BTS / MRT)' : 'Cross-Line Transit Fare Mode'}</span>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          fontWeight: 700,
                          background: transitFareMode === 'combined' ? 'rgba(0, 168, 232, 0.14)' : 'rgba(245, 158, 11, 0.16)',
                          color: transitFareMode === 'combined' ? 'var(--primary-main)' : '#b45309'
                        }}
                      >
                        {transitFareMode === 'combined'
                          ? (language === 'th' ? 'คิดรวมทั้งทริป (ตัน ฿45)' : 'Combined (Cap ฿45)')
                          : (language === 'th' ? 'แยก BTS / MRT (คิดรวมในกลุ่ม)' : 'Split BTS / MRT')}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {transitFareMode === 'combined'
                        ? (language === 'th' ? 'นับจำนวนสถานีรวมต่อเนื่องทุกสาย (ไม่เกิน 45 บาท)' : 'All stops across all lines count continuously (max 45 THB)')
                        : (language === 'th' ? 'BTS ทุกสายคิดรวมกัน และ MRT ทุกสายคิดรวมกัน (แยกเฉพาะข้าม BTS ↔ MRT)' : 'All BTS lines combine; all MRT lines combine; BTS ↔ MRT billed separately')}
                    </div>
                  </div>
                  <div
                    style={{
                      width: '44px',
                      height: '24px',
                      borderRadius: '12px',
                      background: transitFareMode === 'combined' ? 'var(--primary-main)' : '#d97706',
                      position: 'relative',
                      transition: 'background 0.25s ease',
                      flexShrink: 0
                    }}
                  >
                    <div
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: '#fff',
                        position: 'absolute',
                        top: '2px',
                        left: transitFareMode === 'combined' ? '22px' : '2px',
                        transition: 'left 0.25s ease',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="admin-copay-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowCoPayPanel(false)}
                >
                  {language === 'th' ? 'ยกเลิก' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingSettings}
                >
                  {savingSettings
                    ? (language === 'th' ? 'กำลังบันทึก...' : 'Saving...')
                    : (language === 'th' ? 'บันทึกการตั้งค่า' : 'Save Settings')}
                </button>
              </div>
            </form>
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)', overflowX: 'auto', whiteSpace: 'nowrap' }}>
          <button 
            onClick={() => setActiveTab('users')}
            style={{ padding: '0.55rem 1rem', background: 'none', border: 'none', borderBottom: activeTab === 'users' ? '2px solid var(--primary-main)' : '2px solid transparent', color: activeTab === 'users' ? 'var(--primary-main)' : 'var(--text-muted)', fontWeight: activeTab === 'users' ? 'bold' : 'normal', cursor: 'pointer' }}
          >
            Users
          </button>
          <button 
            onClick={() => setActiveTab('requests')}
            style={{ padding: '0.55rem 1rem', background: 'none', border: 'none', borderBottom: activeTab === 'requests' ? '2px solid var(--primary-main)' : '2px solid transparent', color: activeTab === 'requests' ? 'var(--primary-main)' : 'var(--text-muted)', fontWeight: activeTab === 'requests' ? 'bold' : 'normal', cursor: 'pointer' }}
          >
            PRO Requests {proRequests.length > 0 && <span style={{ background: '#ef4444', color: 'white', borderRadius: '50%', padding: '2px 6px', fontSize: '12px', marginLeft: '5px' }}>{proRequests.length}</span>}
          </button>
          <button 
            onClick={() => setActiveTab('enterprise_requests')}
            style={{ padding: '0.55rem 1rem', background: 'none', border: 'none', borderBottom: activeTab === 'enterprise_requests' ? '2px solid var(--primary-main)' : '2px solid transparent', color: activeTab === 'enterprise_requests' ? 'var(--primary-main)' : 'var(--text-muted)', fontWeight: activeTab === 'enterprise_requests' ? 'bold' : 'normal', cursor: 'pointer' }}
          >
            Enterprise Requests{' '}
            {enterpriseRequests.filter((r) => r.status === 'PENDING').length > 0 && (
              <span style={{ background: '#f59e0b', color: 'white', borderRadius: '999px', padding: '1px 7px', fontSize: '11px', marginLeft: '4px', fontWeight: 700 }}>
                {enterpriseRequests.filter((r) => r.status === 'PENDING').length}
              </span>
            )}
          </button>
          <button 
            onClick={() => setActiveTab('enterprise_companies')}
            style={{ padding: '0.55rem 1rem', background: 'none', border: 'none', borderBottom: activeTab === 'enterprise_companies' ? '2px solid var(--primary-main)' : '2px solid transparent', color: activeTab === 'enterprise_companies' ? 'var(--primary-main)' : 'var(--text-muted)', fontWeight: activeTab === 'enterprise_companies' ? 'bold' : 'normal', cursor: 'pointer' }}
          >
            Enterprise Companies ({enterpriseCompanies.length})
          </button>
        </div>

      <div className="card">
        {activeTab === 'enterprise_requests' || activeTab === 'enterprise_companies' ? (
          <AdminEnterprisePanel
            mode={activeTab === 'enterprise_requests' ? 'requests' : 'companies'}
            requests={enterpriseRequests}
            companies={enterpriseCompanies}
            loading={loading}
            onReload={() => loadEnterpriseData(false)}
          />
        ) : loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading...</div>
        ) : activeTab === 'requests' ? (
          <>
            {/* Desktop View */}
            <div className="table-responsive desktop-table-view">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>ID</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>Email</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>Status</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>Slip</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {proRequests.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No pending requests</td></tr>
                  ) : proRequests.map((r) => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background-color 0.2s' }} className="table-row-hover">
                      <td style={{ padding: '16px' }}>{r.id}</td>
                      <td style={{ padding: '16px', fontWeight: 500 }}>{r.email}</td>
                      <td style={{ padding: '16px' }}><span style={{ background: '#fef08a', color: '#854d0e', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>Pending</span></td>
                      <td style={{ padding: '16px' }}>
                        {r.proSlipUrl ? (
                          <button onClick={() => showSlip(r.proSlipUrl)} style={{ background: 'none', border: 'none', color: 'var(--primary-main)', cursor: 'pointer', textDecoration: 'underline' }}>View Slip</button>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right' }}>
                        <button onClick={() => handleApprovePro(r.id)} style={{ background: '#22c55e', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', marginRight: '8px' }}>
                          อนุมัติ
                        </button>
                        <button onClick={() => handleRejectPro(r.id)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>
                          ปฏิเสธ
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View (< 640px) */}
            <div className="mobile-card-list">
              {proRequests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No pending requests</div>
              ) : proRequests.map((r) => (
                <div key={`mob-req-${r.id}`} className="mobile-card-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID #{r.id}</span>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{r.email}</div>
                    </div>
                    <span style={{ background: '#fef08a', color: '#854d0e', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>Pending</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid var(--border)', flexWrap: 'wrap' }}>
                    {r.proSlipUrl ? (
                      <button onClick={() => showSlip(r.proSlipUrl)} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.85rem', minHeight: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        View Slip
                      </button>
                    ) : <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No Slip</span>}
                    <div style={{ display: 'flex', gap: '8px', flex: 1, justifyContent: 'flex-end' }}>
                      <button onClick={() => handleApprovePro(r.id)} style={{ background: '#22c55e', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', minHeight: '36px', flex: 1, maxWidth: '110px' }}>
                        อนุมัติ
                      </button>
                      <button onClick={() => handleRejectPro(r.id)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', minHeight: '36px', flex: 1, maxWidth: '110px' }}>
                        ปฏิเสธ
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            {/* Desktop View */}
            <div className="table-responsive desktop-table-view">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>ID</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>Name</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>Email</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>Pro</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>Balance (฿)</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background-color 0.2s' }} className="table-row-hover">
                      <td style={{ padding: '16px' }}>{u.id}</td>
                      <td style={{ padding: '16px', fontWeight: 500 }}>{u.name || '-'}</td>
                      <td style={{ padding: '16px' }}>{u.email}</td>
                      <td style={{ padding: '16px' }}>
                        {u.isPro ? <Check size={18} color="var(--success)" /> : <X size={18} color="var(--text-muted)" />}
                      </td>
                      <td style={{ padding: '16px', color: u.balance >= 0 ? 'var(--income)' : 'var(--expense)', fontWeight: 'bold' }}>
                        ฿{u.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button 
                            onClick={() => navigate(`/admin/users/${u.id}`)}
                            style={{ background: 'var(--bg-hover)', color: 'var(--primary-main)', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}
                            title="View Transactions"
                          >
                            <Eye size={18} />
                          </button>
                          <button 
                            onClick={() => handleEditUser(u)}
                            style={{ background: 'var(--bg-hover)', color: 'var(--text-main)', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}
                            title="Edit User"
                          >
                            <Edit size={18} />
                          </button>
                          {!u.isAdmin && (
                            <button 
                              onClick={() => handleDeleteUser(u.id, u.name || u.email)}
                              style={{ background: 'var(--bg-hover-danger)', color: 'var(--danger)', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}
                              title="Delete User"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View (< 640px) */}
            <div className="mobile-card-list">
              {users.map((u) => (
                <div key={`mob-u-${u.id}`} className="mobile-card-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-main)' }}>{u.name || '-'}</span>
                        {u.isPro && (
                          <span style={{ background: 'rgba(39, 174, 96, 0.15)', color: 'var(--success)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700 }}>PRO</span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px', wordBreak: 'break-all' }}>{u.email}</div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Balance</div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: u.balance >= 0 ? 'var(--income)' : 'var(--expense)' }}>
                        ฿{u.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID #{u.id}</span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        onClick={() => navigate(`/admin/users/${u.id}`)}
                        style={{ background: 'var(--bg-hover)', color: 'var(--primary-main)', border: 'none', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 500, minHeight: '36px' }}
                      >
                        <Eye size={16} /> <span>Tx</span>
                      </button>
                      <button 
                        onClick={() => handleEditUser(u)}
                        style={{ background: 'var(--bg-hover)', color: 'var(--text-main)', border: 'none', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 500, minHeight: '36px' }}
                      >
                        <Edit size={16} /> <span>Edit</span>
                      </button>
                      {!u.isAdmin && (
                        <button 
                          onClick={() => handleDeleteUser(u.id, u.name || u.email)}
                          style={{ background: 'var(--bg-hover-danger)', color: 'var(--danger)', border: 'none', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 500, minHeight: '36px' }}
                        >
                          <Trash2 size={16} /> <span>Del</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        .table-row-hover:hover {
          background-color: var(--bg-hover);
        }
      `}} />
    </div>

    {userModalMode && createPortal(
      <div className="modal-overlay" style={{ zIndex: 9999 }} onClick={() => setUserModalMode(null)}>
        <div className="modal-content admin-user-modal" onClick={(e) => e.stopPropagation()}>
          <div className="admin-user-modal-header">
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-main)' }}>
                {userModalMode === 'edit'
                  ? (language === 'th' ? 'แก้ไขข้อมูลผู้ใช้' : 'Edit User')
                  : (language === 'th' ? 'สร้างผู้ใช้ใหม่' : 'Create User')}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {userModalMode === 'edit'
                  ? (language === 'th' ? 'ปรับปรุงข้อมูลบัญชี ธีม และสิทธิ์การใช้งาน' : 'Update account info, branding, and access')
                  : (language === 'th' ? 'กรอกข้อมูลเพื่อเพิ่มบัญชีผู้ใช้ใหม่ในระบบ' : 'Fill in details to add a new user account')}
              </p>
            </div>
            <button
              type="button"
              className="admin-user-modal-close"
              onClick={() => setUserModalMode(null)}
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmitUserModal} className="admin-user-modal-body">
            <div className="admin-user-form-grid">
              <div className="admin-user-field">
                <label>{language === 'th' ? 'ชื่อผู้ใช้' : 'Name'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={userForm.name}
                  onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder={language === 'th' ? 'กรอกชื่อ-นามสกุล' : 'Enter full name'}
                />
              </div>

              <div className="admin-user-field">
                <label>{language === 'th' ? 'อีเมล *' : 'Email *'}</label>
                <input
                  type="email"
                  className="form-control"
                  required
                  value={userForm.email}
                  onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="name@example.com"
                />
              </div>
            </div>

            {userModalMode === 'create' && (
              <div className="admin-user-field">
                <label>{language === 'th' ? 'รหัสผ่าน *' : 'Password *'}</label>
                <input
                  type="password"
                  className="form-control"
                  required
                  value={userForm.password}
                  onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                  placeholder={language === 'th' ? 'กำหนดรหัสผ่าน' : 'Enter password'}
                />
              </div>
            )}

            {userModalMode === 'edit' && (
              <>
                <div className="admin-user-form-grid">
                  <div className="admin-user-field">
                    <label>{language === 'th' ? 'ชื่อแอปแบบกำหนดเอง' : 'Custom App Name'}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={userForm.customAppName}
                      onChange={(e) => setUserForm(prev => ({ ...prev, customAppName: e.target.value }))}
                      placeholder={language === 'th' ? 'เว้นว่างเพื่อใช้ FinTrack' : 'Leave empty for FinTrack'}
                    />
                  </div>

                  <div className="admin-user-field">
                    <label>{language === 'th' ? 'สีธีมหลัก (Theme Color)' : 'Theme Color'}</label>
                    <div className="admin-color-picker-box">
                      <input
                        type="color"
                        value={userForm.themeColor}
                        onChange={(e) => setUserForm(prev => ({ ...prev, themeColor: e.target.value }))}
                        className="admin-color-swatch"
                      />
                      <span className="admin-color-code">{userForm.themeColor.toUpperCase()}</span>
                    </div>
                  </div>
                </div>

                <div className="admin-user-field">
                  <label>{language === 'th' ? 'โลโก้แบบกำหนดเอง (Custom Logo)' : 'Custom Logo'}</label>
                  <div className="admin-logo-upload-row">
                    {userForm.customLogoUrl && (
                      <img
                        src={userForm.customLogoUrl}
                        alt="Custom Logo"
                        className="admin-logo-preview"
                      />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUserLogoChange}
                      className="admin-file-input"
                    />
                  </div>
                </div>
              </>
            )}

            <div
              className="admin-copay-toggle-row"
              onClick={() => setUserForm(prev => ({ ...prev, isPro: !prev.isPro }))}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  {language === 'th' ? 'สิทธิ์สมาชิกระดับ PRO (Pro User Access)' : 'Pro User Access'}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {language === 'th' ? 'ปลดล็อกฟีเจอร์รถไฟฟ้า ไทยช่วยไทย การออม และไม่มีโฆษณา' : 'Unlock transit calculator, Co-Pay, savings, and ad-free mode'}
                </div>
              </div>
              <div
                style={{
                  width: '44px',
                  height: '24px',
                  borderRadius: '12px',
                  background: userForm.isPro ? 'var(--primary-main)' : 'var(--text-muted)',
                  position: 'relative',
                  transition: 'background 0.25s ease',
                  flexShrink: 0
                }}
              >
                <div
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: '#fff',
                    position: 'absolute',
                    top: '2px',
                    left: userForm.isPro ? '22px' : '2px',
                    transition: 'left 0.25s ease',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                  }}
                />
              </div>
            </div>

            <div className="admin-user-modal-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setUserModalMode(null)}
              >
                {language === 'th' ? 'ยกเลิก' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingUserModal}
              >
                {savingUserModal
                  ? (language === 'th' ? 'กำลังบันทึก...' : 'Saving...')
                  : (language === 'th' ? 'บันทึกข้อมูล' : 'Save Changes')}
              </button>
            </div>
          </form>
        </div>
      </div>,
      document.body
    )}
    </Layout>
  );
};

export default AdminDashboard;
