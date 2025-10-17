const Cart = require('../models/cartModel');

exports.getAll = (req, res) => {
  Cart.getAll((result) => {
    res.send(result);
  });
};

exports.getById = (req, res) => {
  const id = req.params.id;
  Cart.getById(id, (result) => {
    res.send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;
  Cart.insert(newData, (result) => {
    res.send(result);
  });
};

exports.update = (req, res) => {
  const id = req.params.id;
  const updateData = req.body;
  Cart.update(updateData, id, (result) => {
    res.send(result);
  });
};

exports.delete = (req, res) => {
  const id = req.params.id;
  Cart.delete(id, (result) => {
    res.send(result);
  });
};
