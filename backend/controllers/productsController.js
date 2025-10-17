// controller (sửa để xử lý upload ảnh từ Cloudinary trong create và update)
const Products = require('../models/productsModel');

exports.getAll = (req, res) => {
  Products.getAll((result) => {
    res.send(result);
  });
};

// Thêm controller mới: Lấy sản phẩm theo MaDanhMuc
exports.getByCategory = (req, res) => {
  const maDanhMuc = req.params.maDanhMuc; // Lấy từ URL param
  Products.getByCategory(maDanhMuc, (result) => {
    res.send(result); // Trả về mảng sản phẩm thuộc danh mục
  });
};

// Thêm controller mới: Tìm kiếm sản phẩm theo TenSanPham
exports.searchByName = (req, res) => {
  const tenSanPham = req.query.tenSanPham; // Lấy từ query parameter
  if (!tenSanPham) {
    return res.status(400).send({ error: "Vui lòng cung cấp tenSanPham để tìm kiếm" });
  }
  Products.searchByName(tenSanPham, (result) => {
    res.send(result); // Trả về mảng sản phẩm khớp với tên
  });
};

exports.getById = (req, res) => {
  const maSanPham = req.params.id; // Đổi thành maSanPham để khớp model
  Products.getById(maSanPham, (result) => {
    res.send(result);
  });
};

exports.create = (req, res) => {
  const newData = req.body;

  // Thêm log để kiểm tra req.file và req.body khi tạo mới
  console.log('--- Inside create controller ---');
  console.log('req.body (create):', req.body);
  console.log('req.file (create):', req.file);

  if (req.file) {
    // SỬA TỪ req.file.secure_url thành req.file.path
    newData.Anh = req.file.path;
  } else if (newData.Anh === 'null' || !newData.Anh) { // Bao quát hơn cho undefined, '' và 'null' string
    newData.Anh = null;
  }
  // Nếu bạn muốn console.log giá trị cuối cùng của Anh trước khi insert
  console.log('Final newData.Anh value (create):', newData.Anh);

  Products.insert(newData, (result) => {
    res.send(result);
  });
};

exports.update = (req, res) => {
  const maSanPham = req.params.id;
  const updateData = { ...req.body }; // Tạo một bản sao để tránh ghi đè trực tiếp lên req.body

  console.log('--- Inside update controller ---');
  console.log('req.body:', req.body);
  console.log('req.file:', req.file);

  // Xử lý ảnh:
  if (req.file) { // Nếu có file mới được upload
    updateData.Anh = req.file.path; // SỬA TỪ req.file.secure_url thành req.file.path
  } else if (req.body.Anh && req.body.Anh !== 'null') {
    // Nếu không có file mới, nhưng frontend gửi lại đường dẫn ảnh cũ
    updateData.Anh = req.body.Anh;
  } else {
    // Nếu không có file mới, và không có ảnh cũ (hoặc gửi 'null' để xóa)
    updateData.Anh = null;
  }

  console.log('Final updateData.Anh value:', updateData.Anh);

  Products.update(updateData, maSanPham, (result) => {
    res.send(result);
  });
};

exports.delete = (req, res) => {
  const maSanPham = req.params.id;
  Products.delete(maSanPham, (result) => {
    res.send(result);
  });
};