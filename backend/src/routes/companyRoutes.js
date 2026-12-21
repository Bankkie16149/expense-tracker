const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const authenticate = require('../middleware/authMiddleware');
const companyAdminMiddleware = require('../middleware/companyAdminMiddleware');

// Every route here is strictly isolated to the logged-in Company Admin's own companyId
router.use(authenticate, companyAdminMiddleware);

router.get('/overview', companyController.getOverview);
router.put('/theme', companyController.updateCompanyTheme);
router.post('/employees', companyController.createEmployee);
router.put('/employees/:employeeId', companyController.updateEmployee);
router.delete('/employees/:employeeId', companyController.deleteEmployee);
router.get('/employees/:employeeId/transactions', companyController.getEmployeeTransactions);

module.exports = router;
