const Orders = require('../models/ordersModel');

exports.getAll = (req, res) => {
  Orders.getAll((result) => {
    res.send(result);
  });
};

exports.getById = (req, res) => {
  const id = req.params.id;
  Orders.getById(id, (result) => {
    res.send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;
  Orders.insert(newData, (result) => {
    res.send(result);
  });
};

exports.update = (req, res) => {
  const id = req.params.id;
  const updateData = req.body;
  Orders.update(updateData, id, (result) => {
    res.send(result);
  });
};

exports.delete = (req, res) => {
  const id = req.params.id;
  Orders.delete(id, (result) => {
    res.send(result);
  });
};
