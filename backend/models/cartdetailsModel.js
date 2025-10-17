const db = require("../common/db");
const Cartdetails = (data) => {
  this.id = data.id;
  this.maChiTietGioHang = data.maChiTietGioHang;
  this.maGioHang = data.maGioHang;
  this.maSanPham = data.maSanPham;
  this.soLuong = data.soLuong;
  this.gia = data.gia;
};

Cartdetails.getById = (id, callback) => {
  const sqlString = "SELECT * FROM cartdetails WHERE MaChiTietGioHang = ? ";
  db.query(sqlString, id, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};

Cartdetails.getAll = (callback) => {
  const sqlString = "SELECT * FROM cartdetails ";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};

Cartdetails.insert = (data, callBack) => {
  const sqlString = "INSERT INTO cartdetails SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { callBack(err); return; }
    callBack({ id: res.insertId, ...data });
  });
};

Cartdetails.update = (data, id, callBack) => {
  const sqlString = "UPDATE cartdetails SET ? WHERE MaChiTietGioHang = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Cập nhật cartdetails id = " + id + " thành công");
  });
};

Cartdetails.delete = (id, callBack) => {
  db.query(`DELETE FROM cartdetails WHERE MaChiTietGioHang = ?`, id, (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Xóa cartdetails id = " + id + " thành công");
  });
};

module.exports = Cartdetails;