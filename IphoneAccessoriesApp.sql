CREATE database IphoneAccessoriesApp
Use IphoneAccessoriesApp
CREATE TABLE Users (
    MaNguoiDung INT PRIMARY KEY AUTO_INCREMENT,
    HoTen VARCHAR(100) NOT NULL,
    Email VARCHAR(100) UNIQUE NOT NULL,
    MatKhau VARCHAR(255) NOT NULL,
    SoDienThoai VARCHAR(15)
    QuyenHan VARCHAR(5)
);

CREATE TABLE Categories (
    MaDanhMuc INT PRIMARY KEY AUTO_INCREMENT,
    TenDanhMuc VARCHAR(100) NOT NULL,
    MoTa TEXT
);

CREATE TABLE Products (
    MaSanPham INT PRIMARY KEY AUTO_INCREMENT,
    TenSanPham VARCHAR(100) NOT NULL,
    MoTa TEXT,
    Gia DECIMAL(10, 2) NOT NULL,
    Anh VARCHAR(255),
    MaDanhMuc INT,
    SoLuongTon INT DEFAULT 0,
    FOREIGN KEY (MaDanhMuc) REFERENCES Categories(MaDanhMuc)
);

CREATE TABLE Cart (
    MaGioHang INT PRIMARY KEY AUTO_INCREMENT,
    MaNguoiDung INT,
    FOREIGN KEY (MaNguoiDung) REFERENCES Users(MaNguoiDung)
);

CREATE TABLE CartDetails (
    MaChiTietGioHang INT PRIMARY KEY AUTO_INCREMENT,
    MaGioHang INT,
    MaSanPham INT,
    SoLuong INT NOT NULL,
    Gia DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (MaGioHang) REFERENCES Cart(MaGioHang),
    FOREIGN KEY (MaSanPham) REFERENCES Products(MaSanPham)
);

CREATE TABLE Orders (
    MaDonHang INT PRIMARY KEY AUTO_INCREMENT,
    MaNguoiDung INT,
    NgayDat DATETIME DEFAULT CURRENT_TIMESTAMP,
    DiaChiGiao VARCHAR(255) NOT NULL,
    TongTien DECIMAL(10, 2) NOT NULL,
    TrangThai VARCHAR(50) NOT NULL,
    PhuongThucThanhToan VARCHAR(50) NOT NULL,
    FOREIGN KEY (MaNguoiDung) REFERENCES Users(MaNguoiDung)
);

CREATE TABLE OrderDetails (
    MaChiTietDonHang INT PRIMARY KEY AUTO_INCREMENT,
    MaDonHang INT,
    MaSanPham INT,
    SoLuong INT NOT NULL,
    Gia DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (MaDonHang) REFERENCES Orders(MaDonHang),
    FOREIGN KEY (MaSanPham) REFERENCES Products(MaSanPham)
);

CREATE TABLE Promotions (
    MaKhuyenMai INT PRIMARY KEY AUTO_INCREMENT,
    TenKhuyenMai VARCHAR(100) NOT NULL,
    NgayBatDau DATETIME NOT NULL,
    NgayKetThuc DATETIME NOT NULL
);

CREATE TABLE PromotionDetails (
    MaChiTietKhuyenMai INT PRIMARY KEY AUTO_INCREMENT,
    MaKhuyenMai INT,
    MaSanPham INT,
    PhanTramGiam DECIMAL(5, 2) NOT NULL,
    FOREIGN KEY (MaKhuyenMai) REFERENCES Promotions(MaKhuyenMai),
    FOREIGN KEY (MaSanPham) REFERENCES Products(MaSanPham)
);

CREATE TABLE Reviews (
    MaDanhGia INT PRIMARY KEY AUTO_INCREMENT,
    MaNguoiDung INT,
    MaSanPham INT,
    DiemSo INT CHECK (DiemSo BETWEEN 1 AND 5),
    BinhLuan TEXT,
    NgayDanhGia DATETIME DEFAULT CURRENT_TIMESTAMP,
    PhanHoi TEXT,
    FOREIGN KEY (MaNguoiDung) REFERENCES Users(MaNguoiDung),
    FOREIGN KEY (MaSanPham) REFERENCES Products(MaSanPham)
);




-- Chèn dữ liệu vào bảng Users
INSERT INTO Users (HoTen, Email, MatKhau, SoDienThoai) VALUES
('Nguyễn Văn An', 'an.nguyen@gmail.com', 'hashed_password_1', '0912345678'),
('Trần Thị Bình', 'binh.tran@gmail.com', 'hashed_password_2', '0987654321'),
('Lê Minh Châu', 'chau.le@gmail.com', 'hashed_password_3', '0901234567'),
('Phạm Quốc Đạt', 'dat.pham@gmail.com', 'hashed_password_4', '0932145678'),
('Hoàng Thị E', 'e.hoang@gmail.com', 'hashed_password_5', '0978765432');

-- Chèn dữ liệu vào bảng Categories
INSERT INTO Categories (TenDanhMuc, MoTa) VALUES
('Ốp lưng iPhone', 'Các loại ốp lưng bảo vệ cho iPhone'),
('Cường lực màn hình', 'Kính cường lực bảo vệ màn hình iPhone'),
('Cáp sạc', 'Cáp sạc Lightning và USB-C cho iPhone'),
('Tai nghe', 'Tai nghe có dây và không dây cho iPhone'),
('Phụ kiện khác', 'Các phụ kiện như giá đỡ, sạc không dây');

-- Chèn dữ liệu vào bảng Products với mô tả chi tiết cho phụ kiện iPhone
INSERT INTO Products (TenSanPham, MoTa, Gia, Anh, MaDanhMuc, SoLuongTon) VALUES
('Ốp lưng iPhone 14 Pro', 'Chất liệu: Silicone cao cấp; Màu sắc: Đen nhám; Kích thước: Phù hợp iPhone 14 Pro; Đặc điểm: Chống sốc, hỗ trợ sạc MagSafe', 250000.00, 'op_lung_iphone14pro.jpg', 1, 100),
('Kính cường lực iPhone 13', 'Chất liệu: Kính cường lực 9H; Màu sắc: Trong suốt; Kích thước: Phù hợp iPhone 13; Đặc điểm: Chống trầy xước, chống bám vân tay', 150000.00, 'cuong_luc_iphone13.jpg', 2, 200),
('Cáp sạc Lightning 1m', 'Chất liệu: Dây TPE bền bỉ; Màu sắc: Trắng; Kích thước: Dài 1m; Đặc điểm: Hỗ trợ sạc nhanh, truyền dữ liệu', 200000.00, 'cap_sac_lightning.jpg', 3, 150),
('Tai nghe AirPods Pro 2', 'Chất liệu: Nhựa cao cấp; Màu sắc: Trắng; Kích thước: Nhỏ gọn; Đặc điểm: Chống ồn chủ động, âm thanh vòm', 5500000.00, 'airpods_pro2.jpg', 4, 50),
('Sạc không dây MagSafe', 'Chất liệu: Nhôm và nhựa; Màu sắc: Bạc; Kích thước: Đường kính 8cm; Đặc điểm: Sạc nhanh 15W, tương thích MagSafe', 900000.00, 'sac_khong_day_magsafe.jpg', 5, 30);

-- Chèn dữ liệu vào bảng Products với mô tả chi tiết cho phụ kiện iPhone
INSERT INTO Products (TenSanPham, MoTa, Gia, Anh, MaDanhMuc, SoLuongTon) VALUES
-- Danh mục 1: Ốp lưng
('Ốp lưng iPhone 14 Pro Silicone MagSafe', 
 'Chất liệu: Silicone cao cấp chống trơn; Màu sắc: Đen nhám; 
  Kích thước: Phù hợp iPhone 14 Pro; 
  Đặc điểm: Chống sốc 360°, hỗ trợ sạc MagSafe, lớp lót microfiber chống trầy.', 
 250000.00, 'op_lung_iphone14pro_silicone.jpg', 1, 100),

('Ốp lưng iPhone 14 Pro Max trong suốt', 
 'Chất liệu: Nhựa TPU + PC chống ố vàng; 
  Màu sắc: Trong suốt; 
  Độ dày: 1.5mm; 
  Đặc điểm: Chống sốc, viền gờ bảo vệ camera, không ngả vàng sau 6 tháng.', 
 300000.00, 'op_lung_trong_iphone14promax.jpg', 1, 80),

('Ốp lưng iPhone 13 Pro da thật', 
 'Chất liệu: Da bò thật phủ nano chống nước; 
  Màu sắc: Nâu; 
  Thiết kế: Mỏng 2mm, sang trọng; 
  Đặc điểm: Hỗ trợ MagSafe, bảo vệ trọn viền, cảm giác cầm êm tay.', 
 450000.00, 'op_lung_da_iphone13pro.jpg', 1, 60),

('Ốp lưng iPhone 15 Pro chống sốc Armor', 
 'Chất liệu: TPU + Polycarbonate; 
  Màu sắc: Đen viền bạc; 
  Đặc điểm: Chống sốc quân đội MIL-STD 810G, viền cao bảo vệ màn hình và camera, có giá đỡ dựng máy.', 
 500000.00, 'op_lung_armor_iphone15pro.jpg', 1, 40),

('Ốp lưng iPhone 12 Mini dẻo', 
 'Chất liệu: Silicone dẻo; 
  Màu sắc: Xanh pastel; 
  Đặc điểm: Dễ tháo lắp, chống bám vân tay, hỗ trợ sạc không dây.', 
 200000.00, 'op_lung_deo_iphone12mini.jpg', 1, 70),


-- Danh mục 2: Kính cường lực
('Kính cường lực iPhone 13 full viền đen', 
 'Chất liệu: Kính 9H, phủ oleophobic; 
  Độ mỏng: 0.33mm; 
  Đặc điểm: Full viền chống bụi, chống trầy xước, cảm ứng nhạy.', 
 150000.00, 'cuong_luc_iphone13_fullvien.jpg', 2, 200),

('Kính cường lực iPhone 14 Pro Max 3D', 
 'Chất liệu: Kính 9H uốn cong 3D; 
  Đặc điểm: Full màn hình, chống bám vân tay, phủ nano chống nước.', 
 180000.00, 'cuong_luc_3d_iphone14promax.jpg', 2, 150),

('Kính cường lực iPhone 12 chống nhìn trộm', 
 'Chất liệu: Kính 9H; 
  Đặc điểm: Góc nhìn 30° chống nhìn trộm, chống bám vân tay, độ trong 99%.', 
 220000.00, 'cuong_luc_privacy_iphone12.jpg', 2, 100),

('Kính cường lực iPhone 15 Pro Max Ultra HD', 
 'Chất liệu: Kính cường lực quang học; 
  Độ trong: 99.9%; 
  Đặc điểm: Độ nhạy cảm ứng tuyệt đối, phủ nano kháng khuẩn.', 
 250000.00, 'cuong_luc_ultrahd_iphone15promax.jpg', 2, 120),

('Kính cường lực iPhone 11 chống nổ', 
 'Chất liệu: Kính 9H 5 lớp ép; 
  Đặc điểm: Chống nứt lan, độ trong cao, bảo vệ toàn màn hình.', 
 160000.00, 'cuong_luc_chongno_iphone11.jpg', 2, 90),


-- Danh mục 3: Cáp sạc
('Cáp sạc Lightning 1m Apple chính hãng', 
 'Chất liệu: TPE chống gãy; 
  Chiều dài: 1m; 
  Đặc điểm: Hỗ trợ sạc nhanh PD 20W, truyền dữ liệu 480Mbps.', 
 400000.00, 'cap_lightning_1m_apple.jpg', 3, 150),

('Cáp sạc Lightning 2m bọc dù', 
 'Chất liệu: Nylon bện chống đứt; 
  Chiều dài: 2m; 
  Đặc điểm: Bền gấp 5 lần, hỗ trợ sạc nhanh, chống rối dây.', 
 250000.00, 'cap_lightning_2m_nylon.jpg', 3, 120),

('Cáp Lightning sang USB-C', 
 'Chất liệu: TPE cao cấp; 
  Chiều dài: 1m; 
  Đặc điểm: Truyền dữ liệu tốc độ 480Mbps, hỗ trợ sạc nhanh 18W.', 
 300000.00, 'cap_lightning_usbc.jpg', 3, 100),

('Cáp sạc nhanh Lightning 30cm', 
 'Chất liệu: TPE mềm; 
  Chiều dài: 30cm; 
  Đặc điểm: Gọn nhẹ, tiện du lịch, sạc nhanh 20W.', 
 180000.00, 'cap_lightning_30cm.jpg', 3, 80),

('Cáp Lightning chuẩn MFI', 
 'Chứng nhận: Apple MFI; 
  Chiều dài: 1.5m; 
  Đặc điểm: Tương thích mọi thiết bị iOS, bền và an toàn.', 
 350000.00, 'cap_lightning_mfi.jpg', 3, 90),


-- Danh mục 4: Tai nghe
('Tai nghe AirPods Pro 2', 
 'Chất liệu: Nhựa cao cấp; 
  Màu sắc: Trắng; 
  Công nghệ: Chống ồn chủ động ANC, Transparency Mode; 
  Pin: 6 giờ nghe, hộp sạc 30 giờ; 
  Kết nối: Bluetooth 5.3.', 
 5500000.00, 'airpods_pro2.jpg', 4, 50),

('Tai nghe AirPods 3', 
 'Thiết kế: Nhỏ gọn; 
  Pin: 6 giờ nghe, hộp sạc 24 giờ; 
  Tính năng: Spatial Audio, kháng nước IPX4; 
  Kết nối: Bluetooth 5.0.', 
 4500000.00, 'airpods_3.jpg', 4, 60),

('Tai nghe Earpods Lightning', 
 'Kết nối: Cổng Lightning; 
  Thiết kế: Nhét tai; 
  Đặc điểm: Micro tích hợp, điều khiển nhạc & gọi; 
  Âm thanh: Chuẩn Apple.', 
 650000.00, 'earpods_lightning.jpg', 4, 100),

('Tai nghe Beats Fit Pro', 
 'Chất liệu: Nhựa + silicon; 
  Pin: 7 giờ, hộp sạc 24 giờ; 
  Công nghệ: ANC, Spatial Audio; 
  Chuẩn kháng nước: IPX4; 
  Kết nối: Bluetooth 5.2.', 
 5900000.00, 'beats_fit_pro.jpg', 4, 40),

('Tai nghe AirPods Max', 
 'Chất liệu: Nhôm + vải lưới; 
  Pin: 20 giờ nghe; 
  Tính năng: ANC, Transparency Mode, Spatial Audio; 
  Kết nối: Bluetooth 5.0.', 
 12500000.00, 'airpods_max.jpg', 4, 30),


-- Danh mục 5: Sạc không dây
('Sạc không dây MagSafe 15W', 
 'Chất liệu: Nhôm + nhựa; 
  Đường kính: 8cm; 
  Công suất: 15W; 
  Tính năng: Tương thích iPhone 12 trở lên, hỗ trợ MagSafe.', 
 900000.00, 'sac_magsafe_15w.jpg', 5, 30),

('Sạc không dây đôi MagSafe Duo', 
 'Chất liệu: Da PU + nhựa; 
  Công suất: 15W (iPhone) + 5W (Apple Watch); 
  Đặc điểm: Gấp gọn tiện lợi, hỗ trợ MagSafe.', 
 3200000.00, 'sac_magsafe_duo.jpg', 5, 25),

('Sạc không dây Anker 15W Stand', 
 'Chất liệu: Nhựa + cao su chống trượt; 
  Công suất: 15W; 
  Đặc điểm: Sạc đứng, hỗ trợ iPhone và AirPods, chuẩn Qi.', 
 1200000.00, 'sac_anker_stand.jpg', 5, 50),

('Sạc dự phòng không dây 10000mAh', 
 'Dung lượng: 10000mAh; 
  Công suất: 15W không dây, 20W PD có dây; 
  Đặc điểm: Tích hợp MagSafe, hỗ trợ sạc 2 thiết bị cùng lúc.', 
 1800000.00, 'sac_duphong_magsafe.jpg', 5, 40),

('Đế sạc không dây 3 trong 1', 
 'Chất liệu: Hợp kim nhôm + kính; 
  Công suất: 15W (iPhone), 5W (AirPods), 3W (Apple Watch); 
  Đặc điểm: Sạc cùng lúc 3 thiết bị, LED báo hiệu.', 
 2500000.00, 'sac_3in1.jpg', 5, 35);


-- Chèn dữ liệu vào bảng Cart
INSERT INTO Cart (MaNguoiDung) VALUES
(1),
(2),
(3),
(4),
(5);

-- Chèn dữ liệu vào bảng CartDetails
INSERT INTO CartDetails (MaGioHang, MaSanPham, SoLuong, Gia) VALUES
(1, 1, 2, 250000.00),
(2, 2, 3, 150000.00),
(3, 3, 1, 200000.00),
(4, 4, 1, 5500000.00),
(5, 5, 1, 900000.00);

-- Chèn dữ liệu vào bảng Orders
INSERT INTO Orders (MaNguoiDung, DiaChiGiao, TongTien, TrangThai, PhuongThucThanhToan) VALUES
(1, '123 Đường Láng, Hà Nội', 500000.00, 'Đã giao', 'Thanh toán khi nhận hàng'),
(2, '456 Nguyễn Huệ, TP.HCM', 450000.00, 'Đang xử lý', 'Thẻ tín dụng'),
(3, '789 Lê Lợi, Đà Nẵng', 200000.00, 'Đã hủy', 'Chuyển khoản ngân hàng'),
(4, '101 Trần Phú, Nha Trang', 5500000.00, 'Đang giao', 'Thanh toán khi nhận hàng'),
(5, '202 Hai Bà Trưng, Huế', 900000.00, 'Đã giao', 'Thẻ tín dụng');

-- Chèn dữ liệu vào bảng OrderDetails
INSERT INTO OrderDetails (MaDonHang, MaSanPham, SoLuong, Gia) VALUES
(1, 1, 2, 250000.00),
(2, 2, 3, 150000.00),
(3, 3, 1, 200000.00),
(4, 4, 1, 5500000.00),
(5, 5, 1, 900000.00);

-- Chèn dữ liệu vào bảng Promotions
INSERT INTO Promotions (TenKhuyenMai, NgayBatDau, NgayKetThuc) VALUES
('Khuyến mãi iPhone 16 ra mắt', '2025-09-20 00:00:00', '2025-09-30 23:59:59'),
('Black Friday 2025', '2025-11-28 00:00:00', '2025-11-30 23:59:59'),
('Tết Nguyên Đán 2026', '2026-01-25 00:00:00', '2026-02-05 23:59:59'),
('Khuyến mãi giáng sinh', '2025-12-20 00:00:00', '2025-12-25 23:59:59'),
('Khuyến mãi phụ kiện mới', '2025-10-01 00:00:00', '2025-10-15 23:59:59');

-- Chèn dữ liệu vào bảng PromotionDetails
INSERT INTO PromotionDetails (MaKhuyenMai, MaSanPham, PhanTramGiam) VALUES
(1, 1, 15.00),
(2, 2, 10.00),
(3, 3, 20.00),
(4, 4, 5.00),
(5, 5, 25.00);

INSERT INTO PromotionDetails (MaKhuyenMai, MaSanPham, PhanTramGiam) VALUES
-- MaKhuyenMai = 1
(1, 1, 15.00),
(1, 2, 10.00),
(1, 3, 20.00),

-- MaKhuyenMai = 2
(2, 4, 12.00),
(2, 5, 18.00),
(2, 6, 8.00),

-- MaKhuyenMai = 3
(3, 7, 20.00),
(3, 8, 25.00),
(3, 9, 15.00),

-- MaKhuyenMai = 4
(4, 10, 5.00),
(4, 11, 7.50),
(4, 12, 10.00),

-- MaKhuyenMai = 5
(5, 13, 25.00),
(5, 14, 30.00),
(5, 15, 22.00);


-- Chèn dữ liệu vào bảng Reviews
INSERT INTO Reviews (MaNguoiDung, MaSanPham, DiemSo, BinhLuan) VALUES
(1, 1, 5, 'Ốp lưng rất chắc chắn, hỗ trợ MagSafe tốt, màu đẹp!'),
(2, 2, 4, 'Kính cường lực dễ lắp, nhưng hơi bám vân tay.'),
(3, 3, 5, 'Cáp sạc bền, sạc nhanh đúng như quảng cáo.'),
(4, 4, 4, 'AirPods Pro 2 âm thanh tuyệt vời, nhưng giá hơi cao.'),
(5, 5, 3, 'Sạc MagSafe tiện lợi, nhưng tốc độ sạc hơi chậm.');




SELECT pd.*, pr.TenKhuyenMai, pr.NgayBatDau, pr.NgayKetThuc
FROM promotiondetails pd
JOIN promotions pr ON pd.MaKhuyenMai = pr.MaKhuyenMai
WHERE pd.MaSanPham = 1;