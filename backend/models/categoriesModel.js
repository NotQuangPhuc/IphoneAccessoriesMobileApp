const db = require("../common/db");
const Categories = (data) => {
  this.id = data.id;
  this.maDanhMuc = data.maDanhMuc;
  this.tenDanhMuc = data.tenDanhMuc;
  this.moTa = data.moTa;
};
Categories.getById = (id, callback) => {
  const sqlString = "SELECT * FROM categories WHERE MaDanhMuc = ? ";
  db.query(sqlString, id, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};
Categories.getAll = (callback) => {
  const sqlString = "SELECT * FROM categories ";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};
Categories.insert = (data, callBack) => {
  const sqlString = "INSERT INTO categories SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { callBack(err); return; }
    callBack({ id: res.insertId, ...data });
  });
};
Categories.update = (data, id, callBack) => {
  const sqlString = "UPDATE categories SET ? WHERE MaDanhMuc = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Cập nhật categories id = " + id + " thành công");
  });
};
Categories.delete = (id, callBack) => {
  db.query(`DELETE FROM categories WHERE MaDanhMuc = ?`, id, (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Xóa categories id = " + id + " thành công");
  });
};
module.exports = Categories;
