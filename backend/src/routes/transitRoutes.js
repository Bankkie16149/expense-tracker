const express = require('express');
const router = express.Router();
const { transitController } = require('../controllers/transitController');

router.get('/', transitController.getTransitNetwork);

module.exports = router;
