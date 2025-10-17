const express = require('express');
const orderdetailsController = require('../controllers/orderdetailsController');
const router = express.Router();

router.get('/orderdetails', orderdetailsController.getAll);
router.get('/orderdetails/:id', orderdetailsController.getById);
router.post('/orderdetails', orderdetailsController.create);
router.put('/orderdetails/:id', orderdetailsController.update);
router.delete('/orderdetails/:id', orderdetailsController.delete);

module.exports = router;
