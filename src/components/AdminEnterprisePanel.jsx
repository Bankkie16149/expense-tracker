import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Plus,
  Edit,
  Trash2,
  Users,
  ShieldCheck,
  Check,
  X,
  Eye,
  MapPin,
  Copy,
  KeyRound,
  UserPlus,
  Loader2,
  UploadCloud,
  Image as ImageIcon,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { fetchWithAuth } from '../utils/api';

const FEATURE_META = [
  { key: 'featureSavings', label: 'การออม (Savings)' },
  { key: 'featureCoPay', label: 'ไทยช่วยไทย (Co-Pay)' },
  { key: 'featureTransit', label: 'คำนวณรถไฟฟ้า (BTS/MRT)' },
  { key: 'featureCoffee', label: 'คำนวณค่ากาแฟ (Coffee)' },
];

const generateRandomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  let out = '';
  for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

const AdminEnterprisePanel = ({
  mode, // 'requests' | 'companies'
  requests = [],
  companies = [],
  loading,
  onReload,
}) => {
  const navigate = useNavigate();

  // Create / Approve Company Modal
  const [companyModal, setCompanyModal] = useState(null); // { type: 'approve' | 'create' | 'edit', request?, company? }
  const [companyForm, setCompanyForm] = useState({
    name: '',
    address: '',
    maxEmployees: 10,
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    logoUrl: '',
    isActive: true,
    featureSavings: true,
    featureCoPay: true,
    featureTransit: true,
    featureCoffee: true,
    adminName: '',
    adminUsername: '',
    adminEmail: '',
    adminPassword: '',
  });
  const [savingCompany, setSavingCompany] = useState(false);

  // Manage Company Admins Modal
  const [adminsModalCompany, setAdminsModalCompany] = useState(null);
  const [adminEditTarget, setAdminEditTarget] = useState(null); // null or admin object
  const [adminForm, setAdminForm] = useState({ name: '', username: '', email: '', password: '', isActive: true });
  const [savingAdmin, setSavingAdmin] = useState(false);

  // Deep-dive Employees Modal
  const [employeesModalData, setEmployeesModalData] = useState(null);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  const openApproveModal = (reqItem) => {
    setCompanyForm({
      name: reqItem.companyName || '',
      address: reqItem.address || '',
      maxEmployees: reqItem.employeeCount || 10,
      contactName: reqItem.contactName || '',
      contactEmail: reqItem.contactEmail || '',
      contactPhone: reqItem.contactPhone || '',
      logoUrl: '',
      isActive: true,
      featureSavings: true,
      featureCoPay: true,
      featureTransit: true,
      featureCoffee: true,
      adminName: reqItem.contactName || `${reqItem.companyName} Admin`,
      adminUsername: '',
      adminEmail: reqItem.contactEmail || '',
      adminPassword: generateRandomPassword(),
    });
    setCompanyModal({ type: 'approve', request: reqItem });
  };

  const openCreateCompanyModal = () => {
    setCompanyForm({
      name: '',
      address: '',
      maxEmployees: 10,
      contactName: '',
      contactEmail: '',
      contactPhone: '',
      logoUrl: '',
      isActive: true,
      featureSavings: true,
      featureCoPay: true,
      featureTransit: true,
      featureCoffee: true,
      adminName: '',
      adminUsername: '',
      adminEmail: '',
      adminPassword: generateRandomPassword(),
    });
    setCompanyModal({ type: 'create' });
  };

  const openEditCompanyModal = (comp) => {
    setCompanyForm({
      name: comp.name || '',
      address: comp.address || '',
      maxEmployees: comp.maxEmployees || 10,
      contactName: comp.contactName || '',
      contactEmail: comp.contactEmail || '',
      contactPhone: comp.contactPhone || '',
      logoUrl: comp.logoUrl || '',
      isActive: comp.isActive !== false,
      featureSavings: Boolean(comp.featureSavings),
      featureCoPay: Boolean(comp.featureCoPay),
      featureTransit: Boolean(comp.featureTransit),
      featureCoffee: Boolean(comp.featureCoffee),
      adminName: '',
      adminUsername: '',
      adminEmail: '',
      adminPassword: '',
    });
    setCompanyModal({ type: 'edit', company: comp });
  };

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      Swal.fire({ icon: 'warning', title: 'รองรับเฉพาะไฟล์รูปภาพเท่านั้น' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      if (file.type === 'image/svg+xml') {
        setCompanyForm((prev) => ({ ...prev, logoUrl: dataUrl }));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 320;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/png');
        setCompanyForm((prev) => ({ ...prev, logoUrl: compressed }));
      };
      img.onerror = () => {
        setCompanyForm((prev) => ({ ...prev, logoUrl: dataUrl }));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      let url = '/api/enterprise/admin/companies';
      let method = 'POST';
      if (companyModal.type === 'approve') {
        url = `/api/enterprise/admin/requests/${companyModal.request.id}/approve`;
        method = 'POST';
      } else if (companyModal.type === 'edit') {
        url = `/api/enterprise/admin/companies/${companyModal.company.id}`;
        method = 'PUT';
      }

      const res = await fetchWithAuth(url, {
        method,
        body: JSON.stringify({
          ...companyForm,
          maxEmployees: Math.max(1, parseInt(companyForm.maxEmployees, 10) || 10),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Operation failed');

      const createdCreds =
        companyModal.type !== 'edit'
          ? {
              username: companyForm.adminUsername || '-',
              email: companyForm.adminEmail,
              password: companyForm.adminPassword,
            }
          : null;

      setCompanyModal(null);
      if (onReload) await onReload();

      if (createdCreds) {
        await Swal.fire({
          icon: 'success',
          title: 'สร้างบริษัทและบัญชีแอดมินสำเร็จ',
          html: `
            <div style="text-align:left; font-size:0.9rem; background:var(--bg-body); padding:12px 14px; border-radius:10px; border:1px solid var(--border); line-height:1.7;">
              <div><strong>Email:</strong> ${createdCreds.email}</div>
              <div><strong>Username:</strong> ${createdCreds.username}</div>
              <div><strong>Password:</strong> <code>${createdCreds.password}</code></div>
            </div>
            <p style="font-size:0.8rem; color:var(--text-muted); margin-top:8px;">กรุณาคัดลอกข้อมูลนี้ส่งให้แอดมินบริษัทเพื่อใช้เข้าสู่ระบบ</p>
          `,
          confirmButtonText: 'คัดลอกข้อมูล & ปิด',
        }).then(() => {
          const text = `FinTrack Enterprise Admin Login\nEmail: ${createdCreds.email}\nUsername: ${createdCreds.username}\nPassword: ${createdCreds.password}`;
          navigator.clipboard?.writeText(text).catch(() => {});
        });
      } else {
        Swal.fire({ icon: 'success', title: 'สำเร็จ', text: 'อัปเดตข้อมูลและสิทธิ์ฟีเจอร์ของบริษัทเรียบร้อยแล้ว' });
      }
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: err.message });
    } finally {
      setSavingCompany(false);
    }
  };

  const handleRejectRequest = async (reqId) => {
    const confirm = await Swal.fire({
      title: 'ปฏิเสธคำขอ Enterprise?',
      text: 'ยืนยันการปฏิเสธคำขอสมัครนี้หรือไม่',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'ปฏิเสธคำขอ',
      cancelButtonText: 'ยกเลิก',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetchWithAuth(`/api/enterprise/admin/requests/${reqId}/reject`, { method: 'PUT' });
      if (!res.ok) throw new Error('Failed to reject');
      if (onReload) await onReload();
      Swal.fire({ icon: 'success', title: 'ปฏิเสธคำขอแล้ว' });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message });
    }
  };

  const handleDeleteCompany = async (comp) => {
    const confirm = await Swal.fire({
      title: `ลบบริษัท "${comp.name}"?`,
      text: 'บัญชีแอดมินบริษัท พนักงาน และข้อมูลธุรกรรมทั้งหมดของบริษัทนี้จะถูกลบถาวร!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'ยืนยันการลบ',
      cancelButtonText: 'ยกเลิก',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetchWithAuth(`/api/enterprise/admin/companies/${comp.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete company');
      if (onReload) await onReload();
      Swal.fire({ icon: 'success', title: 'ลบบริษัทเรียบร้อยแล้ว' });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message });
    }
  };

  // Company Admins CRUD
  const openAdminsModal = (comp) => {
    setAdminsModalCompany(comp);
    setAdminEditTarget(null);
    setAdminForm({ name: '', username: '', email: '', password: generateRandomPassword(), isActive: true });
  };

  const handleSaveCompanyAdmin = async (e) => {
    e.preventDefault();
    if (!adminsModalCompany) return;
    setSavingAdmin(true);
    try {
      const isEdit = Boolean(adminEditTarget);
      const url = isEdit
        ? `/api/enterprise/admin/companies/${adminsModalCompany.id}/admins/${adminEditTarget.id}`
        : `/api/enterprise/admin/companies/${adminsModalCompany.id}/admins`;
      const res = await fetchWithAuth(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(adminForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save admin');

      if (onReload) await onReload();
      // Refresh local modal company snapshot
      const refreshedRes = await fetchWithAuth('/api/enterprise/admin/companies');
      if (refreshedRes.ok) {
        const list = await refreshedRes.json();
        const updatedComp = list.find((c) => c.id === adminsModalCompany.id);
        if (updatedComp) setAdminsModalCompany(updatedComp);
      }

      setAdminEditTarget(null);
      setAdminForm({ name: '', username: '', email: '', password: generateRandomPassword(), isActive: true });
      Swal.fire({ icon: 'success', title: isEdit ? 'อัปเดตแอดมินสำเร็จ' : 'เพิ่มแอดมินบริษัทสำเร็จ' });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message });
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleDeleteCompanyAdmin = async (admin) => {
    if (!adminsModalCompany) return;
    const confirm = await Swal.fire({
      title: `ลบแอดมิน ${admin.name || admin.email}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetchWithAuth(
        `/api/enterprise/admin/companies/${adminsModalCompany.id}/admins/${admin.id}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Failed to delete admin');
      if (onReload) await onReload();
      setAdminsModalCompany((prev) => ({
        ...prev,
        admins: (prev.admins || []).filter((a) => a.id !== admin.id),
      }));
      Swal.fire({ icon: 'success', title: 'ลบแอดมินบริษัทเรียบร้อยแล้ว' });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message });
    }
  };

  // Super Admin Deep-dive: View company employees & financials
  const openEmployeesModal = async (comp) => {
    setLoadingEmployees(true);
    setEmployeesModalData({ company: comp, summary: null, employees: [] });
    try {
      const res = await fetchWithAuth(`/api/enterprise/admin/companies/${comp.id}/employees`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load employees');
      setEmployeesModalData(data);
    } catch (err) {
      setEmployeesModalData(null);
      Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message });
    } finally {
      setLoadingEmployees(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '3rem', gap: '10px', color: 'var(--text-muted)' }}>
        <Loader2 size={24} className="animate-spin" />
        <span>กำลังโหลดข้อมูล...</span>
      </div>
    );
  }

  return (
    <div>
      {mode === 'requests' ? (
        <div>
          {requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
              ยังไม่มีคำขอสมัครสมาชิก Enterprise
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {requests.map((r) => (
                <div
                  key={r.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    padding: '1rem 1.15rem',
                    background: 'var(--bg-body)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1rem', color: 'var(--text-main)' }}>{r.companyName}</strong>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background:
                              r.status === 'APPROVED'
                                ? 'rgba(34,197,94,0.15)'
                                : r.status === 'REJECTED'
                                ? 'rgba(239,68,68,0.15)'
                                : 'rgba(245,158,11,0.15)',
                            color:
                              r.status === 'APPROVED'
                                ? '#16a34a'
                                : r.status === 'REJECTED'
                                ? '#dc2626'
                                : '#d97706',
                          }}
                        >
                          {r.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        ผู้ติดต่อ: <strong>{r.contactName}</strong> • {r.contactEmail}
                        {r.contactPhone ? ` • ${r.contactPhone}` : ''}
                      </div>
                    </div>

                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-main)' }}>
                      ขอโควตาพนักงาน: {r.employeeCount} คน
                    </div>
                  </div>

                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                    <MapPin size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{r.address}</span>
                  </div>

                  {r.note && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: 'var(--bg-card)', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      หมายเหตุ: {r.note}
                    </div>
                  )}

                  {r.status === 'PENDING' && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '6px', borderTop: '1px solid var(--border)' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '7px 14px', fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => openApproveModal(r)}
                      >
                        <Check size={15} />
                        <span>อนุมัติ & สร้างบัญชีแอดมินบริษัท</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '7px 14px', fontSize: '0.84rem', color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.35)' }}
                        onClick={() => handleRejectRequest(r.id)}
                      >
                        <X size={15} style={{ marginRight: '4px' }} />
                        ปฏิเสธ
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              บริษัทลูกค้าทั้งหมด <strong>{companies.length}</strong> แห่ง
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              onClick={openCreateCompanyModal}
            >
              <Plus size={16} />
              <span>เพิ่มบริษัทใหม่</span>
            </button>
          </div>

          {companies.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
              ยังไม่มีบริษัท Enterprise ในระบบ
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '14px' }}>
              {companies.map((c) => (
                <div
                  key={c.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: '14px',
                    padding: '1.1rem',
                    background: 'var(--bg-body)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
                      {c.logoUrl ? (
                        <img
                          src={c.logoUrl}
                          alt={c.name}
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            objectFit: 'contain',
                            background: '#ffffff',
                            border: '1px solid var(--border)',
                            padding: '3px',
                            flexShrink: 0,
                          }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Building2 size={18} color="var(--primary-main)" />
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: '1rem', color: 'var(--text-main)', display: 'block' }}>{c.name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {c.address}
                        </div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: c.isActive ? 'rgba(34,197,94,0.14)' : 'rgba(239,68,68,0.14)',
                        color: c.isActive ? '#16a34a' : '#dc2626',
                        flexShrink: 0,
                      }}
                    >
                      {c.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>

                  {/* Quota bar */}
                  <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '10px', padding: '8px 10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '5px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>โควตาพนักงาน</span>
                      <strong style={{ color: c.employeeCount >= c.maxEmployees ? 'var(--danger)' : 'var(--text-main)' }}>
                        {c.employeeCount} / {c.maxEmployees} คน
                      </strong>
                    </div>
                    <div style={{ height: '6px', borderRadius: '999px', background: 'var(--border)', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(100, (c.employeeCount / Math.max(1, c.maxEmployees)) * 100)}%`,
                          background: c.employeeCount >= c.maxEmployees ? 'var(--danger)' : 'var(--primary-main)',
                          borderRadius: '999px',
                        }}
                      />
                    </div>
                  </div>

                  {/* Feature Badges */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {FEATURE_META.map((f) => {
                      const on = Boolean(c[f.key]);
                      return (
                        <span
                          key={f.key}
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: on ? 'rgba(0, 168, 232, 0.12)' : 'var(--bg-card)',
                            color: on ? 'var(--primary-main)' : 'var(--text-muted)',
                            border: `1px solid ${on ? 'rgba(0, 168, 232, 0.3)' : 'var(--border)'}`,
                            textDecoration: on ? 'none' : 'line-through',
                          }}
                        >
                          {f.label.split(' ')[0]}
                        </span>
                      );
                    })}
                  </div>

                  {/* Admins Count */}
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    แอดมินบริษัท ({c.admins?.length || 0}):{' '}
                    {(c.admins || []).map((a) => a.username || a.email).join(', ') || '-'}
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '6px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      onClick={() => openEditCompanyModal(c)}
                    >
                      <Edit size={13} />
                      <span>แก้ไข & ฟีเจอร์</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '6px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      onClick={() => openAdminsModal(c)}
                    >
                      <ShieldCheck size={13} />
                      <span>แอดมิน ({c.admins?.length || 0})</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '6px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      onClick={() => openEmployeesModal(c)}
                    >
                      <Users size={13} />
                      <span>ดูพนักงาน</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '6px 10px', fontSize: '0.78rem', color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.3)', marginLeft: 'auto' }}
                      onClick={() => handleDeleteCompany(c)}
                      title="ลบบริษัท"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 1: Create / Approve / Edit Company + Feature Toggles           */}
      {/* =================================================================== */}
      {companyModal &&
        createPortal(
          <div className="ft-modal-overlay" onClick={() => !savingCompany && setCompanyModal(null)}>
            <div className="ft-modal-card" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
              <div className="ft-modal-header">
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-main)' }}>
                  {companyModal.type === 'approve'
                    ? 'อนุมัติคำขอ & สร้างบัญชีแอดมินบริษัท'
                    : companyModal.type === 'create'
                    ? 'เพิ่มบริษัท Enterprise ใหม่'
                    : `แก้ไขบริษัท: ${companyModal.company.name}`}
                </h3>
                <button
                  type="button"
                  className="ft-modal-close-btn"
                  onClick={() => !savingCompany && setCompanyModal(null)}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveCompany} className="ft-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                  <div className="ft-form-field">
                    <label className="form-label">ชื่อบริษัท *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={companyForm.name}
                      onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                    />
                  </div>
                  <div className="ft-form-field">
                    <label className="form-label">โควตาพนักงานสูงสุด (คน) *</label>
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      className="form-control"
                      required
                      value={companyForm.maxEmployees}
                      onChange={(e) => setCompanyForm({ ...companyForm, maxEmployees: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ft-form-field">
                  <label className="form-label">ที่ตั้งบริษัท *</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    required
                    value={companyForm.address}
                    onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                  />
                </div>

                {/* Company Logo Upload / URL */}
                <div style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '12px', background: 'var(--bg-body)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: '10px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ImageIcon size={15} color="var(--primary-main)" />
                    <span>โลโก้บริษัท (แสดงข้างชื่อบริษัทและที่อยู่)</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '12px',
                        border: '1px solid var(--border)',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        padding: '4px',
                        flexShrink: 0,
                      }}
                    >
                      {companyForm.logoUrl ? (
                        <img
                          src={companyForm.logoUrl}
                          alt="Company Logo Preview"
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <Building2 size={24} color="#94a3b8" />
                      )}
                    </div>

                    <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0 }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <label
                          className="btn btn-outline"
                          style={{
                            padding: '6px 12px',
                            fontSize: '0.8rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer',
                            margin: 0,
                          }}
                        >
                          <UploadCloud size={15} />
                          <span>อัปโหลดรูปโลโก้</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            onChange={handleLogoFileChange}
                            style={{ display: 'none' }}
                          />
                        </label>
                        {companyForm.logoUrl && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '6px 10px', fontSize: '0.78rem', color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.35)' }}
                            onClick={() => setCompanyForm({ ...companyForm, logoUrl: '' })}
                          >
                            ลบรูป
                          </button>
                        )}
                      </div>
                      <input
                        type="url"
                        className="form-control"
                        placeholder="หรือวางลิงก์ URL โลโก้ (https://...)"
                        value={companyForm.logoUrl?.startsWith('data:') ? '' : (companyForm.logoUrl || '')}
                        onChange={(e) => setCompanyForm({ ...companyForm, logoUrl: e.target.value })}
                        style={{ fontSize: '0.82rem' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Feature Toggles */}
                <div style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '12px', background: 'var(--bg-body)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '10px', color: 'var(--text-main)' }}>
                    เปิด / ปิดฟีเจอร์สำหรับบริษัทนี้ (ปรับเปลี่ยนทีหลังได้ตลอด)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px' }}>
                    {FEATURE_META.map((f) => {
                      const checked = Boolean(companyForm[f.key]);
                      return (
                        <div
                          key={f.key}
                          onClick={() => setCompanyForm({ ...companyForm, [f.key]: !checked })}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            background: 'var(--bg-card)',
                            border: `1px solid ${checked ? 'var(--primary-main)' : 'var(--border)'}`,
                            cursor: 'pointer',
                          }}
                        >
                          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>{f.label}</span>
                          <div
                            style={{
                              width: '36px',
                              height: '20px',
                              borderRadius: '10px',
                              background: checked ? 'var(--primary-main)' : 'var(--text-muted)',
                              position: 'relative',
                              transition: 'background 0.2s',
                              flexShrink: 0,
                            }}
                          >
                            <div
                              style={{
                                width: '16px',
                                height: '16px',
                                borderRadius: '50%',
                                background: '#fff',
                                position: 'absolute',
                                top: '2px',
                                left: checked ? '18px' : '2px',
                                transition: 'left 0.2s',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {companyModal.type === 'edit' && (
                    <div
                      onClick={() => setCompanyForm({ ...companyForm, isActive: !companyForm.isActive })}
                      style={{
                        marginTop: '10px',
                        paddingTop: '10px',
                        borderTop: '1px dashed var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: companyForm.isActive ? '#16a34a' : '#dc2626' }}>
                        สถานะบริษัท: {companyForm.isActive ? 'เปิดใช้งานปกติ' : 'ระงับการใช้งานชั่วคราว'}
                      </span>
                      <input type="checkbox" checked={companyForm.isActive} readOnly />
                    </div>
                  )}
                </div>

                {/* Company Admin Credentials (only when approving or creating) */}
                {companyModal.type !== 'edit' && (
                  <div style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '12px', background: 'var(--bg-body)' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '10px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <KeyRound size={15} color="var(--primary-main)" />
                      <span>สร้างบัญชี Company Admin (สำหรับมอบให้ลูกค้าล็อกอิน)</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                      <div className="ft-form-field">
                        <label className="form-label">ชื่อแอดมินบริษัท *</label>
                        <input
                          type="text"
                          className="form-control"
                          required
                          value={companyForm.adminName}
                          onChange={(e) => setCompanyForm({ ...companyForm, adminName: e.target.value })}
                        />
                      </div>
                      <div className="ft-form-field">
                        <label className="form-label">Username (ใช้ล็อกอินได้)</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="เช่น admin.acme"
                          value={companyForm.adminUsername}
                          onChange={(e) => setCompanyForm({ ...companyForm, adminUsername: e.target.value })}
                        />
                      </div>
                      <div className="ft-form-field">
                        <label className="form-label">Email แอดมินบริษัท *</label>
                        <input
                          type="email"
                          className="form-control"
                          required
                          value={companyForm.adminEmail}
                          onChange={(e) => setCompanyForm({ ...companyForm, adminEmail: e.target.value })}
                        />
                      </div>
                      <div className="ft-form-field">
                        <label className="form-label">Password *</label>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <input
                            type="text"
                            className="form-control"
                            required
                            value={companyForm.adminPassword}
                            onChange={(e) => setCompanyForm({ ...companyForm, adminPassword: e.target.value })}
                          />
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '0 10px', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                            onClick={() => setCompanyForm({ ...companyForm, adminPassword: generateRandomPassword() })}
                          >
                            สุ่ม
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="ft-modal-footer" style={{ padding: '12px 0 0', borderTop: '1px solid var(--border)' }}>
                  <button type="button" className="btn btn-outline" disabled={savingCompany} onClick={() => setCompanyModal(null)}>
                    ยกเลิก
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={savingCompany}>
                    {savingCompany ? 'กำลังบันทึก...' : 'บันทึก'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* =================================================================== */}
      {/* MODAL 2: Manage Company Admins (CRUD)                               */}
      {/* =================================================================== */}
      {adminsModalCompany &&
        createPortal(
          <div className="ft-modal-overlay" onClick={() => setAdminsModalCompany(null)}>
            <div className="ft-modal-card" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
              <div className="ft-modal-header">
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-main)' }}>
                  จัดการแอดมินบริษัท: {adminsModalCompany.name}
                </h3>
                <button type="button" className="ft-modal-close-btn" onClick={() => setAdminsModalCompany(null)}>
                  <X size={18} />
                </button>
              </div>

              <div className="ft-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(adminsModalCompany.admins || []).map((a) => (
                    <div
                      key={a.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-body)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                          {a.name || '-'} {!a.isActive && <span style={{ color: 'var(--danger)', fontSize: '0.75rem' }}>(ระงับ)</span>}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {a.email} {a.username ? `• @${a.username}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                          onClick={() => {
                            setAdminEditTarget(a);
                            setAdminForm({
                              name: a.name || '',
                              username: a.username || '',
                              email: a.email || '',
                              password: '',
                              isActive: a.isActive !== false,
                            });
                          }}
                        >
                          <Edit size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '5px 9px', fontSize: '0.78rem', color: 'var(--danger)' }}
                          onClick={() => handleDeleteCompanyAdmin(a)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleSaveCompanyAdmin}
                  style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>
                      <UserPlus size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                      {adminEditTarget ? `แก้ไขแอดมิน: ${adminEditTarget.email}` : 'เพิ่มแอดมินบริษัทใหม่'}
                    </span>
                    {adminEditTarget && (
                      <button
                        type="button"
                        style={{ background: 'none', border: 'none', color: 'var(--primary-main)', fontSize: '0.78rem', cursor: 'pointer' }}
                        onClick={() => {
                          setAdminEditTarget(null);
                          setAdminForm({ name: '', username: '', email: '', password: generateRandomPassword(), isActive: true });
                        }}
                      >
                        + เพิ่มคนใหม่แทน
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="ชื่อแอดมิน *"
                      required
                      value={adminForm.name}
                      onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Username"
                      value={adminForm.username}
                      onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })}
                    />
                    <input
                      type="email"
                      className="form-control"
                      placeholder="Email *"
                      required
                      value={adminForm.email}
                      onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder={adminEditTarget ? 'รหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)' : 'Password *'}
                      required={!adminEditTarget}
                      value={adminForm.password}
                      onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <button type="submit" className="btn btn-primary" disabled={savingAdmin} style={{ padding: '7px 16px', fontSize: '0.84rem' }}>
                      {savingAdmin ? 'กำลังบันทึก...' : adminEditTarget ? 'อัปเดตแอดมิน' : 'เพิ่มแอดมิน'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* =================================================================== */}
      {/* MODAL 3: Super Admin Deep-Dive into Company Employees               */}
      {/* =================================================================== */}
      {employeesModalData &&
        createPortal(
          <div className="ft-modal-overlay" onClick={() => setEmployeesModalData(null)}>
            <div className="ft-modal-card" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
              <div className="ft-modal-header">
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-main)' }}>
                    พนักงานบริษัท: {employeesModalData.company?.name}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    ภาพรวมรายรับ-รายจ่ายและรายละเอียดพนักงานรายบุคคล (สิทธิ์ Super Admin)
                  </p>
                </div>
                <button type="button" className="ft-modal-close-btn" onClick={() => setEmployeesModalData(null)}>
                  <X size={18} />
                </button>
              </div>

              <div className="ft-modal-body">
                {loadingEmployees ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '2.5rem', gap: '10px', color: 'var(--text-muted)' }}>
                    <Loader2 size={22} className="animate-spin" />
                    <span>กำลังโหลดข้อมูลพนักงาน...</span>
                  </div>
                ) : (
                  <>
                    {employeesModalData.summary && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '1rem' }}>
                        <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-body)' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>พนักงาน</div>
                          <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                            {employeesModalData.summary.employeeCount} / {employeesModalData.summary.maxEmployees}
                          </div>
                        </div>
                        <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-body)' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>รายรับรวม</div>
                          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--success)' }}>
                            ฿{employeesModalData.summary.totalIncome.toLocaleString()}
                          </div>
                        </div>
                        <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-body)' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>รายจ่ายรวม</div>
                          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--danger)' }}>
                            ฿{employeesModalData.summary.totalExpense.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    )}

                    {(employeesModalData.employees || []).length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        บริษัทนี้ยังไม่มีพนักงานในระบบ
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {employeesModalData.employees.map((emp) => (
                          <div
                            key={emp.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '10px',
                              padding: '10px 12px',
                              borderRadius: '10px',
                              border: '1px solid var(--border)',
                              background: 'var(--bg-body)',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{emp.name}</div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {emp.email} {emp.username ? `• @${emp.username}` : ''} • {emp.transactionCount} รายการ
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{ textAlign: 'right', fontSize: '0.82rem' }}>
                                <div style={{ color: 'var(--success)', fontWeight: 600 }}>+฿{emp.totalIncome.toLocaleString()}</div>
                                <div style={{ color: 'var(--danger)', fontWeight: 600 }}>-฿{emp.totalExpense.toLocaleString()}</div>
                              </div>
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '6px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                                onClick={() => {
                                  setEmployeesModalData(null);
                                  navigate(`/admin/users/${emp.id}`);
                                }}
                              >
                                <Eye size={14} />
                                <span>ดูรายการ</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default AdminEnterprisePanel;
