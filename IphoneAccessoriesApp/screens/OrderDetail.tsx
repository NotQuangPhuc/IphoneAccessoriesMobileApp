import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, Alert, Image, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import BASE_URL from '../config/apiConfig'; // Import BASE_URL từ file cấu hình

// Định nghĩa lại RootStackParamList cho màn hình này
type RootStackParamList = {
  OrderDetail: { orderId: number };
  Details: { productId: number };
  Orders: undefined;
};

// Định nghĩa props cho màn hình OrderDetail
type OrderDetailScreenProps = StackScreenProps<RootStackParamList, 'OrderDetail'>;

// Sử dụng lại các interfaces đã định nghĩa hoặc tương tự từ OrdersScreen
interface Product {
  MaSanPham: number;
  TenSanPham: string;
  Anh?: string;
  SoLuongTon?: number; 
  Gia: string; // API trả về string, nên để string
}

interface OrderDetailItem {
  MaChiTietDonHang: number;
  MaDonHang: number; // Đảm bảo khớp với MaDonHang của Order
  MaSanPham: number;
  SoLuong: number;
  Gia: string; // API trả về string, nên để string
  TenSanPham?: string;
  Anh?: string;
}

// Cập nhật interface Order để khớp hoàn toàn với dữ liệu từ API
interface Order {
  MaDonHang: number;
  MaNguoiDung: number;
  NgayDat: string;
  DiaChiGiao: string;
  TongTien: string; // API trả về string, nên để string
  TrangThai: string;
  PhuongThucThanhToan: string;
  orderDetails?: OrderDetailItem[];
}

export default function OrderDetailScreen() {
  const route = useRoute<OrderDetailScreenProps['route']>();
  const navigation = useNavigation<OrderDetailScreenProps['navigation']>();
  const { orderId } = route.params;

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOrderDetail();
  }, [orderId]);

  const fetchOrderDetail = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // 1. Lấy thông tin đơn hàng cụ thể
      // Sử dụng /orders/orders/:id theo API bạn cung cấp
      const orderResponse = await fetch(`${BASE_URL}/orders/orders/${orderId}`);
      if (!orderResponse.ok) {
        throw new Error('Không thể tải thông tin đơn hàng');
      }
      const orderRawData = await orderResponse.json();
      
      // Xử lý trường hợp API trả về mảng 1 phần tử hoặc đối tượng trực tiếp
      const orderData: Order = Array.isArray(orderRawData) ? orderRawData[0] : orderRawData;

      if (!orderData) {
        setError('Không tìm thấy đơn hàng này.');
        setIsLoading(false);
        return;
      }

      // 2. Lấy tất cả chi tiết đơn hàng
      // Sử dụng /orderdetails/orderdetails theo API bạn cung cấp
      const orderDetailsResponse = await fetch(`${BASE_URL}/orderdetails/orderdetails`);
      if (!orderDetailsResponse.ok) {
        throw new Error('Không thể tải chi tiết đơn hàng');
      }
      const allOrderDetails: OrderDetailItem[] = await orderDetailsResponse.json();
      
      // Liên kết chi tiết đơn hàng với MaDonHang của đơn hàng chính
      const detailsForOrder = allOrderDetails.filter(
        (detail) => detail.MaDonHang === orderData.MaDonHang 
      );

      // 3. Lấy tất cả sản phẩm
      // Sử dụng /products/products theo API bạn cung cấp
      const productsResponse = await fetch(`${BASE_URL}/products/products`);
      if (!productsResponse.ok) {
        throw new Error('Không thể tải thông tin sản phẩm');
      }
      const rawProductsData = await productsResponse.json();
      let allProducts: Product[];
      // Xử lý trường hợp API products/products trả về object thay vì array
      if (Array.isArray(rawProductsData)) {
        allProducts = rawProductsData;
      } else {
        // Nếu nó là một đối tượng duy nhất, đóng gói nó vào một mảng
        allProducts = [rawProductsData]; 
      }
      
      // Khắc phục lỗi TypeScript bằng cách ép kiểu các thuộc tính MaSanPham, TenSanPham, Anh, Gia
      const productMap = new Map<number, Product>(allProducts.map((p: any) => [
        p.MaSanPham, 
        { 
          MaSanPham: p.MaSanPham, 
          TenSanPham: p.TenSanPham, 
          Anh: p.Anh, 
          Gia: p.Gia // Đảm bảo Gia cũng được định nghĩa nếu cần
        }
      ]));


      // 4. Kết hợp dữ liệu chi tiết đơn hàng với thông tin sản phẩm
      const populatedDetails: OrderDetailItem[] = detailsForOrder.map((detail) => {
        const product = productMap.get(detail.MaSanPham);
        return {
          ...detail,
          TenSanPham: product?.TenSanPham || 'Sản phẩm không xác định',
          Anh: product?.Anh || undefined,
          // Giữ nguyên Gia từ orderDetail, vì đó là giá tại thời điểm đặt
          // Không lấy từ product?.Gia vì giá có thể thay đổi sau khi đặt hàng
          Gia: detail.Gia 
        };
      });

      setOrder({ ...orderData, orderDetails: populatedDetails });
    } catch (err: any) {
      console.error('Lỗi tải chi tiết đơn hàng:', err);
      setError(err.message || 'Đã xảy ra lỗi khi tải chi tiết đơn hàng.');
      Alert.alert('Lỗi', err.message || 'Không thể tải chi tiết đơn hàng. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelOrder = () => {
    Alert.alert(
      'Xác nhận hủy đơn hàng',
      `Bạn có chắc chắn muốn hủy đơn hàng ${order?.MaDonHang} này không? Hành động này không thể hoàn tác.`,
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Có',
          style: 'destructive',
          onPress: async () => {
            if (!order) return;
            try {
              // Gọi API để cập nhật trạng thái đơn hàng thành "Đã hủy"
              const response = await fetch(`${BASE_URL}/orders/orders/${order.MaDonHang}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ TrangThai: 'Đã hủy' }), // Gửi trạng thái mới
              });

              if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Không thể hủy đơn hàng.');
              }

              // Cập nhật trạng thái trong UI ngay lập tức
              setOrder(prevOrder => prevOrder ? { ...prevOrder, TrangThai: 'Đã hủy' } : null);
              Alert.alert('Thành công', `Đơn hàng ${order.MaDonHang} đã được hủy.`);
              // Có thể điều hướng về màn hình danh sách đơn hàng sau khi hủy
              // navigation.goBack();
              // Hoặc fetch lại dữ liệu để đảm bảo cập nhật
              fetchOrderDetail(); 
            } catch (err: any) {
              console.error('Lỗi hủy đơn hàng:', err);
              Alert.alert('Lỗi', err.message || 'Không thể hủy đơn hàng. Vui lòng thử lại.');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'đã giao':
        return '#28a745'; // Green
      case 'đang xử lý':
        return '#ffc107'; // Yellow/Orange
      case 'đã hủy':
        return '#dc3545'; // Red
      case 'chờ xác nhận':
        return '#007bff'; // Blue
      case 'đang giao': // Thêm trạng thái này nếu có
        return '#fd7e14'; // Orange
      default:
        return '#555'; // Grey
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

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Đang tải chi tiết đơn hàng...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={50} color="#dc3545" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchOrderDetail}>
          <Text style={styles.retryButtonText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Đảm bảo order không phải là null trước khi truy cập các thuộc tính của nó
  if (!order) {
    return (
      <View style={styles.centered}>
        <Ionicons name="information-circle-outline" size={50} color="#666" />
        <Text style={styles.errorText}>Không tìm thấy đơn hàng này.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.orderId}>Mã Đơn Hàng: {order.MaDonHang}</Text>
          <Text style={[styles.status, { color: getStatusColor(order.TrangThai) }]}>
            {order.TrangThai}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Ngày Đặt:</Text>
          <Text style={styles.infoValue}>{formatDate(order.NgayDat)}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Địa Chỉ Giao:</Text>
          <Text style={styles.infoValue}>{order.DiaChiGiao}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Phương Thức TT:</Text>
          <Text style={styles.infoValue}>{order.PhuongThucThanhToan}</Text>
        </View>
        <View style={styles.divider} />
        
        <Text style={styles.sectionTitle}>Sản Phẩm Đã Đặt</Text>
        {order.orderDetails && order.orderDetails.length > 0 ? (
          order.orderDetails.map((item) => (
            <TouchableOpacity 
              key={item.MaChiTietDonHang} 
              style={styles.productItem}
              onPress={() => navigation.navigate('Details', { productId: item.MaSanPham })}
            >
              {item.Anh ? (
                <Image source={{ uri: item.Anh }} style={styles.productImage} />
              ) : (
                <View style={styles.noImagePlaceholder}>
                  <Ionicons name="image-outline" size={24} color="#bbb" />
                </View>
              )}
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={2}>{item.TenSanPham}</Text>
                <Text style={styles.productQuantity}>SL: {item.SoLuong}</Text>
                <Text style={styles.productPrice}>
                  {Math.round(parseFloat(item.Gia)).toLocaleString('vi-VN')}đ
                </Text>
              </View>
              <Text style={styles.productTotalPrice}>
                {Math.round(parseFloat(item.Gia) * item.SoLuong).toLocaleString('vi-VN')}đ
              </Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.emptyProductsText}>Không có sản phẩm nào trong đơn hàng này.</Text>
        )}

        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Tổng Cộng:</Text>
          <Text style={styles.totalValue}>
            {Math.round(parseFloat(order.TongTien)).toLocaleString('vi-VN')}đ
          </Text>
        </View>

        <View style={styles.actionButtons}>
          {order.TrangThai === 'Chờ xác nhận' && (
             <TouchableOpacity 
                style={[styles.actionButton, styles.cancelButton]} 
                onPress={handleCancelOrder} // Gọi hàm xử lý hủy đơn hàng
            >
                <Text style={styles.actionButtonText}>Hủy Đơn Hàng</Text>
            </TouchableOpacity>
          )}
           <TouchableOpacity style={styles.actionButton} onPress={() => Alert.alert('Thông báo', 'Chức năng này đang được phát triển.')}>
            <Text style={styles.actionButtonText}>Liên Hệ Hỗ Trợ</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
    padding: 15,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f6fa',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#555',
  },
  errorText: {
    marginTop: 10,
    fontSize: 16,
    color: '#dc3545',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
    paddingBottom: 10,
  },
  orderId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
  },
  status: {
    fontSize: 16,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    flexShrink: 1, // Để văn bản không bị tràn
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 10,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#f0f0f0',
  },
  productImage: {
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
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  productQuantity: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  productPrice: {
    fontSize: 13,
    color: '#007AFF',
    fontWeight: '600',
    marginTop: 2,
  },
  productTotalPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#222',
  },
  emptyProductsText: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 10,
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: '#eee',
    paddingTop: 15,
    marginTop: 15,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
  },
  actionButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#dc3545', // Màu đỏ cho nút hủy
  }
});