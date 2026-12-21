const express = require('express');
const router = express.Router();
const enterpriseController = require('../controllers/enterpriseController');
const authenticate = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Public / Logged-in User: Submit Enterprise Request from Dashboard Popup
router.post('/request', enterpriseController.submitRequest);

// Super Admin Only Routes
router.get('/admin/requests', authenticate, adminMiddleware, enterpriseController.getRequests);
router.put('/admin/requests/:id/reject', authenticate, adminMiddleware, enterpriseController.rejectRequest);
router.post('/admin/requests/:id/approve', authenticate, adminMiddleware, enterpriseController.approveRequestAndCreateCompany);

router.get('/admin/companies', authenticate, adminMiddleware, enterpriseController.getCompanies);
router.post('/admin/companies', authenticate, adminMiddleware, enterpriseController.createCompany);
router.put('/admin/companies/:id', authenticate, adminMiddleware, enterpriseController.updateCompany);
router.delete('/admin/companies/:id', authenticate, adminMiddleware, enterpriseController.deleteCompany);

router.post('/admin/companies/:id/admins', authenticate, adminMiddleware, enterpriseController.createCompanyAdmin);
router.put('/admin/companies/:id/admins/:adminId', authenticate, adminMiddleware, enterpriseController.updateCompanyAdmin);
router.delete('/admin/companies/:id/admins/:adminId', authenticate, adminMiddleware, enterpriseController.deleteCompanyAdmin);

router.get('/admin/companies/:id/employees', authenticate, adminMiddleware, enterpriseController.getCompanyEmployeesForSuperAdmin);

module.exports = router;
