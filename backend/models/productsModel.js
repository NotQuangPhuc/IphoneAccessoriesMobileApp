// model (không thay đổi nhiều, chỉ đảm bảo trường 'anh' lưu đường dẫn string từ Cloudinary)
const db = require("../common/db");

const Products = function(data) {
  this.maSanPham = data.maSanPham;
  this.tenSanPham = data.tenSanPham;
  this.moTa = data.moTa;
  this.gia = data.gia;
  this.Anh = data.Anh; // ĐỔI TỪ 'anh' (lowercase) SANG 'Anh' (Uppercase) để khớp DB
  this.maDanhMuc = data.maDanhMuc;
  this.soLuongTon = data.soLuongTon;
};

Products.getById = (maSanPham, callback) => {
  const sqlString = "SELECT * FROM products WHERE MaSanPham = ?";
  db.query(sqlString, [maSanPham], (err, result) => {
    if (err) { return callback(err); }
    callback(result); // Trả về mảng, có thể chỉ 1 item
  });
};

Products.getAll = (callback) => {
  const sqlString = "SELECT * FROM products";
  db.query(sqlString, (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};

// Thêm method mới: Lấy sản phẩm theo MaDanhMuc
Products.getByCategory = (maDanhMuc, callback) => {
  const sqlString = "SELECT * FROM products WHERE MaDanhMuc = ?";
  db.query(sqlString, [maDanhMuc], (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};

// Thêm method mới: Tìm kiếm sản phẩm theo TenSanPham
Products.searchByName = (tenSanPham, callback) => {
  const sqlString = "SELECT * FROM products WHERE TenSanPham LIKE ?";
  const searchTerm = `%${tenSanPham}%`; // Thêm % để tìm kiếm chuỗi con
  db.query(sqlString, [searchTerm], (err, result) => {
    if (err) { return callback(err); }
    callback(result);
  });
};

Products.insert = (data, callBack) => {
  const sqlString = "INSERT INTO products SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) { callBack(err); return; }
    callBack({ maSanPham: res.insertId, ...data }); // Trả về MaSanPham mới insert
  });
};

Products.update = (data, maSanPham, callBack) => {
  const sqlString = "UPDATE products SET ? WHERE MaSanPham = ?";
  db.query(sqlString, [data, maSanPham], (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Cập nhật sản phẩm MaSanPham = " + maSanPham + " thành công");
  });
};

Products.delete = (maSanPham, callBack) => {
  db.query(`DELETE FROM products WHERE MaSanPham = ?`, [maSanPham], (err, res) => {
    if (err) { callBack(err); return; }
    callBack("Xóa sản phẩm MaSanPham = " + maSanPham + " thành công");
  });
};

module.exports = Products;