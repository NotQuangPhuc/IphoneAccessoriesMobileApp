const db = require("../common/db");
const Orderdetails = (data) => {
  this.id = data.id;
  this.maChiTietDonHang = data.maChiTietDonHang;
  this.maDonHang = data.maDonHang;
  this.maSanPham = data.maSanPham;
  this.soLuong = data.soLuong;
  this.gia = data.gia;
};
Orderdetails.getById = (id, callback) => {
  const sqlString = "SELECT * FROM orderdetails WHERE MaChiTietDonHang = ? ";
  db.query(sqlString, id, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};
Orderdetails.getAll = (callback) => {
  const sqlString = "SELECT * FROM orderdetails ";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};
Orderdetails.insert = (data, callBack) => {
  const sqlString = "INSERT INTO orderdetails SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { callBack(err); return; }
    callBack({ id: res.insertId, ...data });
  });
};
Orderdetails.update = (data, id, callBack) => {
  const sqlString = "UPDATE orderdetails SET ? WHERE MaChiTietDonHang = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Cập nhật orderdetails id = " + id + " thành công");
  });
};
Orderdetails.delete = (id, callBack) => {
  db.query(`DELETE FROM orderdetails WHERE MaChiTietDonHang = ?`, id, (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Xóa orderdetails id = " + id + " thành công");
  });
};
module.exports = Orderdetails;
