const express = require('express');
const cartdetailsController = require('../controllers/cartdetailsController');
const router = express.Router();

router.get('/cartdetails', cartdetailsController.getAll);
router.get('/cartdetails/:id', cartdetailsController.getById);
router.post('/cartdetails', cartdetailsController.create);
router.put('/cartdetails/:id', cartdetailsController.update);
router.delete('/cartdetails/:id', cartdetailsController.delete);

module.exports = router;