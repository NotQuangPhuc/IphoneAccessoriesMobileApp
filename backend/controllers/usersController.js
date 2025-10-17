const Users = require('../models/usersModel');

exports.getAll = (req, res) => {
  Users.getAll((err, result) => {
    if (err) {
      return res.status(500).send({ message: "Lỗi server khi lấy danh sách người dùng", error: err.message });
    }
    res.status(200).send(result);
  });
};

exports.getById = (req, res) => {
  const id = req.params.id;
  Users.getById(id, (err, result) => {
    if (err) {
      return res.status(500).send({ message: "Lỗi server khi lấy người dùng", error: err.message });
    }
    if (!result) {
      return res.status(404).send({ message: "Không tìm thấy người dùng với ID: " + id });
    }
    res.status(200).send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;
  // Thiết lập quyền hạn mặc định nếu không được cung cấp
  if (!newData.QuyenHan) {
    newData.QuyenHan = 'user'; // Hoặc bất kỳ giá trị mặc định nào bạn muốn
  }

  Users.insert(newData, (err, result) => {
    if (err) {
      return res.status(500).send({ message: "Lỗi server khi tạo người dùng mới", error: err.message });
    }
    res.status(201).send({ message: "Tạo người dùng thành công", user: result });
  });
};

exports.update = (req, res) => {
    const id = req.params.id;
    const updateData = req.body;

    // Chỉ cho phép cập nhật các trường cụ thể
    const allowedFields = ['HoTen', 'Email', 'SoDienThoai', 'MatKhau'];
    const filteredData = Object.keys(updateData)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
            obj[key] = updateData[key];
            return obj;
        }, {});

    if (Object.keys(filteredData).length === 0) {
        return res.status(400).send({ message: 'Không có trường hợp lệ để cập nhật.' });
    }

    Users.update(filteredData, id, (err, result) => {
        if (err) {
            if (err.message === 'Không tìm thấy người dùng để cập nhật') {
                return res.status(404).send({ message: err.message });
            }
            return res.status(500).send({ message: 'Lỗi server khi cập nhật người dùng', error: err.message });
        }
        res.status(200).send({ message: result });
    });
};

exports.delete = (req, res) => {
  const id = req.params.id;
  Users.delete(id, (err, result) => {
    if (err) {
      if (err.message === "Không tìm thấy người dùng để xóa") {
        return res.status(404).send({ message: err.message });
      }
      return res.status(500).send({ message: "Lỗi server khi xóa người dùng", error: err.message });
    }
    res.status(200).send({ message: result });
  });
};

exports.loginAdmin = (req, res) => {
  const { email, matKhau } = req.body; // Đã đổi tên biến để dễ đọc hơn

  if (!email || !matKhau) {
    return res.status(400).send({ message: "Email và mật khẩu là bắt buộc" });
  }

  Users.getByEmail(email, (err, user) => { // Đã đổi tên biến result thành user
    if (err) {
      return res.status(500).send({ message: "Lỗi server khi đăng nhập", error: err.message });
    }
    if (!user) { // Kiểm tra nếu user là null
      return res.status(401).send({ message: "Email không tồn tại" });
    }

    if (user.MatKhau !== matKhau) {
      return res.status(401).send({ message: "Mật khẩu không đúng" });
    }

    // Đăng nhập thành công
    // Trả về user mà không lộ mật khẩu, bao gồm QuyenHan
    const { MatKhau: _, ...safeUser } = user; // MatKhau sẽ được loại bỏ, các trường khác bao gồm QuyenHan sẽ được giữ lại
    res.status(200).send({ message: "Đăng nhập thành công", user: safeUser });
  });
};

exports.loginUser = (req, res) => {
  // Nhận cả 2 format để tương thích
  const { Email, MatKhau, email, matKhau } = req.body;
  
  const userEmail = Email || email;
  const userPassword = MatKhau || matKhau;

  if (!userEmail || !userPassword) {
    return res.status(400).send({ message: "Email và mật khẩu là bắt buộc" });
  }

  Users.getByEmail(userEmail, async (err, user) => {
    if (err) {
      return res.status(500).send({ message: "Lỗi server khi đăng nhập", error: err.message });
    }
    if (!user) {
      return res.status(401).send({ message: "Email không tồn tại" });
    }

    // Kiểm tra xem mật khẩu trong DB có được hash không
    const isHashed = user.MatKhau && user.MatKhau.startsWith('$2b$');
    
    let isPasswordValid = false;
    
    if (isHashed) {
      // Nếu đã hash, dùng bcrypt để compare
      isPasswordValid = await bcrypt.compare(userPassword, user.MatKhau);
    } else {
      // Nếu chưa hash (legacy), so sánh trực tiếp
      isPasswordValid = user.MatKhau === userPassword;
    }

    if (!isPasswordValid) {
      return res.status(401).send({ message: "Mật khẩu không đúng" });
    }

    const { MatKhau: _, ...safeUser } = user;
    res.status(200).send({ message: "Đăng nhập thành công", user: safeUser });
  });
};

exports.registerUser = (req, res) => {
  const newData = req.body;
  newData.QuyenHan = 'user'; // Luôn gán QuyenHan là 'user' khi đăng ký

  // Kiểm tra email đã tồn tại hay chưa trước khi insert
  Users.getByEmail(newData.Email, (err, existingUser) => {
    if (err) {
      return res.status(500).send({ message: "Lỗi server khi kiểm tra email", error: err.message });
    }
    if (existingUser) {
      return res.status(409).send({ message: "Email đã tồn tại. Vui lòng sử dụng email khác." });
    }

    Users.insert(newData, (err, result) => {
      if (err) {
        return res.status(500).send({ message: "Lỗi server khi tạo người dùng mới", error: err.message });
      }
      // Loại bỏ mật khẩu trước khi gửi về client
      const { MatKhau: _, ...safeUser } = result;
      res.status(201).send({ message: "Đăng ký tài khoản thành công", user: safeUser });
    });
  });
};