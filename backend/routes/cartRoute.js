const express = require('express');
const cartController = require('../controllers/cartController');
const router = express.Router();

router.get('/cart', cartController.getAll);
router.get('/cart/:id', cartController.getById);
router.post('/cart', cartController.create);
router.put('/cart/:id', cartController.update);
router.delete('/cart/:id', cartController.delete);

module.exports = router;
