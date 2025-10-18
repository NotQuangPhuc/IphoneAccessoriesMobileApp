import getConfig from 'next/config';
import { Button } from 'primereact/button';
import { Chart } from 'primereact/chart';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Menu } from 'primereact/menu';
import { Dialog } from 'primereact/dialog';
import { Calendar } from 'primereact/calendar'; // Import Calendar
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
    const [categories, setCategories] = useState([]);
    const menu1 = useRef(null);
    const menu2 = useRef(null);
    const [lineOptions, setLineOptions] = useState(null);
    const { layoutConfig } = useContext(LayoutContext);
    const contextPath = getConfig().publicRuntimeConfig.contextPath;

    // --- State cho chức năng lọc doanh thu ---
    const [startDate, setStartDate] = useState(null); // Ngày bắt đầu
    const [endDate, setEndDate] = useState(null);     // Ngày kết thúc
    const [selectedMonthDate, setSelectedMonthDate] = useState(null); // Đối tượng Date cho tháng được chọn (bao gồm cả năm)
    const [allOrders, setAllOrders] = useState([]); // Lưu trữ tất cả đơn hàng để lọc
    const [allUsers, setAllUsers] = useState([]); // Lưu trữ tất cả người dùng
    const [allProducts, setAllProducts] = useState([]); // Lưu trữ tất cả sản phẩm
    const [allOrderDetails, setAllOrderDetails] = useState([]); // Lưu trữ tất cả chi tiết đơn hàng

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

    // --- Hàm xử lý dữ liệu ---
    // Cập nhật các chỉ số dashboard dựa trên tập hợp đơn hàng đã lọc
    const updateDashboardData = (ordersToProcess, usersData, productsData, categoriesData, currentSelectedMonthDate) => {
        // Cập nhật tổng đơn hàng
        setTotalOrders(ordersToProcess.length);

        // Cập nhật tổng doanh thu
        const revenue = ordersToProcess.reduce((sum, order) => sum + parseFloat(order.TongTien || 0), 0);
        setTotalRevenue(revenue);

        // Tính toán dữ liệu cho biểu đồ doanh thu
        setSalesData(calculateSalesDataForChart(ordersToProcess, startDate, endDate, currentSelectedMonthDate));

        // Lấy thông báo từ các đơn hàng đã lọc
        const latestOrders = ordersToProcess.slice(0, 4).map(order => {
            const user = usersData.find(u => String(u.MaNguoiDung) === String(order.MaNguoiDung));
            return {
                orderId: order.MaDonHang,
                userName: user ? user.HoTen : 'Khách hàng ẩn danh',
                totalAmount: parseFloat(order.TongTien || 0),
                date: new Date(order.NgayDat).toLocaleDateString('vi-VN')
            };
        });
        setNotifications(latestOrders);

        // Cập nhật sản phẩm bán chạy (có thể cần điều chỉnh để lọc theo ngày nếu muốn)
        // Hiện tại, dùng tất cả orderDetails để tính sp bán chạy, không theo bộ lọc ngày/tháng
        // Nếu muốn lọc best selling theo ngày/tháng, cần filter allOrderDetails dựa vào orderIDs trong ordersToProcess
        const filteredOrderDetailIds = new Set(ordersToProcess.map(order => order.MaDonHang));
        const filteredOrderDetails = allOrderDetails.filter(detail => filteredOrderDetailIds.has(detail.MaDonHang));
        calculateBestSellingProducts(filteredOrderDetails, productsData, categoriesData).then(setBestSellingProducts);
    };

    // Hàm tính toán dữ liệu cho biểu đồ (linh hoạt theo bộ lọc)
    const calculateSalesDataForChart = (orders, start, end, monthDate) => { // Thay đổi tham số `month` thành `monthDate`
        const datasets = [{
            label: 'Doanh thu',
            data: [],
            fill: false,
            backgroundColor: '#2f4860',
            borderColor: '#2f4860',
            tension: 0.4
        }];
        let labels = [];

        if (monthDate) { // Lọc theo tháng: hiển thị doanh thu theo tuần/ngày trong tháng
            const targetMonth = monthDate.getMonth(); // Lấy tháng từ đối tượng Date
            const targetYear = monthDate.getFullYear(); // Lấy năm từ đối tượng Date
            const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
            labels = Array.from({ length: daysInMonth }, (_, i) => `${i + 1}`); // Labels từ 1 đến 30/31
            const dailySales = Array(daysInMonth).fill(0);

            orders.forEach(order => {
                const orderDate = new Date(order.NgayDat);
                // So sánh cả tháng và năm
                if (orderDate.getMonth() === targetMonth && orderDate.getFullYear() === targetYear) {
                    const day = orderDate.getDate();
                    dailySales[day - 1] += parseFloat(order.TongTien || 0);
                }
            });
            datasets[0].data = dailySales;
            datasets[0].label = `Doanh thu tháng ${targetMonth + 1}/${targetYear}`;

        } else if (start && end) { // Lọc theo khoảng ngày: hiển thị doanh thu theo tháng hoặc theo ngày
            const timeDiff = Math.abs(end.getTime() - start.getTime());
            const diffDays = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

            if (diffDays <= 31) { // Khoảng thời gian nhỏ (1 tháng trở xuống): hiển thị theo ngày
                labels = [];
                const currentDate = new Date(start);
                currentDate.setHours(0, 0, 0, 0); // Đảm bảo chỉ so sánh ngày
                const salesByDate = {};
                const tempLabels = [];

                while (currentDate <= end) {
                    const dateString = currentDate.toLocaleDateString('en-CA'); // YYYY-MM-DD
                    tempLabels.push(new Date(currentDate)); // Lưu đối tượng Date để dễ dàng định dạng sau
                    salesByDate[dateString] = 0;
                    currentDate.setDate(currentDate.getDate() + 1);
                }
                labels = tempLabels.map(date => date.toLocaleDateString('vi-VN'));

                orders.forEach(order => {
                    const orderDate = new Date(order.NgayDat);
                    // Điều chỉnh orderDate để bỏ qua phần giờ, phút, giây, mili giây khi so sánh
                    const orderDateOnly = new Date(orderDate.getFullYear(), orderDate.getMonth(), orderDate.getDate());
                    if (orderDateOnly >= start && orderDateOnly <= end) {
                        const dateString = orderDateOnly.toLocaleDateString('en-CA');
                        salesByDate[dateString] += parseFloat(order.TongTien || 0);
                    }
                });
                // Sửa lỗi mapping data: cần dùng dateString từ tempLabels để lấy đúng dữ liệu
                datasets[0].data = tempLabels.map(date => salesByDate[date.toLocaleDateString('en-CA')] || 0);
                datasets[0].label = `Doanh thu từ ${start.toLocaleDateString('vi-VN')} đến ${end.toLocaleDateString('vi-VN')}`;

            } else { // Khoảng thời gian lớn hơn 1 tháng: hiển thị theo tháng
                const monthlySales = {};
                labels = [];
                const startMonth = start.getMonth();
                const startYear = start.getFullYear();
                const endMonth = end.getMonth();
                const endYear = end.getFullYear();

                let currentMonth = startMonth;
                let currentYear = startYear;
                while (currentYear < endYear || (currentYear === endYear && currentMonth <= endMonth)) {
                    labels.push(`Tháng ${currentMonth + 1}/${currentYear}`);
                    monthlySales[`${currentMonth}/${currentYear}`] = 0;
                    currentMonth++;
                    if (currentMonth > 11) {
                        currentMonth = 0;
                        currentYear++;
                    }
                }

                orders.forEach(order => {
                    const orderDate = new Date(order.NgayDat);
                    if (orderDate >= start && orderDate <= end) {
                        const monthKey = `${orderDate.getMonth()}/${orderDate.getFullYear()}`;
                        monthlySales[monthKey] += parseFloat(order.TongTien || 0);
                    }
                });
                datasets[0].data = labels.map(label => {
                    const [monthStr, yearStr] = label.replace('Tháng ', '').split('/');
                    return monthlySales[`${parseInt(monthStr) - 1}/${yearStr}`] || 0;
                });
                datasets[0].label = `Doanh thu từ ${start.toLocaleDateString('vi-VN')} đến ${end.toLocaleDateString('vi-VN')}`;
            }

        } else { // Mặc định: hiển thị doanh thu 12 tháng của năm hiện tại
            const currentYear = new Date().getFullYear();
            labels = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
            const monthlySales = Array(12).fill(0);

            orders.forEach(order => {
                const orderDate = new Date(order.NgayDat);
                if (orderDate.getFullYear() === currentYear) {
                    const month = orderDate.getMonth();
                    monthlySales[month] += parseFloat(order.TongTien || 0);
                }
            });
            datasets[0].data = monthlySales;
            datasets[0].label = `Doanh thu năm ${currentYear}`;
        }

        return { labels, datasets };
    };

    const calculateBestSellingProducts = async (orderDetailsToProcess, productsData, categoriesData) => {
        const salesCount = {};
        orderDetailsToProcess.forEach(detail => {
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
            const product = productsData.find(p => String(p.MaSanPham) === maSanPham);
            const category = product && product.MaDanhMuc
                ? categoriesData.find(c => String(c.MaDanhMuc) === String(product.MaDanhMuc))
                : null;
            return {
                maSanPham: maSanPham,
                tenSanPham: product ? product.TenSanPham : 'Sản phẩm không xác định',
                danhMuc: category ? category.TenDanhMuc : 'N/A',
                totalSold: totalSold,
                percentage: 0 // Có thể tính toán thêm phần trăm nếu muốn
            };
        });
    };

    // --- Fetch Data from APIs ---
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch danh mục
                const categoriesResponse = await axios.get('http://localhost:3000/categories/categories');
                const categoriesData = categoriesResponse.data || [];
                setCategories(categoriesData);

                // Fetch tổng đơn hàng và lưu vào allOrders
                const ordersResponse = await axios.get('http://localhost:3000/orders/orders');
                const fetchedOrders = ordersResponse.data || [];
                setAllOrders(fetchedOrders);

                // Fetch tổng người dùng
                const usersResponse = await axios.get('http://localhost:3000/users/users');
                const fetchedUsers = usersResponse.data || [];
                setAllUsers(fetchedUsers);
                setTotalUsers(fetchedUsers.length); // Cập nhật tổng người dùng ban đầu

                // Fetch tổng đánh giá
                const reviewsResponse = await axios.get('http://localhost:3000/reviews/reviews');
                const reviews = reviewsResponse.data || [];
                setTotalReviews(reviews.length);

                // Fetch sản phẩm
                const productsResponse = await axios.get('http://localhost:3000/products/products');
                const fetchedProducts = productsResponse.data || [];
                setAllProducts(fetchedProducts);
                setRecentProducts(fetchedProducts.slice(0, 5)); // Lấy 5 sản phẩm gần đây

                // Fetch chi tiết đơn hàng
                const orderDetailsResponse = await axios.get('http://localhost:3000/orderdetails/orderdetails');
                const fetchedOrderDetails = orderDetailsResponse.data || [];
                setAllOrderDetails(fetchedOrderDetails);

                // Cập nhật các chỉ số và biểu đồ ban đầu với tất cả dữ liệu
                updateDashboardData(fetchedOrders, fetchedUsers, fetchedProducts, categoriesData, null); // Pass null cho tháng

                // Tính sản phẩm bán chạy ban đầu từ tất cả chi tiết đơn hàng
                calculateBestSellingProducts(fetchedOrderDetails, fetchedProducts, categoriesData).then(setBestSellingProducts);

            } catch (error) {
                console.error('Lỗi khi tải dữ liệu dashboard:', error);
            }
        };

        fetchData();
    }, []); // Chạy một lần khi component mount

    // --- Theo dõi sự thay đổi của bộ lọc và cập nhật dashboard ---
    useEffect(() => {
        if (allOrders.length > 0 && allUsers.length > 0 && allProducts.length > 0 && categories.length > 0) {
            let filteredOrders = allOrders;

            if (startDate && endDate) {
                // Đảm bảo endDate bao gồm cả ngày cuối cùng (đến cuối ngày đó)
                const adjustedEndDate = new Date(endDate);
                adjustedEndDate.setHours(23, 59, 59, 999);

                // Điều chỉnh startDate để loại bỏ thông tin giờ, phút, giây, mili giây
                const adjustedStartDate = new Date(startDate);
                adjustedStartDate.setHours(0, 0, 0, 0);

                filteredOrders = allOrders.filter(order => {
                    const orderDate = new Date(order.NgayDat);
                    // Điều chỉnh orderDate để bỏ qua phần giờ, phút, giây, mili giây khi so sánh
                    const orderDateOnly = new Date(orderDate.getFullYear(), orderDate.getMonth(), orderDate.getDate());
                    return orderDateOnly >= adjustedStartDate && orderDateOnly <= adjustedEndDate;
                });
            } else if (selectedMonthDate) { // Kiểm tra selectedMonthDate
                const targetMonth = selectedMonthDate.getMonth();
                const targetYear = selectedMonthDate.getFullYear();
                filteredOrders = allOrders.filter(order => {
                    const orderDate = new Date(order.NgayDat);
                    return orderDate.getMonth() === targetMonth && orderDate.getFullYear() === targetYear;
                });
            }
            updateDashboardData(filteredOrders, allUsers, allProducts, categories, selectedMonthDate);
        }
    }, [startDate, endDate, selectedMonthDate, allOrders, allUsers, allProducts, categories, allOrderDetails]); // Dependencies

    // --- Cấu hình chủ đề biểu đồ ---
    useEffect(() => {
        if (layoutConfig.colorScheme === 'light') {
            applyLightTheme();
        } else {
            applyDarkTheme();
        }
    }, [layoutConfig.colorScheme]);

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

    const resetFilters = () => {
        setStartDate(null);
        setEndDate(null);
        setSelectedMonthDate(null); // Reset month date filter
        // Cập nhật lại với tất cả đơn hàng
        if (allOrders.length > 0 && allUsers.length > 0 && allProducts.length > 0 && categories.length > 0) {
            updateDashboardData(allOrders, allUsers, allProducts, categories, null); // Pass null cho tháng
        }
    };

    return (
        <div className="grid">
            {/* Controls chọn ngày/tháng */}
            <div className="col-12">
                <div className="card">
                    <h5>Lọc Doanh Thu</h5>
                    <div className="formgrid grid align-items-end">
                        <div className="field col-12 md:col-6 lg:col-4">
                            <label htmlFor="startDate" className="font-bold block mb-2">Ngày Bắt Đầu</label>
                            <Calendar
                                id="startDate"
                                value={startDate}
                                onChange={(e) => {
                                    setStartDate(e.value);
                                    setSelectedMonthDate(null); // Reset month filter
                                }}
                                dateFormat="dd/mm/yy"
                                showIcon
                                className="w-full"
                                placeholder="Chọn ngày"
                            />
                        </div>
                        <div className="field col-12 md:col-6 lg:col-4">
                            <label htmlFor="endDate" className="font-bold block mb-2">Ngày Kết Thúc</label>
                            <Calendar
                                id="endDate"
                                value={endDate}
                                onChange={(e) => {
                                    setEndDate(e.value);
                                    setSelectedMonthDate(null); // Reset month filter
                                }}
                                dateFormat="dd/mm/yy"
                                showIcon
                                className="w-full"
                                placeholder="Chọn ngày"
                            />
                        </div>
                        <div className="field col-12 md:col-6 lg:col-3">
                            <label htmlFor="monthFilter" className="font-bold block mb-2">Lọc theo Tháng/Năm</label>
                            <Calendar
                                id="monthFilter"
                                value={selectedMonthDate} // Sử dụng selectedMonthDate
                                onChange={(e) => {
                                    if (e.value) {
                                        setSelectedMonthDate(e.value); // Lưu cả Date object
                                        setStartDate(null); // Reset date range filter
                                        setEndDate(null);   // Reset date range filter
                                    } else {
                                        setSelectedMonthDate(null);
                                    }
                                }}
                                view="month"
                                dateFormat="mm/yy"
                                showIcon
                                className="w-full"
                                placeholder="Chọn tháng và năm"
                            />
                        </div>
                         <div className="field col-12 md:col-6 lg:col-1 flex justify-content-end">
                            <Button
                                icon="pi pi-refresh"
                                className="p-button-outlined p-button-secondary w-full"
                                tooltip="Đặt lại bộ lọc"
                                onClick={resetFilters}
                            />
                        </div>
                    </div>
                </div>
            </div>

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

            {/* Bảng sản phẩm gần đây */}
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