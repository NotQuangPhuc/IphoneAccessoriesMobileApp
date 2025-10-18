import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, Alert, Image, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import BASE_URL from '../config/apiConfig';

type RootStackParamList = {
  OrderDetail: { orderId: number };
  Details: { productId: number };
  Orders: undefined;
};

type OrderDetailScreenProps = StackScreenProps<RootStackParamList, 'OrderDetail'>;

interface Product {
  MaSanPham: number;
  TenSanPham: string;
  Anh?: string;
  SoLuongTon?: number;
  Gia: string;
}

interface OrderDetailItem {
  MaChiTietDonHang: number;
  MaDonHang: number;
  MaSanPham: number;
  SoLuong: number;
  Gia: string;
  TenSanPham?: string;
  Anh?: string;
  Series?: string; // Thêm trường Series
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

export default function OrderDetailScreen() {
  const route = useRoute<OrderDetailScreenProps['route']>();
  const navigation = useNavigation<OrderDetailScreenProps['navigation']>();
  const { orderId } = route.params;

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOrderDetail();
  }, [orderId]);

  const fetchOrderDetail = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const orderResponse = await fetch(`${BASE_URL}/orders/orders/${orderId}`);
      if (!orderResponse.ok) {
        throw new Error('Không thể tải thông tin đơn hàng');
      }
      const orderRawData = await orderResponse.json();
      const orderData: Order = Array.isArray(orderRawData) ? orderRawData[0] : orderRawData;

      if (!orderData) {
        setError('Không tìm thấy đơn hàng này.');
        setIsLoading(false);
        return;
      }

      const orderDetailsResponse = await fetch(`${BASE_URL}/orderdetails/orderdetails`);
      if (!orderDetailsResponse.ok) {
        throw new Error('Không thể tải chi tiết đơn hàng');
      }
      const allOrderDetails: OrderDetailItem[] = await orderDetailsResponse.json();
      
      const detailsForOrder = allOrderDetails.filter(
        (detail) => detail.MaDonHang === orderData.MaDonHang
      );

      const productsResponse = await fetch(`${BASE_URL}/products/products`);
      if (!productsResponse.ok) {
        throw new Error('Không thể tải thông tin sản phẩm');
      }
      const rawProductsData = await productsResponse.json();
      let allProducts: Product[];
      if (Array.isArray(rawProductsData)) {
        allProducts = rawProductsData;
      } else {
        allProducts = [rawProductsData];
      }

      const productMap = new Map<number, Product>(allProducts.map((p: any) => [
        p.MaSanPham,
        {
          MaSanPham: p.MaSanPham,
          TenSanPham: p.TenSanPham,
          Anh: p.Anh,
          Gia: p.Gia,
          SoLuongTon: p.SoLuongTon
        }
      ]));

      const populatedDetails: OrderDetailItem[] = await Promise.all(
        detailsForOrder.map(async (detail) => {
          const product = productMap.get(detail.MaSanPham);
          const series = await AsyncStorage.getItem(`orderItemSeries_${detail.MaChiTietDonHang}`);
          return {
            ...detail,
            TenSanPham: product?.TenSanPham || 'Sản phẩm không xác định',
            Anh: product?.Anh || undefined,
            Gia: detail.Gia,
            Series: series || undefined
          };
        })
      );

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
      `Bạn có chắc chắn muốn hủy đơn hàng ${order?.MaDonHang} này không? Hành động này không thể hoàn tác. Số lượng sản phẩm sẽ được hoàn lại vào kho.`,
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Có',
          style: 'destructive',
          onPress: async () => {
            if (!order || !order.orderDetails) return;

            setIsCancelling(true);
            try {
              const cancelResponse = await axios.put(`${BASE_URL}/orders/orders/${order.MaDonHang}`, {
                TrangThai: 'Đã hủy',
              });

              if (cancelResponse.status !== 200) {
                throw new Error(cancelResponse.data?.message || 'Không thể hủy đơn hàng.');
              }

              for (const item of order.orderDetails) {
                const productResponse = await axios.get(`${BASE_URL}/products/products/${item.MaSanPham}`);
                const currentProduct = Array.isArray(productResponse.data) ? productResponse.data[0] : productResponse.data;
                
                if (currentProduct) {
                  const updatedStock = (currentProduct.SoLuongTon || 0) + item.SoLuong;
                  const updatedProductData = {
                    ...currentProduct,
                    SoLuongTon: updatedStock,
                  };
                  await axios.put(`${BASE_URL}/products/products/${item.MaSanPham}`, updatedProductData);
                }

                // Xóa series khỏi AsyncStorage
                await AsyncStorage.removeItem(`orderItemSeries_${item.MaChiTietDonHang}`);
              }

              setOrder(prevOrder => prevOrder ? { ...prevOrder, TrangThai: 'Đã hủy' } : null);
              Alert.alert('Thành công', `Đơn hàng ${order.MaDonHang} đã được hủy và số lượng sản phẩm đã được hoàn lại.`);
              fetchOrderDetail();
            } catch (err: any) {
              console.error('Lỗi hủy đơn hàng:', err);
              Alert.alert('Lỗi', err.message || 'Không thể hủy đơn hàng. Vui lòng thử lại.');
            } finally {
              setIsCancelling(false);
            }
          },
        },
      ]
    );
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
      case 'đang giao':
        return '#fd7e14';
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

  if (!order) {
    return (
      <View style={styles.centered}>
        <Ionicons name="information-circle-outline" size={50} color="#666" />
        <Text style={styles.errorText}>Không tìm thấy đơn hàng này.</Text>
      </View>
    );
  }

  const canCancel = ['Chờ xác nhận', 'Đang xử lý'].includes(order.TrangThai);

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
                <Text style={styles.productName} numberOfLines={2}>
                  {item.TenSanPham}{item.Series ? ` - ${item.Series}` : ''}
                </Text>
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
          {canCancel && (
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              onPress={handleCancelOrder}
              disabled={isCancelling}
            >
              {isCancelling ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.actionButtonText}>Hủy Đơn Hàng</Text>
              )}
            </TouchableOpacity>
          )}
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
    flexShrink: 1,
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
    minWidth: 140,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#dc3545',
  }
});