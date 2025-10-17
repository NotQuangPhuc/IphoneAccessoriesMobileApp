const express = require('express');
const promotionDetailsController = require('../controllers/promotionDetailsController');
const router = express.Router();

router.get('/promotion-details', promotionDetailsController.getAll);
router.get('/promotion-details/:id', promotionDetailsController.getById);
router.get('/promotion-details/promotion/:maKhuyenMai', promotionDetailsController.getByPromotionId);
router.post('/promotion-details', promotionDetailsController.create);
router.put('/promotion-details/:id', promotionDetailsController.update);
router.delete('/promotion-details/:id', promotionDetailsController.delete);
router.get('/promotion-details/with-products/:maKhuyenMai', promotionDetailsController.getDetailsWithProductInfoByPromotionId);

module.exports = router;