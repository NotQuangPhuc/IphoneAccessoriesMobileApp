const Categories = require('../models/categoriesModel');

exports.getAll = (req, res) => {
  Categories.getAll((result) => {
    res.send(result);
  });
};

exports.getById = (req, res) => {
  const id = req.params.id;
  Categories.getById(id, (result) => {
    res.send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;
  Categories.insert(newData, (result) => {
    res.send(result);
  });
};

exports.update = (req, res) => {
  const id = req.params.id;
  const updateData = req.body;
  Categories.update(updateData, id, (result) => {
    res.send(result);
  });
};

exports.delete = (req, res) => {
  const id = req.params.id;
  Categories.delete(id, (result) => {
    res.send(result);
  });
};
