const express = require('express');
const router = express.Router();
const workshopController = require('../controllers/workshopController');

router.get('/workshops', workshopController.listWorkshops);
router.get('/workshops/:id', workshopController.getWorkshop);
router.post('/workshops/:id/bookings', workshopController.bookWorkshopSeat);
router.get('/admin/overview', workshopController.getAdminOverview);

module.exports = router;
