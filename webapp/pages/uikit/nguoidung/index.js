import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Toast } from 'primereact/toast';

const QuanLyNguoiDung = () => {
    const [users, setUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const toast = useRef(null);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/users/users');
            // Lọc người dùng có QuyenHan là 'user'
            const filteredUsers = response.data.filter(user => user.QuyenHan?.toLowerCase() === 'user') || [];
            setUsers(filteredUsers);
        } catch (error) {
            console.error('Lỗi khi tải người dùng:', error);
            showToast('error', 'Lỗi', error.response?.data?.message || 'Không thể tải danh sách người dùng');
        } finally {
            setLoading(false);
        }
    };

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const showToast = (severity, summary, detail) => {
        toast.current.show({ severity, summary, detail, life: 3000 });
    };

    const rowNumberTemplate = (rowData, column) => {
        return column.rowIndex + 1;
    };

    // Lọc người dùng dựa trên tìm kiếm
    const filteredUsers = users.filter(user =>
        (user.HoTen?.toLowerCase().includes(searchTerm.toLowerCase()) || '') ||
        (user.Email?.toLowerCase().includes(searchTerm.toLowerCase()) || '') ||
        (user.MaNguoiDung && user.MaNguoiDung.toString().toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div>
            <Toast ref={toast} />
            <h1>Quản lý Người Dùng</h1>
            <div className="flex justify-content-between align-items-center mb-3">
                <span className="p-input-icon-left">
                    <i className="pi pi-search" />
                    <InputText placeholder="Tìm kiếm người dùng..." value={searchTerm} onChange={handleSearchChange} />
                </span>
            </div>

            <DataTable
                value={filteredUsers}
                responsiveLayout="scroll"
                paginator
                rows={10}
                rowsPerPageOptions={[5, 10, 25]}
                emptyMessage="Không có người dùng nào"
                loading={loading}
                >
                <Column
                    header="Số Thứ Tự"
                    body={rowNumberTemplate}
                    style={{ width: '100px', textAlign: 'center' }} // Căn giữa số thứ tự
                />
                <Column
                    field="HoTen"
                    header="Họ và Tên"
                    sortable
                    style={{ textAlign: 'left' }} // Căn trái họ tên
                />
                <Column
                    field="Email"
                    header="Email"
                    sortable
                    style={{ textAlign: 'left' }} // Căn trái email
                />
                <Column
                    field="SoDienThoai"
                    header="Số Điện Thoại"
                    sortable
                    style={{ textAlign: 'center' }}
                />
            </DataTable>
        </div>
    );
};

export default QuanLyNguoiDung;