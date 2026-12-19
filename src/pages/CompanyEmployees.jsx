import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Edit,
  Trash2,
  Eye,
  X,
  Search,
  Loader2,
  AlertTriangle,
  Calendar,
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

const toLocalISO = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const CompanyEmployees = () => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isThai = language === 'th';

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Add/Edit Employee Modal
  const [empModal, setEmpModal] = useState(null); // { type: 'create' | 'edit', employee? }
  const [empForm, setEmpForm] = useState({ name: '', username: '', email: '', password: '', isActive: true });
  const [savingEmp, setSavingEmp] = useState(false);

  // Per-Employee Transactions Modal
  const [detailModal, setDetailModal] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailStartDate, setDetailStartDate] = useState('');
  const [detailEndDate, setDetailEndDate] = useState('');
  const [detailPreset, setDetailPreset] = useState('all');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchWithAuth('/api/company/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load employees');
      setOverview(data);
    } catch (err) {
      Swal.fire({ icon: 'error', title: isThai ? 'ไม่สามารถโหลดข้อมูลได้' : 'Error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [isThai]);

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
    loadData();
  }, [navigate, loadData]);

  const company = overview?.company;
  const summary = overview?.summary;
  const employees = overview?.employees || [];
  const isQuotaFull = Boolean(summary && summary.employeeCount >= summary.maxEmployees);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        (e.name || '').toLowerCase().includes(q) ||
        (e.email || '').toLowerCase().includes(q) ||
        (e.username || '').toLowerCase().includes(q)
    );
  }, [employees, searchQuery]);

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
      if (!res.ok) throw new Error(data.error || 'Failed to save employee');

      const createdCreds = !isEdit
        ? { name: empForm.name, username: empForm.username || '-', email: empForm.email, password: empForm.password }
        : null;

      setEmpModal(null);
      await loadData();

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
      await loadData();
      Swal.fire({ icon: 'success', title: isThai ? 'ลบบัญชีพนักงานเรียบร้อยแล้ว' : 'Employee Deleted' });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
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
    setDetailStartDate('');
    setDetailEndDate('');
    setDetailPreset('all');
    setDetailModal({ employee: emp, summary: null, transactions: [] });
    await fetchEmployeeDetail(emp, '', '');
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
        <div className="header-title">
          <h1>{isThai ? 'จัดการพนักงาน' : 'Manage Employees'}</h1>
          <p>
            {company?.name
              ? `${isThai ? 'เพิ่ม แก้ไข ระงับ และจัดการบัญชีพนักงานของ' : 'Manage employee accounts for'} ${company.name}`
              : isThai
              ? 'เพิ่ม แก้ไข ระงับ และจัดการบัญชีพนักงานในองค์กรของคุณ'
              : 'Create, update, and manage employee accounts'}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateEmployeeModal}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <UserPlus size={17} />
          <span>{isThai ? 'เพิ่มพนักงาน' : 'Add Employee'}</span>
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '4rem 1rem', gap: '10px', color: 'var(--text-muted)' }}>
          <Loader2 size={26} className="animate-spin" />
          <span>{isThai ? 'กำลังโหลดรายชื่อพนักงาน...' : 'Loading employees...'}</span>
        </div>
      ) : (
        <>
          {/* Quota Card */}
          <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: 'var(--text-main)' }}>
                <Users size={18} color="var(--primary-main)" />
                <span>{isThai ? 'โควตาบัญชีพนักงาน' : 'Employee Account Quota'}</span>
              </div>
              <strong style={{ fontSize: '1.05rem', color: isQuotaFull ? 'var(--danger)' : 'var(--primary-main)' }}>
                {summary?.employeeCount || 0} / {summary?.maxEmployees || 0} {isThai ? 'คน' : 'seats'}
              </strong>
            </div>
            <div style={{ height: '8px', borderRadius: '999px', background: 'var(--border)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(100, ((summary?.employeeCount || 0) / Math.max(1, summary?.maxEmployees || 1)) * 100)}%`,
                  background: isQuotaFull ? 'var(--danger)' : 'var(--primary-main)',
                  borderRadius: '999px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
            {isQuotaFull && (
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 500 }}>
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>
                  {isThai
                    ? 'โควตาพนักงานเต็มแล้ว ไม่สามารถเพิ่มพนักงานใหม่ได้ กรุณาติดต่อผู้ดูแลระบบเพื่อขยายโควตา'
                    : 'Quota reached. Contact Super Admin to increase employee limit.'}
                </span>
              </div>
            )}
          </div>

          {/* Employee CRUD Table / Cards */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                {isThai ? `บัญชีพนักงานทั้งหมด (${filteredEmployees.length})` : `All Employees (${filteredEmployees.length})`}
              </h3>
              <div style={{ position: 'relative', width: '100%', maxWidth: '280px' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: '34px' }}
                  placeholder={isThai ? 'ค้นหาชื่อ, Username หรือ Email...' : 'Search name, username, email...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {filteredEmployees.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                {employees.length === 0
                  ? isThai
                    ? 'ยังไม่มีพนักงานในบริษัท กดปุ่ม "เพิ่มพนักงาน" เพื่อสร้างบัญชีแรก'
                    : 'No employees yet.'
                  : isThai
                  ? 'ไม่พบพนักงานที่ตรงกับคำค้นหา'
                  : 'No matching employees found.'}
              </div>
            ) : (
              <>
                <div className="table-responsive desktop-table-view">
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500 }}>{isThai ? 'ชื่อพนักงาน' : 'Name'}</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500 }}>Username / Email</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500 }}>{isThai ? 'สถานะ' : 'Status'}</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500 }}>{isThai ? 'วันที่สร้าง' : 'Created'}</th>
                        <th style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 500, textAlign: 'right' }}>{isThai ? 'จัดการ' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEmployees.map((emp) => (
                        <tr key={emp.id} style={{ borderBottom: '1px solid var(--border)' }} className="table-row-hover">
                          <td style={{ padding: '14px', fontWeight: 600, color: 'var(--text-main)' }}>{emp.name}</td>
                          <td style={{ padding: '14px', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                            <div>{emp.email}</div>
                            {emp.username && <div style={{ fontSize: '0.78rem' }}>@{emp.username}</div>}
                          </td>
                          <td style={{ padding: '14px' }}>
                            <span
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                padding: '3px 9px',
                                borderRadius: '999px',
                                background: emp.isActive !== false ? 'rgba(34,197,94,0.14)' : 'rgba(239,68,68,0.14)',
                                color: emp.isActive !== false ? '#16a34a' : '#dc2626',
                              }}
                            >
                              {emp.isActive !== false ? (isThai ? 'ใช้งานปกติ' : 'Active') : (isThai ? 'ระงับบัญชี' : 'Suspended')}
                            </span>
                          </td>
                          <td style={{ padding: '14px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                            {emp.createdAt
                              ? new Date(emp.createdAt).toLocaleDateString(isThai ? 'th-TH' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' })
                              : '-'}
                          </td>
                          <td style={{ padding: '14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '6px 10px', fontSize: '0.78rem', marginRight: '6px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              onClick={() => openEmployeeDetail(emp)}
                            >
                              <Eye size={14} />
                              <span>{isThai ? 'ดูรายการ' : 'View'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '6px 8px', marginRight: '6px' }}
                              onClick={() => openEditEmployeeModal(emp)}
                              title="Edit"
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '6px 8px', color: 'var(--danger)' }}
                              onClick={() => handleDeleteEmployee(emp)}
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="mobile-card-list">
                  {filteredEmployees.map((emp) => (
                    <div key={`mob-manage-emp-${emp.id}`} className="mobile-card-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{emp.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {emp.email} {emp.username ? `• @${emp.username}` : ''}
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: emp.isActive !== false ? 'rgba(34,197,94,0.14)' : 'rgba(239,68,68,0.14)',
                            color: emp.isActive !== false ? '#16a34a' : '#dc2626',
                            flexShrink: 0,
                          }}
                        >
                          {emp.isActive !== false ? 'Active' : 'Suspended'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', paddingTop: '6px', borderTop: '1px solid var(--border)' }}>
                        <button type="button" className="btn btn-outline" style={{ flex: 1, justifyContent: 'center', padding: '7px', fontSize: '0.8rem' }} onClick={() => openEmployeeDetail(emp)}>
                          <Eye size={14} style={{ marginRight: '4px' }} /> ดูรายการ
                        </button>
                        <button type="button" className="btn btn-outline" style={{ padding: '7px 12px' }} onClick={() => openEditEmployeeModal(emp)}>
                          <Edit size={14} />
                        </button>
                        <button type="button" className="btn btn-outline" style={{ padding: '7px 12px', color: 'var(--danger)' }} onClick={() => handleDeleteEmployee(emp)}>
                          <Trash2 size={14} />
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

      {/* MODAL: Add / Edit Employee */}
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

      {/* MODAL: Per-Employee Transactions with Date Range Filter */}
      {detailModal &&
        createPortal(
          <div className="ft-modal-overlay" onClick={() => setDetailModal(null)}>
            <div className="ft-modal-card" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
              <div className="ft-modal-header">
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-main)' }}>{detailModal.employee?.name}</h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {detailModal.employee?.email} {detailModal.employee?.username ? `• @${detailModal.employee.username}` : ''}
                  </p>
                </div>
                <button type="button" className="ft-modal-close-btn" onClick={() => setDetailModal(null)}>
                  <X size={18} />
                </button>
              </div>

              <div className="ft-modal-body">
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

export default CompanyEmployees;
