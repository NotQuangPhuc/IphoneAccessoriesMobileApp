import getConfig from 'next/config';
import Link from 'next/link';
import Router, { useRouter } from 'next/router';
import { classNames } from 'primereact/utils';
import React, { forwardRef, useContext, useImperativeHandle, useRef, useEffect, useState } from 'react';
import { LayoutContext } from './context/layoutcontext';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog'; // Import ConfirmDialog

const AppTopbar = forwardRef((props, ref) => {
    const { layoutConfig, layoutState, onMenuToggle, showProfileSidebar } = useContext(LayoutContext);
    const menubuttonRef = useRef(null);
    const topbarmenuRef = useRef(null);
    const topbarmenubuttonRef = useRef(null);
    const contextPath = getConfig().publicRuntimeConfig.contextPath;
    const router = useRouter();

    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const user = localStorage.getItem('user');
        if (user) {
            setIsAuthenticated(true);
        } else {
            router.push('/auth/login');
        }
    }, [router]);

    // Hàm xử lý logic đăng xuất thực tế
    const performLogout = () => {
        localStorage.removeItem('user');
        setIsAuthenticated(false);
        router.push('/auth/login');
    };

    // Hàm hiển thị hộp thoại xác nhận
    const confirmLogout = () => {
        confirmDialog({
            message: 'Bạn có chắc chắn muốn đăng xuất?',
            header: 'Xác nhận Đăng xuất',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Đăng xuất',
            rejectLabel: 'Hủy',
            accept: () => performLogout(), // Nếu người dùng chấp nhận, gọi hàm performLogout
            reject: () => {
                // Tùy chọn: hành động khi người dùng hủy
            }
        });
    };

    useImperativeHandle(ref, () => ({
        menubutton: menubuttonRef.current,
        topbarmenu: topbarmenuRef.current,
        topbarmenubutton: topbarmenubuttonRef.current
    }));

    return (
        <div className="layout-topbar">
            {/* Đặt ConfirmDialog component ở đây để nó có thể được sử dụng */}
            <ConfirmDialog />

            <Link href="/">
                <a className="layout-topbar-logo">
                    <>
                        <img src={`${contextPath}/layout/images/logo-${layoutConfig.colorScheme !== 'light' ? 'white' : 'dark'}.png`} width="40px" height={'40px'} widt={'true'} alt="logo" />
                        <span>DQP Store</span>
                    </>
                </a>
            </Link>

            <button ref={menubuttonRef} type="button" className="p-link layout-menu-button layout-topbar-button" onClick={onMenuToggle}>
                <i className="pi pi-bars" />
            </button>

            <button ref={topbarmenubuttonRef} type="button" className="p-link layout-topbar-menu-button layout-topbar-button" onClick={showProfileSidebar}>
                <i className="pi pi-ellipsis-v" />
            </button>

            <div ref={topbarmenuRef} className={classNames('layout-topbar-menu', { 'layout-topbar-menu-mobile-active': layoutState.profileSidebarVisible })}>
                {/* Nút cài đặt */}
                <Link href="/documentation">
                    <button type="button" className="p-link layout-topbar-button">
                        <i className="pi pi-cog"></i>
                        <span>Settings</span>
                    </button>
                </Link>

                {/* Nút Đăng xuất */}
                {isAuthenticated && ( // Chỉ hiển thị nếu người dùng đã đăng nhập
                    <button type="button" className="p-link layout-topbar-button" onClick={confirmLogout}>
                        <i className="pi pi-sign-out"></i>
                        <span>Đăng xuất</span>
                    </button>
                )}
            </div>
        </div>
    );
});

export default AppTopbar;