const express = require('express');
const usersController = require('../controllers/usersController');
const router = express.Router();

// Lấy tất cả người dùng
router.get('/users', usersController.getAll);

// Lấy người dùng theo ID
router.get('/users/:id', usersController.getById);

// Tạo người dùng mới
router.post('/users', usersController.create);

// Cập nhật người dùng theo ID
router.put('/users/:id', usersController.update);

// Xóa người dùng theo ID
router.delete('/users/:id', usersController.delete);

// Đăng nhập người dùng
router.post('/loginUser', usersController.loginUser);

// Đăng nhập admin
router.post('/loginAdmin', usersController.loginAdmin);

// Đăng ký người dùng
router.post('/users/registerUser', usersController.registerUser); // <-- THÊM DÒNG NÀY

module.exports = router;