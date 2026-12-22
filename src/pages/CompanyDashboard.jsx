import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  UserPlus,
  Users,
  Edit,
  Trash2,
  Eye,
  X,
  TrendingUp,
  TrendingDown,
  Wallet,
  Loader2,
  AlertTriangle,
  Calendar,
  Palette,
} from 'lucide-react';
import Swal from 'sweetalert2';
import Layout from '../components/Layout';
import CategoryIcon from '../components/CategoryIcon';
import { fetchWithAuth } from '../utils/api';
import { useLanguage } from '../contexts/LanguageContext';

const generateRandomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  let out = '';
  for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

const COMPANY_THEME_PRESETS = [
  { name: 'FinTrack Navy', color: '#003366' },
  { name: 'Ocean Blue', color: '#0284c7' },
  { name: 'Emerald', color: '#059669' },
  { name: 'Teal', color: '#0d9488' },
  { name: 'Indigo', color: '#4f46e5' },
  { name: 'Crimson', color: '#be123c' },
  { name: 'Amber', color: '#b45309' },
  { name: 'Slate', color: '#1e293b' },
];

const toLocalISO = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const CompanyDashboard = () => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isThai = language === 'th';

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activePreset, setActivePreset] = useState('all'); // 'today' | '7d' | 'month' | 'all' | 'custom'
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);

  // Add/Edit Employee Modal
  const [empModal, setEmpModal] = useState(null); // { type: 'create' | 'edit', employee? }
  const [empForm, setEmpForm] = useState({ name: '', username: '', email: '', password: '', isActive: true });
  const [savingEmp, setSavingEmp] = useState(false);

  // Individual Employee Transactions Modal
  const [detailModal, setDetailModal] = useState(null); // { employee, summary, transactions }
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailStartDate, setDetailStartDate] = useState('');
  const [detailEndDate, setDetailEndDate] = useState('');
  const [detailPreset, setDetailPreset] = useState('all');

  // Company Theme Color Picker
  const [showThemePanel, setShowThemePanel] = useState(false);
  const [themeColor, setThemeColor] = useState('#003366');
  const [savingTheme, setSavingTheme] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const buildDateQuery = useCallback(() => {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    const qs = params.toString();
    return qs ? `?${qs}` : '';
  }, [startDate, endDate]);

  const applyDatePreset = (preset) => {
    const now = new Date();
    setActivePreset(preset);
    if (preset === 'today') {
      const today = toLocalISO(now);
      setStartDate(today);
      setEndDate(today);
    } else if (preset === '7d') {
      const from = new Date(now);
      from.setDate(now.getDate() - 6);
      setStartDate(toLocalISO(from));
      setEndDate(toLocalISO(now));
    } else if (preset === 'month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(toLocalISO(firstDay));
      setEndDate(toLocalISO(now));
    } else {
      setStartDate('');
      setEndDate('');
    }
  };

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      const query = buildDateQuery();
      const res = await fetchWithAuth(`/api/company/overview${query}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load company overview');
      }
      setOverview(data);
      setLogoError(false);
      if (data?.company?.themeColor) {
        setThemeColor(data.company.themeColor);
      }
    } catch (err) {
      Swal.fire({ icon: 'error', title: isThai ? 'ไม่สามารถโหลดข้อมูลได้' : 'Error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [buildDateQuery, isThai]);

  useEffect(() => {
    const user = (() => {
      try {
        return JSON.parse(localStorage.getItem('user') || '{}');
      } catch {
        return {};
      }
    })();

    if (user?.role !== 'COMPANY_ADMIN') {
      navigate('/dashboard', { replace: true });
      return;
    }
    loadOverview();
  }, [navigate, loadOverview]);

  const company = overview?.company;
  const summary = overview?.summary;
  const employees = overview?.employees || [];
  const isQuotaFull = Boolean(summary && summary.employeeCount >= summary.maxEmployees);

  const openCreateEmployeeModal = () => {
    if (isQuotaFull) {
      Swal.fire({
        icon: 'error',
        title: isThai ? 'ครบโควตาพนักงานแล้ว' : 'Employee Quota Reached',
        text: isThai
          ? `ไม่สามารถสร้างพนักงานเพิ่มได้ เนื่องจากครบโควตาสูงสุด (${summary.employeeCount}/${summary.maxEmployees} คน) กรุณาติดต่อผู้ดูแลระบบเพื่อขยายโควตา`
          : `You have reached the maximum employee limit (${summary.employeeCount}/${summary.maxEmployees}).`,
      });
      return;
    }
    setEmpForm({ name: '', username: '', email: '', password: generateRandomPassword(), isActive: true });
    setEmpModal({ type: 'create' });
  };

  const openEditEmployeeModal = (emp) => {
    setEmpForm({
      name: emp.name || '',
      username: emp.username || '',
      email: emp.email || '',
      password: '',
      isActive: emp.isActive !== false,
    });
    setEmpModal({ type: 'edit', employee: emp });
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    setSavingEmp(true);
    try {
      const isEdit = empModal.type === 'edit';
      const url = isEdit ? `/api/company/employees/${empModal.employee.id}` : '/api/company/employees';
      const res = await fetchWithAuth(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(empForm),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save employee');
      }

      const createdCreds = !isEdit
        ? { name: empForm.name, username: empForm.username || '-', email: empForm.email, password: empForm.password }
        : null;

      setEmpModal(null);
      await loadOverview();

      if (createdCreds) {
        await Swal.fire({
          icon: 'success',
          title: isThai ? 'สร้างบัญชีพนักงานสำเร็จ' : 'Employee Created',
          html: `
            <div style="text-align:left; font-size:0.9rem; background:var(--bg-body); padding:12px 14px; border-radius:10px; border:1px solid var(--border); line-height:1.7;">
              <div><strong>ชื่อ:</strong> ${createdCreds.name}</div>
              <div><strong>Email:</strong> ${createdCreds.email}</div>
              <div><strong>Username:</strong> ${createdCreds.username}</div>
              <div><strong>Password:</strong> <code>${createdCreds.password}</code></div>
            </div>
            <p style="font-size:0.8rem; color:var(--text-muted); margin-top:8px;">ส่งข้อมูลนี้ให้พนักงานเพื่อใช้เข้าสู่ระบบ FinTrack</p>
          `,
          confirmButtonText: isThai ? 'คัดลอกข้อมูล & ปิด' : 'Copy & Close',
        }).then(() => {
          const text = `FinTrack Employee Login\nName: ${createdCreds.name}\nEmail: ${createdCreds.email}\nUsername: ${createdCreds.username}\nPassword: ${createdCreds.password}`;
          navigator.clipboard?.writeText(text).catch(() => {});
        });
      } else {
        Swal.fire({ icon: 'success', title: isThai ? 'อัปเดตพนักงานสำเร็จ' : 'Employee Updated' });
      }
    } catch (err) {
      Swal.fire({ icon: 'error', title: isThai ? 'ไม่สามารถดำเนินการได้' : 'Error', text: err.message });
    } finally {
      setSavingEmp(false);
    }
  };

  const handleDeleteEmployee = async (emp) => {
    const confirm = await Swal.fire({
      title: isThai ? `ลบบัญชีพนักงาน "${emp.name}"?` : `Delete "${emp.name}"?`,
      text: isThai
        ? 'ข้อมูลธุรกรรมทั้งหมดของพนักงานคนนี้จะถูกลบถาวร และจะคืนสิทธิ์โควตาให้บริษัททันที'
        : 'All transactions of this employee will be permanently deleted.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: isThai ? 'ยืนยันการลบ' : 'Delete',
      cancelButtonText: isThai ? 'ยกเลิก' : 'Cancel',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetchWithAuth(`/api/company/employees/${emp.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      await loadOverview();
      Swal.fire({ icon: 'success', title: isThai ? 'ลบบัญชีพนักงานเรียบร้อยแล้ว' : 'Employee Deleted' });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    }
  };

  const handleSaveThemeColor = async () => {
    setSavingTheme(true);
    try {
      const res = await fetchWithAuth('/api/company/theme', {
        method: 'PUT',
        body: JSON.stringify({ themeColor }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update theme');

      // Update localStorage user & trigger ThemeContext live update
      try {
        const stored = JSON.parse(localStorage.getItem('user') || '{}');
        stored.themeColor = data.themeColor;
        if (stored.company) stored.company.themeColor = data.themeColor;
        localStorage.setItem('user', JSON.stringify(stored));
        window.dispatchEvent(new Event('userUpdated'));
      } catch {}

      setShowThemePanel(false);
      Swal.fire({
        icon: 'success',
        title: isThai ? 'อัปเดตสีธีมองค์กรสำเร็จ' : 'Company Theme Updated',
        text: isThai
          ? 'สีธีมใหม่ถูกนำไปใช้กับบัญชีแอดมินและพนักงานทุกคนในบริษัทแล้ว'
          : 'The new theme color has been applied to your company and all employees.',
      });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setSavingTheme(false);
    }
  };

  const fetchEmployeeDetail = async (emp, sDate, eDate) => {
    setLoadingDetail(true);
    try {
      const params = new URLSearchParams();
      if (sDate) params.set('startDate', sDate);
      if (eDate) params.set('endDate', eDate);
      const qs = params.toString();
      const res = await fetchWithAuth(`/api/company/employees/${emp.id}/transactions${qs ? `?${qs}` : ''}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load transactions');
      setDetailModal(data);
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setLoadingDetail(false);
    }
  };

  const openEmployeeDetail = async (emp) => {
    setDetailStartDate(startDate);
    setDetailEndDate(endDate);
    setDetailPreset(activePreset);
    setDetailModal({ employee: emp, summary: null, transactions: [] });
    await fetchEmployeeDetail(emp, startDate, endDate);
  };

  const applyDetailPreset = (preset) => {
    if (!detailModal?.employee) return;
    const now = new Date();
    let s = '';
    let e = '';
    if (preset === 'today') {
      const today = toLocalISO(now);
      s = today;
      e = today;
    } else if (preset === '7d') {
      const from = new Date(now);
      from.setDate(now.getDate() - 6);
      s = toLocalISO(from);
      e = toLocalISO(now);
    } else if (preset === 'month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      s = toLocalISO(firstDay);
      e = toLocalISO(now);
    }
    setDetailPreset(preset);
    setDetailStartDate(s);
    setDetailEndDate(e);
    fetchEmployeeDetail(detailModal.employee, s, e);
  };

  return (
    <Layout>
      <div className="dashboard-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div className="header-title" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
          {company?.logoUrl && !logoError && (
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '12px',
                background: '#ffffff',
                border: '1px solid var(--border)',
                padding: '5px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: 'var(--shadow-sm)',
                overflow: 'hidden',
              }}
            >
              <img
                src={company.logoUrl}
                alt={company.name || 'Company Logo'}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onError={() => setLogoError(true)}
              />
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0 }}>{company?.name || (isThai ? 'แดชบอร์ดองค์กร' : 'Company Portal')}</h1>
            <p style={{ margin: '4px 0 0' }}>
              {company?.address
                ? company.address
                : isThai
                ? 'ภาพรวมรายรับ-รายจ่ายทั้งบริษัท และจัดการพนักงานในองค์กรของคุณ'
                : 'Company-wide financial overview & employee management'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setShowThemePanel(!showThemePanel)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
          >
            <Palette size={17} />
            <span>{isThai ? 'สีธีมองค์กร' : 'Theme Color'}</span>
            <span
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                background: themeColor,
                border: '1px solid var(--border)',
                display: 'inline-block',
                flexShrink: 0,
              }}
            />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/company/employees')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Users size={17} />
            <span>{isThai ? 'จัดการพนักงาน' : 'Manage Employees'}</span>
          </button>
        </div>
      </div>

      {/* Company Theme Color Panel */}
      {showThemePanel && (
        <div className="card" style={{ marginBottom: '1.25rem', padding: '1.1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Palette size={17} color="var(--primary-main)" />
                <span>{isThai ? 'ปรับแต่งสีธีมของบริษัท' : 'Customize Company Theme Color'}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {isThai
                  ? 'เมื่อบันทึกแล้ว พนักงานทุกคนในบริษัทจะได้รับสีธีมนี้เหมือนกันโดยอัตโนมัติ'
                  : 'All employees in your company will automatically use this theme color.'}
              </div>
            </div>
            <button type="button" className="ft-modal-close-btn" onClick={() => setShowThemePanel(false)}>
              <X size={18} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            {COMPANY_THEME_PRESETS.map((preset) => {
              const selected = themeColor.toLowerCase() === preset.color.toLowerCase();
              return (
                <button
                  key={preset.color}
                  type="button"
                  onClick={() => setThemeColor(preset.color)}
                  title={preset.name}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: preset.color,
                    border: selected ? '3px solid var(--text-main)' : '2px solid var(--border)',
                    cursor: 'pointer',
                    boxShadow: selected ? '0 0 0 2px var(--bg-card)' : 'none',
                    transition: 'transform 0.15s ease',
                  }}
                />
              );
            })}

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 10px',
                borderRadius: '999px',
                border: '1px solid var(--border)',
                background: 'var(--bg-body)',
              }}
            >
              <input
                type="color"
                value={/^#[0-9A-Fa-f]{6}$/.test(themeColor) ? themeColor : '#003366'}
                onChange={(e) => setThemeColor(e.target.value)}
                aria-label="Pick company theme color"
                style={{ width: '24px', height: '24px', border: 'none', background: 'none', padding: 0, cursor: 'pointer', flexShrink: 0 }}
              />
              <input
                type="text"
                value={themeColor}
                maxLength={7}
                placeholder="#003366"
                onChange={(e) => {
                  let val = e.target.value.trim();
                  if (val && !val.startsWith('#')) val = `#${val}`;
                  if (/^#?[0-9A-Fa-f]{0,6}$/.test(val)) {
                    setThemeColor(val.toUpperCase());
                  }
                }}
                style={{
                  width: '78px',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-main)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  fontFamily: 'monospace',
                  outline: 'none',
                }}
              />
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={savingTheme}
              onClick={handleSaveThemeColor}
              style={{ marginLeft: 'auto', padding: '7px 16px', fontSize: '0.84rem' }}
            >
              {savingTheme ? (isThai ? 'กำลังบันทึก...' : 'Saving...') : isThai ? 'บันทึกสีธีม' : 'Save Theme'}
            </button>
          </div>
        </div>
      )}

      {/* Date Range Filter Bar */}
      <div
        className="card"
        style={{
          marginBottom: '1.25rem',
          padding: '0.95rem 1.15rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)' }}>
            <Calendar size={16} color="var(--primary-main)" />
            <span>{isThai ? 'กรองตามช่วงวันที่' : 'Filter by Date Range'}</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {[
              { id: 'today', label: isThai ? 'วันนี้' : 'Today' },
              { id: '7d', label: isThai ? '7 วันล่าสุด' : 'Last 7 Days' },
              { id: 'month', label: isThai ? 'เดือนนี้' : 'This Month' },
              { id: 'all', label: isThai ? 'ทั้งหมด' : 'All Time' },
            ].map((p) => {
              const isAct = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyDatePreset(p.id)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: `1px solid ${isAct ? 'var(--primary-main)' : 'var(--border)'}`,
                    background: isAct ? 'var(--primary-main)' : 'var(--bg-body)',
                    color: isAct ? '#ffffff' : 'var(--text-muted)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', alignItems: 'end' }}>
          <div className="ft-form-field">
            <label className="form-label" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {isThai ? 'ตั้งแต่วันที่' : 'From Date'}
            </label>
            <input
              type="date"
              className="form-control"
              value={startDate}
              max={endDate || undefined}
              data-empty={!startDate ? 'true' : 'false'}
              data-placeholder={isThai ? 'เลือกวันเริ่มต้น' : 'Start date'}
              onChange={(e) => {
                setStartDate(e.target.value);
                setActivePreset('custom');
              }}
            />
          </div>
          <div className="ft-form-field">
            <label className="form-label" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {isThai ? 'ถึงวันที่' : 'To Date'}
            </label>
            <input
              type="date"
              className="form-control"
              value={endDate}
              min={startDate || undefined}
              data-empty={!endDate ? 'true' : 'false'}
              data-placeholder={isThai ? 'เลือกวันสิ้นสุด' : 'End date'}
              onChange={(e) => {
                setEndDate(e.target.value);
                setActivePreset('custom');
              }}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '4rem 1rem', gap: '10px', color: 'var(--text-muted)' }}>
          <Loader2 size={26} className="animate-spin" />
          <span>{isThai ? 'กำลังโหลดข้อมูลบริษัท...' : 'Loading company overview...'}</span>
        </div>
      ) : (
        <>
          {/* Quota Full Warning Banner */}
          {isQuotaFull && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                marginBottom: '1.25rem',
                borderRadius: '12px',
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#dc2626',
                fontSize: '0.86rem',
                fontWeight: 500,
              }}
            >
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>
                {isThai
                  ? `โควตาพนักงานของบริษัทเต็มแล้ว (${summary.employeeCount}/${summary.maxEmployees} คน) ไม่สามารถสร้างพนักงานเพิ่มได้ กรุณาติดต่อผู้ดูแลระบบเพื่อขยายโควตา`
                  : `Employee quota reached (${summary.employeeCount}/${summary.maxEmployees}). Contact Super Admin to upgrade.`}
              </span>
            </div>
          )}

          {/* Company Overview Stats */}
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
            <div className="card stat-card">
              <span className="stat-label">{isThai ? 'รายรับรวมทั้งบริษัท' : 'Company Total Income'}</span>
              <span className="stat-value" style={{ color: 'var(--success)' }}>
                ฿{(summary?.totalIncome || 0).toLocaleString()}
              </span>
              <span className="stat-trend trend-up">
                <TrendingUp size={14} /> {summary?.transactionCount || 0} {isThai ? 'รายการทั้งหมด' : 'transactions'}
              </span>
            </div>

            <div className="card stat-card">
              <span className="stat-label">{isThai ? 'รายจ่ายรวมทั้งบริษัท' : 'Company Total Expense'}</span>
              <span className="stat-value" style={{ color: 'var(--danger)' }}>
                ฿{(summary?.totalExpense || 0).toLocaleString()}
              </span>
              <span className="stat-trend trend-down">
                <TrendingDown size={14} /> {isThai ? 'รวมทุกพนักงาน' : 'All employees'}
              </span>
            </div>

            <div className="card stat-card">
              <span className="stat-label">{isThai ? 'ยอดคงเหลือสุทธิบริษัท' : 'Company Net Balance'}</span>
              <span className="stat-value">
                ฿{(summary?.netBalance || 0).toLocaleString()}
              </span>
              <span className="stat-trend" style={{ color: 'var(--text-muted)' }}>
                <Wallet size={14} /> {isThai ? 'ภาพรวมองค์กร' : 'Organization Net'}
              </span>
            </div>

            <div className="card stat-card">
              <span className="stat-label">{isThai ? 'โควตาพนักงาน' : 'Employee Quota'}</span>
              <span className="stat-value" style={{ color: isQuotaFull ? 'var(--danger)' : 'var(--primary-main)' }}>
                {summary?.employeeCount || 0} / {summary?.maxEmployees || 0}
              </span>
              <div style={{ height: '6px', borderRadius: '999px', background: 'var(--border)', overflow: 'hidden', marginTop: '6px' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, ((summary?.employeeCount || 0) / Math.max(1, summary?.maxEmployees || 1)) * 100)}%`,
                    background: isQuotaFull ? 'var(--danger)' : 'var(--primary-main)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Enabled Company Features Strip */}
          {company?.features && (
            <div className="card" style={{ marginBottom: '1.5rem', padding: '0.9rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-main)' }}>
                <Building2 size={17} color="var(--primary-main)" />
                <span>{isThai ? 'ฟีเจอร์ที่เปิดใช้งานสำหรับพนักงานบริษัทนี้:' : 'Enabled Company Features:'}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {[
                  { key: 'savings', label: isThai ? 'การออม' : 'Savings' },
                  { key: 'coPay', label: isThai ? 'ไทยช่วยไทย' : 'Co-Pay' },
                  { key: 'transit', label: isThai ? 'คำนวณรถไฟฟ้า' : 'Transit' },
                  { key: 'coffee', label: isThai ? 'คำนวณค่ากาแฟ' : 'Coffee' },
                ].map((f) => {
                  const active = Boolean(company.features[f.key]);
                  return (
                    <span
                      key={f.key}
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: active ? 'rgba(34, 197, 94, 0.12)' : 'var(--bg-body)',
                        color: active ? '#16a34a' : 'var(--text-muted)',
                        border: `1px solid ${active ? 'rgba(34, 197, 94, 0.35)' : 'var(--border)'}`,
                      }}
                    >
                      {active ? '✓ ' : '✕ '}
                      {f.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Employee Directory Card */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={19} color="var(--primary-main)" />
                <span>{isThai ? `รายชื่อพนักงานในบริษัท (${employees.length})` : `Employees (${employees.length})`}</span>
              </h3>
            </div>

            {employees.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                {isThai ? 'ยังไม่มีพนักงานในบริษัท กดปุ่ม "เพิ่มพนักงาน" เพื่อสร้างบัญชีแรก' : 'No employees yet. Click "Add Employee" to create one.'}
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="table-responsive desktop-table-view">
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500 }}>{isThai ? 'พนักงาน' : 'Employee'}</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500 }}>Username / Email</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500, textAlign: 'right' }}>{isThai ? 'รายรับ' : 'Income'}</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500, textAlign: 'right' }}>{isThai ? 'รายจ่าย' : 'Expense'}</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500, textAlign: 'right' }}>{isThai ? 'คงเหลือ' : 'Net'}</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500, textAlign: 'right' }}>{isThai ? 'จัดการ' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employees.map((emp) => (
                        <tr key={emp.id} style={{ borderBottom: '1px solid var(--border)' }} className="table-row-hover">
                          <td style={{ padding: '14px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                              {emp.name}{' '}
                              {!emp.isActive && (
                                <span style={{ fontSize: '0.72rem', color: 'var(--danger)', fontWeight: 700 }}>(ระงับ)</span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{emp.transactionCount} รายการ</div>
                          </td>
                          <td style={{ padding: '14px', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                            <div>{emp.email}</div>
                            {emp.username && <div style={{ fontSize: '0.78rem' }}>@{emp.username}</div>}
                          </td>
                          <td style={{ padding: '14px', textAlign: 'right', color: 'var(--success)', fontWeight: 600 }}>
                            +฿{emp.totalIncome.toLocaleString()}
                          </td>
                          <td style={{ padding: '14px', textAlign: 'right', color: 'var(--danger)', fontWeight: 600 }}>
                            -฿{emp.totalExpense.toLocaleString()}
                          </td>
                          <td style={{ padding: '14px', textAlign: 'right', fontWeight: 700 }}>
                            ฿{emp.netBalance.toLocaleString()}
                          </td>
                          <td style={{ padding: '14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '6px 12px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              onClick={() => openEmployeeDetail(emp)}
                            >
                              <Eye size={14} />
                              <span>{isThai ? 'ดูรายการ' : 'View'}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="mobile-card-list">
                  {employees.map((emp) => (
                    <div key={`mob-emp-${emp.id}`} className="mobile-card-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                            {emp.name} {!emp.isActive && <span style={{ color: 'var(--danger)', fontSize: '0.74rem' }}>(ระงับ)</span>}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {emp.email} {emp.username ? `• @${emp.username}` : ''}
                          </div>
                        </div>
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{emp.transactionCount} รายการ</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', fontSize: '0.8rem', background: 'var(--bg-body)', padding: '8px', borderRadius: '8px' }}>
                        <div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>รายรับ</div>
                          <strong style={{ color: 'var(--success)' }}>+฿{emp.totalIncome.toLocaleString()}</strong>
                        </div>
                        <div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>รายจ่าย</div>
                          <strong style={{ color: 'var(--danger)' }}>-฿{emp.totalExpense.toLocaleString()}</strong>
                        </div>
                        <div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>คงเหลือ</div>
                          <strong>฿{emp.netBalance.toLocaleString()}</strong>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', paddingTop: '6px', borderTop: '1px solid var(--border)' }}>
                        <button type="button" className="btn btn-outline" style={{ flex: 1, justifyContent: 'center', padding: '7px', fontSize: '0.8rem' }} onClick={() => openEmployeeDetail(emp)}>
                          <Eye size={14} style={{ marginRight: '4px' }} /> ดูรายการ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* MODAL: Add / Edit Employee                                        */}
      {/* ================================================================= */}
      {empModal &&
        createPortal(
          <div className="ft-modal-overlay" onClick={() => !savingEmp && setEmpModal(null)}>
            <div className="ft-modal-card" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
              <div className="ft-modal-header">
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-main)' }}>
                  {empModal.type === 'create'
                    ? isThai
                      ? 'เพิ่มพนักงานใหม่'
                      : 'Add New Employee'
                    : isThai
                    ? `แก้ไขข้อมูลพนักงาน: ${empModal.employee.name}`
                    : `Edit Employee: ${empModal.employee.name}`}
                </h3>
                <button type="button" className="ft-modal-close-btn" onClick={() => !savingEmp && setEmpModal(null)}>
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveEmployee} className="ft-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="ft-form-field">
                  <label className="form-label">{isThai ? 'ชื่อ - นามสกุลพนักงาน *' : 'Employee Name *'}</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={empForm.name}
                    onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                  />
                </div>

                <div className="ft-form-field">
                  <label className="form-label">{isThai ? 'Username (ใช้ล็อกอินได้)' : 'Username'}</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="เช่น somchai.emp"
                    value={empForm.username}
                    onChange={(e) => setEmpForm({ ...empForm, username: e.target.value })}
                  />
                </div>

                <div className="ft-form-field">
                  <label className="form-label">{isThai ? 'อีเมลพนักงาน *' : 'Email *'}</label>
                  <input
                    type="email"
                    className="form-control"
                    required
                    value={empForm.email}
                    onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                  />
                </div>

                <div className="ft-form-field">
                  <label className="form-label">
                    {empModal.type === 'edit'
                      ? isThai
                        ? 'รหัสผ่านใหม่ (เว้นว่างถ้าไม่ต้องการเปลี่ยน)'
                        : 'New Password (optional)'
                      : isThai
                      ? 'รหัสผ่าน *'
                      : 'Password *'}
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="form-control"
                      required={empModal.type === 'create'}
                      value={empForm.password}
                      onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                    />
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ whiteSpace: 'nowrap', padding: '0 12px', fontSize: '0.8rem' }}
                      onClick={() => setEmpForm({ ...empForm, password: generateRandomPassword() })}
                    >
                      {isThai ? 'สุ่มรหัส' : 'Generate'}
                    </button>
                  </div>
                </div>

                {empModal.type === 'edit' && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={empForm.isActive}
                      onChange={(e) => setEmpForm({ ...empForm, isActive: e.target.checked })}
                    />
                    <span>{isThai ? 'เปิดใช้งานบัญชีพนักงานนี้' : 'Active account'}</span>
                  </label>
                )}

                <div className="ft-modal-footer" style={{ padding: '12px 0 0', borderTop: '1px solid var(--border)' }}>
                  <button type="button" className="btn btn-outline" disabled={savingEmp} onClick={() => setEmpModal(null)}>
                    {isThai ? 'ยกเลิก' : 'Cancel'}
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={savingEmp}>
                    {savingEmp ? (isThai ? 'กำลังบันทึก...' : 'Saving...') : isThai ? 'บันทึก' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ================================================================= */}
      {/* MODAL: Individual Employee Transactions (Strict Same-Company Only) */}
      {/* ================================================================= */}
      {detailModal &&
        createPortal(
          <div className="ft-modal-overlay" onClick={() => setDetailModal(null)}>
            <div className="ft-modal-card" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
              <div className="ft-modal-header">
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-main)' }}>
                    {detailModal.employee?.name}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {detailModal.employee?.email} {detailModal.employee?.username ? `• @${detailModal.employee.username}` : ''}
                  </p>
                </div>
                <button type="button" className="ft-modal-close-btn" onClick={() => setDetailModal(null)}>
                  <X size={18} />
                </button>
              </div>

              <div className="ft-modal-body">
                {/* Per-Employee Date Range Filter */}
                <div
                  style={{
                    marginBottom: '1rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    background: 'var(--bg-body)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      <Calendar size={15} color="var(--primary-main)" />
                      <span>{isThai ? 'กรองตามช่วงวันที่' : 'Filter by Date Range'}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                      {[
                        { id: 'today', label: isThai ? 'วันนี้' : 'Today' },
                        { id: '7d', label: isThai ? '7 วันล่าสุด' : 'Last 7 Days' },
                        { id: 'month', label: isThai ? 'เดือนนี้' : 'This Month' },
                        { id: 'all', label: isThai ? 'ทั้งหมด' : 'All Time' },
                      ].map((p) => {
                        const isAct = detailPreset === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => applyDetailPreset(p.id)}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              border: `1px solid ${isAct ? 'var(--primary-main)' : 'var(--border)'}`,
                              background: isAct ? 'var(--primary-main)' : 'var(--bg-card)',
                              color: isAct ? '#ffffff' : 'var(--text-muted)',
                            }}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
                    <div className="ft-form-field">
                      <label className="form-label" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {isThai ? 'ตั้งแต่วันที่' : 'From Date'}
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={detailStartDate}
                        max={detailEndDate || undefined}
                        data-empty={!detailStartDate ? 'true' : 'false'}
                        data-placeholder={isThai ? 'เลือกวันเริ่มต้น' : 'Start date'}
                        onChange={(e) => {
                          const nextStart = e.target.value;
                          setDetailStartDate(nextStart);
                          setDetailPreset('custom');
                          fetchEmployeeDetail(detailModal.employee, nextStart, detailEndDate);
                        }}
                      />
                    </div>
                    <div className="ft-form-field">
                      <label className="form-label" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {isThai ? 'ถึงวันที่' : 'To Date'}
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={detailEndDate}
                        min={detailStartDate || undefined}
                        data-empty={!detailEndDate ? 'true' : 'false'}
                        data-placeholder={isThai ? 'เลือกวันสิ้นสุด' : 'End date'}
                        onChange={(e) => {
                          const nextEnd = e.target.value;
                          setDetailEndDate(nextEnd);
                          setDetailPreset('custom');
                          fetchEmployeeDetail(detailModal.employee, detailStartDate, nextEnd);
                        }}
                      />
                    </div>
                  </div>
                </div>

                {loadingDetail ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '2.5rem', gap: '10px', color: 'var(--text-muted)' }}>
                    <Loader2 size={22} className="animate-spin" />
                    <span>{isThai ? 'กำลังโหลดรายการ...' : 'Loading transactions...'}</span>
                  </div>
                ) : (
                  <>
                    {detailModal.summary && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', marginBottom: '1rem' }}>
                        <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-body)' }}>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>รายรับ</div>
                          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--success)' }}>
                            +฿{detailModal.summary.totalIncome.toLocaleString()}
                          </div>
                        </div>
                        <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-body)' }}>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>รายจ่าย</div>
                          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--danger)' }}>
                            -฿{detailModal.summary.totalExpense.toLocaleString()}
                          </div>
                        </div>
                        <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-body)' }}>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>คงเหลือสุทธิ</div>
                          <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                            ฿{detailModal.summary.netBalance.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    )}

                    {(detailModal.transactions || []).length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        {isThai ? 'ยังไม่มีรายการธุรกรรมในช่วงเวลานี้' : 'No transactions found for this period.'}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {detailModal.transactions.map((tx) => {
                          const isExp = tx.category?.type === 'expense';
                          return (
                            <div
                              key={tx.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '10px',
                                padding: '10px 12px',
                                borderRadius: '10px',
                                border: '1px solid var(--border)',
                                background: 'var(--bg-body)',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <CategoryIcon categoryName={tx.category?.name || tx.subtitle} />
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>{tx.title}</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    {tx.category?.name || tx.subtitle} • {new Date(tx.date).toLocaleDateString(isThai ? 'th-TH' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                                  </div>
                                </div>
                              </div>
                              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: isExp ? 'var(--danger)' : 'var(--success)', whiteSpace: 'nowrap' }}>
                                {isExp ? '-' : '+'}฿{tx.amount.toLocaleString()}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </Layout>
  );
};

export default CompanyDashboard;
