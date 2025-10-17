const express = require('express');
const promotionsController = require('../controllers/promotionsController');
const router = express.Router();

router.get('/promotions', promotionsController.getAll);
router.get('/promotions/:id', promotionsController.getById);
router.post('/promotions', promotionsController.create);
router.put('/promotions/:id', promotionsController.update);
router.delete('/promotions/:id', promotionsController.delete);

module.exports = router;