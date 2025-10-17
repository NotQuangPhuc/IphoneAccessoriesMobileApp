import getConfig from 'next/config';
import React, { useContext, useEffect, useState } from 'react';
import AppMenuitem from './AppMenuitem';
import { LayoutContext } from './context/layoutcontext';
import { MenuProvider } from './context/menucontext';
import Link from 'next/link';
import { useRouter } from 'next/router';
// Xóa bỏ các import liên quan đến ConfirmDialog
// import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';

const AppMenu = () => {
    const { layoutConfig } = useContext(LayoutContext);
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

    // Xóa bỏ các hàm performLogout và confirmLogout

    const model = [
        {
            label: 'Trang chủ',
            items: [{ label: 'Dashboard', icon: 'pi pi-fw pi-home', to: '/' }]
        },
        {
            label: 'Quản lý',
            items: [
                { label: 'Người dùng', icon: 'pi pi-fw pi-users', to: '/uikit/nguoidung' },
                { label: 'Danh mục', icon: 'pi pi-fw pi-tags', to: '/uikit/danhmuc' },
                { label: 'Sản phẩm', icon: 'pi pi-fw pi-box', to: '/uikit/sanpham' },
                { label: 'Đánh giá', icon: 'pi pi-fw pi-star', to: '/uikit/danhgia' },
                { label: 'Khuyến mãi', icon: 'pi pi-fw pi-gift', to: '/uikit/khuyenmai' },
                { label: 'Đơn hàng', icon: 'pi pi-fw pi-shopping-cart', to: '/uikit/donhang' },
            ]
        },
        // Xóa bỏ mục "Tài khoản" với nút Đăng xuất
        // {
        //     label: 'Tài khoản',
        //     items: [
        //         {
        //             label: 'Đăng xuất',
        //             icon: 'pi pi-fw pi-sign-out',
        //             command: confirmLogout // Gọi hàm confirmLogout khi click
        //         }
        //     ]
        // }
    ];

    if (!isAuthenticated) {
        return null;
    }

    return (
        <MenuProvider>
            {/* Xóa bỏ ConfirmDialog component */}
            {/* <ConfirmDialog /> */}
            <ul className="layout-menu">
                {model.map((item, i) => {
                    return !item.seperator ? <AppMenuitem item={item} root={true} index={i} key={item.label} /> : <li className="menu-separator"></li>;
                })}
            </ul>
        </MenuProvider>
    );
};

export default AppMenu;