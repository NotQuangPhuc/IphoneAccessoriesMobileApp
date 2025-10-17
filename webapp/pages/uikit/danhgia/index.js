import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';

const QuanLyDanhGia = () => {
    const [reviews, setReviews] = useState([]);
    const [review, setReview] = useState(createEmptyReview());
    const [users, setUsers] = useState([]);
    const [products, setProducts] = useState([]);
    const [dialogVisible, setDialogVisible] = useState(false);
    // isEditMode vẫn cần để xác định đang ở chế độ chỉnh sửa (phản hồi)
    const [isEditMode, setIsEditMode] = useState(false);
    const [errors, setErrors] = useState({});
    const [searchTerm, setSearchTerm] = useState('');
    const toast = useRef(null);

    function createEmptyReview() {
        return {
            MaDanhGia: '',
            MaNguoiDung: '',
            TenNguoiDung: '',
            MaSanPham: '',
            TenSanPham: '',
            binhLuan: '',
            phanHoi: ''
        };
    }

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [usersResponse, productsResponse] = await Promise.all([
                    axios.get('http://localhost:3000/users/users'),
                    axios.get('http://localhost:3000/products/products')
                ]);

                const fetchedUsers = (usersResponse.data || []).map(user => ({
                    ...user,
                    MaNguoiDung: String(user.MaNguoiDung)
                }));
                setUsers(fetchedUsers);

                const fetchedProducts = (productsResponse.data || []).map(product => ({
                    ...product,
                    MaSanPham: String(product.MaSanPham)
                }));
                setProducts(fetchedProducts);

                const reviewsResponse = await axios.get('http://localhost:3000/reviews/reviews');
                const rawReviews = reviewsResponse.data || [];

                const normalizedReviews = rawReviews.map(rev => {
                    const user = fetchedUsers.find(u => String(u.MaNguoiDung) === String(rev.MaNguoiDung));
                    const product = fetchedProducts.find(p => String(p.MaSanPham) === String(rev.MaSanPham));
                    return {
                        MaDanhGia: String(rev.MaDanhGia),
                        MaNguoiDung: String(rev.MaNguoiDung),
                        TenNguoiDung: user ? user.HoTen : 'Không xác định',
                        MaSanPham: String(rev.MaSanPham),
                        TenSanPham: product ? product.TenSanPham : 'Không xác định',
                        binhLuan: String(rev.BinhLuan || ''),
                        phanHoi: String(rev.PhanHoi || '')
                    };
                });
                setReviews(normalizedReviews);

            } catch (error) {
                console.error('Lỗi khi tải dữ liệu ban đầu:', error);
                showToast('error', 'Lỗi', error.response?.data?.message || 'Không thể tải dữ liệu ban đầu.');
            }
        };
        fetchData();
    }, []);

    const fetchReviewsAndUpdateState = async () => {
        try {
            const reviewsResponse = await axios.get('http://localhost:3000/reviews/reviews');
            const rawReviews = reviewsResponse.data || [];

            const normalizedReviews = rawReviews.map(rev => {
                // Sử dụng 'users' và 'products' đã có trong state
                const user = users.find(u => String(u.MaNguoiDung) === String(rev.MaNguoiDung));
                const product = products.find(p => String(p.MaSanPham) === String(rev.MaSanPham));
                return {
                    MaDanhGia: String(rev.MaDanhGia),
                    MaNguoiDung: String(rev.MaNguoiDung),
                    TenNguoiDung: user ? user.HoTen : 'Không xác định',
                    MaSanPham: String(rev.MaSanPham),
                    TenSanPham: product ? product.TenSanPham : 'Không xác định',
                    binhLuan: String(rev.BinhLuan || ''),
                    phanHoi: String(rev.PhanHoi || '')
                };
            });
            setReviews(normalizedReviews);
        } catch (error) {
            console.error('Lỗi khi tải đánh giá:', error);
            showToast('error', 'Lỗi', 'Không thể tải danh sách đánh giá');
        }
    };


    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setReview({ ...review, [name]: value ? String(value) : '' });
        setErrors({ ...errors, [name]: '' });
    };

    // Hàm này không còn được sử dụng trực tiếp trong dialog edit nữa
    // const handleUserChange = (e) => { /* ... */ };
    // const handleProductChange = (e) => { /* ... */ };

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    // openAddDialog không còn sử dụng
    // const openAddDialog = () => { /* ... */ };

    const openEditDialog = (selectedReview) => {
        setReview({
            ...selectedReview,
            MaDanhGia: String(selectedReview.MaDanhGia),
            MaNguoiDung: String(selectedReview.MaNguoiDung),
            MaSanPham: String(selectedReview.MaSanPham),
            binhLuan: String(selectedReview.BinhLuan || ''),
            phanHoi: String(selectedReview.PhanHoi || '')
        });
        setIsEditMode(true); // Luôn là chế độ chỉnh sửa (để phản hồi)
        setDialogVisible(true);
        setErrors({});
    };

    const saveReview = async () => {
        // Chỉ validate trường phanHoi (nếu cần)
        let formErrors = {};
        let isValid = true;
        if (!review.phanHoi || String(review.phanHoi).trim() === '') {
            // Không bắt buộc phản hồi phải có nội dung nếu nó là tùy chọn.
            // Nếu bắt buộc, thì uncomment dòng dưới:
            // formErrors.phanHoi = 'Nội dung phản hồi không được để trống.';
            // isValid = false;
        }
        setErrors(formErrors);

        if (isValid) {
            try {
                // Chỉ gửi MaDanhGia và PhanHoi khi cập nhật phản hồi
                const reviewData = {
                    MaDanhGia: review.MaDanhGia, // Gửi MaDanhGia để xác định đánh giá cần cập nhật
                    PhanHoi: review.phanHoi     // Chỉ gửi trường PhanHoi
                };
                
                // Giả sử backend API cho phép cập nhật riêng trường PhanHoi
                await axios.put(`http://localhost:3000/reviews/reviews/${review.MaDanhGia}`, reviewData);
                showToast('success', 'Thành công', 'Phản hồi đã được cập nhật');
                
                fetchReviewsAndUpdateState();
                setDialogVisible(false);
            } catch (error) {
                console.error('Lỗi khi lưu phản hồi:', error);
                showToast('error', 'Lỗi', error.response?.data?.message || 'Không thể lưu phản hồi');
            }
        }
    };

    // deleteReview không còn sử dụng
    // const deleteReview = (reviewToDelete) => { /* ... */ };

    const showToast = (severity, summary, detail) => {
        toast.current.show({ severity, summary, detail, life: 3000 });
    };

    // Hàm validateForm cũ không còn phù hợp, có thể xóa hoặc chỉ dùng cho phanHoi
    const validateForm = () => {
        // Validation cho phản hồi (nếu bạn muốn bắt buộc phản hồi không được trống)
        let formErrors = {};
        let isValid = true;
        // if (!review.phanHoi || String(review.phanHoi).trim() === '') {
        //     formErrors.phanHoi = 'Nội dung phản hồi không được để trống.';
        //     isValid = false;
        // }
        setErrors(formErrors);
        return isValid;
    };

    const actionTemplate = (rowData) => {
        return (
            <div>
                {/* Nút chỉnh sửa giờ chỉ dùng để "phản hồi" */}
                <Button
                    icon="pi pi-comment" // Thay đổi icon để rõ ràng hơn
                    tooltip="Phản hồi đánh giá" // Thêm tooltip
                    className="p-button-rounded p-button-info mr-2" // Thay đổi màu để phân biệt
                    onClick={() => openEditDialog(rowData)}
                />
                {/* Nút xóa đã bị loại bỏ hoặc vô hiệu hóa */}
                {/* <Button icon="pi pi-trash" className="p-button-rounded p-button-danger" onClick={() => deleteReview(rowData)} /> */}
            </div>
        );
    };

    const rowNumberTemplate = (rowData, column) => {
        return column.rowIndex + 1;
    };

    const filteredReviews = reviews.filter(review =>
        (review.MaDanhGia && review.MaDanhGia.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (review.TenNguoiDung && review.TenNguoiDung.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (review.TenSanPham && review.TenSanPham.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (review.binhLuan && review.binhLuan.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (review.phanHoi && review.phanHoi.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // userOptionTemplate, selectedUserTemplate, productOptionTemplate, selectedProductTemplate
    // có thể giữ nguyên nhưng sẽ không được sử dụng trong dialog chỉnh sửa nữa

    return (
        <div>
            <Toast ref={toast} />
            <ConfirmDialog />
            <h1>Quản lý Đánh Giá</h1>
            {/* Nút "Thêm Đánh Giá" bị vô hiệu hóa hoặc ẩn */}
            {/* <Button label="Thêm Đánh Giá" icon="pi pi-plus" onClick={openAddDialog} /> */}
            <span className="p-input-icon-left mb-3">
                <i className="pi pi-search" />
                <InputText placeholder="Tìm kiếm đánh giá..." value={searchTerm} onChange={handleSearchChange} />
            </span>

            <DataTable
                value={filteredReviews}
                responsiveLayout="scroll"
                paginator
                rows={10}
                rowsPerPageOptions={[5, 10, 25]}
                emptyMessage="Không có đánh giá nào."
                >
                <Column
                    header="Số Thứ Tự"
                    body={rowNumberTemplate}
                    style={{ width: '100px', textAlign: 'center' }} // Căn giữa số thứ tự
                />
                <Column
                    field="TenNguoiDung"
                    header="Tên Người Dùng"
                    sortable
                    style={{ textAlign: 'left' }} // Căn trái văn bản
                />
                <Column
                    field="TenSanPham"
                    header="Tên Sản Phẩm"
                    sortable
                    style={{ textAlign: 'left' }} // Căn trái văn bản
                />
                <Column
                    field="binhLuan"
                    header="Nội Dung Đánh Giá"
                    style={{ textAlign: 'left' }} // Căn trái văn bản
                />
                <Column
                    field="phanHoi"
                    header="Phản Hồi"
                    style={{ textAlign: 'left' }} // Căn trái văn bản
                />
                <Column
                    header="Hành động"
                    body={actionTemplate}
                    style={{ textAlign: 'center' }} // Căn giữa nút hành động
                />
            </DataTable>

            <Dialog header="Phản hồi đánh giá" visible={dialogVisible} style={{ width: '50vw' }} onHide={() => setDialogVisible(false)} modal footer={
                <div>
                    <Button label="Hủy" icon="pi pi-times" onClick={() => setDialogVisible(false)} className="p-button-text" />
                    <Button label="Lưu Phản Hồi" icon="pi pi-check" onClick={saveReview} />
                </div>
            }>
                <div className="p-fluid">
                    <div className="field">
                        <label htmlFor="phanHoi">Phản Hồi</label>
                        <InputTextarea id="phanHoi" name="phanHoi" value={review.phanHoi} onChange={handleInputChange} rows={3} className={errors.phanHoi ? 'p-invalid' : ''} />
                        {errors.phanHoi && <small className="p-error">{errors.phanHoi}</small>}
                    </div>
                </div>
            </Dialog>
        </div>
    );
};

export default QuanLyDanhGia;