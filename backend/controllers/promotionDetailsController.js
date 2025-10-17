const PromotionDetails = require('../models/promotionDetailsModel');

exports.getAll = (req, res) => {
  PromotionDetails.getAll((err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
};

exports.getById = (req, res) => {
  const id = req.params.id;
  PromotionDetails.getById(id, (err, result) => {
    if (err) return res.status(500).send(err);
    if (!result) return res.status(404).send("Không tìm thấy chi tiết khuyến mãi");
    res.send(result);
  });
};

exports.getByPromotionId = (req, res) => {
  const maKhuyenMai = req.params.maKhuyenMai;
  PromotionDetails.getByPromotionId(maKhuyenMai, (err, result) => {
    if (err) return res.status(500).send(err);
    if (!result.length) return res.status(404).send("Không tìm thấy chi tiết khuyến mãi cho chương trình này");
    res.send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;
  PromotionDetails.insert(newData, (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
};

exports.update = (req, res) => {
  const id = req.params.id;
  const updateData = req.body;
  PromotionDetails.update(updateData, id, (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
};

exports.delete = (req, res) => {
  const id = req.params.id;
  PromotionDetails.delete(id, (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
};

exports.getDetailsWithProductInfoByPromotionId = (req, res) => {
  const maKhuyenMai = req.params.maKhuyenMai;
  PromotionDetails.getDetailsWithProductInfoByPromotionId(maKhuyenMai, (err, result) => {
    if (err) return res.status(500).send(err);
    if (!result.length) return res.status(404).send("Không tìm thấy chi tiết khuyến mãi cho chương trình này");
    res.send(result);
  });
};