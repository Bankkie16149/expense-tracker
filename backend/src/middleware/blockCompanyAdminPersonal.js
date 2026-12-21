const prisma = require('../db/prisma');

/**
 * Blocks COMPANY_ADMIN accounts from accessing personal finance endpoints
 * (/api/transactions, /api/savings). Company Admins operate exclusively
 * within the dedicated Organization Portal (/api/company/*).
 */
const blockCompanyAdminPersonal = async (req, res, next) => {
  if (!req.user || !req.user.id) return next();

  try {
    if (req.user.role === 'COMPANY_ADMIN') {
      return res.status(403).json({
        error: 'บัญชีแอดมินบริษัทใช้งานเฉพาะระบบจัดการองค์กรเท่านั้น ไม่สามารถใช้งานฟังก์ชันรายรับ-รายจ่ายส่วนตัวได้',
      });
    }
    const u = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true },
    });
    if (u && u.role === 'COMPANY_ADMIN') {
      return res.status(403).json({
        error: 'บัญชีแอดมินบริษัทใช้งานเฉพาะระบบจัดการองค์กรเท่านั้น ไม่สามารถใช้งานฟังก์ชันรายรับ-รายจ่ายส่วนตัวได้',
      });
    }
    next();
  } catch (err) {
    console.error('blockCompanyAdminPersonal error:', err);
    next();
  }
};

module.exports = blockCompanyAdminPersonal;
