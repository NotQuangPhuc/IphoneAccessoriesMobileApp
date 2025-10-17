const Cartdetails = require('../models/cartdetailsModel');

exports.getAll = (req, res) => {
  Cartdetails.getAll((result) => {
    res.send(result);
  });
};

exports.getById = (req, res) => {
  const id = req.params.id;
  Cartdetails.getById(id, (result) => {
    res.send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;
  Cartdetails.insert(newData, (result) => {
    res.send(result);
  });
};

exports.update = (req, res) => {
  const id = req.params.id;
  const updateData = req.body;
  Cartdetails.update(updateData, id, (result) => {
    res.send(result);
  });
};

exports.delete = (req, res) => {
  const id = req.params.id;
  Cartdetails.delete(id, (result) => {
    res.send(result);
  });
};

module.exports = exports;