const express = require('express');
const reviewsController = require('../controllers/reviewsController');
const router = express.Router();

router.get('/reviews', reviewsController.getAll);
router.get('/reviews/:id', reviewsController.getById);
router.post('/reviews', reviewsController.create);
router.put('/reviews/:id', reviewsController.update);
router.delete('/reviews/:id', reviewsController.delete);
router.get('/reviews/product/:productId', reviewsController.getByProductId);

module.exports = router;
