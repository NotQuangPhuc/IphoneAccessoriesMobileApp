const Reviews = require('../models/reviewsModel');

exports.getAll = (req, res) => {
  Reviews.getAll((result) => {
    res.send(result);
  });
};

exports.getById = (req, res) => {
  const id = req.params.id;
  Reviews.getById(id, (result) => {
    res.send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;
  Reviews.insert(newData, (result) => {
    res.send(result);
  });
};

exports.update = (req, res) => {
  const id = req.params.id;
  const updateData = req.body;
  Reviews.update(updateData, id, (result) => {
    res.send(result);
  });
};

exports.delete = (req, res) => {
  const id = req.params.id;
  Reviews.delete(id, (result) => {
    res.send(result);
  });
};

exports.getByProductId = (req, res) => {
  const productId = req.params.productId;
  Reviews.getByProductId(productId, (result) => {
    res.send(result);
  });
};