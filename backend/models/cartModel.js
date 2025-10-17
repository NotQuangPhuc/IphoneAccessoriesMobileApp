const db = require("../common/db");
const Cart = (data) => {
  this.id = data.id;
  this.maGioHang = data.maGioHang;
  this.maNguoiDung = data.maNguoiDung;
};
Cart.getById = (id, callback) => {
  const sqlString = "SELECT * FROM cart WHERE MaGioHang = ? ";
  db.query(sqlString, id, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};
Cart.getAll = (callback) => {
  const sqlString = "SELECT * FROM cart ";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};
Cart.insert = (data, callBack) => {
  const sqlString = "INSERT INTO cart SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { callBack(err); return; }
    callBack({ id: res.insertId, ...data });
  });
};
Cart.update = (data, id, callBack) => {
  const sqlString = "UPDATE cart SET ? WHERE MaGioHang = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Cập nhật cart id = " + id + " thành công");
  });
};
Cart.delete = (id, callBack) => {
  db.query(`DELETE FROM cart WHERE MaGioHang = ?`, id, (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Xóa cart id = " + id + " thành công");
  });
};
module.exports = Cart;
