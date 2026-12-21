const prisma = require('../db/prisma');

/**
 * Strict Multi-Tenant Middleware for Company Admins.
 * - Verifies JWT user exists, is active, has role === 'COMPANY_ADMIN', and belongs to an active Company.
 * - Attaches req.companyId and req.company directly from the database (never trusts client-supplied companyId).
 */
const companyAdminMiddleware = async (req, res, next) => {
  if (!req.user || !req.user.id) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { company: true },
    });

    if (!user || user.isActive === false) {
      return res.status(403).json({ error: 'Account is disabled or not found.' });
    }

    if (user.role !== 'COMPANY_ADMIN' || !user.companyId || !user.company) {
      return res.status(403).json({ error: 'Access denied. Company Admin privileges required.' });
    }

    if (user.company.isActive === false) {
      return res.status(403).json({ error: 'Your company account is currently suspended.' });
    }

    req.companyAdmin = user;
    req.companyId = user.companyId;
    req.company = user.company;
    next();
  } catch (error) {
    console.error('companyAdminMiddleware error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = companyAdminMiddleware;
