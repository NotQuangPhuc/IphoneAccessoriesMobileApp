const db = require("../common/db");

// Model cho bảng PromotionDetails
const PromotionDetails = (data) => {
  this.maChiTietKhuyenMai = data.maChiTietKhuyenMai;
  this.maKhuyenMai = data.maKhuyenMai;
  this.maSanPham = data.maSanPham;
  this.phanTramGiam = data.phanTramGiam;
};

PromotionDetails.getById = (id, callback) => {
  const sqlString = "SELECT * FROM PromotionDetails WHERE maChiTietKhuyenMai = ?";
  db.query(sqlString, id, (err, result) => {
    if (err) { return callback(err); }
    callback(null, result[0]);
  });
};

PromotionDetails.getAll = (callback) => {
  const sqlString = "SELECT * FROM PromotionDetails";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(null, result);
  });
};

PromotionDetails.getByPromotionId = (maKhuyenMai, callback) => {
  const sqlString = "SELECT * FROM PromotionDetails WHERE maKhuyenMai = ?";
  db.query(sqlString, maKhuyenMai, (err, result) => {
    if (err) { return callback(err); }
    callback(null, result);
  });
};

PromotionDetails.insert = (data, callback) => {
  const sqlString = "INSERT INTO PromotionDetails SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { return callback(err); }
    callback(null, { maChiTietKhuyenMai: res.insertId, ...data });
  });
};

PromotionDetails.update = (data, id, callback) => {
  const sqlString = "UPDATE PromotionDetails SET ? WHERE maChiTietKhuyenMai = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) { return callback(err); }
    callback(null, "Cập nhật chi tiết khuyến mãi id = " + id + " thành công");
  });
};

PromotionDetails.delete = (id, callback) => {
  const sqlString = "DELETE FROM PromotionDetails WHERE maChiTietKhuyenMai = ?";
  db.query(sqlString, id, (err, res) => {
    if (err) { return callback(err); }
    callback(null, "Xóa chi tiết khuyến mãi id = " + id + " thành công");
  });
};

PromotionDetails.getDetailsWithProductInfoByPromotionId = (maKhuyenMai, callback) => {
  const sqlString = `SELECT 
      pd.maChiTietKhuyenMai, 
      pd.maKhuyenMai,
      pd.maSanPham,
      pd.phanTramGiam,
      p.TenSanPham,
      p.Gia,
      p.Anh
    FROM 
      PromotionDetails AS pd
    JOIN 
      Products AS p ON pd.maSanPham = p.MaSanPham
    WHERE 
      pd.maKhuyenMai = ?`; // Bỏ khoảng trắng thừa ở cuối nếu có
  db.query(sqlString, maKhuyenMai, (err, result) => {
    if (err) { return callback(err); }
    callback(null, result);
  });
};

module.exports = PromotionDetails;