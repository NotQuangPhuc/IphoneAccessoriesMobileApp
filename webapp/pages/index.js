import getConfig from 'next/config';
import { Button } from 'primereact/button';
import { Chart } from 'primereact/chart';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Menu } from 'primereact/menu';
import { Dialog } from 'primereact/dialog';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { LayoutContext } from '../layout/context/layoutcontext';
import axios from 'axios';

const Dashboard = () => {
    const [totalOrders, setTotalOrders] = useState(0);
    const [totalRevenue, setTotalRevenue] = useState(0);
    const [totalUsers, setTotalUsers] = useState(0);
    const [totalReviews, setTotalReviews] = useState(0);
    const [recentProducts, setRecentProducts] = useState(null);
    const [bestSellingProducts, setBestSellingProducts] = useState([]);
    const [salesData, setSalesData] = useState({});
    const [notifications, setNotifications] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [visible, setVisible] = useState(false);
    const [categories, setCategories] = useState([]); // Thêm trạng thái cho danh mục
    const menu1 = useRef(null);
    const menu2 = useRef(null);
    const [lineOptions, setLineOptions] = useState(null);
    const { layoutConfig } = useContext(LayoutContext);
    const contextPath = getConfig().publicRuntimeConfig.contextPath;

    // --- Cấu hình chủ đề cho biểu đồ ---
    const applyLightTheme = () => {
        const lineOptions = {
            plugins: {
                legend: {
                    labels: {
                        color: '#495057'
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#495057'
                    },
                    grid: {
                        color: '#ebedef'
                    }
                },
                y: {
                    ticks: {
                        color: '#495057'
                    },
                    grid: {
                        color: '#ebedef'
                    }
                }
            }
        };
        setLineOptions(lineOptions);
    };

    const applyDarkTheme = () => {
        const lineOptions = {
            plugins: {
                legend: {
                    labels: {
                        color: '#ebedef'
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#ebedef'
                    },
                    grid: {
                        color: 'rgba(160, 167, 181, .3)'
                    }
                },
                y: {
                    ticks: {
                        color: '#ebedef'
                    },
                    grid: {
                        color: 'rgba(160, 167, 181, .3)'
                    }
                }
            }
        };
        setLineOptions(lineOptions);
    };

    // --- Fetch Data from APIs ---
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch danh mục
                const categoriesResponse = await axios.get('http://localhost:3000/categories/categories');
                const categoriesData = categoriesResponse.data || [];
                setCategories(categoriesData); // Lưu danh mục vào trạng thái

                // Fetch tổng đơn hàng
                const ordersResponse = await axios.get('http://localhost:3000/orders/orders');
                const orders = ordersResponse.data || [];
                setTotalOrders(orders.length);

                // Fetch tổng người dùng
                const usersResponse = await axios.get('http://localhost:3000/users/users');
                const users = usersResponse.data || [];
                setTotalUsers(users.length);

                // Fetch tổng đánh giá
                const reviewsResponse = await axios.get('http://localhost:3000/reviews/reviews');
                const reviews = reviewsResponse.data || [];
                setTotalReviews(reviews.length);

                // Fetch sản phẩm bán gần đây
                const productsResponse = await axios.get('http://localhost:3000/products/products');
                const products = productsResponse.data || [];
                setRecentProducts(products.slice(0, 5));

                // Fetch chi tiết đơn hàng
                const orderDetailsResponse = await axios.get('http://localhost:3000/orderdetails/orderdetails');
                const orderDetails = orderDetailsResponse.data || [];

                // Tính tổng doanh thu
                const revenue = orders.reduce((sum, order) => sum + parseFloat(order.TongTien || 0), 0);
                setTotalRevenue(revenue);

                // Tính toán dữ liệu cho biểu đồ doanh thu
                const monthlySales = calculateMonthlySales(orders);
                setSalesData(monthlySales);

                // Tính sản phẩm bán chạy
                const bestSellers = await calculateBestSellingProducts(orderDetails, products, categoriesData);
                setBestSellingProducts(bestSellers);

                // Lấy thông báo
                const latestOrders = orders.slice(0, 4).map(order => {
                    const user = users.find(u => String(u.MaNguoiDung) === String(order.MaNguoiDung));
                    return {
                        orderId: order.MaDonHang,
                        userName: user ? user.HoTen : 'Khách hàng ẩn danh',
                        totalAmount: parseFloat(order.TongTien || 0),
                        date: new Date(order.NgayDat).toLocaleDateString('vi-VN')
                    };
                });
                setNotifications(latestOrders);
            } catch (error) {
                console.error('Lỗi khi tải dữ liệu dashboard:', error);
            }
        };

        fetchData();
    }, []);

    useEffect(() => {
        if (layoutConfig.colorScheme === 'light') {
            applyLightTheme();
        } else {
            applyDarkTheme();
        }
    }, [layoutConfig.colorScheme]);

    // --- Hàm xử lý dữ liệu ---
    const calculateMonthlySales = (orders) => {
        const salesByMonth = {};
        const labels = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
        const currentYear = new Date().getFullYear();

        orders.forEach(order => {
            const orderDate = new Date(order.NgayDat);
            if (orderDate.getFullYear() === currentYear) {
                const month = orderDate.getMonth();
                if (!salesByMonth[month]) {
                    salesByMonth[month] = 0;
                }
                salesByMonth[month] += parseFloat(order.TongTien || 0);
            }
        });

        const data = labels.map((_, index) => salesByMonth[index] || 0);

        return {
            labels: labels,
            datasets: [
                {
                    label: `Doanh thu năm ${currentYear}`,
                    data: data,
                    fill: false,
                    backgroundColor: '#2f4860',
                    borderColor: '#2f4860',
                    tension: 0.4
                }
            ]
        };
    };

    const calculateBestSellingProducts = async (orderDetails, products, categories) => {
        const salesCount = {};
        orderDetails.forEach(detail => {
            const maSanPham = String(detail.MaSanPham);
            if (!salesCount[maSanPham]) {
                salesCount[maSanPham] = 0;
            }
            salesCount[maSanPham] += Number(detail.SoLuong || 0);
        });

        const sortedProducts = Object.entries(salesCount)
            .sort(([, countA], [, countB]) => countB - countA)
            .slice(0, 5);

        return sortedProducts.map(([maSanPham, totalSold]) => {
            const product = products.find(p => String(p.MaSanPham) === maSanPham);
            const category = product && product.MaDanhMuc 
                ? categories.find(c => String(c.MaDanhMuc) === String(product.MaDanhMuc))
                : null;
            return {
                maSanPham: maSanPham,
                tenSanPham: product ? product.TenSanPham : 'Sản phẩm không xác định',
                danhMuc: category ? category.TenDanhMuc : 'N/A',
                totalSold: totalSold,
                percentage: 0
            };
        });
    };

    const formatCurrency = (value) => {
        if (!value || isNaN(value)) return '0 đ';
        return Math.floor(value).toLocaleString('vi-VN') + ' đ';
    };

    const imageBodyTemplate = (rowData) => {
        return rowData.Anh ? (
            <img src={rowData.Anh} alt={rowData.TenSanPham} width="50" className="shadow-2" />
        ) : (
            <img src={`${contextPath}/demo/images/product/default.png`} alt="No Image" width="50" className="shadow-2" />
        );
    };

    // Hàm xử lý khi nhấn kính lúp
    const viewProductDetails = (rowData) => {
        setSelectedProduct(rowData);
        setVisible(true);
    };

    // Hàm lấy tên danh mục
    const getCategoryName = (maDanhMuc) => {
        const category = categories.find(c => String(c.MaDanhMuc) === String(maDanhMuc));
        return category ? category.TenDanhMuc : 'N/A';
    };

    return (
        <div className="grid">
            {/* Các ô số liệu tổng quan */}
            <div className="col-12 lg:col-6 xl:col-3">
                <div className="card mb-0">
                    <div className="flex justify-content-between mb-3">
                        <div>
                            <span className="block text-500 font-medium mb-3">Tổng Đơn Hàng</span>
                            <div className="text-900 font-medium text-xl">{totalOrders}</div>
                        </div>
                        <div className="flex align-items-center justify-content-center bg-blue-100 border-round" style={{ width: '2.5rem', height: '2.5rem' }}>
                            <i className="pi pi-shopping-cart text-blue-500 text-xl" />
                        </div>
                    </div>
                </div>
            </div>
            <div className="col-12 lg:col-6 xl:col-3">
                <div className="card mb-0">
                    <div className="flex justify-content-between mb-3">
                        <div>
                            <span className="block text-500 font-medium mb-3">Tổng Doanh Thu</span>
                            <div className="text-900 font-medium text-xl">{formatCurrency(totalRevenue)}</div>
                        </div>
                        <div className="flex align-items-center justify-content-center bg-orange-100 border-round" style={{ width: '2.5rem', height: '2.5rem' }}>
                            <i className="pi pi-dollar text-orange-500 text-xl" />
                        </div>
                    </div>
                </div>
            </div>
            <div className="col-12 lg:col-6 xl:col-3">
                <div className="card mb-0">
                    <div className="flex justify-content-between mb-3">
                        <div>
                            <span className="block text-500 font-medium mb-3">Tổng Người Dùng</span>
                            <div className="text-900 font-medium text-xl">{totalUsers}</div>
                        </div>
                        <div className="flex align-items-center justify-content-center bg-cyan-100 border-round" style={{ width: '2.5rem', height: '2.5rem' }}>
                            <i className="pi pi-users text-cyan-500 text-xl" />
                        </div>
                    </div>
                </div>
            </div>
            <div className="col-12 lg:col-6 xl:col-3">
                <div className="card mb-0">
                    <div className="flex justify-content-between mb-3">
                        <div>
                            <span className="block text-500 font-medium mb-3">Tổng Đánh Giá</span>
                            <div className="text-900 font-medium text-xl">{totalReviews}</div>
                        </div>
                        <div className="flex align-items-center justify-content-center bg-purple-100 border-round" style={{ width: '2.5rem', height: '2.5rem' }}>
                            <i className="pi pi-comment text-purple-500 text-xl" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Bảng sản phẩm bán gần đây */}
            <div className="col-12 xl:col-6">
                <div className="card">
                    <h5>Sản phẩm gần đây</h5>
                    <DataTable value={recentProducts} rows={5} paginator responsiveLayout="scroll" emptyMessage="Không có sản phẩm gần đây nào.">
                        <Column header="Ảnh" body={imageBodyTemplate} />
                        <Column field="TenSanPham" header="Tên Sản Phẩm" sortable style={{ width: '35%' }} />
                        <Column field="Gia" header="Giá" sortable style={{ width: '35%' }} body={(data) => formatCurrency(data.Gia)} />
                        <Column
                            header="Xem"
                            style={{ width: '15%' }}
                            body={(rowData) => (
                                <Button
                                    icon="pi pi-search"
                                    type="button"
                                    className="p-button-text"
                                    onClick={() => viewProductDetails(rowData)}
                                />
                            )}
                        />
                    </DataTable>
                </div>

                {/* Dialog hiển thị chi tiết sản phẩm */}
                <Dialog
                    header="Chi tiết sản phẩm"
                    visible={visible}
                    style={{ width: '50vw' }}
                    onHide={() => setVisible(false)}
                >
                    {selectedProduct && (
                        <div className="p-fluid">
                            <div className="field">
                                <label className="font-bold">Tên Sản Phẩm</label>
                                <p>{selectedProduct.TenSanPham || 'N/A'}</p>
                            </div>
                            <div className="field">
                                <label className="font-bold">Danh Mục</label>
                                <p>{getCategoryName(selectedProduct.MaDanhMuc)}</p>
                            </div>
                            <div className="field">
                                <label className="font-bold">Mô Tả</label>
                                <p>{selectedProduct.MoTa || 'Không có mô tả'}</p>
                            </div>
                            <div className="field">
                                <label className="font-bold">Giá</label>
                                <p>{formatCurrency(selectedProduct.Gia)}</p>
                            </div>
                            <div className="field">
                                <label className="font-bold">Ảnh</label>
                                <div>
                                    <img
                                        src={selectedProduct.Anh || `${contextPath}/demo/images/product/default.png`}
                                        alt={selectedProduct.TenSanPham}
                                        width="100"
                                        className="shadow-2"
                                    />
                                </div>
                            </div>
                            <div className="field">
                                <label className="font-bold">Số Lượng Tồn</label>
                                <p>{selectedProduct.SoLuongTon || 0}</p>
                            </div>
                        </div>
                    )}
                </Dialog>

                {/* Sản phẩm bán chạy */}
                <div className="card">
                    <div className="flex justify-content-between align-items-center mb-5">
                        <h5>Sản phẩm bán chạy nhất</h5>
                        <div>
                            <Button type="button" icon="pi pi-ellipsis-v" className="p-button-rounded p-button-text p-button-plain" onClick={(event) => menu1.current.toggle(event)} />
                            <Menu
                                ref={menu1}
                                popup
                                model={[
                                    { label: 'Refresh', icon: 'pi pi-fw pi-refresh' }
                                ]}
                            />
                        </div>
                    </div>
                    <ul className="list-none p-0 m-0">
                        {bestSellingProducts.length > 0 ? (
                            bestSellingProducts.map((item, index) => (
                                <li key={index} className="flex flex-column md:flex-row md:align-items-center md:justify-content-between mb-4">
                                    <div>
                                        <span className="text-900 font-medium mr-2 mb-1 md:mb-0">{item.tenSanPham}</span>
                                        <div className="mt-1 text-600">{item.danhMuc}</div>
                                    </div>
                                    <div className="mt-2 md:mt-0 flex align-items-center">
                                        <span className="text-blue-500 ml-3 font-medium">Đã bán: {item.totalSold}</span>
                                    </div>
                                </li>
                            ))
                        ) : (
                            <li>Không có sản phẩm bán chạy nào để hiển thị.</li>
                        )}
                    </ul>
                </div>
            </div>

            {/* Biểu đồ doanh thu & Thông báo */}
            <div className="col-12 xl:col-6">
                <div className="card">
                    <h5>Tổng quan Doanh Thu</h5>
                    {salesData && salesData.labels && salesData.labels.length > 0 ? (
                         <Chart type="line" data={salesData} options={lineOptions} />
                    ) : (
                        <p>Không có dữ liệu doanh thu để hiển thị biểu đồ.</p>
                    )}
                </div>

                <div className="card">
                    <div className="flex align-items-center justify-content-between mb-4">
                        <h5>Thông báo Hoạt động gần đây</h5>
                        <div>
                            <Button type="button" icon="pi pi-ellipsis-v" className="p-button-rounded p-button-text p-button-plain" onClick={(event) => menu2.current.toggle(event)} />
                            <Menu
                                ref={menu2}
                                popup
                                model={[
                                    { label: 'Refresh', icon: 'pi pi-fw pi-refresh' }
                                ]}
                            />
                        </div>
                    </div>

                    <span className="block text-600 font-medium mb-3">HÔM NAY / GẦN ĐÂY</span>
                    <ul className="p-0 mx-0 mt-0 mb-4 list-none">
                        {notifications.length > 0 ? (
                            notifications.map((notif, index) => (
                                <li key={index} className="flex align-items-center py-2 border-bottom-1 surface-border">
                                    <div className="w-3rem h-3rem flex align-items-center justify-content-center bg-blue-100 border-circle mr-3 flex-shrink-0">
                                        <i className="pi pi-dollar text-xl text-blue-500" />
                                    </div>
                                    <span className="text-900 line-height-3">
                                        {notif.userName}
                                        <span className="text-700">
                                            {' '}
                                            đã đặt một đơn hàng mới trị giá <span className="text-blue-500">{formatCurrency(notif.totalAmount)}</span>
                                        </span>
                                    </span>
                                </li>
                            ))
                        ) : (
                            <li>Không có thông báo hoạt động gần đây.</li>
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;