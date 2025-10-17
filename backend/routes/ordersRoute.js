const express = require('express');
const ordersController = require('../controllers/ordersController');
const router = express.Router();

router.get('/orders', ordersController.getAll);
router.get('/orders/:id', ordersController.getById);
router.post('/orders', ordersController.create);
router.put('/orders/:id', ordersController.update);
router.delete('/orders/:id', ordersController.delete);

module.exports = router;
