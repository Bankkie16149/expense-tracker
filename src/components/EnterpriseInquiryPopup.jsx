import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, X, Send, Users, MapPin, Phone, Mail, User, FileText } from 'lucide-react';
import Swal from 'sweetalert2';
import { fetchWithAuth } from '../utils/api';
import { useLanguage } from '../contexts/LanguageContext';

const EnterpriseInquiryPopup = () => {
  const { language } = useLanguage();
  const isThai = language === 'th';

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  // Only show on Dashboard for standard non-enterprise users (not Super Admin, Company Admin, or Employee)
  const isEnterpriseOrAdmin = Boolean(
    user?.isAdmin ||
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'COMPANY_ADMIN' ||
    user?.role === 'EMPLOYEE' ||
    user?.companyId
  );

  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('ft_enterprise_popup_dismissed') === 'true');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    companyName: '',
    contactName: user?.name || '',
    contactEmail: user?.email || '',
    contactPhone: '',
    employeeCount: '10',
    address: '',
    note: '',
  });

  if (isEnterpriseOrAdmin) return null;

  const handleDismiss = (e) => {
    e.stopPropagation();
    setDismissed(true);
    sessionStorage.setItem('ft_enterprise_popup_dismissed', 'true');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.companyName.trim() || !form.contactName.trim() || !form.contactEmail.trim() || !form.address.trim()) {
      Swal.fire({
        icon: 'warning',
        title: isThai ? 'กรุณากรอกข้อมูลให้ครบ' : 'Missing Information',
        text: isThai ? 'กรุณากรอกชื่อบริษัท ชื่อผู้ติดต่อ อีเมล และที่ตั้งบริษัท' : 'Please complete all required fields.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetchWithAuth('/api/enterprise/request', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          employeeCount: Math.max(1, parseInt(form.employeeCount, 10) || 10),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit request');
      }

      setIsModalOpen(false);
      setDismissed(true);
      sessionStorage.setItem('ft_enterprise_popup_dismissed', 'true');
      setForm({
        companyName: '',
        contactName: user?.name || '',
        contactEmail: user?.email || '',
        contactPhone: '',
        employeeCount: '10',
        address: '',
        note: '',
      });

      Swal.fire({
        icon: 'success',
        title: isThai ? 'ส่งคำขอสำเร็จ' : 'Request Submitted',
        text: isThai
          ? 'เราได้รับคำขอสมัครสมาชิก Enterprise ของคุณแล้ว ผู้ดูแลระบบจะติดต่อกลับพร้อมบัญชีแอดมินบริษัทโดยเร็วที่สุด'
          : 'Your Enterprise inquiry has been received. Our team will contact you shortly.',
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: isThai ? 'เกิดข้อผิดพลาด' : 'Error',
        text: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {!dismissed && (
        <div className="enterprise-floating-popup" role="region" aria-label="Enterprise Inquiry">
          <button
            type="button"
            className="enterprise-popup-close"
            onClick={handleDismiss}
            aria-label={isThai ? 'ปิด' : 'Close'}
            title={isThai ? 'ปิดชั่วคราว' : 'Dismiss'}
          >
            <X size={14} />
          </button>

          <div className="enterprise-popup-body">
            <div className="enterprise-popup-icon">
              <Building2 size={20} />
            </div>
            <div className="enterprise-popup-copy">
              <div className="enterprise-popup-title">
                {isThai ? 'สนใจสมัครสมาชิก Enterprise?' : 'Interested in Enterprise?'}
              </div>
              <div className="enterprise-popup-desc">
                {isThai
                  ? 'จัดการค่าใช้จ่ายพนักงานและภาพรวมทั้งบริษัทในที่เดียว'
                  : 'Manage team expenses & company-wide insights.'}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary enterprise-popup-cta"
            onClick={() => setIsModalOpen(true)}
          >
            <Send size={14} />
            <span>{isThai ? 'ส่งคำขอสมัคร Enterprise' : 'Request Enterprise'}</span>
          </button>
        </div>
      )}

      {isModalOpen &&
        createPortal(
          <div className="ft-modal-overlay" onClick={() => !submitting && setIsModalOpen(false)}>
            <div className="ft-modal-card" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
              <div className="ft-modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: 'rgba(0, 51, 102, 0.1)',
                      color: 'var(--primary-main)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Building2 size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-main)' }}>
                      {isThai ? 'สมัครสมาชิก FinTrack Enterprise' : 'FinTrack Enterprise Inquiry'}
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {isThai
                        ? 'กรอกข้อมูลบริษัทเพื่อให้ผู้ดูแลระบบอนุมัติและสร้างบัญชีองค์กร'
                        : 'Fill in your company details for Super Admin review & onboarding.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="ft-modal-close-btn"
                  onClick={() => !submitting && setIsModalOpen(false)}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="ft-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="ft-form-field">
                  <label className="form-label">
                    <Building2 size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                    {isThai ? 'ชื่อบริษัท / องค์กร *' : 'Company Name *'}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    placeholder={isThai ? 'เช่น บริษัท เอ บี ซี จำกัด' : 'e.g. Acme Corp Ltd.'}
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
                  <div className="ft-form-field">
                    <label className="form-label">
                      <User size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                      {isThai ? 'ชื่อผู้ติดต่อ *' : 'Contact Person *'}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      placeholder={isThai ? 'ชื่อ - นามสกุล' : 'Full Name'}
                      value={form.contactName}
                      onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    />
                  </div>
                  <div className="ft-form-field">
                    <label className="form-label">
                      <Users size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                      {isThai ? 'จำนวนพนักงาน (คน) *' : 'Estimated Employees *'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      className="form-control"
                      required
                      value={form.employeeCount}
                      onChange={(e) => setForm({ ...form, employeeCount: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
                  <div className="ft-form-field">
                    <label className="form-label">
                      <Mail size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                      {isThai ? 'อีเมลติดต่อ *' : 'Contact Email *'}
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      placeholder="contact@company.com"
                      value={form.contactEmail}
                      onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    />
                  </div>
                  <div className="ft-form-field">
                    <label className="form-label">
                      <Phone size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                      {isThai ? 'เบอร์โทรศัพท์' : 'Phone Number'}
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      placeholder="08X-XXX-XXXX"
                      value={form.contactPhone}
                      onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ft-form-field">
                  <label className="form-label">
                    <MapPin size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                    {isThai ? 'ที่ตั้งบริษัท *' : 'Company Address *'}
                  </label>
                  <textarea
                    className="form-control"
                    rows={2}
                    required
                    placeholder={isThai ? 'ที่อยู่สำนักงาน / จังหวัด' : 'Office address'}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>

                <div className="ft-form-field">
                  <label className="form-label">
                    <FileText size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                    {isThai ? 'ความต้องการเพิ่มเติม (ไม่บังคับ)' : 'Additional Notes (Optional)'}
                  </label>
                  <textarea
                    className="form-control"
                    rows={2}
                    placeholder={isThai ? 'เช่น ฟีเจอร์ที่ต้องการใช้งานเป็นพิเศษ' : 'Any specific requirements'}
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                  />
                </div>

                <div className="ft-modal-footer" style={{ padding: '12px 0 0', borderTop: '1px solid var(--border)', marginTop: '4px' }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={submitting}
                    onClick={() => setIsModalOpen(false)}
                  >
                    {isThai ? 'ยกเลิก' : 'Cancel'}
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    <Send size={15} style={{ marginRight: '6px' }} />
                    {submitting
                      ? isThai
                        ? 'กำลังส่งคำขอ...'
                        : 'Submitting...'
                      : isThai
                      ? 'ส่งคำขอสมัคร'
                      : 'Submit Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default EnterpriseInquiryPopup;
