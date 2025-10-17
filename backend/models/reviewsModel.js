const db = require("../common/db");

const Reviews = (data) => {
  this.id = data.id;
  this.maDanhGia = data.maDanhGia;
  this.maNguoiDung = data.maNguoiDung;
  this.maSanPham = data.maSanPham;
  this.diemSo = data.diemSo;
  this.binhLuan = data.binhLuan;
  this.ngayDanhGia = data.ngayDanhGia;
  this.phanHoi = data.phanHoi; // Thêm cột PhanHoi
};

Reviews.getById = (id, callback) => {
  const sqlString = "SELECT * FROM reviews WHERE MaDanhGia = ? ";
  db.query(sqlString, id, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};

Reviews.getAll = (callback) => {
  const sqlString = "SELECT * FROM reviews ";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};

Reviews.insert = (data, callBack) => {
  const sqlString = "INSERT INTO reviews SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { callBack(err); return; }
    callBack({ id: res.insertId, ...data });
  });
};

Reviews.update = (data, id, callBack) => {
  const sqlString = "UPDATE reviews SET ? WHERE MaDanhGia = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Cập nhật reviews id = " + id + " thành công");
  });
};

Reviews.delete = (id, callBack) => {
  db.query(`DELETE FROM reviews WHERE MaDanhGia = ?`, id, (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Xóa reviews id = " + id + " thành công");
  });
};

Reviews.getByProductId = (productId, callback) => {
  const sqlString = "SELECT * FROM reviews WHERE MaSanPham = ? ORDER BY NgayDanhGia DESC";
  db.query(sqlString, productId, (err, result) => {
    if (err) {
      return callback(err);
    }
    callback(result);
  });
};

module.exports = Reviews;