const db = require("../common/db");
const Orders = (data) => {
  this.id = data.id;
  this.maDonHang = data.maDonHang;
  this.maNguoiDung = data.maNguoiDung;
  this.ngayDat = data.ngayDat;
  this.diaChiGiao = data.diaChiGiao;
  this.tongTien = data.tongTien;
  this.trangThai = data.trangThai;
  this.phuongThucThanhToan = data.phuongThucThanhToan;
};
Orders.getById = (id, callback) => {
  const sqlString = "SELECT * FROM orders WHERE MaDonHang = ? ";
  db.query(sqlString, id, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};
Orders.getAll = (callback) => {
  const sqlString = "SELECT * FROM orders ";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};
Orders.insert = (data, callBack) => {
  const sqlString = "INSERT INTO orders SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { callBack(err); return; }
    callBack({ id: res.insertId, ...data });
  });
};
Orders.update = (data, id, callBack) => {
  const sqlString = "UPDATE orders SET ? WHERE MaDonHang = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Cập nhật orders id = " + id + " thành công");
  });
};
Orders.delete = (id, callBack) => {
  db.query(`DELETE FROM orders WHERE MaDonHang = ?`, id, (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Xóa orders id = " + id + " thành công");
  });
};
module.exports = Orders;
