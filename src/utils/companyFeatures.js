/**
 * Single source of truth for role & Enterprise Company feature permissions.
 * - For Enterprise users (COMPANY_ADMIN / EMPLOYEE): controlled by Super Admin's company feature toggles.
 * - For Standard / PRO / Super Admin users: controlled by isPro / isAdmin as before.
 */
export function getCompanyAccess(user = {}) {
  const isSuperAdmin = Boolean(user?.isAdmin || user?.role === 'SUPER_ADMIN');
  const isCompanyAdmin = Boolean(user?.role === 'COMPANY_ADMIN' && user?.companyId);
  const isEmployee = Boolean(user?.role === 'EMPLOYEE' && user?.companyId);
  const isEnterpriseUser = isCompanyAdmin || isEmployee;
  const isPro = Boolean(user?.isPro);

  if (isEnterpriseUser && user?.company?.features) {
    const f = user.company.features;
    return {
      isSuperAdmin,
      isCompanyAdmin,
      isEmployee,
      isEnterpriseUser,
      companyName: user.company.name || '',
      canUseSavings: Boolean(f.savings),
      canUseCoPay: Boolean(f.coPay),
      canUseTransit: Boolean(f.transit),
      canUseCoffee: Boolean(f.coffee),
    };
  }

  return {
    isSuperAdmin,
    isCompanyAdmin,
    isEmployee,
    isEnterpriseUser,
    companyName: user?.company?.name || '',
    canUseSavings: isPro || isSuperAdmin,
    canUseCoPay: isPro || isSuperAdmin,
    canUseTransit: isPro || isSuperAdmin,
    canUseCoffee: true,
  };
}
