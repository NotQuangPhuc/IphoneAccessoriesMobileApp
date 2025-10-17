import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { InputNumber } from 'primereact/inputnumber';

const QuanLyKhuyenMai = () => {
    const [promotions, setPromotions] = useState([]);
    const [promotion, setPromotion] = useState(createEmptyPromotion());
    const [promotionDetails, setPromotionDetails] = useState([]);
    const [products, setProducts] = useState([]);
    const [selectedMaKhuyenMai, setSelectedMaKhuyenMai] = useState(null);
    const [promotionDetail, setPromotionDetail] = useState(createEmptyPromotionDetail());
    const [dialogVisible, setDialogVisible] = useState(false);
    const [detailDialogVisible, setDetailDialogVisible] = useState(false);
    const [detailFormDialogVisible, setDetailFormDialogVisible] = useState(false);
    const [isEditDetailMode, setIsEditDetailMode] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [errors, setErrors] = useState({});
    const [detailErrors, setDetailErrors] = useState({});
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const toast = useRef(null);

    function createEmptyPromotion() {
        return {
            maKhuyenMai: '',
            tenKhuyenMai: '',
            ngayBatDau: null,
            ngayKetThuc: null
        };
    }

    function createEmptyPromotionDetail() {
        return {
            maChiTietKhuyenMai: '',
            maKhuyenMai: '',
            maSanPham: '',
            phanTramGiam: 0
        };
    }

    useEffect(() => {
        fetchPromotions();
        fetchProducts();
    }, []);

    const formatDate = (date) => {
        if (!date) return null;
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const parseDate = (dateString) => {
        if (!dateString) return null;
        const date = new Date(dateString);
        return isNaN(date.getTime()) ? null : date;
    };

    const fetchPromotions = async () => {
        try {
            const response = await axios.get('http://localhost:3000/promotions/promotions');
            const normalizedPromotions = (response.data || []).map(promo => ({
                maKhuyenMai: String(promo.MaKhuyenMai || ''),
                tenKhuyenMai: String(promo.TenKhuyenMai || ''),
                ngayBatDau: parseDate(promo.NgayBatDau),
                ngayKetThuc: parseDate(promo.NgayKetThuc)
            }));
            setPromotions(normalizedPromotions);
        } catch (error) {
            console.error('Lỗi khi tải khuyến mãi:', error);
            showToast('error', 'Lỗi', 'Không thể tải danh sách khuyến mãi');
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await axios.get('http://localhost:3000/products/products');
            const normalizedProducts = (response.data || []).map(product => ({
                maSanPham: String(product.MaSanPham || ''),
                tenSanPham: String(product.TenSanPham || '')
            }));
            setProducts(normalizedProducts);
        } catch (error) {
            console.error('Lỗi khi tải sản phẩm:', error);
            showToast('error', 'Lỗi', 'Không thể tải danh sách sản phẩm');
        }
    };

    const fetchPromotionDetails = async (maKhuyenMai) => {
        try {
            const response = await axios.get(`http://localhost:3000/promotion-details/promotion-details/with-products/${maKhuyenMai}`);
            const normalizedDetails = (response.data || []).map(detail => ({
                maChiTietKhuyenMai: String(detail.maChiTietKhuyenMai || ''),
                maKhuyenMai: String(detail.maKhuyenMai || ''),
                maSanPham: String(detail.maSanPham || ''),
                phanTramGiam: Number(detail.phanTramGiam || 0),
                tenSanPham: String(detail.TenSanPham || ''),
                gia: Number(detail.Gia || 0)
            }));
            setPromotionDetails(normalizedDetails);
        } catch (error) {
            if (error.response?.status === 404) {
                setPromotionDetails([]);
                showToast('info', 'Thông báo', 'Không có chi tiết khuyến mãi cho chương trình này');
            } else {
                console.error('Lỗi khi tải chi tiết khuyến mãi:', error);
                showToast('error', 'Lỗi', 'Không thể tải chi tiết khuyến mãi');
            }
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setPromotion({ ...promotion, [name]: value ? String(value) : '' });
        setErrors({ ...errors, [name]: '' });
    };

    const handleDetailInputChange = (e) => {
        const { name, value } = e.target;
        setPromotionDetail({ ...promotionDetail, [name]: name === 'phanTramGiam' ? Number(value) : String(value) });
        setDetailErrors({ ...detailErrors, [name]: '' });
    };

    const handleNumberChange = (e, name) => {
        setPromotionDetail({ ...promotionDetail, [name]: e.value || 0 });
        setDetailErrors({ ...detailErrors, [name]: '' });
    };

    const handleProductChange = (e) => {
        const selectedProduct = products.find(p => p.maSanPham === e.value);
        setPromotionDetail({
            ...promotionDetail,
            maSanPham: e.value,
            tenSanPham: selectedProduct ? selectedProduct.tenSanPham : ''
        });
        setDetailErrors({ ...detailErrors, maSanPham: '' });
    };

    const handleDateChange = (e, name) => {
        setPromotion({ ...promotion, [name]: e.value });
        setErrors({ ...errors, [name]: '' });
    };

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const openAddDialog = () => {
        setPromotion(createEmptyPromotion());
        setIsEditMode(false);
        setDialogVisible(true);
        setErrors({});
    };

    const openEditDialog = (selectedPromotion) => {
        setPromotion({ ...selectedPromotion });
        setIsEditMode(true);
        setDialogVisible(true);
        setErrors({});
    };

    const openDetailDialog = async (maKhuyenMai) => {
        setSelectedMaKhuyenMai(maKhuyenMai);
        await fetchPromotionDetails(maKhuyenMai);
        setDetailDialogVisible(true);
    };

    const openAddDetailDialog = () => {
        setPromotionDetail({ ...createEmptyPromotionDetail(), maKhuyenMai: selectedMaKhuyenMai });
        setIsEditDetailMode(false);
        setDetailFormDialogVisible(true);
        setDetailErrors({});
    };

    const openEditDetailDialog = (detail) => {
        setPromotionDetail({ ...detail });
        setIsEditDetailMode(true);
        setDetailFormDialogVisible(true);
        setDetailErrors({});
    };

    const savePromotion = async () => {
        if (validateForm()) {
            try {
                const promotionData = {
                    TenKhuyenMai: promotion.tenKhuyenMai,
                    NgayBatDau: formatDate(promotion.ngayBatDau),
                    NgayKetThuc: formatDate(promotion.ngayKetThuc)
                };

                if (isEditMode) {
                    await axios.put(`http://localhost:3000/promotions/promotions/${promotion.maKhuyenMai}`, promotionData);
                    showToast('success', 'Thành công', 'Khuyến mãi đã được cập nhật');
                } else {
                    await axios.post('http://localhost:3000/promotions/promotions', promotionData);
                    showToast('success', 'Thành công', 'Khuyến mãi đã được thêm');
                }
                fetchPromotions();
                setDialogVisible(false);
            } catch (error) {
                console.error('Lỗi khi lưu khuyến mãi:', error);
                showToast('error', 'Lỗi', 'Không thể lưu khuyến mãi. Vui lòng kiểm tra lại thông tin và thử lại.');
            }
        }
    };

    const savePromotionDetail = async () => {
        if (validateDetailForm()) {
            try {
                const detailData = {
                    MaKhuyenMai: promotionDetail.maKhuyenMai,
                    MaSanPham: promotionDetail.maSanPham,
                    PhanTramGiam: promotionDetail.phanTramGiam
                };

                if (isEditDetailMode) {
                    await axios.put(`http://localhost:3000/promotion-details/promotion-details/${promotionDetail.maChiTietKhuyenMai}`, detailData);
                    showToast('success', 'Thành công', 'Chi tiết khuyến mãi đã được cập nhật');
                } else {
                    await axios.post('http://localhost:3000/promotion-details/promotion-details', detailData);
                    showToast('success', 'Thành công', 'Chi tiết khuyến mãi đã được thêm');
                }
                fetchPromotionDetails(selectedMaKhuyenMai);
                setDetailFormDialogVisible(false);
            } catch (error) {
                console.error('Lỗi khi lưu chi tiết khuyến mãi:', error);
                showToast('error', 'Lỗi', 'Không thể lưu chi tiết khuyến mãi. Vui lòng kiểm tra lại thông tin và thử lại.');
            }
        }
    };

    const deletePromotion = (promotionToDelete) => {
        confirmDialog({
            message: `Bạn có chắc chắn muốn xóa khuyến mãi "${promotionToDelete.tenKhuyenMai}"?`,
            header: 'Xác nhận xóa',
            icon: 'pi pi-exclamation-triangle',
            accept: async () => {
                try {
                    await axios.delete(`http://localhost:3000/promotions/promotions/${promotionToDelete.maKhuyenMai}`);
                    fetchPromotions();
                    showToast('success', 'Thành công', 'Khuyến mãi đã bị xóa.');
                } catch (error) {
                    console.error('Lỗi khi xóa khuyến mãi:', error);
                    showToast('error', 'Lỗi', 'Không thể xóa khuyến mãi.');
                }
            },
            reject: () => {
                showToast('info', 'Thông báo', 'Hành động xóa đã bị hủy.');
            }
        });
    };

    const deletePromotionDetail = (detailToDelete) => {
        confirmDialog({
            message: `Bạn có chắc chắn muốn xóa chi tiết khuyến mãi cho sản phẩm "${detailToDelete.tenSanPham}"?`,
            header: 'Xác nhận xóa',
            icon: 'pi pi-exclamation-triangle',
            accept: async () => {
                try {
                    await axios.delete(`http://localhost:3000/promotion-details/promotion-details/${detailToDelete.maChiTietKhuyenMai}`);
                    fetchPromotionDetails(selectedMaKhuyenMai);
                    showToast('success', 'Thành công', 'Chi tiết khuyến mãi đã bị xóa.');
                } catch (error) {
                    console.error('Lỗi khi xóa chi tiết khuyến mãi:', error);
                    showToast('error', 'Lỗi', 'Không thể xóa chi tiết khuyến mãi.');
                }
            },
            reject: () => {
                showToast('info', 'Thông báo', 'Hành động xóa đã bị hủy.');
            }
        });
    };

    const showToast = (severity, summary, detail) => {
        toast.current.show({ severity, summary, detail, life: 3000 });
    };

    const validateForm = () => {
        let formErrors = {};
        let isValid = true;

        if (!promotion.tenKhuyenMai || String(promotion.tenKhuyenMai).trim() === '') {
            formErrors.tenKhuyenMai = 'Tên khuyến mãi không được để trống.';
            isValid = false;
        }

        if (!promotion.ngayBatDau) {
            formErrors.ngayBatDau = 'Ngày bắt đầu không được để trống.';
            isValid = false;
        }

        if (!promotion.ngayKetThuc) {
            formErrors.ngayKetThuc = 'Ngày kết thúc không được để trống.';
            isValid = false;
        } else if (promotion.ngayBatDau && promotion.ngayKetThuc && promotion.ngayKetThuc < promotion.ngayBatDau) {
            formErrors.ngayKetThuc = 'Ngày kết thúc phải sau ngày bắt đầu.';
            isValid = false;
        }

        setErrors(formErrors);
        return isValid;
    };

    const validateDetailForm = () => {
        let formErrors = {};
        let isValid = true;

        if (!promotionDetail.maSanPham || String(promotionDetail.maSanPham).trim() === '') {
            formErrors.maSanPham = 'Sản phẩm không được để trống.';
            isValid = false;
        }

        if (promotionDetail.phanTramGiam <= 0 || promotionDetail.phanTramGiam > 100) {
            formErrors.phanTramGiam = 'Phần trăm giảm phải từ 1 đến 100.';
            isValid = false;
        }

        setDetailErrors(formErrors);
        return isValid;
    };

    const actionTemplate = (rowData) => {
        return (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button icon="pi pi-pencil" className="p-button-rounded p-button-success" onClick={() => openEditDialog(rowData)} />
                <Button icon="pi pi-trash" className="p-button-rounded p-button-danger" onClick={() => deletePromotion(rowData)} />
                <Button icon="pi pi-eye" className="p-button-rounded p-button-info" onClick={() => openDetailDialog(rowData.maKhuyenMai)} />
            </div>
        );
    };

    const detailActionTemplate = (rowData) => {
        return (
            <div>
                <Button icon="pi pi-pencil" className="p-button-rounded p-button-success mr-2" onClick={() => openEditDetailDialog(rowData)} />
                <Button icon="pi pi-trash" className="p-button-rounded p-button-danger" onClick={() => deletePromotionDetail(rowData)} />
            </div>
        );
    };

    const rowNumberTemplate = (rowData, column) => {
        return column.rowIndex + 1;
    };

    const dateBodyTemplate = (rowData, field) => {
        return rowData[field] ? new Date(rowData[field]).toLocaleDateString('vi-VN') : '';
    };

    const priceBodyTemplate = (rowData) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(rowData.gia);
    };

    const percentBodyTemplate = (rowData) => {
        return `${rowData.phanTramGiam}%`;
    };

    const productOptionTemplate = (option) => {
        return (
            <div>
                {option.maSanPham} - {option.tenSanPham}
            </div>
        );
    };

    const selectedProductTemplate = (option, props) => {
        if (option) {
            return (
                <div>
                    {option.maSanPham} - {option.tenSanPham}
                </div>
            );
        }
        return <span>{props.placeholder}</span>;
    };

    const filteredPromotions = promotions.filter(promo =>
        promo.maKhuyenMai.toLowerCase().includes(searchTerm.toLowerCase()) ||
        promo.tenKhuyenMai.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div>
            <Toast ref={toast} />
            <ConfirmDialog />
            <h1>Quản lý Khuyến Mãi</h1>
            <div className="flex justify-content-between align-items-center mb-3">
                <span className="p-input-icon-left">
                    <i className="pi pi-search" />
                    <InputText placeholder="Tìm kiếm khuyến mãi..." value={searchTerm} onChange={handleSearchChange} />
                </span>
                <Button label="Thêm Khuyến Mãi" icon="pi pi-plus" onClick={openAddDialog} />
            </div>

            <DataTable 
                value={filteredPromotions} 
                responsiveLayout="scroll" 
                paginator 
                rows={10} 
                rowsPerPageOptions={[5, 10, 25]} 
                emptyMessage="Không có khuyến mãi nào."
                >
                <Column 
                    header="STT" 
                    body={rowNumberTemplate} 
                    style={{ width: '50px', textAlign: 'center' }} // Căn giữa số thứ tự
                />
                <Column 
                    field="tenKhuyenMai" 
                    header="Tên Khuyến Mãi" 
                    sortable 
                    style={{ textAlign: 'left' }} // Căn trái tên khuyến mãi
                />
                <Column 
                    field="ngayBatDau" 
                    header="Ngày Bắt Đầu" 
                    sortable 
                    body={(rowData) => dateBodyTemplate(rowData, 'ngayBatDau')} 
                    style={{ textAlign: 'left' }}
                />
                <Column 
                    field="ngayKetThuc" 
                    header="Ngày Kết Thúc" 
                    sortable 
                    body={(rowData) => dateBodyTemplate(rowData, 'ngayKetThuc')} 
                    style={{ textAlign: 'left' }}
                />
                <Column 
                    header="Hành động" 
                    body={actionTemplate} 
                    style={{ width: '150px', textAlign: 'center' }} // Căn giữa hành động
                />
            </DataTable>

            <Dialog header={`${isEditMode ? 'Chỉnh sửa' : 'Thêm'} khuyến mãi`} visible={dialogVisible} style={{ width: '50vw' }} onHide={() => setDialogVisible(false)} modal footer={
                <div>
                    <Button label="Hủy" icon="pi pi-times" onClick={() => setDialogVisible(false)} className="p-button-text" />
                    <Button label="Lưu" icon="pi pi-check" onClick={savePromotion} />
                </div>
            }>
                <div className="p-fluid">
                    {isEditMode && (
                        <div className="field">
                            <label htmlFor="maKhuyenMai">Mã Khuyến Mãi</label>
                            <InputText id="maKhuyenMai" name="maKhuyenMai" value={promotion.maKhuyenMai} readOnly disabled />
                        </div>
                    )}
                    <div className="field">
                        <label htmlFor="tenKhuyenMai">Tên Khuyến Mãi</label>
                        <InputText id="tenKhuyenMai" name="tenKhuyenMai" value={promotion.tenKhuyenMai} onChange={handleInputChange} className={errors.tenKhuyenMai ? 'p-invalid' : ''} />
                        {errors.tenKhuyenMai && <small className="p-error">{errors.tenKhuyenMai}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="ngayBatDau">Ngày Bắt Đầu</label>
                        <Calendar id="ngayBatDau" name="ngayBatDau" value={promotion.ngayBatDau} onChange={(e) => handleDateChange(e, 'ngayBatDau')} dateFormat="dd/mm/yy" showIcon className={errors.ngayBatDau ? 'p-invalid' : ''} />
                        {errors.ngayBatDau && <small className="p-error">{errors.ngayBatDau}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="ngayKetThuc">Ngày Kết Thúc</label>
                        <Calendar id="ngayKetThuc" name="ngayKetThuc" value={promotion.ngayKetThuc} onChange={(e) => handleDateChange(e, 'ngayKetThuc')} dateFormat="dd/mm/yy" showIcon className={errors.ngayKetThuc ? 'p-invalid' : ''} />
                        {errors.ngayKetThuc && <small className="p-error">{errors.ngayKetThuc}</small>}
                    </div>
                </div>
            </Dialog>

            <Dialog header="Chi Tiết Khuyến Mãi" visible={detailDialogVisible} style={{ width: '70vw' }} onHide={() => setDetailDialogVisible(false)} modal>
                <div className="mb-3">
                    <Button label="Thêm Chi Tiết" icon="pi pi-plus" onClick={openAddDetailDialog} />
                </div>
                <DataTable 
                    value={promotionDetails} 
                    responsiveLayout="scroll" 
                    emptyMessage="Không có chi tiết khuyến mãi nào."
                    >
                    <Column 
                        header="STT" 
                        body={rowNumberTemplate} 
                        style={{ width: '50px', textAlign: 'center' }} // Căn giữa số thứ tự
                    />
                    <Column 
                        field="tenSanPham" 
                        header="Tên Sản Phẩm" 
                        sortable 
                        style={{ textAlign: 'left' }} // Căn trái tên sản phẩm
                    />
                    <Column 
                        field="phanTramGiam" 
                        header="Phần Trăm Giảm" 
                        sortable 
                        body={percentBodyTemplate} 
                        style={{ textAlign: 'center' }}
                    />
                    <Column 
                        field="gia" 
                        header="Giá Sản Phẩm" 
                        sortable 
                        body={priceBodyTemplate} 
                        style={{ textAlign: 'right' }} // Căn phải giá
                    />
                    <Column 
                        header="Hành động" 
                        body={detailActionTemplate} 
                        style={{ width: '120px', textAlign: 'center' }} // Căn giữa hành động
                    />
                </DataTable>
            </Dialog>

            <Dialog header={`${isEditDetailMode ? 'Chỉnh sửa' : 'Thêm'} chi tiết khuyến mãi`} visible={detailFormDialogVisible} style={{ width: '50vw' }} onHide={() => setDetailFormDialogVisible(false)} modal footer={
                <div>
                    <Button label="Hủy" icon="pi pi-times" onClick={() => setDetailFormDialogVisible(false)} className="p-button-text" />
                    <Button label="Lưu" icon="pi pi-check" onClick={savePromotionDetail} />
                </div>
            }>
                <div className="p-fluid">
                    {isEditDetailMode && (
                        <div className="field">
                            <label htmlFor="maChiTietKhuyenMai">Mã Chi Tiết Khuyến Mãi</label>
                            <InputText id="maChiTietKhuyenMai" name="maChiTietKhuyenMai" value={promotionDetail.maChiTietKhuyenMai} readOnly disabled />
                        </div>
                    )}
                    <div className="field">
                        <label htmlFor="maSanPham">Sản Phẩm</label>
                        <Dropdown
                            id="maSanPham"
                            name="maSanPham"
                            value={promotionDetail.maSanPham}
                            options={products}
                            onChange={handleProductChange}
                            optionLabel="tenSanPham"
                            optionValue="maSanPham"
                            placeholder="Chọn sản phẩm"
                            className={detailErrors.maSanPham ? 'p-invalid' : ''}
                            itemTemplate={productOptionTemplate}
                            valueTemplate={selectedProductTemplate}
                        />
                        {detailErrors.maSanPham && <small className="p-error">{detailErrors.maSanPham}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="phanTramGiam">Phần Trăm Giảm</label>
                        <InputNumber id="phanTramGiam" name="phanTramGiam" value={promotionDetail.phanTramGiam} onValueChange={(e) => handleNumberChange(e, 'phanTramGiam')} min={1} max={100} suffix="%" className={detailErrors.phanTramGiam ? 'p-invalid' : ''} />
                        {detailErrors.phanTramGiam && <small className="p-error">{detailErrors.phanTramGiam}</small>}
                    </div>
                </div>
            </Dialog>
        </div>
    );
};

export default QuanLyKhuyenMai;