import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { useRouter } from 'next/router';
import { Password } from 'primereact/password'; // Import Password component

const AccountInfo = () => {
    const [user, setUser] = useState(null);
    const [maNguoiDung, setMaNguoiDung] = useState('');
    const [hoTen, setHoTen] = useState('');
    const [email, setEmail] = useState('');
    const [soDienThoai, setSoDienThoai] = useState('');
    
    // State cho chức năng đổi mật khẩu
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [passwordChangeLoading, setPasswordChangeLoading] = useState(false); // Loading riêng cho đổi mật khẩu
    
    const [message, setMessage] = useState(null);
    const [passwordMessage, setPasswordMessage] = useState(null); // Message riêng cho đổi mật khẩu

    const toast = useRef(null);
    const router = useRouter();

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            setMaNguoiDung(parsedUser.MaNguoiDung || '');
            setHoTen(parsedUser.HoTen || '');
            setEmail(parsedUser.Email || '');
            setSoDienThoai(parsedUser.SoDienThoai || '');
        } else {
            router.push('/auth/login');
        }
    }, [router]);

    const handleSaveChanges = async () => {
        setLoading(true);
        setMessage(null);

        const updatedUser = {
            ...user,
            HoTen: hoTen,
            Email: email,
            SoDienThoai: soDienThoai,
        };

        try {
            const response = await axios.put(`http://localhost:3000/users/users/${maNguoiDung}`, {
                HoTen: updatedUser.HoTen,
                Email: updatedUser.Email,
                SoDienThoai: updatedUser.SoDienThoai,
            });

            localStorage.setItem('user', JSON.stringify(updatedUser));
            setUser(updatedUser);

            toast.current.show({
                severity: 'success',
                summary: 'Thành công',
                detail: response.data.message || 'Thông tin tài khoản đã được cập nhật!',
                life: 3000
            });
        } catch (error) {
            console.error('Lỗi khi cập nhật thông tin:', error);
            setMessage({ severity: 'error', text: error.response?.data?.message || 'Có lỗi xảy ra khi cập nhật thông tin. Vui lòng thử lại.' });
            toast.current.show({
                severity: 'error',
                summary: 'Lỗi',
                detail: error.response?.data?.message || 'Không thể cập nhật thông tin tài khoản.',
                life: 3000
            });
        } finally {
            setLoading(false);
        }
    };

    const handleChangePassword = async () => {
        setPasswordChangeLoading(true);
        setPasswordMessage(null);

        // Kiểm tra các trường đầu vào
        if (!oldPassword || !newPassword || !confirmNewPassword) {
            setPasswordMessage({ severity: 'error', text: 'Vui lòng nhập đầy đủ các trường mật khẩu.' });
            setPasswordChangeLoading(false);
            return;
        }

        if (newPassword !== confirmNewPassword) {
            setPasswordMessage({ severity: 'error', text: 'Mật khẩu mới và xác nhận mật khẩu không khớp.' });
            setPasswordChangeLoading(false);
            return;
        }

        if (newPassword.length < 4) {
            setPasswordMessage({ severity: 'error', text: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
            setPasswordChangeLoading(false);
            return;
        }

        try {
            // Bước 1: Xác minh mật khẩu cũ bằng cách gọi endpoint /login
            const loginResponse = await axios.post('http://localhost:3000/users/login', {
                email: user.Email,
                matKhau: oldPassword,
            });

            if (loginResponse.status !== 200) {
                throw new Error('Mật khẩu cũ không đúng.');
            }

            // Bước 2: Nếu mật khẩu cũ đúng, cập nhật mật khẩu mới bằng endpoint PUT /users/:id
            const updateResponse = await axios.put(`http://localhost:3000/users/users/${maNguoiDung}`, {
                MatKhau: newPassword, // Chỉ cập nhật trường mật khẩu
            });

            toast.current.show({
                severity: 'success',
                summary: 'Thành công',
                detail: updateResponse.data.message || 'Mật khẩu đã được thay đổi thành công!',
                life: 3000,
            });

            // Reset các trường mật khẩu
            setOldPassword('');
            setNewPassword('');
            setConfirmNewPassword('');
        } catch (error) {
            console.error('Lỗi khi đổi mật khẩu:', error);
            setPasswordMessage({
                severity: 'error',
                text: error.response?.data?.message || error.message || 'Có lỗi xảy ra khi đổi mật khẩu. Vui lòng thử lại.',
            });
            toast.current.show({
                severity: 'error',
                summary: 'Lỗi',
                detail: error.response?.data?.message || error.message || 'Không thể đổi mật khẩu.',
                life: 3000,
            });
        } finally {
            setPasswordChangeLoading(false);
        }
    };

    if (!user) {
        return (
            <div className="grid">
                <div className="col-12">
                    <div className="card">
                        <p>Đang tải thông tin tài khoản hoặc bạn chưa đăng nhập...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="grid">
            <div className="col-12">
                <div className="card">
                    <Toast ref={toast} />
                    <h4>Thông tin tài khoản</h4>
                    <p>Quản lý thông tin hồ sơ của bạn.</p>

                    {message && <Message severity={message.severity} text={message.text} className="w-full mb-3" />}

                    <div className="p-fluid formgrid grid">
                        <div className="field col-12 md:col-6">
                            <label htmlFor="hoTen">Họ và Tên</label>
                            <InputText id="hoTen" type="text" value={hoTen} onChange={(e) => setHoTen(e.target.value)} />
                        </div>

                        <div className="field col-12 md:col-6">
                            <label htmlFor="email">Email</label>
                            <InputText id="email" type="text" value={email} onChange={(e) => setEmail(e.target.value)} />
                        </div>

                        <div className="field col-12 md:col-6">
                            <label htmlFor="soDienThoai">Số Điện Thoại</label>
                            <InputText id="soDienThoai" type="text" value={soDienThoai} onChange={(e) => setSoDienThoai(e.target.value)} />
                        </div>

                        {user.QuyenHan && (
                            <div className="field col-12 md:col-6">
                                <label htmlFor="QuyenHan">Quyền hạn</label>
                                <InputText id="QuyenHan" type="text" value={user.QuyenHan || 'Người dùng'} disabled />
                            </div>
                        )}

                        <div className="col-12">
                            <Button
                                label="Lưu thay đổi"
                                icon="pi pi-check"
                                onClick={handleSaveChanges}
                                loading={loading}
                                className="mt-3"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Phần đổi mật khẩu */}
            <div className="col-12">
                <div className="card">
                    <h4>Đổi mật khẩu</h4>
                    <p>Để đổi mật khẩu, vui lòng nhập mật khẩu cũ và mật khẩu mới của bạn.</p>

                    {passwordMessage && <Message severity={passwordMessage.severity} text={passwordMessage.text} className="w-full mb-3" />}

                    <div className="p-fluid formgrid grid">
                        <div className="field col-12 md:col-6">
                            <label htmlFor="oldPassword">Mật khẩu cũ</label>
                            <Password 
                                id="oldPassword" 
                                value={oldPassword} 
                                onChange={(e) => setOldPassword(e.target.value)} 
                                toggleMask 
                                feedback={false} // Không cần feedback cho mật khẩu cũ
                            />
                        </div>

                        <div className="field col-12 md:col-6">
                            <label htmlFor="newPassword">Mật khẩu mới</label>
                            <Password 
                                id="newPassword" 
                                value={newPassword} 
                                onChange={(e) => setNewPassword(e.target.value)} 
                                toggleMask 
                                feedback={true} // Bật feedback cho mật khẩu mới
                                placeholder="Nhập mật khẩu mới"
                            />
                        </div>

                        <div className="field col-12 md:col-6">
                            <label htmlFor="confirmNewPassword">Xác nhận mật khẩu mới</label>
                            <Password 
                                id="confirmNewPassword" 
                                value={confirmNewPassword} 
                                onChange={(e) => setConfirmNewPassword(e.target.value)} 
                                toggleMask 
                                feedback={false} // Không cần feedback cho xác nhận
                                placeholder="Xác nhận mật khẩu mới"
                            />
                        </div>

                        <div className="col-12">
                            <Button
                                label="Đổi mật khẩu"
                                icon="pi pi-key"
                                onClick={handleChangePassword}
                                loading={passwordChangeLoading}
                                className="mt-3 p-button-warning" // Đổi màu nút cho dễ phân biệt
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AccountInfo;