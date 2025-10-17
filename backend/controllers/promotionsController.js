const Promotions = require('../models/promotionsModel');

exports.getAll = (req, res) => {
  Promotions.getAll((err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
};

exports.getById = (req, res) => {
  const id = req.params.id;
  Promotions.getById(id, (err, result) => {
    if (err) return res.status(500).send(err);
    if (!result) return res.status(404).send("Không tìm thấy chương trình khuyến mãi");
    res.send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;
  Promotions.insert(newData, (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
};

exports.update = (req, res) => {
  const id = req.params.id;
  const updateData = req.body;
  Promotions.update(updateData, id, (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
};

exports.delete = (req, res) => {
  const id = req.params.id;
  Promotions.delete(id, (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
};