const express = require('express');
const productsController = require('../controllers/productsController');
const router = express.Router();

const { upload } = require('../server'); // Giả sử bạn export upload từ server.js

router.get('/products', productsController.getAll);
router.get('/products/byCategory/:maDanhMuc', productsController.getByCategory);
router.get('/products/search', productsController.searchByName);
router.get('/products/:id', productsController.getById);

// Đảm bảo tên trường 'Anh' khớp với key trong formData từ frontend
router.post('/products', upload.single('Anh'), productsController.create);
router.put('/products/:id', upload.single('Anh'), productsController.update);

router.delete('/products/:id', productsController.delete);

module.exports = router;