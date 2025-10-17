const db = require("../common/db");

// Sử dụng 'function' cho constructor để đảm bảo 'this' hoạt động đúng
const Users = function(data) {
  this.MaNguoiDung = data.MaNguoiDung;
  this.HoTen = data.HoTen;
  this.Email = data.Email;
  this.MatKhau = data.MatKhau;
  this.SoDienThoai = data.SoDienThoai;
  this.QuyenHan = data.QuyenHan;
};

Users.getById = (id, callback) => {
  const sqlString = "SELECT * FROM users WHERE MaNguoiDung = ? ";
  db.query(sqlString, id, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy người dùng theo ID:", err);
      return callback(err, null);
    }
    callback(null, result[0] || null); // Trả về đối tượng người dùng đầu tiên hoặc null nếu không tìm thấy
  });
};

Users.getAll = (callback) => {
  const sqlString = "SELECT * FROM users ";
  db.query(sqlString, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy tất cả người dùng:", err);
      return callback(err, null);
    }
    callback(null, result);
  });
};

Users.getByEmail = (email, callback) => {
  const sqlString = "SELECT * FROM users WHERE Email = ? ";
  db.query(sqlString, email, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy người dùng theo Email:", err);
      return callback(err, null);
    }
    callback(null, result[0] || null); // Trả về đối tượng người dùng đầu tiên hoặc null
  });
};

Users.insert = (data, callBack) => {
  const sqlString = "INSERT INTO users SET ?";
  db.query(sqlString, data, (err, res) => {
    if (err) {
      console.error("Lỗi khi thêm người dùng mới:", err);
      return callBack(err, null);
    }
    callBack(null, { maNguoiDung: res.insertId, ...data }); // Sử dụng insertId nếu MaNguoiDung là AUTO_INCREMENT
  });
};

Users.update = (data, id, callBack) => {
  const sqlString = "UPDATE users SET ? WHERE MaNguoiDung = ?";
  db.query(sqlString, [data, id], (err, res) => {
    if (err) {
      console.error("Lỗi khi cập nhật người dùng:", err);
      return callBack(err, null);
    }
    if (res.affectedRows === 0) {
      return callBack({ message: "Không tìm thấy người dùng để cập nhật" }, null);
    }
    callBack(null, "Cập nhật users id = " + id + " thành công");
  });
};

Users.delete = (id, callBack) => {
  db.query(`DELETE FROM users WHERE MaNguoiDung = ?`, id, (err, res) => {
    if (err) {
      console.error("Lỗi khi xóa người dùng:", err);
      return callBack(err, null);
    }
    if (res.affectedRows === 0) {
      return callBack({ message: "Không tìm thấy người dùng để xóa" }, null);
    }
    callBack(null, "Xóa users id = " + id + " thành công");
  });
};

module.exports = Users;