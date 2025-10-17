import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import { FileUpload } from 'primereact/fileupload';
import { InputTextarea } from 'primereact/inputtextarea';

const QuanLySanPham = () => {
    const [products, setProducts] = useState([]);
    const [product, setProduct] = useState(createEmptyProduct());
    const [categories, setCategories] = useState([]);
    const [dialogVisible, setDialogVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [errors, setErrors] = useState({});
    const [searchTerm, setSearchTerm] = useState('');
    const [imageDialogVisible, setImageDialogVisible] = useState(false); // Trạng thái cho dialog xem ảnh
    const [selectedImage, setSelectedImage] = useState(null); // URL ảnh được chọn
    const [zoomLevel, setZoomLevel] = useState(1); // Mức zoom cho ảnh
    const toast = useRef(null);
    const fileUploadRef = useRef(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);

    function createEmptyProduct() {
        return {
            MaSanPham: null,
            TenSanPham: '',
            MoTa: '',
            Gia: 0,
            Anh: '',
            MaDanhMuc: '',
            SoLuongTon: 0,
        };
    }

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const fetchProducts = async () => {
        try {
            const response = await axios.get('http://localhost:3000/products/products');
            setProducts(response.data || []);
        } catch (error) {
            console.error('Error fetching products:', error);
            showToast('error', 'Lỗi', 'Không thể tải danh sách sản phẩm');
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await axios.get('http://localhost:3000/categories/categories');
            setCategories(response.data || []);
        } catch (error) {
            console.error('Error fetching categories:', error);
            showToast('error', 'Lỗi', 'Không thể tải danh sách danh mục');
        }
    };

    const categoryNameBodyTemplate = (rowData) => {
        const category = categories.find(cat => cat.MaDanhMuc === rowData.MaDanhMuc);
        return category ? category.TenDanhMuc : 'N/A';
    };

    const priceBodyTemplate = (rowData) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(rowData.Gia);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setProduct({ ...product, [name]: value });
        setErrors({ ...errors, [name]: '' });
    };

    const handleNumberChange = (e, name) => {
        setProduct({ ...product, [name]: e.value || 0 });
        setErrors({ ...errors, [name]: '' });
    };

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleCategoryChange = (e) => {
        const selectedMaDanhMuc = e.value;
        setProduct({
            ...product,
            MaDanhMuc: selectedMaDanhMuc,
        });
        setErrors({ ...errors, MaDanhMuc: '' });
    };

    const openAddDialog = () => {
        setProduct(createEmptyProduct());
        setIsEditMode(false);
        setDialogVisible(true);
        setErrors({});
        setSelectedFile(null);
        setPreviewImage(null);
        if (fileUploadRef.current) fileUploadRef.current.clear();
    };

    const openEditDialog = (selectedProduct) => {
        setProduct({ ...selectedProduct, Gia: parseFloat(selectedProduct.Gia) });
        setIsEditMode(true);
        setDialogVisible(true);
        setErrors({});
        setPreviewImage(selectedProduct.Anh || null);
        setSelectedFile(null);
        if (fileUploadRef.current) fileUploadRef.current.clear();
    };

    const saveProduct = async () => {
        if (validateForm()) {
            try {
                const formData = new FormData();
                if (isEditMode) {
                    formData.append('MaSanPham', product.MaSanPham);
                }
                formData.append('TenSanPham', product.TenSanPham);
                formData.append('MoTa', product.MoTa);
                formData.append('Gia', product.Gia);
                formData.append('MaDanhMuc', product.MaDanhMuc);
                formData.append('SoLuongTon', product.SoLuongTon);

                if (selectedFile) {
                    formData.append('Anh', selectedFile);
                } else if (isEditMode && product.Anh) {
                    formData.append('Anh', product.Anh);
                } else {
                    formData.append('Anh', 'null');
                }

                if (isEditMode) {
                    await axios.put(`http://localhost:3000/products/products/${product.MaSanPham}`, formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    showToast('success', 'Thành công', 'Sản phẩm đã được cập nhật');
                } else {
                    await axios.post('http://localhost:3000/products/products', formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    showToast('success', 'Thành công', 'Sản phẩm đã được thêm');
                }

                fetchProducts();
                setDialogVisible(false);
            } catch (error) {
                console.error('Error saving product:', error);
                showToast('error', 'Lỗi', 'Không thể lưu sản phẩm. Vui lòng kiểm tra lại thông tin và thử lại.');
            }
        }
    };

    const deleteProduct = (productToDelete) => {
        confirmDialog({
            message: `Bạn có chắc chắn muốn xóa sản phẩm "${productToDelete.TenSanPham}"?`,
            header: 'Xác nhận xóa',
            icon: 'pi pi-exclamation-triangle',
            accept: async () => {
                try {
                    await axios.delete(`http://localhost:3000/products/products/${productToDelete.MaSanPham}`);
                    fetchProducts();
                    showToast('success', 'Thành công', 'Sản phẩm đã bị xóa.');
                } catch (error) {
                    console.error('Lỗi khi xóa sản phẩm:', error);
                    showToast('error', 'Lỗi', 'Không thể xóa sản phẩm.');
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

        if (!product.TenSanPham || String(product.TenSanPham).trim() === '') {
            formErrors.TenSanPham = 'Tên sản phẩm không được để trống.';
            isValid = false;
        }

        if (!product.MoTa || String(product.MoTa).trim() === '') {
            formErrors.MoTa = 'Mô tả không được để trống.';
            isValid = false;
        }

        if (!product.MaDanhMuc || String(product.MaDanhMuc).trim() === '') {
            formErrors.MaDanhMuc = 'Danh mục không được để trống.';
            isValid = false;
        }

        if (product.SoLuongTon < 0) {
            formErrors.SoLuongTon = 'Số lượng tồn không được nhỏ hơn 0.';
            isValid = false;
        }

        if (product.Gia <= 0) {
            formErrors.Gia = 'Giá phải lớn hơn 0.';
            isValid = false;
        }

        if (!isEditMode && !selectedFile) {
            formErrors.Anh = 'Vui lòng chọn ảnh sản phẩm khi thêm mới.';
            isValid = false;
        }

        setErrors(formErrors);
        return isValid;
    };

    const actionTemplate = (rowData) => {
        return (
            <div>
                <Button icon="pi pi-pencil" className="p-button-rounded p-button-success mr-2" onClick={() => openEditDialog(rowData)} />
                <Button icon="pi pi-trash" className="p-button-rounded p-button-danger" onClick={() => deleteProduct(rowData)} />
            </div>
        );
    };

    const imageTemplate = (rowData) => {
        return rowData.Anh ? (
            <img
                src={rowData.Anh}
                alt={rowData.TenSanPham}
                style={{ width: '50px', height: '50px', objectFit: 'cover', cursor: 'pointer' }}
                onError={(e) => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/50'; }}
                onClick={() => {
                    setSelectedImage(rowData.Anh);
                    setZoomLevel(1); // Reset zoom khi mở ảnh
                    setImageDialogVisible(true);
                }}
            />
        ) : (
            <span>Không có ảnh</span>
        );
    };

    const rowNumberTemplate = (rowData, column) => {
        return column.rowIndex + 1;
    };

    const filteredProducts = products.filter(product =>
        product.TenSanPham.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (product.MaSanPham && product.MaSanPham.toString().toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const categoryOptionTemplate = (option) => {
        return (
            <div>
                {option.MaDanhMuc} - {option.TenDanhMuc}
            </div>
        );
    };

    const selectedCategoryTemplate = (option, props) => {
        if (option) {
            return (
                <div>
                    {option.MaDanhMuc} - {option.TenDanhMuc}
                </div>
            );
        }
        return <span>{props.placeholder}</span>;
    };

    // Hàm xử lý phóng to/thu nhỏ
    const zoomIn = () => {
        setZoomLevel(prev => Math.min(prev + 0.2, 3)); // Giới hạn zoom tối đa là 3x
    };

    const zoomOut = () => {
        setZoomLevel(prev => Math.max(prev - 0.2, 0.5)); // Giới hạn zoom tối thiểu là 0.5x
    };

    return (
        <div>
            <Toast ref={toast} />
            <ConfirmDialog />
            <h1>Quản lý Sản Phẩm</h1>
            <div className="flex justify-content-between align-items-center mb-3">
                <span className="p-input-icon-left">
                    <i className="pi pi-search" />
                    <InputText placeholder="Tìm kiếm sản phẩm..." value={searchTerm} onChange={handleSearchChange} />
                </span>
                <Button label="Thêm Sản Phẩm" icon="pi pi-plus" onClick={openAddDialog} />
            </div>

            <DataTable 
                value={filteredProducts} 
                responsiveLayout="scroll" 
                paginator 
                rows={10} 
                rowsPerPageOptions={[5, 10, 25]} 
                emptyMessage="Không có sản phẩm nào."
                >
                <Column 
                    header="STT" 
                    body={rowNumberTemplate} 
                    style={{ width: '50px', textAlign: 'center' }} // Căn giữa số thứ tự
                />
                <Column 
                    field="TenSanPham" 
                    header="Tên Sản Phẩm" 
                    sortable 
                    style={{ textAlign: 'left' }} // Căn trái tên sản phẩm
                />
                <Column 
                    field="MoTa" 
                    header="Mô Tả" 
                    sortable 
                    style={{ textAlign: 'left' }} // Căn trái mô tả
                />
                <Column 
                    field="TenDanhMuc" 
                    header="Tên Danh Mục" 
                    sortable 
                    body={categoryNameBodyTemplate} 
                    style={{ textAlign: 'left' }} // Căn trái tên danh mục
                />
                <Column 
                    field="SoLuongTon" 
                    header="Số Lượng Tồn" 
                    sortable 
                    style={{ textAlign: 'right' }} // Căn phải số lượng
                />
                <Column 
                    field="Gia" 
                    header="Giá" 
                    sortable 
                    body={priceBodyTemplate} 
                    style={{ textAlign: 'right' }} // Căn phải giá
                />
                <Column 
                    field="Anh" 
                    header="Ảnh" 
                    body={imageTemplate} 
                    style={{ textAlign: 'center' }} // Căn giữa ảnh
                />
                <Column 
                    header="Hành động" 
                    body={actionTemplate} 
                    style={{ width: '120px', textAlign: 'center' }} // Căn giữa hành động
                />
            </DataTable>

            <Dialog header={`${isEditMode ? 'Chỉnh sửa' : 'Thêm'} sản phẩm`} visible={dialogVisible} style={{ width: '50vw' }} onHide={() => setDialogVisible(false)} modal footer={
                <div>
                    <Button label="Hủy" icon="pi pi-times" onClick={() => setDialogVisible(false)} className="p-button-text" />
                    <Button label="Lưu" icon="pi pi-check" onClick={saveProduct} />
                </div>
            }>
                <div className="p-fluid">
                    {isEditMode && (
                        <div className="field">
                            <label htmlFor="MaSanPham">Mã Sản Phẩm</label>
                            <InputText id="MaSanPham" name="MaSanPham" value={product.MaSanPham} readOnly disabled />
                        </div>
                    )}
                    <div className="field">
                        <label htmlFor="TenSanPham">Tên Sản Phẩm</label>
                        <InputText id="TenSanPham" name="TenSanPham" value={product.TenSanPham} onChange={handleInputChange} className={errors.TenSanPham ? 'p-invalid' : ''} />
                        {errors.TenSanPham && <small className="p-error">{errors.TenSanPham}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="MoTa">Mô Tả</label>
                        <InputTextarea id="MoTa" name="MoTa" value={product.MoTa} onChange={handleInputChange} rows={3} cols={30} className={errors.MoTa ? 'p-invalid' : ''} />
                        {errors.MoTa && <small className="p-error">{errors.MoTa}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="MaDanhMuc">Danh Mục</label>
                        <Dropdown
                            id="MaDanhMuc"
                            name="MaDanhMuc"
                            value={product.MaDanhMuc}
                            options={categories}
                            onChange={handleCategoryChange}
                            optionLabel="TenDanhMuc"
                            optionValue="MaDanhMuc"
                            placeholder="Chọn danh mục"
                            className={errors.MaDanhMuc ? 'p-invalid' : ''}
                            itemTemplate={categoryOptionTemplate}
                            valueTemplate={selectedCategoryTemplate}
                        />
                        {errors.MaDanhMuc && <small className="p-error">{errors.MaDanhMuc}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="SoLuongTon">Số Lượng Tồn</label>
                        <InputNumber id="SoLuongTon" name="SoLuongTon" value={product.SoLuongTon} onValueChange={(e) => handleNumberChange(e, 'SoLuongTon')} min={0} className={errors.SoLuongTon ? 'p-invalid' : ''} />
                        {errors.SoLuongTon && <small className="p-error">{errors.SoLuongTon}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="Gia">Giá</label>
                        <InputNumber id="Gia" name="Gia" value={product.Gia} onValueChange={(e) => handleNumberChange(e, 'Gia')} mode="currency" currency="VND" locale="vi-VN" className={errors.Gia ? 'p-invalid' : ''} />
                        {errors.Gia && <small className="p-error">{errors.Gia}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="Anh">Ảnh Sản Phẩm</label>
                        <FileUpload
                            ref={fileUploadRef}
                            name="Anh"
                            accept="image/*"
                            maxFileSize={1000000}
                            mode="basic"
                            chooseLabel="Chọn ảnh"
                            auto={false}
                            onSelect={(e) => {
                                if (e.files && e.files.length > 0) {
                                    const file = e.files[0];
                                    setSelectedFile(file);
                                    setPreviewImage(URL.createObjectURL(file));
                                    setErrors({ ...errors, Anh: '' });
                                }
                            }}
                            onClear={() => {
                                setSelectedFile(null);
                                setPreviewImage(null);
                            }}
                        />
                        {previewImage && (
                            <div style={{ marginTop: '10px' }}>
                                <img src={previewImage} alt="Preview" style={{ width: '200px', height: '200px', objectFit: 'cover', marginTop: '10px', marginBottom: '10px' }} />
                            </div>
                        )}
                        {errors.Anh && <small className="p-error">{errors.Anh}</small>}
                    </div>
                </div>
            </Dialog>

            {/* Dialog để xem ảnh */}
            <Dialog
                header="Xem Ảnh Sản Phẩm"
                visible={imageDialogVisible}
                style={{ width: '50vw' }}
                onHide={() => {
                    setImageDialogVisible(false);
                    setZoomLevel(1); // Reset zoom khi đóng
                }}
                modal
                footer={
                    <div>
                        <Button label="Đóng" icon="pi pi-times" onClick={() => setImageDialogVisible(false)} className="p-button-text" />
                    </div>
                }
            >
                {selectedImage && (
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'auto' }}>
                        <img
                            src={selectedImage}
                            alt="Selected Product"
                            style={{
                                width: `${zoomLevel * 100}%`,
                                maxWidth: '90%',
                                objectFit: 'contain',
                            }}
                            onError={(e) => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/150'; }}
                        />
                    </div>
                )}
            </Dialog>
        </div>
    );
};

export default QuanLySanPham;