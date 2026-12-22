const prisma = require('../db/prisma');
const bcrypt = require('bcrypt');

const sanitizeUsername = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const buildDateRangeFilter = ({ startDate, endDate, month, year }) => {
  if (startDate || endDate) {
    const filter = {};
    if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(String(startDate))) {
      const [y, m, d] = String(startDate).split('-').map(Number);
      filter.gte = new Date(y, m - 1, d, 0, 0, 0, 0);
    }
    if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(String(endDate))) {
      const [y, m, d] = String(endDate).split('-').map(Number);
      filter.lte = new Date(y, m - 1, d, 23, 59, 59, 999);
    }
    if (Object.keys(filter).length > 0) return filter;
  }

  if (month !== undefined && month !== 'all' && year !== undefined) {
    const m = parseInt(month, 10);
    const y = parseInt(year, 10);
    if (!isNaN(m) && !isNaN(y)) {
      return {
        gte: new Date(y, m, 1),
        lt: new Date(y, m + 1, 1),
      };
    }
  }
  return undefined;
};

const companyController = {
  // =========================================================================
  // GET /api/company/overview — Company-wide financial overview + employee list
  // Strictly scoped to req.companyId (set by companyAdminMiddleware from DB)
  // =========================================================================
  async getOverview(req, res) {
    try {
      const companyId = req.companyId;
      const company = req.company;
      const dateFilter = buildDateRangeFilter(req.query);

      const employees = await prisma.user.findMany({
        where: { companyId, role: 'EMPLOYEE' },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          username: true,
          profilePic: true,
          isActive: true,
          createdAt: true,
          transactions: {
            where: dateFilter ? { date: dateFilter } : undefined,
            select: {
              id: true,
              amount: true,
              date: true,
              category: { select: { name: true, type: true } },
            },
          },
        },
      });

      let totalIncome = 0;
      let totalExpense = 0;
      let totalTransactionCount = 0;
      const categoryBreakdown = {};

      const formattedEmployees = employees.map((emp) => {
        let empIncome = 0;
        let empExpense = 0;

        emp.transactions.forEach((tx) => {
          const isIncome = tx.category?.type === 'income';
          if (isIncome) empIncome += tx.amount;
          else {
            empExpense += tx.amount;
            const catName = tx.category?.name || 'อื่นๆ';
            categoryBreakdown[catName] = (categoryBreakdown[catName] || 0) + tx.amount;
          }
        });

        totalIncome += empIncome;
        totalExpense += empExpense;
        totalTransactionCount += emp.transactions.length;

        return {
          id: emp.id,
          name: emp.name,
          email: emp.email,
          username: emp.username,
          profilePic: emp.profilePic,
          isActive: emp.isActive,
          createdAt: emp.createdAt,
          totalIncome: empIncome,
          totalExpense: empExpense,
          netBalance: empIncome - empExpense,
          transactionCount: emp.transactions.length,
        };
      });

      const topCategories = Object.entries(categoryBreakdown)
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 6);

      res.json({
        company: {
          id: company.id,
          name: company.name,
          address: company.address,
          maxEmployees: company.maxEmployees,
          logoUrl: company.logoUrl || null,
          themeColor: company.themeColor || '#003366',
          isActive: company.isActive,
          features: {
            savings: Boolean(company.featureSavings),
            coPay: Boolean(company.featureCoPay),
            transit: Boolean(company.featureTransit),
            coffee: Boolean(company.featureCoffee),
          },
        },
        summary: {
          employeeCount: formattedEmployees.length,
          maxEmployees: company.maxEmployees,
          totalIncome,
          totalExpense,
          netBalance: totalIncome - totalExpense,
          transactionCount: totalTransactionCount,
        },
        topCategories,
        employees: formattedEmployees,
      });
    } catch (error) {
      console.error('companyController.getOverview error:', error);
      res.status(500).json({ error: 'ไม่สามารถโหลดข้อมูลภาพรวมบริษัทได้' });
    }
  },

  // =========================================================================
  // POST /api/company/employees — Create Employee (Atomic Quota Check)
  // =========================================================================
  async createEmployee(req, res) {
    try {
      const companyId = req.companyId;
      const { name, email, username, password } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ error: 'กรุณากรอกชื่อพนักงาน อีเมล และรหัสผ่านให้ครบถ้วน' });
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanUsername = sanitizeUsername(username);
      const hashedPassword = await bcrypt.hash(String(password), 10);

      const employee = await prisma.$transaction(async (tx) => {
        const company = await tx.company.findUnique({ where: { id: companyId } });
        if (!company || !company.isActive) {
          const err = new Error('บัญชีบริษัทถูกระงับการใช้งาน');
          err.statusCode = 403;
          throw err;
        }

        const currentCount = await tx.user.count({
          where: { companyId, role: 'EMPLOYEE' },
        });

        if (currentCount >= company.maxEmployees) {
          const err = new Error(
            `ไม่สามารถสร้างพนักงานเพิ่มได้ เนื่องจากครบโควตาสูงสุดของบริษัทแล้ว (${currentCount}/${company.maxEmployees} คน) กรุณาติดต่อผู้ดูแลระบบเพื่อเพิ่มโควตา`
          );
          err.statusCode = 400;
          err.quotaExceeded = true;
          err.currentCount = currentCount;
          err.maxEmployees = company.maxEmployees;
          throw err;
        }

        const existingEmail = await tx.user.findUnique({ where: { email: cleanEmail } });
        if (existingEmail) {
          const err = new Error('อีเมลนี้ถูกใช้งานแล้วในระบบ');
          err.statusCode = 409;
          throw err;
        }

        if (cleanUsername) {
          const existingUsername = await tx.user.findUnique({ where: { username: cleanUsername } });
          if (existingUsername) {
            const err = new Error('Username นี้ถูกใช้งานแล้วในระบบ');
            err.statusCode = 409;
            throw err;
          }
        }

        return tx.user.create({
          data: {
            name: name.trim(),
            email: cleanEmail,
            username: cleanUsername,
            password: hashedPassword,
            role: 'EMPLOYEE',
            companyId,
            themeColor: company.themeColor || '#003366',
            isActive: true,
            isPro: false,
          },
          select: {
            id: true,
            name: true,
            email: true,
            username: true,
            role: true,
            companyId: true,
            isActive: true,
            createdAt: true,
          },
        });
      });

      res.status(201).json({ message: 'สร้างบัญชีพนักงานเรียบร้อยแล้ว', employee });
    } catch (error) {
      if (error.statusCode) {
        return res.status(error.statusCode).json({
          error: error.message,
          ...(error.quotaExceeded ? { quotaExceeded: true, currentCount: error.currentCount, maxEmployees: error.maxEmployees } : {}),
        });
      }
      if (error.code === 'P2002') {
        return res.status(409).json({ error: 'อีเมลหรือ Username นี้ถูกใช้งานแล้วในระบบ' });
      }
      console.error('companyController.createEmployee error:', error);
      res.status(500).json({ error: 'ไม่สามารถสร้างบัญชีพนักงานได้' });
    }
  },

  // =========================================================================
  // PUT /api/company/employees/:employeeId — Update Employee (Strict Tenant Check)
  // =========================================================================
  async updateEmployee(req, res) {
    try {
      const companyId = req.companyId;
      const employeeId = parseInt(req.params.employeeId, 10);
      const { name, email, username, password, isActive } = req.body;

      // Strict tenant check: employee MUST belong to req.companyId
      const existing = await prisma.user.findFirst({
        where: { id: employeeId, companyId, role: 'EMPLOYEE' },
      });

      if (!existing) {
        return res.status(403).json({ error: 'ไม่มีสิทธิ์เข้าถึงหรือแก้ไขข้อมูลพนักงานนอกบริษัทของคุณ' });
      }

      const data = {};
      if (name !== undefined) data.name = String(name).trim();
      if (email !== undefined) data.email = String(email).trim().toLowerCase();
      if (username !== undefined) data.username = sanitizeUsername(username);
      if (isActive !== undefined) data.isActive = Boolean(isActive);
      if (password && String(password).trim().length > 0) {
        data.password = await bcrypt.hash(String(password), 10);
      }

      const updated = await prisma.user.update({
        where: { id: employeeId },
        data,
        select: {
          id: true,
          name: true,
          email: true,
          username: true,
          role: true,
          companyId: true,
          isActive: true,
        },
      });

      res.json({ message: 'อัปเดตข้อมูลพนักงานเรียบร้อยแล้ว', employee: updated });
    } catch (error) {
      if (error.code === 'P2002') {
        return res.status(409).json({ error: 'อีเมลหรือ Username นี้ถูกใช้งานแล้วในระบบ' });
      }
      console.error('companyController.updateEmployee error:', error);
      res.status(500).json({ error: 'ไม่สามารถอัปเดตข้อมูลพนักงานได้' });
    }
  },

  // =========================================================================
  // DELETE /api/company/employees/:employeeId — Delete Employee (Strict Tenant Check)
  // =========================================================================
  async deleteEmployee(req, res) {
    try {
      const companyId = req.companyId;
      const employeeId = parseInt(req.params.employeeId, 10);

      const existing = await prisma.user.findFirst({
        where: { id: employeeId, companyId, role: 'EMPLOYEE' },
      });

      if (!existing) {
        return res.status(403).json({ error: 'ไม่มีสิทธิ์ลบพนักงานนอกบริษัทของคุณ' });
      }

      await prisma.$transaction([
        prisma.transaction.deleteMany({ where: { userId: employeeId } }),
        prisma.savingsTransaction.deleteMany({ where: { userId: employeeId } }),
        prisma.savingsGoal.deleteMany({ where: { userId: employeeId } }),
        prisma.notification.deleteMany({ where: { userId: employeeId } }),
        prisma.message.deleteMany({
          where: { OR: [{ senderId: employeeId }, { receiverId: employeeId }] },
        }),
        prisma.user.delete({ where: { id: employeeId } }),
      ]);

      res.json({ message: 'ลบบัญชีพนักงานเรียบร้อยแล้ว' });
    } catch (error) {
      console.error('companyController.deleteEmployee error:', error);
      res.status(500).json({ error: 'ไม่สามารถลบบัญชีพนักงานได้' });
    }
  },

  // =========================================================================
  // GET /api/company/employees/:employeeId/transactions — Individual Employee Detail
  // Strict Tenant Check: CANNOT read employees from another company
  // =========================================================================
  async getEmployeeTransactions(req, res) {
    try {
      const companyId = req.companyId;
      const employeeId = parseInt(req.params.employeeId, 10);
      const dateFilter = buildDateRangeFilter(req.query);

      const employee = await prisma.user.findFirst({
        where: { id: employeeId, companyId, role: 'EMPLOYEE' },
        select: {
          id: true,
          name: true,
          email: true,
          username: true,
          profilePic: true,
          isActive: true,
          createdAt: true,
        },
      });

      if (!employee) {
        return res.status(403).json({ error: 'ไม่มีสิทธิ์เข้าถึงข้อมูลพนักงานนอกบริษัทของคุณ' });
      }

      const transactions = await prisma.transaction.findMany({
        where: {
          userId: employeeId,
          ...(dateFilter ? { date: dateFilter } : {}),
        },
        include: { category: true },
        orderBy: { date: 'desc' },
      });

      let totalIncome = 0;
      let totalExpense = 0;
      transactions.forEach((tx) => {
        if (tx.category?.type === 'income') totalIncome += tx.amount;
        else totalExpense += tx.amount;
      });

      res.json({
        employee,
        summary: {
          totalIncome,
          totalExpense,
          netBalance: totalIncome - totalExpense,
          transactionCount: transactions.length,
        },
        transactions,
      });
    } catch (error) {
      console.error('companyController.getEmployeeTransactions error:', error);
      res.status(500).json({ error: 'ไม่สามารถโหลดรายการธุรกรรมของพนักงานได้' });
    }
  },

  // =========================================================================
  // PUT /api/company/theme — Update Company Theme Color (syncs to all employees)
  // =========================================================================
  async updateCompanyTheme(req, res) {
    try {
      const companyId = req.companyId;
      const { themeColor } = req.body;

      if (!themeColor || !/^#[0-9A-Fa-f]{6}$/.test(String(themeColor).trim())) {
        return res.status(400).json({ error: 'รูปแบบสีธีมไม่ถูกต้อง (ต้องเป็นรหัสสี Hex เช่น #003366)' });
      }

      const cleanColor = String(themeColor).trim();

      await prisma.$transaction([
        prisma.company.update({
          where: { id: companyId },
          data: { themeColor: cleanColor },
        }),
        prisma.user.updateMany({
          where: { companyId },
          data: { themeColor: cleanColor },
        }),
      ]);

      res.json({
        message: 'อัปเดตสีธีมของบริษัทและพนักงานทุกคนเรียบร้อยแล้ว',
        themeColor: cleanColor,
      });
    } catch (error) {
      console.error('companyController.updateCompanyTheme error:', error);
      res.status(500).json({ error: 'ไม่สามารถอัปเดตสีธีมบริษัทได้' });
    }
  },
};

module.exports = companyController;
