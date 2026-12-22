const prisma = require('../db/prisma');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const sanitizeUsername = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const sanitizeLogoUrl = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Allow https://, http://, or base64 data:image/* only (block javascript: / unsafe schemes)
  if (/^(https?:\/\/|data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,)/i.test(trimmed)) {
    return trimmed;
  }
  return null;
};

const enterpriseController = {
  // =========================================================================
  // PUBLIC / USER: Submit Enterprise Inquiry Request
  // =========================================================================
  async submitRequest(req, res) {
    try {
      const { companyName, contactName, contactEmail, contactPhone, employeeCount, address, note } = req.body;

      if (!companyName || !contactName || !contactEmail || !address) {
        return res.status(400).json({ error: 'กรุณากรอกชื่อบริษัท ชื่อผู้ติดต่อ อีเมล และที่ตั้งบริษัทให้ครบถ้วน' });
      }

      const parsedCount = Math.max(1, parseInt(employeeCount, 10) || 10);

      // Optional requesterUserId if logged in
      let requesterUserId = null;
      const authHeader = req.header('Authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const decoded = jwt.verify(authHeader.replace('Bearer ', ''), process.env.JWT_SECRET);
          if (decoded && decoded.id) requesterUserId = decoded.id;
        } catch (_) {
          // Ignore invalid optional token
        }
      }

      const request = await prisma.enterpriseRequest.create({
        data: {
          companyName: companyName.trim(),
          contactName: contactName.trim(),
          contactEmail: contactEmail.trim(),
          contactPhone: contactPhone ? String(contactPhone).trim() : null,
          employeeCount: parsedCount,
          address: address.trim(),
          note: note ? String(note).trim() : null,
          status: 'PENDING',
          requesterUserId,
        },
      });

      // Notify Super Admin in-app if configured
      if (process.env.ADMIN_EMAIL) {
        const superAdmin = await prisma.user.findUnique({ where: { email: process.env.ADMIN_EMAIL } });
        if (superAdmin) {
          await prisma.notification.create({
            data: {
              userId: superAdmin.id,
              message: `คำขอสมัคร Enterprise ใหม่จากบริษัท "${request.companyName}" (${parsedCount} คน)`,
            },
          });
        }
      }

      res.status(201).json({ message: 'ส่งคำขอสมัครสมาชิก Enterprise เรียบร้อยแล้ว', request });
    } catch (error) {
      console.error('submitRequest error:', error);
      res.status(500).json({ error: 'ไม่สามารถส่งคำขอได้ กรุณาลองใหม่อีกครั้ง' });
    }
  },

  // =========================================================================
  // SUPER ADMIN: Enterprise Requests
  // =========================================================================
  async getRequests(req, res) {
    try {
      const requests = await prisma.enterpriseRequest.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          approvedCompany: {
            select: { id: true, name: true, maxEmployees: true, isActive: true },
          },
        },
      });
      res.json(requests);
    } catch (error) {
      console.error('getRequests error:', error);
      res.status(500).json({ error: 'Failed to fetch enterprise requests' });
    }
  },

  async rejectRequest(req, res) {
    try {
      const id = parseInt(req.params.id, 10);
      const updated = await prisma.enterpriseRequest.update({
        where: { id },
        data: { status: 'REJECTED' },
      });
      res.json({ message: 'ปฏิเสธคำขอเรียบร้อยแล้ว', request: updated });
    } catch (error) {
      console.error('rejectRequest error:', error);
      res.status(500).json({ error: 'Failed to reject request' });
    }
  },

  async approveRequestAndCreateCompany(req, res) {
    try {
      const requestId = parseInt(req.params.id, 10);
      const {
        name,
        address,
        maxEmployees,
        contactName,
        contactEmail,
        contactPhone,
        logoUrl,
        featureSavings = true,
        featureCoPay = true,
        featureTransit = true,
        featureCoffee = true,
        adminName,
        adminUsername,
        adminEmail,
        adminPassword,
      } = req.body;

      if (!name || !address || !adminEmail || !adminPassword) {
        return res.status(400).json({ error: 'กรุณากรอกชื่อบริษัท ที่ตั้ง อีเมล และรหัสผ่านของแอดมินบริษัทให้ครบถ้วน' });
      }

      const parsedMax = Math.max(1, parseInt(maxEmployees, 10) || 10);
      const cleanUsername = sanitizeUsername(adminUsername);
      const cleanEmail = adminEmail.trim().toLowerCase();

      // Check duplicates before transaction
      const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (existingEmail) {
        return res.status(409).json({ error: 'อีเมลของแอดมินบริษัทนี้ถูกใช้งานแล้วในระบบ' });
      }
      if (cleanUsername) {
        const existingUsername = await prisma.user.findUnique({ where: { username: cleanUsername } });
        if (existingUsername) {
          return res.status(409).json({ error: 'Username ของแอดมินบริษัทนี้ถูกใช้งานแล้วในระบบ' });
        }
      }

      const hashedPassword = await bcrypt.hash(adminPassword, 10);

      const result = await prisma.$transaction(async (tx) => {
        const company = await tx.company.create({
          data: {
            name: name.trim(),
            address: address.trim(),
            maxEmployees: parsedMax,
            contactName: contactName ? contactName.trim() : null,
            contactEmail: contactEmail ? contactEmail.trim() : cleanEmail,
            contactPhone: contactPhone ? String(contactPhone).trim() : null,
            logoUrl: sanitizeLogoUrl(logoUrl),
            isActive: true,
            featureSavings: Boolean(featureSavings),
            featureCoPay: Boolean(featureCoPay),
            featureTransit: Boolean(featureTransit),
            featureCoffee: Boolean(featureCoffee),
          },
        });

        const companyAdmin = await tx.user.create({
          data: {
            name: (adminName || `${name.trim()} Admin`).trim(),
            email: cleanEmail,
            username: cleanUsername,
            password: hashedPassword,
            role: 'COMPANY_ADMIN',
            companyId: company.id,
            isPro: true,
            isActive: true,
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

        const updatedRequest = await tx.enterpriseRequest.update({
          where: { id: requestId },
          data: {
            status: 'APPROVED',
            approvedCompanyId: company.id,
          },
        });

        return { company, companyAdmin, request: updatedRequest };
      });

      res.status(201).json({
        message: 'อนุมัติคำขอและสร้างบัญชีแอดมินบริษัทเรียบร้อยแล้ว',
        ...result,
      });
    } catch (error) {
      console.error('approveRequestAndCreateCompany error:', error);
      if (error.code === 'P2002') {
        return res.status(409).json({ error: 'อีเมลหรือ Username นี้ถูกใช้งานแล้ว' });
      }
      res.status(500).json({ error: 'ไม่สามารถอนุมัติคำขอและสร้างบริษัทได้' });
    }
  },

  // =========================================================================
  // SUPER ADMIN: Companies CRUD
  // =========================================================================
  async getCompanies(req, res) {
    try {
      const companies = await prisma.company.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              username: true,
              role: true,
              isActive: true,
              createdAt: true,
            },
          },
        },
      });

      const formatted = companies.map((c) => {
        const admins = c.users.filter((u) => u.role === 'COMPANY_ADMIN');
        const employees = c.users.filter((u) => u.role === 'EMPLOYEE');
        return {
          id: c.id,
          name: c.name,
          address: c.address,
          maxEmployees: c.maxEmployees,
          contactName: c.contactName,
          contactEmail: c.contactEmail,
          contactPhone: c.contactPhone,
          logoUrl: c.logoUrl || null,
          themeColor: c.themeColor || '#003366',
          isActive: c.isActive,
          featureSavings: c.featureSavings,
          featureCoPay: c.featureCoPay,
          featureTransit: c.featureTransit,
          featureCoffee: c.featureCoffee,
          admins,
          employeeCount: employees.length,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        };
      });

      res.json(formatted);
    } catch (error) {
      console.error('getCompanies error:', error);
      res.status(500).json({ error: 'Failed to fetch companies' });
    }
  },

  async createCompany(req, res) {
    try {
      const {
        name,
        address,
        maxEmployees,
        contactName,
        contactEmail,
        contactPhone,
        logoUrl,
        featureSavings = true,
        featureCoPay = true,
        featureTransit = true,
        featureCoffee = true,
        adminName,
        adminUsername,
        adminEmail,
        adminPassword,
      } = req.body;

      if (!name || !address || !adminEmail || !adminPassword) {
        return res.status(400).json({ error: 'กรุณากรอกชื่อบริษัท ที่ตั้ง อีเมล และรหัสผ่านของแอดมินบริษัทให้ครบถ้วน' });
      }

      const parsedMax = Math.max(1, parseInt(maxEmployees, 10) || 10);
      const cleanUsername = sanitizeUsername(adminUsername);
      const cleanEmail = adminEmail.trim().toLowerCase();

      const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (existingEmail) {
        return res.status(409).json({ error: 'อีเมลของแอดมินบริษัทนี้ถูกใช้งานแล้ว' });
      }
      if (cleanUsername) {
        const existingUsername = await prisma.user.findUnique({ where: { username: cleanUsername } });
        if (existingUsername) {
          return res.status(409).json({ error: 'Username ของแอดมินบริษัทนี้ถูกใช้งานแล้ว' });
        }
      }

      const hashedPassword = await bcrypt.hash(adminPassword, 10);

      const result = await prisma.$transaction(async (tx) => {
        const company = await tx.company.create({
          data: {
            name: name.trim(),
            address: address.trim(),
            maxEmployees: parsedMax,
            contactName: contactName ? contactName.trim() : null,
            contactEmail: contactEmail ? contactEmail.trim() : cleanEmail,
            contactPhone: contactPhone ? String(contactPhone).trim() : null,
            logoUrl: sanitizeLogoUrl(logoUrl),
            isActive: true,
            featureSavings: Boolean(featureSavings),
            featureCoPay: Boolean(featureCoPay),
            featureTransit: Boolean(featureTransit),
            featureCoffee: Boolean(featureCoffee),
          },
        });

        const companyAdmin = await tx.user.create({
          data: {
            name: (adminName || `${name.trim()} Admin`).trim(),
            email: cleanEmail,
            username: cleanUsername,
            password: hashedPassword,
            role: 'COMPANY_ADMIN',
            companyId: company.id,
            isPro: true,
            isActive: true,
          },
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

        return { company, companyAdmin };
      });

      res.status(201).json({ message: 'สร้างบริษัทและบัญชีแอดมินเรียบร้อยแล้ว', ...result });
    } catch (error) {
      console.error('createCompany error:', error);
      if (error.code === 'P2002') {
        return res.status(409).json({ error: 'อีเมลหรือ Username นี้ถูกใช้งานแล้ว' });
      }
      res.status(500).json({ error: 'ไม่สามารถสร้างบริษัทได้' });
    }
  },

  async updateCompany(req, res) {
    try {
      const id = parseInt(req.params.id, 10);
      const {
        name,
        address,
        maxEmployees,
        contactName,
        contactEmail,
        contactPhone,
        logoUrl,
        isActive,
        featureSavings,
        featureCoPay,
        featureTransit,
        featureCoffee,
      } = req.body;

      const data = {};
      if (name !== undefined) data.name = String(name).trim();
      if (address !== undefined) data.address = String(address).trim();
      if (maxEmployees !== undefined) data.maxEmployees = Math.max(1, parseInt(maxEmployees, 10) || 1);
      if (contactName !== undefined) data.contactName = contactName ? String(contactName).trim() : null;
      if (contactEmail !== undefined) data.contactEmail = contactEmail ? String(contactEmail).trim() : null;
      if (contactPhone !== undefined) data.contactPhone = contactPhone ? String(contactPhone).trim() : null;
      if (logoUrl !== undefined) data.logoUrl = sanitizeLogoUrl(logoUrl);
      if (isActive !== undefined) data.isActive = Boolean(isActive);
      if (featureSavings !== undefined) data.featureSavings = Boolean(featureSavings);
      if (featureCoPay !== undefined) data.featureCoPay = Boolean(featureCoPay);
      if (featureTransit !== undefined) data.featureTransit = Boolean(featureTransit);
      if (featureCoffee !== undefined) data.featureCoffee = Boolean(featureCoffee);

      const updated = await prisma.company.update({
        where: { id },
        data,
      });

      res.json({ message: 'อัปเดตข้อมูลบริษัทเรียบร้อยแล้ว', company: updated });
    } catch (error) {
      console.error('updateCompany error:', error);
      res.status(500).json({ error: 'Failed to update company' });
    }
  },

  async deleteCompany(req, res) {
    try {
      const id = parseInt(req.params.id, 10);

      await prisma.$transaction(async (tx) => {
        // Delete all users belonging to this company along with their data
        const companyUsers = await tx.user.findMany({ where: { companyId: id }, select: { id: true } });
        const userIds = companyUsers.map((u) => u.id);

        if (userIds.length > 0) {
          await tx.transaction.deleteMany({ where: { userId: { in: userIds } } });
          await tx.savingsTransaction.deleteMany({ where: { userId: { in: userIds } } });
          await tx.savingsGoal.deleteMany({ where: { userId: { in: userIds } } });
          await tx.notification.deleteMany({ where: { userId: { in: userIds } } });
          await tx.message.deleteMany({
            where: { OR: [{ senderId: { in: userIds } }, { receiverId: { in: userIds } }] },
          });
          await tx.user.deleteMany({ where: { id: { in: userIds } } });
        }

        await tx.company.delete({ where: { id } });
      });

      res.json({ message: 'ลบบริษัทและบัญชีที่เกี่ยวข้องเรียบร้อยแล้ว' });
    } catch (error) {
      console.error('deleteCompany error:', error);
      res.status(500).json({ error: 'Failed to delete company' });
    }
  },

  // =========================================================================
  // SUPER ADMIN: Company Admins CRUD
  // =========================================================================
  async createCompanyAdmin(req, res) {
    try {
      const companyId = parseInt(req.params.id, 10);
      const { name, username, email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'กรุณากรอกอีเมลและรหัสผ่าน' });
      }

      const company = await prisma.company.findUnique({ where: { id: companyId } });
      if (!company) return res.status(404).json({ error: 'ไม่พบบริษัทนี้' });

      const cleanEmail = email.trim().toLowerCase();
      const cleanUsername = sanitizeUsername(username);
      const hashedPassword = await bcrypt.hash(password, 10);

      const admin = await prisma.user.create({
        data: {
          name: (name || `${company.name} Admin`).trim(),
          email: cleanEmail,
          username: cleanUsername,
          password: hashedPassword,
          role: 'COMPANY_ADMIN',
          companyId,
          isPro: true,
          isActive: true,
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

      res.status(201).json({ message: 'เพิ่มแอดมินบริษัทเรียบร้อยแล้ว', admin });
    } catch (error) {
      console.error('createCompanyAdmin error:', error);
      if (error.code === 'P2002') {
        return res.status(409).json({ error: 'อีเมลหรือ Username นี้ถูกใช้งานแล้ว' });
      }
      res.status(500).json({ error: 'Failed to create company admin' });
    }
  },

  async updateCompanyAdmin(req, res) {
    try {
      const companyId = parseInt(req.params.id, 10);
      const adminId = parseInt(req.params.adminId, 10);
      const { name, username, email, password, isActive } = req.body;

      const existing = await prisma.user.findFirst({
        where: { id: adminId, companyId, role: 'COMPANY_ADMIN' },
      });
      if (!existing) return res.status(404).json({ error: 'ไม่พบแอดมินบริษัทนี้' });

      const data = {};
      if (name !== undefined) data.name = String(name).trim();
      if (email !== undefined) data.email = String(email).trim().toLowerCase();
      if (username !== undefined) data.username = sanitizeUsername(username);
      if (isActive !== undefined) data.isActive = Boolean(isActive);
      if (password && String(password).trim().length > 0) {
        data.password = await bcrypt.hash(String(password), 10);
      }

      const updated = await prisma.user.update({
        where: { id: adminId },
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

      res.json({ message: 'อัปเดตแอดมินบริษัทเรียบร้อยแล้ว', admin: updated });
    } catch (error) {
      console.error('updateCompanyAdmin error:', error);
      if (error.code === 'P2002') {
        return res.status(409).json({ error: 'อีเมลหรือ Username นี้ถูกใช้งานแล้ว' });
      }
      res.status(500).json({ error: 'Failed to update company admin' });
    }
  },

  async deleteCompanyAdmin(req, res) {
    try {
      const companyId = parseInt(req.params.id, 10);
      const adminId = parseInt(req.params.adminId, 10);

      const existing = await prisma.user.findFirst({
        where: { id: adminId, companyId, role: 'COMPANY_ADMIN' },
      });
      if (!existing) return res.status(404).json({ error: 'ไม่พบแอดมินบริษัทนี้' });

      await prisma.$transaction([
        prisma.transaction.deleteMany({ where: { userId: adminId } }),
        prisma.savingsTransaction.deleteMany({ where: { userId: adminId } }),
        prisma.savingsGoal.deleteMany({ where: { userId: adminId } }),
        prisma.notification.deleteMany({ where: { userId: adminId } }),
        prisma.user.delete({ where: { id: adminId } }),
      ]);

      res.json({ message: 'ลบแอดมินบริษัทเรียบร้อยแล้ว' });
    } catch (error) {
      console.error('deleteCompanyAdmin error:', error);
      res.status(500).json({ error: 'Failed to delete company admin' });
    }
  },

  // =========================================================================
  // SUPER ADMIN: Deep-Dive into Any Company's Employees & Financials
  // =========================================================================
  async getCompanyEmployeesForSuperAdmin(req, res) {
    try {
      const companyId = parseInt(req.params.id, 10);
      const company = await prisma.company.findUnique({ where: { id: companyId } });
      if (!company) return res.status(404).json({ error: 'ไม่พบบริษัทนี้' });

      const employees = await prisma.user.findMany({
        where: { companyId, role: 'EMPLOYEE' },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          username: true,
          isActive: true,
          createdAt: true,
          transactions: {
            select: {
              amount: true,
              category: { select: { type: true } },
            },
          },
        },
      });

      let companyIncome = 0;
      let companyExpense = 0;

      const formatted = employees.map((emp) => {
        let income = 0;
        let expense = 0;
        emp.transactions.forEach((tx) => {
          if (tx.category?.type === 'income') income += tx.amount;
          else expense += tx.amount;
        });
        companyIncome += income;
        companyExpense += expense;
        return {
          id: emp.id,
          name: emp.name,
          email: emp.email,
          username: emp.username,
          isActive: emp.isActive,
          createdAt: emp.createdAt,
          totalIncome: income,
          totalExpense: expense,
          netBalance: income - expense,
          transactionCount: emp.transactions.length,
        };
      });

      res.json({
        company,
        summary: {
          employeeCount: formatted.length,
          maxEmployees: company.maxEmployees,
          totalIncome: companyIncome,
          totalExpense: companyExpense,
          netBalance: companyIncome - companyExpense,
        },
        employees: formatted,
      });
    } catch (error) {
      console.error('getCompanyEmployeesForSuperAdmin error:', error);
      res.status(500).json({ error: 'Failed to fetch company employees' });
    }
  },
};

module.exports = enterpriseController;
