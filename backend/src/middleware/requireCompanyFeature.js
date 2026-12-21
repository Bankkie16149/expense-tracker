const prisma = require('../db/prisma');

/**
 * Server-side Feature Enforcement for Enterprise Companies.
 * If the authenticated user belongs to a Company, checks that the company is active
 * and has the requested feature flag enabled. Normal (non-company) users pass through.
 *
 * @param {'featureSavings'|'featureCoPay'|'featureTransit'|'featureCoffee'} featureKey
 */
const requireCompanyFeature = (featureKey) => async (req, res, next) => {
  if (!req.user || !req.user.id) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { company: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (user.companyId && user.company) {
      if (user.company.isActive === false) {
        return res.status(403).json({ error: 'บัญชีองค์กรของคุณถูกระงับการใช้งานชั่วคราว' });
      }
      if (!user.company[featureKey]) {
        return res.status(403).json({
          error: 'ฟีเจอร์นี้ไม่ได้เปิดใช้งานสำหรับบริษัทของคุณ กรุณาติดต่อผู้ดูแลระบบ',
          featureDisabled: featureKey,
        });
      }
    }

    next();
  } catch (error) {
    console.error('requireCompanyFeature error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = requireCompanyFeature;
