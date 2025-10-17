import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';

const DanhMuc = () => {
    const [categories, setCategories] = useState([]);
    const [category, setCategory] = useState(createEmptyCategory());
    const [dialogVisible, setDialogVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [errors, setErrors] = useState({});
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false); // Thêm trạng thái loading
    const toast = useRef(null);

    function createEmptyCategory() {
        return {
            MaDanhMuc: '',
            TenDanhMuc: '',
            MoTa: '',
        };
    }

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/categories/categories');
            setCategories(response.data || []); // API trả về mảng trực tiếp
        } catch (error) {
            console.error('Lỗi khi tải danh mục:', error);
            showToast('error', 'Lỗi', error.response?.data?.message || 'Không thể tải danh mục');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setCategory({ ...category, [name]: value ? String(value) : '' });
        setErrors({ ...errors, [name]: '' });
    };

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const openAddDialog = () => {
        setCategory(createEmptyCategory());
        setIsEditMode(false);
        setDialogVisible(true);
        setErrors({});
    };

    const openEditDialog = (selectedCategory) => {
        setCategory({ ...selectedCategory });
        setIsEditMode(true);
        setDialogVisible(true);
        setErrors({});
    };

    const saveCategory = async () => {
        if (validateForm()) {
            setLoading(true);
            try {
                if (isEditMode) {
                    await axios.put(`http://localhost:3000/categories/categories/${category.MaDanhMuc}`, category);
                    showToast('success', 'Thành công', 'Danh mục đã được cập nhật');
                } else {
                    await axios.post('http://localhost:3000/categories/categories', category);
                    showToast('success', 'Thành công', 'Danh mục đã được thêm');
                }
                fetchCategories();
                setDialogVisible(false);
            } catch (error) {
                console.error('Lỗi khi lưu danh mục:', error);
                showToast('error', 'Lỗi', error.response?.data?.message || 'Không thể lưu danh mục');
            } finally {
                setLoading(false);
            }
        }
    };

    const deleteCategory = (categoryToDelete) => {
        confirmDialog({
            message: `Bạn có chắc chắn muốn xóa danh mục "${categoryToDelete.TenDanhMuc}"?`,
            header: 'Xác nhận xóa',
            icon: 'pi pi-exclamation-triangle',
            accept: async () => {
                setLoading(true);
                try {
                    await axios.delete(`http://localhost:3000/categories/categories/${categoryToDelete.MaDanhMuc}`);
                    fetchCategories();
                    showToast('success', 'Thành công', 'Danh mục đã bị xóa.');
                } catch (error) {
                    console.error('Lỗi khi xóa danh mục:', error);
                    showToast('error', 'Lỗi', error.response?.data?.message || 'Không thể xóa danh mục.');
                } finally {
                    setLoading(false);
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

        if (!category.MaDanhMuc || String(category.MaDanhMuc).trim() === '') {
            formErrors.MaDanhMuc = 'Mã danh mục không được để trống.';
            isValid = false;
        }

        if (!category.TenDanhMuc || String(category.TenDanhMuc).trim() === '') {
            formErrors.TenDanhMuc = 'Tên danh mục không được để trống.';
            isValid = false;
        }

        // Kiểm tra tính duy nhất của MaDanhMuc khi thêm mới
        if (!isEditMode && categories.some(cat => cat.MaDanhMuc === category.MaDanhMuc)) {
            formErrors.MaDanhMuc = 'Mã danh mục đã tồn tại.';
            isValid = false;
        }

        setErrors(formErrors);
        return isValid;
    };

    const actionTemplate = (rowData) => {
        return (
            <div>
                <Button
                    icon="pi pi-pencil"
                    className="p-button-rounded p-button-success mr-2"
                    onClick={() => openEditDialog(rowData)}
                    disabled={loading}
                />
                <Button
                    icon="pi pi-trash"
                    className="p-button-rounded p-button-danger"
                    onClick={() => deleteCategory(rowData)}
                    disabled={loading}
                />
            </div>
        );
    };

    const rowNumberTemplate = (rowData, column) => {
        return column.rowIndex + 1; // Số thứ tự bắt đầu từ 1
    };

    const filteredCategories = categories.filter(category =>
        category.TenDanhMuc.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.MaDanhMuc.toString().toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div>
            <Toast ref={toast} />
            <ConfirmDialog />
            <h1>Quản lý Danh Mục</h1>
            <div className="flex justify-content-between align-items-center mb-3">
                <span className="p-input-icon-left">
                    <i className="pi pi-search" />
                    <InputText placeholder="Tìm kiếm danh mục..." value={searchTerm} onChange={handleSearchChange} />
                </span>
                <Button label="Thêm Danh mục" icon="pi pi-plus" onClick={openAddDialog} />
            </div>

            <DataTable
                value={filteredCategories}
                responsiveLayout="scroll"
                paginator
                rows={10}
                rowsPerPageOptions={[5, 10, 25]}
                emptyMessage="Không có danh mục nào."
                loading={loading}
                >
                <Column
                    header="Số Thứ Tự"
                    body={rowNumberTemplate}
                    style={{ width: '100px', textAlign: 'center' }} // Căn giữa số thứ tự
                />
                <Column
                    field="TenDanhMuc"
                    header="Tên Danh Mục"
                    sortable
                    style={{ textAlign: 'left' }} // Căn trái văn bản
                />
                <Column
                    field="MoTa"
                    header="Mô Tả"
                    style={{ textAlign: 'left' }} // Căn trái văn bản
                />
                <Column
                    header="Hành động"
                    body={actionTemplate}
                    style={{ textAlign: 'center' }} // Căn giữa nút hành động
                />
            </DataTable>

            <Dialog
                header={`${isEditMode ? 'Chỉnh sửa' : 'Thêm'} danh mục`}
                visible={dialogVisible}
                style={{ width: '50vw' }}
                onHide={() => setDialogVisible(false)}
                modal
                footer={
                    <div>
                        <Button
                            label="Hủy"
                            icon="pi pi-times"
                            onClick={() => setDialogVisible(false)}
                            className="p-button-text"
                            disabled={loading}
                        />
                        <Button
                            label="Lưu"
                            icon="pi pi-check"
                            onClick={saveCategory}
                            disabled={loading}
                        />
                    </div>
                }
            >
                <div className="p-fluid">
                    <div className="field">
                        <label htmlFor="MaDanhMuc">Mã Danh Mục</label>
                        <InputText
                            id="MaDanhMuc"
                            name="MaDanhMuc"
                            value={category.MaDanhMuc}
                            onChange={handleInputChange}
                            className={errors.MaDanhMuc ? 'p-invalid' : ''}
                            disabled={isEditMode} // Vô hiệu hóa khi chỉnh sửa
                        />
                        {errors.MaDanhMuc && <small className="p-error">{errors.MaDanhMuc}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="TenDanhMuc">Tên Danh Mục</label>
                        <InputText
                            id="TenDanhMuc"
                            name="TenDanhMuc"
                            value={category.TenDanhMuc}
                            onChange={handleInputChange}
                            className={errors.TenDanhMuc ? 'p-invalid' : ''}
                        />
                        {errors.TenDanhMuc && <small className="p-error">{errors.TenDanhMuc}</small>}
                    </div>
                    <div className="field">
                        <label htmlFor="MoTa">Mô Tả</label>
                        <InputTextarea
                            id="MoTa"
                            name="MoTa"
                            value={category.MoTa}
                            onChange={handleInputChange}
                            rows={3}
                        />
                    </div>
                </div>
            </Dialog>
        </div>
    );
};

export default DanhMuc;