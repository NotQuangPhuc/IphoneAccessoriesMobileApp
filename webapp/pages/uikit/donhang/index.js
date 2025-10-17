import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import jsPDF from 'jspdf'; // Import jspdf
import html2canvas from 'html2canvas'; // Import html2canvas

const QuanLyDonHang = () => {
    const [orders, setOrders] = useState([]);
    const [orderDetails, setOrderDetails] = useState([]);
    const [products, setProducts] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null); // Lưu toàn bộ object đơn hàng được chọn
    const [detailDialogVisible, setDetailDialogVisible] = useState(false);
    const [updateDialogVisible, setUpdateDialogVisible] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const toast = useRef(null);
    const invoiceRef = useRef(null); // Ref cho phần nội dung hóa đơn để in

    // Các trạng thái đơn hàng có sẵn
    const orderStatuses = [
        { label: 'Đang xử lý', value: 'Đang xử lý' },
        { label: 'Đang giao', value: 'Đang giao' },
        { label: 'Đã hủy', value: 'Đã hủy' },
        { label: 'Đã giao', value: 'Đã giao' } // Thêm trạng thái này nếu có
    ];

    // --- useEffect để tải dữ liệu ban đầu ---
    useEffect(() => {
        fetchOrders();
        fetchUsers();
        fetchProducts();
        fetchOrderDetails();
    }, []);

    // --- Các hàm gọi API để lấy dữ liệu ---
    const fetchOrders = async () => {
        try {
            const response = await axios.get('http://localhost:3000/orders/orders');
            const rawOrders = Array.isArray(response.data) ? response.data : (response.data.data || []);
            const normalizedOrders = rawOrders.map(order => ({
                ...order,
                MaDonHang: String(order.MaDonHang || ''),
                MaNguoiDung: String(order.MaNguoiDung || ''),
                NgayDat: order.NgayDat ? new Date(order.NgayDat) : null,
                TrangThai: String(order.TrangThai || ''),
                DiaChiGiao: String(order.DiaChiGiao || ''),
                TongTien: parseFloat(order.TongTien || 0),
                PhuongThucThanhToan: String(order.PhuongThucThanhToan || '')
            }));
            setOrders(normalizedOrders);
        } catch (error) {
            console.error('Error fetching orders:', error);
            showToast('error', 'Lỗi', 'Không thể tải danh sách đơn hàng');
        }
    };

    const fetchUsers = async () => {
        try {
            const response = await axios.get('http://localhost:3000/users/users');
            const rawUsers = Array.isArray(response.data) ? response.data : [];
            const normalizedUsers = rawUsers.map(user => ({
                ...user,
                MaNguoiDung: String(user.MaNguoiDung || ''),
                HoTen: String(user.HoTen || '')
            }));
            setUsers(normalizedUsers);
        } catch (error) {
            console.error('Error fetching users:', error);
            showToast('error', 'Lỗi', 'Không thể tải danh sách người dùng');
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await axios.get('http://localhost:3000/products/products');
            const rawProducts = Array.isArray(response.data) ? response.data : [];
            const normalizedProducts = rawProducts.map(product => ({
                ...product,
                MaSanPham: String(product.MaSanPham || ''),
                TenSanPham: String(product.TenSanPham || '')
            }));
            setProducts(normalizedProducts);
        } catch (error) {
            console.error('Error fetching products:', error);
            showToast('error', 'Lỗi', 'Không thể tải danh sách sản phẩm');
        }
    };

    const fetchOrderDetails = async () => {
        try {
            const response = await axios.get('http://localhost:3000/orderdetails/orderdetails');
            const rawDetails = Array.isArray(response.data) ? response.data : [];
            const normalizedDetails = rawDetails.map(detail => ({
                ...detail,
                MaChiTietDonHang: String(detail.MaChiTietDonHang || ''),
                MaDonHang: String(detail.MaDonHang || ''),
                MaSanPham: String(detail.MaSanPham || ''),
                SoLuong: Number(detail.SoLuong || 0),
                Gia: parseFloat(detail.Gia || 0)
            }));
            setOrderDetails(normalizedDetails);
        } catch (error) {
            console.error('Error fetching order details:', error);
            showToast('error', 'Lỗi', 'Không thể tải chi tiết đơn hàng');
        }
    };

    // --- Các hàm tiện ích ---
    const getUserName = (maNguoiDung) => {
        if (!maNguoiDung) return 'Không xác định';
        const user = users.find(u => u.MaNguoiDung === String(maNguoiDung));
        return user ? user.HoTen : 'Không xác định';
    };

    const getProductName = (maSanPham) => {
        if (!maSanPham) return 'Không xác định';
        const product = products.find(p => p.MaSanPham === String(maSanPham));
        return product ? product.TenSanPham : 'Không xác định';
    };

    const formatCurrency = (value) => {
        return value ? parseFloat(value).toLocaleString('vi-VN', { style: 'currency', currency: 'VND' }) : '0 ₫';
    };

    const formatDate = (date) => {
        return date ? new Date(date).toLocaleDateString('vi-VN') : '';
    };

    const calculateOrderTotal = () => {
        return filteredOrderDetails.reduce((total, detail) => {
            return total + (detail.Gia * detail.SoLuong);
        }, 0);
    };

    const showToast = (severity, summary, detail) => {
        toast.current.show({ severity, summary, detail, life: 3000 });
    };

    // --- Xử lý tìm kiếm ---
    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const filteredOrders = orders.filter(order => {
        const maDonHang = String(order.MaDonHang || '');
        const tenNguoiDung = getUserName(order.MaNguoiDung) || 'Không xác định';
        const trangThai = String(order.TrangThai || '');
        return (
            maDonHang.toLowerCase().includes(searchTerm.toLowerCase()) ||
            tenNguoiDung.toLowerCase().includes(searchTerm.toLowerCase()) ||
            trangThai.toLowerCase().includes(searchTerm.toLowerCase())
        );
    });

    // Lọc chi tiết đơn hàng cho đơn hàng đang được chọn
    const filteredOrderDetails = orderDetails.filter(detail => 
        String(detail.MaDonHang) === String(selectedOrder?.MaDonHang)
    );

    // --- Xử lý Dialog ---
    const openDetailDialog = (order) => {
        setSelectedOrder(order); // Lưu toàn bộ object order
        setDetailDialogVisible(true);
    };

    const openUpdateDialog = (order) => {
        setSelectedOrder(order);
        setUpdateDialogVisible(true);
    };

    // --- Cập nhật trạng thái đơn hàng ---
    const updateOrderStatus = async () => {
        try {
            await axios.put(`http://localhost:3000/orders/orders/${selectedOrder.MaDonHang}`, { 
                TrangThai: selectedOrder.TrangThai 
            });
            showToast('success', 'Thành công', 'Trạng thái đơn hàng đã được cập nhật');
            fetchOrders(); // Tải lại danh sách đơn hàng sau khi cập nhật
            setUpdateDialogVisible(false);
        } catch (error) {
            console.error('Error updating order status:', error);
            showToast('error', 'Lỗi', 'Không thể cập nhật trạng thái');
        }
    };

    // --- Hàm in hóa đơn ---
    const printInvoice = async () => {
        const input = invoiceRef.current;
        if (!input) {
            showToast('error', 'Lỗi', 'Không tìm thấy nội dung hóa đơn để in.');
            return;
        }

        try {
            // Sử dụng html2canvas để render div thành canvas (hình ảnh)
            const canvas = await html2canvas(input, { scale: 2 }); // Scale 2 để hình ảnh sắc nét hơn
            const imgData = canvas.toDataURL('image/png'); // Chuyển canvas thành base64 image data

            // Tạo tài liệu PDF
            const pdf = new jsPDF('p', 'mm', 'a4'); // 'p' for portrait, 'mm' for millimeters, 'a4' for A4 size
            const imgWidth = 210; // Chiều rộng của A4 trong mm
            const pageHeight = 297; // Chiều cao của A4 trong mm
            const imgHeight = canvas.height * imgWidth / canvas.width; // Tính chiều cao ảnh theo tỉ lệ A4
            let heightLeft = imgHeight; // Chiều cao còn lại của ảnh chưa được thêm vào PDF
            let position = 0; // Vị trí Y để thêm ảnh vào trang PDF

            // Thêm ảnh vào trang đầu tiên
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            // Nếu nội dung dài hơn một trang, thêm các trang mới
            while (heightLeft >= 0) {
                position = heightLeft - imgHeight; // Điều chỉnh vị trí để cuộn ảnh
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save(`HoaDon_${selectedOrder?.MaDonHang || 'KhongXacDinh'}.pdf`); // Lưu file PDF
            showToast('success', 'Thành công', 'Hóa đơn đã được tạo thành công và tải xuống.');
        } catch (error) {
            console.error('Error generating PDF:', error);
            showToast('error', 'Lỗi', 'Không thể tạo hóa đơn PDF. Vui lòng thử lại.');
        }
    };

    // --- Templates cho DataTable ---
    const rowNumberTemplate = (rowData, column) => {
        return column.rowIndex + 1;
    };

    const actionTemplate = (rowData) => {
        return (
            <div className="flex items-center space-x-2">
                <Button 
                    icon="pi pi-pencil" 
                    className="p-button-rounded p-button-success mr-2" 
                    onClick={() => openUpdateDialog(rowData)} 
                    title="Cập nhật trạng thái" 
                />
                <Button 
                    icon="pi pi-eye" 
                    className="p-button-rounded p-button-info" 
                    onClick={() => openDetailDialog(rowData)} // Truyền toàn bộ rowData
                    title="Xem chi tiết" 
                />
            </div>
        );
    };

    // Footer cho Dialog chi tiết đơn hàng (bao gồm nút in)
    const invoiceDialogFooter = (
        <div>
            <Button 
                label="Đóng" 
                icon="pi pi-times" 
                onClick={() => setDetailDialogVisible(false)} 
                className="p-button-text" 
            />
            <Button 
                label="In Hóa Đơn" 
                icon="pi pi-print" 
                onClick={printInvoice} 
                className="p-button-primary ml-2" 
            />
        </div>
    );

    return (
        <div className="p-4">
            <Toast ref={toast} />
            <h1 className="text-3xl font-bold mb-4">Quản lý Đơn Hàng</h1>
            <div className="flex justify-content-between align-items-center mb-4">
                <span className="p-input-icon-left">
                    <i className="pi pi-search" />
                    <InputText 
                        placeholder="Tìm kiếm theo mã đơn hàng, tên người dùng, trạng thái..." 
                        value={searchTerm} 
                        onChange={handleSearchChange} 
                        style={{ width: '400px' }}
                    />
                </span>
                {/* Có thể thêm các nút khác ở đây nếu cần */}
            </div>

            <DataTable 
                value={filteredOrders} 
                responsiveLayout="scroll" 
                paginator 
                rows={10} 
                rowsPerPageOptions={[5, 10, 25, 50]} 
                emptyMessage="Không có đơn hàng nào."
                className="p-datatable-sm w-full"
                >
                <Column 
                    header="STT" 
                    body={rowNumberTemplate} 
                    style={{ width: '60px', textAlign: 'center' }} // Căn giữa số thứ tự
                />
                <Column 
                    field="MaDonHang" 
                    header="Mã Đơn Hàng" 
                    sortable 
                    style={{ minWidth: '120px', textAlign: 'center' }} // Căn giữa mã đơn hàng
                />
                <Column 
                    header="Tên Người Dùng" 
                    body={(rowData) => getUserName(rowData.MaNguoiDung)} 
                    sortable 
                    style={{ minWidth: '200px', textAlign: 'left' }} // Căn trái tên
                />
                <Column 
                    field="DiaChiGiao" 
                    header="Địa Chỉ Giao" 
                    sortable 
                    style={{ minWidth: '200px', textAlign: 'left' }} // Căn trái địa chỉ
                />
                <Column 
                    field="TongTien" 
                    header="Tổng Tiền" 
                    sortable 
                    body={(rowData) => formatCurrency(rowData.TongTien)} 
                    style={{ minWidth: '150px', textAlign: 'right' }} // Căn phải tiền tệ
                />
                <Column 
                    field="PhuongThucThanhToan" 
                    header="PT Thanh Toán" 
                    sortable 
                    style={{ minWidth: '180px', textAlign: 'left' }} // Căn trái phương thức
                />
                <Column 
                    field="TrangThai" 
                    header="Trạng Thái" 
                    sortable 
                    style={{ minWidth: '120px', textAlign: 'left' }} // Căn trái trạng thái
                />
                <Column 
                    field="NgayDat" 
                    header="Ngày Đặt" 
                    sortable 
                    body={(rowData) => formatDate(rowData.NgayDat)} 
                    style={{ minWidth: '120px', textAlign: 'center' }} // Căn giữa ngày
                />
                <Column 
                    header="Hành động" 
                    body={actionTemplate} 
                    style={{ width: '120px', textAlign: 'center' }} // Căn giữa hành động
                    alignFrozen="right" 
                    frozen 
                />
            </DataTable>

            {/* Dialog Cập nhật Trạng Thái Đơn Hàng */}
            <Dialog 
                header="Cập nhật Trạng Thái Đơn Hàng" 
                visible={updateDialogVisible} 
                style={{ width: '50vw' }} 
                onHide={() => setUpdateDialogVisible(false)} 
                modal 
                className="p-fluid"
                footer={
                    <div>
                        <Button 
                            label="Hủy" 
                            icon="pi pi-times" 
                            onClick={() => setUpdateDialogVisible(false)} 
                            className="p-button-text" 
                        />
                        <Button 
                            label="Lưu" 
                            icon="pi pi-check" 
                            onClick={updateOrderStatus} 
                            className="p-button-success ml-2"
                        />
                    </div>
                }
            >
                {/* Chỉ hiển thị dialog này nếu selectedOrder không null */}
                {selectedOrder && (
                    <div className="p-fluid grid formgrid">
                        <div className="field col-12 md">
                            <label htmlFor="trangThai" className="font-bold">Trạng Thái</label>
                            <Dropdown
                                id="trangThai"
                                value={selectedOrder.TrangThai}
                                options={orderStatuses}
                                onChange={(e) => setSelectedOrder({ ...selectedOrder, TrangThai: e.value })}
                                placeholder="Chọn trạng thái"
                                className="w-full"
                            />
                        </div>
                    </div>
                )}
            </Dialog>

            {/* Dialog Chi Tiết Đơn Hàng và In Hóa Đơn */}
            <Dialog 
                header="Chi Tiết Đơn Hàng" 
                visible={detailDialogVisible} 
                style={{ width: '60vw' }} 
                onHide={() => setDetailDialogVisible(false)} 
                modal
                footer={invoiceDialogFooter} // Gán footer với nút in hóa đơn
                className="invoice-dialog" // Thêm class để dễ dàng tùy chỉnh CSS cho Dialog in
            >
                {/* --- Phần nội dung hóa đơn để in (bọc bởi div với ref) --- */}
                {/* Đảm bảo chỉ render khi selectedOrder tồn tại */}
                {selectedOrder && (
                    <div ref={invoiceRef} className="invoice-content p-4" style={{ backgroundColor: '#fff', color: '#000' }}>
                        <h2 className="text-center text-2xl font-bold mb-4">HÓA ĐƠN BÁN HÀNG</h2>
                        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                            <div>
                                <p className="font-bold mb-2">Thông tin Cửa hàng:</p>
                                <p><strong>Tên Cửa Hàng:</strong> Cửa hàng phụ kiện Iphone DQP Store</p>
                                <p><strong>Địa chỉ:</strong> An Tháp, Nhân Hòa, Mỹ Hào, Hưng Yên</p>
                                <p><strong>Điện thoại:</strong> 0362410819</p>
                                <p><strong>Email:</strong> doanphucdp31124@gmail.com</p>
                            </div>
                            <div className="text-right">
                                <p className="font-bold mb-2">Thông tin Đơn Hàng:</p>
                                <p><strong>Mã Đơn Hàng:</strong> {selectedOrder.MaDonHang}</p>
                                <p><strong>Ngày Đặt:</strong> {formatDate(selectedOrder.NgayDat)}</p>
                                <p><strong>Trạng Thái:</strong> {selectedOrder.TrangThai}</p>
                            </div>
                        </div>

                        <div className="mb-6 text-sm">
                            <h3 className="text-lg font-bold mb-2">Thông tin Khách Hàng:</h3>
                            <p><strong>Tên Khách Hàng:</strong> {getUserName(selectedOrder.MaNguoiDung)}</p>
                            <p><strong>Địa Chỉ Giao:</strong> {selectedOrder.DiaChiGiao}</p>
                            <p><strong>Phương Thức Thanh Toán:</strong> {selectedOrder.PhuongThucThanhToan}</p>
                        </div>

                        <DataTable 
                            value={filteredOrderDetails} 
                            responsiveLayout="scroll" 
                            emptyMessage="Không có chi tiết đơn hàng nào."
                            className="w-full text-sm"
                            >
                            <Column 
                                header="STT" 
                                body={rowNumberTemplate} 
                                style={{ width: '50px', textAlign: 'center' }} // Căn giữa số thứ tự
                            />
                            <Column 
                                header="Tên Sản Phẩm" 
                                body={(rowData) => getProductName(rowData.MaSanPham)} 
                                style={{ minWidth: '200px', textAlign: 'left' }} // Căn trái tên sản phẩm
                            />
                            <Column 
                                field="SoLuong" 
                                header="Số Lượng" 
                                style={{ width: '80px', textAlign: 'right' }} // Căn phải số lượng
                            />
                            <Column 
                                header="Giá Đơn Vị" 
                                body={(rowData) => formatCurrency(rowData.Gia)} 
                                style={{ minWidth: '120px', textAlign: 'right' }} // Căn phải giá
                            />
                            <Column 
                                header="Thành Tiền" 
                                body={(rowData) => formatCurrency(rowData.Gia * rowData.SoLuong)} 
                                style={{ minWidth: '120px', textAlign: 'right' }} // Căn phải thành tiền
                            />
                        </DataTable>
                        <div className="mt-4 text-right text-base font-bold">
                            <strong>Tổng Tiền Thanh Toán: </strong> {formatCurrency(calculateOrderTotal())}
                        </div>
                        <div className="mt-8 text-center text-sm italic">
                            <p>Cảm ơn quý khách đã mua hàng!</p>
                            <p>Hẹn gặp lại quý khách!</p>
                        </div>
                    </div>
                )}
            </Dialog>
        </div>
    );
};

export default QuanLyDonHang;