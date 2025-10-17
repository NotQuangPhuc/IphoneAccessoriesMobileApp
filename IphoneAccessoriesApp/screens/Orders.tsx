import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons'; // Import Ionicons cho biểu tượng ảnh mặc định
import BASE_URL from '../config/apiConfig'; // Import BASE_URL từ file cấu hình

type RootStackParamList = {
  Home: undefined;
  Account: undefined;
  Orders: undefined;
  Login: undefined; // Thêm Login để điều hướng khi chưa đăng nhập
  OrderDetail: { orderId: number }; // Tạo một trang chi tiết đơn hàng mới
  Details: { productId: number }; // Để xem chi tiết từng sản phẩm trong đơn hàng
};

type OrdersScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Orders'>;

// Định nghĩa lại interface cho OrderItem để phù hợp với dữ liệu từ API và thông tin sản phẩm
interface OrderDetailItem {
  MaChiTietDonHang: number;
  MaDonHang: number;
  MaSanPham: number;
  SoLuong: number;
  Gia: string;
  TenSanPham?: string;
  Anh?: string;
}

interface Order {
  MaDonHang: number;
  MaNguoiDung: number;
  NgayDat: string;
  DiaChiGiao: string;
  TongTien: string;
  TrangThai: string;
  PhuongThucThanhToan: string;
  orderDetails?: OrderDetailItem[];
}

interface Product {
  MaSanPham: number;
  TenSanPham: string;
  Anh?: string; // Có thể không có ảnh, nên dùng optional property
  // Thêm các thuộc tính khác của sản phẩm nếu cần
  SoLuongTon?: number; 
  Gia?: number;
}

export default function OrdersScreen() {
  const navigation = useNavigation<OrdersScreenNavigationProp>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [maNguoiDung, setMaNguoiDung] = useState<number | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      checkLoginStatusAndFetchOrders();
    }, [])
  );

  const checkLoginStatusAndFetchOrders = async () => {
    try {
      setIsLoading(true);
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        setIsLoggedIn(true);
        const user = JSON.parse(userJson);
        setMaNguoiDung(user.MaNguoiDung);
        await fetchOrders(user.MaNguoiDung);
      } else {
        setIsLoggedIn(false);
        setMaNguoiDung(null);
        setOrders([]);
      }
    } catch (error) {
      console.error('Lỗi kiểm tra trạng thái đăng nhập hoặc tải đơn hàng:', error);
      setIsLoggedIn(false);
      setMaNguoiDung(null);
      setOrders([]);
      Alert.alert('Lỗi', 'Không thể tải dữ liệu. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchOrders = async (currentMaNguoiDung: number) => {
    try {
      // 1. Lấy tất cả đơn hàng
      const ordersResponse = await fetch(`${BASE_URL}/orders/orders`);
      if (!ordersResponse.ok) {
        throw new Error('Failed to fetch orders');
      }
      const allOrders: Order[] = await ordersResponse.json();
      const userOrders = allOrders.filter(order => order.MaNguoiDung === currentMaNguoiDung);

      if (userOrders.length === 0) {
        setOrders([]);
        return;
      }

      // 2. Lấy tất cả chi tiết đơn hàng
      const orderDetailsResponse = await fetch(`${BASE_URL}/orderdetails/orderdetails`);
      if (!orderDetailsResponse.ok) {
        throw new Error('Failed to fetch order details');
      }
      const allOrderDetails: OrderDetailItem[] = await orderDetailsResponse.json();

      // 3. Lấy tất cả sản phẩm (để tránh gọi API sản phẩm nhiều lần)
      const productsResponse = await fetch(`${BASE_URL}/products/products`);
      if (!productsResponse.ok) {
        throw new Error('Failed to fetch products');
      }
      // Ép kiểu dữ liệu của allProducts thành một mảng Product
      const allProducts: Product[] = await productsResponse.json(); 
      const productMap = new Map<number, Product>(allProducts.map((p: Product) => [p.MaSanPham, p]));

      // 4. Kết hợp dữ liệu
      const ordersWithDetails = await Promise.all(
        userOrders.map(async (order) => {
          const detailsForOrder = allOrderDetails.filter(
            // Thay order.id bằng order.MaDonHang
            (detail) => detail.MaDonHang === order.MaDonHang 
          );

          const populatedDetails = await Promise.all(
            detailsForOrder.map(async (detail) => {
              const product = productMap.get(detail.MaSanPham);
              return {
                ...detail,
                TenSanPham: product?.TenSanPham || 'Sản phẩm không xác định',
                Anh: product?.Anh || undefined,
              };
            })
          );
          return { ...order, orderDetails: populatedDetails };
        })
      );
      setOrders(ordersWithDetails);
    } catch (error) {
      console.error('Lỗi tải đơn hàng:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách đơn hàng. Vui lòng thử lại!');
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'đã giao':
        return '#28a745';
      case 'đang xử lý':
        return '#ffc107';
      case 'đã hủy':
        return '#dc3545';
      case 'chờ xác nhận':
        return '#007bff';
      default:
        return '#555';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <TouchableOpacity
      style={styles.orderCard}
      onPress={() => navigation.navigate('OrderDetail', { orderId: item.MaDonHang })}
      activeOpacity={0.7}
    >
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Mã đơn hàng: {item.MaDonHang}</Text>
        <Text style={[styles.orderStatus, { color: getStatusColor(item.TrangThai) }]}>
          {item.TrangThai}
        </Text>
      </View>
      <View style={styles.orderDetailsSection}>
        <Text style={styles.orderDate}>Ngày đặt: {formatDate(item.NgayDat)}</Text>
        {item.orderDetails && item.orderDetails.length > 0 ? (
          <FlatList
            data={item.orderDetails.slice(0, 2)} // Chỉ hiển thị tối đa 2 sản phẩm
            renderItem={({ item: product }) => (
              <TouchableOpacity
                style={styles.orderItem}
                onPress={() => navigation.navigate('Details', { productId: product.MaSanPham })}
              >
                {product.Anh ? (
                  <Image source={{ uri: product.Anh }} style={styles.orderItemImage} />
                ) : (
                  <View style={styles.noImagePlaceholder}>
                    <Ionicons name="image-outline" size={24} color="#bbb" />
                  </View>
                )}
                <View style={styles.orderItemInfo}>
                  <Text style={styles.orderItemName} numberOfLines={1}>
                    {product.TenSanPham}
                  </Text>
                  <Text style={styles.orderItemPrice}>
                      {Math.round(parseFloat(product.Gia)).toLocaleString('vi-VN')}đ x {product.SoLuong}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            keyExtractor={(productDetail) => productDetail.MaChiTietDonHang.toString()}
            scrollEnabled={false}
          />
        ) : (
          <Text style={styles.emptyProductsText}>Không có sản phẩm nào trong đơn hàng này.</Text>
        )}

        {item.orderDetails && item.orderDetails.length > 2 && (
          <Text style={styles.moreItems}>+ {item.orderDetails.length - 2} sản phẩm khác</Text>
        )}
        <View style={styles.orderFooter}>
          <Text style={styles.orderTotal}>
              Tổng cộng: {Math.round(parseFloat(item.TongTien)).toLocaleString('vi-VN')}đ
          </Text>
          <TouchableOpacity 
            style={styles.detailButton}
            onPress={() => navigation.navigate('OrderDetail', { orderId: item.MaDonHang })}
          >
            <Text style={styles.detailButtonText}>Xem chi tiết</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ marginTop: 10 }}>Đang tải đơn hàng...</Text>
      </View>
    );
  }

  if (!isLoggedIn) {
    return (
      <View style={styles.loginRequiredContainer}>
        <MaterialCommunityIcons name="account-lock-outline" size={100} color="#ccc" />
        <Text style={styles.loginRequiredTitle}>Vui lòng đăng nhập</Text>
        <Text style={styles.loginRequiredText}>
          Bạn cần đăng nhập để xem lịch sử đơn hàng của mình
        </Text>
        <TouchableOpacity 
          style={styles.loginButton}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.loginButtonText}>Đăng nhập ngay</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {orders.length > 0 ? (
        <FlatList
          data={orders}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item.MaDonHang.toString()}
          contentContainerStyle={styles.orderList}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="package-variant-closed" size={80} color="#ccc" />
          <Text style={styles.emptyText}>Bạn chưa có đơn hàng nào</Text>
          <Text style={styles.emptySubtext}>
            Hãy đặt hàng để xem lịch sử mua sắm của bạn tại đây!
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#f5f6fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginRequiredContainer: {
    flex: 1,
    backgroundColor: '#f5f6fa',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loginRequiredTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  loginRequiredText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  loginButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 10,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  orderList: {
    padding: 15,
    paddingBottom: 50,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 15,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
  },
  orderStatus: {
    fontSize: 14,
    fontWeight: '500',
  },
  orderDetailsSection: { // Đổi tên để tránh trùng với OrderDetails trong API
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#eee',
    paddingTop: 10,
  },
  orderDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingVertical: 5,
    // Optional: add a subtle border or shadow for each product within the order
    // borderWidth: StyleSheet.hairlineWidth,
    // borderColor: '#f0f0f0',
    // borderRadius: 5,
    // padding: 5,
  },
  orderItemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 10,
    resizeMode: 'cover',
  },
  noImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 10,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderItemInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  orderItemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#222',
    marginBottom: 5,
  },
  orderItemPrice: {
    fontSize: 13,
    color: '#666',
  },
  emptyProductsText: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 10,
  },
  moreItems: {
    fontSize: 13,
    color: '#0d6efd',
    marginBottom: 10,
    textAlign: 'center',
    marginTop: 5,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#eee',
    paddingTop: 10,
    marginTop: 5,
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
  },
  detailButton: {
    backgroundColor: '#0d6efd',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  detailButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 5,
    textAlign: 'center',
  }
});