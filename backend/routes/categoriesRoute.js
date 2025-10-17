const express = require('express');
const categoriesController = require('../controllers/categoriesController');
const router = express.Router();

router.get('/categories', categoriesController.getAll);
router.get('/categories/:id', categoriesController.getById);
router.post('/categories', categoriesController.create);
router.put('/categories/:id', categoriesController.update);
router.delete('/categories/:id', categoriesController.delete);

module.exports = router;
