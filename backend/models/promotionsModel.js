const db = require("../common/db");

// Model cho bảng Promotions
const Promotions = (data) => {
  this.maKhuyenMai = data.maKhuyenMai;
  this.tenKhuyenMai = data.tenKhuyenMai;
  this.ngayBatDau = data.ngayBatDau;
  this.ngayKetThuc = data.ngayKetThuc;
};

Promotions.getById = (id, callback) => {
  const sqlString = "SELECT * FROM Promotions WHERE maKhuyenMai = ?";
  db.query(sqlString, id, (err, result) => {
    if (err) { return callback(err); }
    callback(null, result[0]);
  });
};

Promotions.getAll = (callback) => {
  const sqlString = "SELECT * FROM Promotions";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(null, result);
  });
};

Promotions.insert = (data, callback) => {
  const sqlString = "INSERT INTO Promotions SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { return callback(err); }
    callback(null, { maKhuyenMai: res.insertId, ...data });
  });
};

Promotions.update = (data, id, callback) => {
  const sqlString = "UPDATE Promotions SET ? WHERE maKhuyenMai = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) { return callback(err); }
    callback(null, "Cập nhật chương trình khuyến mãi id = " + id + " thành công");
  });
};

Promotions.delete = (id, callback) => {
  // Xóa tất cả chi tiết khuyến mãi liên quan trước để tránh vi phạm ràng buộc khóa ngoại
  const deleteDetailsSql = "DELETE FROM PromotionDetails WHERE maKhuyenMai = ?";
  db.query(deleteDetailsSql, id, (err) => {
    if (err) { return callback(err); }
    const deletePromotionSql = "DELETE FROM Promotions WHERE maKhuyenMai = ?";
    db.query(deletePromotionSql, id, (err, res) => {
      if (err) { return callback(err); }
      callback(null, "Xóa chương trình khuyến mãi id = " + id + " thành công");
    });
  });
};

module.exports = Promotions;