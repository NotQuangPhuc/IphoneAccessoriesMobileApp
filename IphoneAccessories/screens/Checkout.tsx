import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TextInput } from 'react-native-paper';
import axios from 'axios';
import BASE_URL from '../config/apiConfig';

type RootStackParamList = {
  Cart: undefined;
  Checkout: { selectedItems: CartItem[] };
  OrderConfirmation: { orderId: number };
};

type CheckoutScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Checkout'>;
type CheckoutScreenRouteProp = RouteProp<RootStackParamList, 'Checkout'>;

interface UserData {
  MaNguoiDung: number;
  HoTen: string;
  Email: string;
  SoDienThoai: string;
  DiaChi?: string;
}

type CartItem = {
  MaChiTietGioHang: number;
  MaGioHang: number;
  MaSanPham: number;
  SoLuong: number;
  Gia: number;
  TenSanPham?: string;
  Anh?: string;
  SoLuongTon?: number;
  Series?: string;
  selected?: boolean;
};

export default function CheckoutScreen() {
  const navigation = useNavigation<CheckoutScreenNavigationProp>();
  const route = useRoute<CheckoutScreenRouteProp>();

  const [userData, setUserData] = useState<UserData | null>(null);
  const [hoTen, setHoTen] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');
  const [diaChiGiao, setDiaChiGiao] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank_transfer' | 'credit_card'>('cod');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadUserDataAndSelectedItems();
    }, [route.params?.selectedItems])
  );

  const loadUserDataAndSelectedItems = async () => {
    setIsLoading(true);
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user: UserData = JSON.parse(userJson);
        setUserData(user);
        setHoTen(user.HoTen || '');
        setSoDienThoai(user.SoDienThoai || '');
        setDiaChiGiao(user.DiaChi || '');
      } else {
        Alert.alert('Chưa đăng nhập', 'Vui lòng đăng nhập để tiến hành thanh toán.', [
          { text: 'OK', onPress: () => navigation.navigate('Cart') }
        ]);
        setIsLoading(false);
        return;
      }

      const selectedItemsFromCart = route.params?.selectedItems || [];
      const validatedItems: CartItem[] = [];
      let hasStockIssue = false;

      for (const item of selectedItemsFromCart) {
        const productResponse = await axios.get(`${BASE_URL}/products/products/${item.MaSanPham}`);
        const productData = Array.isArray(productResponse.data) ? productResponse.data[0] : productResponse.data;

        if (productData && item.SoLuong > productData.SoLuongTon) {
          Alert.alert(
            'Cảnh báo số lượng',
            `Sản phẩm "${item.TenSanPham}${item.Series ? ` - ${item.Series}` : ''}" đã vượt quá số lượng tồn kho hiện có (${productData.SoLuongTon} sản phẩm). Vui lòng điều chỉnh lại giỏ hàng.`,
            [{ text: 'OK', onPress: () => navigation.navigate('Cart') }]
          );
          hasStockIssue = true;
          break;
        }

        const series = await AsyncStorage.getItem(`cartItemSeries_${item.MaChiTietGioHang}`);
        validatedItems.push({ ...item, SoLuongTon: productData?.SoLuongTon, Series: series || undefined });
      }

      if (hasStockIssue) {
        setCartItems([]);
      } else {
        setCartItems(validatedItems);
      }
    } catch (error) {
      console.error('Lỗi khi tải thông tin người dùng hoặc kiểm tra tồn kho:', error);
      Alert.alert('Lỗi', 'Không thể tải thông tin thanh toán. Vui lòng thử lại.');
      navigation.goBack();
    } finally {
      setIsLoading(false);
    }
  };

  const totalAmount = cartItems.reduce((sum, item) => sum + item.Gia * item.SoLuong, 0);

  const handlePlaceOrder = async () => {
    if (!userData || cartItems.length === 0) {
      Alert.alert('Lỗi', 'Không có sản phẩm để đặt hàng hoặc thông tin người dùng không hợp lệ.');
      return;
    }

    if (!hoTen || !soDienThoai || !diaChiGiao) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin giao hàng: Họ và tên, Số điện thoại, Địa chỉ.');
      return;
    }

    setIsPlacingOrder(true);

    try {
      let paymentMethodString = '';
      switch (paymentMethod) {
        case 'cod':
          paymentMethodString = 'Thanh toán khi nhận hàng';
          break;
        case 'bank_transfer':
          paymentMethodString = 'Chuyển khoản ngân hàng';
          break;
        case 'credit_card':
          paymentMethodString = 'Thẻ tín dụng';
          break;
        default:
          paymentMethodString = 'Không xác định';
      }

      // --- BẮT ĐẦU PHẦN ĐÃ CHỈNH SỬA ---
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0'); // Tháng bắt đầu từ 0
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');

      const ngayDatVietNam = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      // --- KẾT THÚC PHẦN ĐÃ CHỈNH SỬA ---

      const orderData = {
        MaNguoiDung: userData.MaNguoiDung,
        NgayDat: ngayDatVietNam, // Sử dụng ngày giờ đã định dạng theo giờ Việt Nam
        DiaChiGiao: diaChiGiao,
        TongTien: totalAmount,
        TrangThai: 'Đang xử lý',
        PhuongThucThanhToan: paymentMethodString,
      };

      const orderResponse = await axios.post(`${BASE_URL}/orders/orders`, orderData);
      const newOrder = orderResponse.data;
      const maDonHang = newOrder.id || newOrder.insertId;

      if (!maDonHang) {
        throw new Error('Không thể lấy mã đơn hàng sau khi tạo.');
      }

      // Tạo chi tiết đơn hàng và lưu series
      for (const item of cartItems) {
        const orderDetailData = {
          MaDonHang: maDonHang,
          MaSanPham: item.MaSanPham,
          SoLuong: item.SoLuong,
          Gia: item.Gia,
        };
        const orderDetailResponse = await axios.post(`${BASE_URL}/orderdetails/orderdetails`, orderDetailData);
        const newOrderDetail = orderDetailResponse.data;
        const maChiTietDonHang = newOrderDetail.id || newOrderDetail.insertId;

        // Lưu series vào AsyncStorage với khóa dựa trên MaChiTietDonHang
        if (item.Series) {
          await AsyncStorage.setItem(`orderItemSeries_${maChiTietDonHang}`, item.Series);
        }
      }

      // Xóa các sản phẩm đã chọn khỏi giỏ hàng và cập nhật tồn kho
      for (const item of cartItems) {
        await axios.delete(`${BASE_URL}/cartdetails/cartdetails/${item.MaChiTietGioHang}`);
        await AsyncStorage.removeItem(`cartItemSeries_${item.MaChiTietGioHang}`);

        const productResponse = await axios.get(`${BASE_URL}/products/products/${item.MaSanPham}`);
        const currentProduct = Array.isArray(productResponse.data) ? productResponse.data[0] : productResponse.data;

        if (currentProduct) {
          const updatedStock = (currentProduct.SoLuongTon || 0) - item.SoLuong;
          const updatedProductData = {
            ...currentProduct,
            SoLuongTon: updatedStock >= 0 ? updatedStock : 0,
          };
          await axios.put(`${BASE_URL}/products/products/${item.MaSanPham}`, updatedProductData);
        }
      }

      Alert.alert(
        'Đặt hàng thành công!',
        'Đơn hàng của bạn đã được đặt. Chúng tôi sẽ xử lý sớm nhất có thể.',
        [
          {
            text: 'Xem đơn hàng',
            onPress: () => navigation.navigate('OrderConfirmation', { orderId: maDonHang })
          },
          {
            text: 'Tiếp tục mua sắm',
            onPress: () => navigation.popToTop() // Quay về màn hình chính hoặc màn hình sản phẩm
          },
        ]
      );

      setCartItems([]); // Xóa giỏ hàng hiển thị sau khi đặt hàng thành công
    } catch (error) {
      console.error('Lỗi khi đặt hàng:', error);
      if (axios.isAxiosError(error)) {
        Alert.alert('Lỗi đặt hàng', error.response?.data?.message || 'Không thể đặt hàng. Vui lòng thử lại.');
      } else {
        Alert.alert('Lỗi đặt hàng', 'Có lỗi xảy ra. Vui lòng kiểm tra kết nối mạng và thử lại.');
      }
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007aff" />
        <Text style={{ marginTop: 10 }}>Đang tải thông tin thanh toán...</Text>
      </SafeAreaView>
    );
  }

  if (cartItems.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.container}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
            <Text style={styles.backButtonText}>Quay lại giỏ hàng</Text>
          </TouchableOpacity>
          <View style={styles.emptyCheckoutContainer}>
            <MaterialCommunityIcons name="cart-off" size={100} color="#ccc" />
            <Text style={styles.emptyCheckoutText}>Không có sản phẩm nào để thanh toán</Text>
            <Text style={styles.emptyCheckoutSubtext}>
              Vui lòng quay lại giỏ hàng và chọn sản phẩm để mua.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
          <Text style={styles.backButtonText}>Quay lại giỏ hàng</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Xác nhận thanh toán</Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Thông tin giao hàng</Text>
          <TextInput
            label="Họ và tên"
            value={hoTen}
            onChangeText={setHoTen}
            mode="outlined"
            style={styles.input}
            theme={{ colors: { primary: '#0a84ff' } }}
            outlineColor="#ddd"
            activeOutlineColor="#0a84ff"
          />
          <TextInput
            label="Số điện thoại"
            value={soDienThoai}
            onChangeText={setSoDienThoai}
            mode="outlined"
            keyboardType="phone-pad"
            style={styles.input}
            theme={{ colors: { primary: '#0a84ff' } }}
            outlineColor="#ddd"
            activeOutlineColor="#0a84ff"
          />
          <TextInput
            label="Địa chỉ giao hàng"
            value={diaChiGiao}
            onChangeText={setDiaChiGiao}
            mode="outlined"
            multiline
            numberOfLines={3}
            style={styles.inputMultiline}
            theme={{ colors: { primary: '#0a84ff' } }}
            outlineColor="#ddd"
            activeOutlineColor="#0a84ff"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Phương thức thanh toán</Text>
          <TouchableOpacity
            style={[styles.paymentOption, paymentMethod === 'cod' && styles.paymentOptionSelected]}
            onPress={() => setPaymentMethod('cod')}
          >
            <MaterialCommunityIcons 
              name={paymentMethod === 'cod' ? "check-circle" : "circle-outline"} 
              size={22} 
              color={paymentMethod === 'cod' ? "#0a84ff" : "#555"} 
              style={styles.paymentIcon} 
            />
            <Text style={styles.paymentOptionText}>Thanh toán khi nhận hàng</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.paymentOption, paymentMethod === 'bank_transfer' && styles.paymentOptionSelected]}
            onPress={() => setPaymentMethod('bank_transfer')}
          >
            <MaterialCommunityIcons 
              name={paymentMethod === 'bank_transfer' ? "check-circle" : "circle-outline"} 
              size={22} 
              color={paymentMethod === 'bank_transfer' ? "#0a84ff" : "#555"} 
              style={styles.paymentIcon} 
            />
            <Text style={styles.paymentOptionText}>Chuyển khoản ngân hàng</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.paymentOption, paymentMethod === 'credit_card' && styles.paymentOptionSelected]}
            onPress={() => setPaymentMethod('credit_card')}
          >
            <MaterialCommunityIcons 
              name={paymentMethod === 'credit_card' ? "check-circle" : "circle-outline"} 
              size={22} 
              color={paymentMethod === 'credit_card' ? "#0a84ff" : "#555"} 
              style={styles.paymentIcon} 
            />
            <Text style={styles.paymentOptionText}>Thẻ tín dụng</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Sản phẩm đã chọn</Text>
          {cartItems.map((item, index) => (
            <View key={item.MaChiTietGioHang.toString()} style={[styles.productItem, index === cartItems.length - 1 && styles.productItemLast]}>
              {item.Anh ? (
                <Image 
                  source={{ uri: item.Anh }} 
                  style={styles.productImage} 
                  onError={(e) => console.log('Lỗi tải ảnh checkout:', e.nativeEvent.error)}
                />
              ) : (
                <View style={styles.noImagePlaceholder}>
                  <Ionicons name="image-outline" size={24} color="#bbb" />
                </View>
              )}
              <View style={styles.productInfo}>
                <Text style={styles.productName}>
                  {item.TenSanPham}{item.Series ? ` - ${item.Series}` : ''}
                </Text>
                <Text style={styles.productDetails}>{item.SoLuong} x {Math.round(item.Gia).toLocaleString('vi-VN')}đ</Text>
              </View>
              <Text style={styles.productSubtotal}>
                {Math.round(item.Gia * item.SoLuong).toLocaleString('vi-VN')}đ
              </Text>
            </View>
          ))}
          <View style={styles.totalContainer}>
            <Text style={styles.totalText}>Tổng cộng:</Text>
            <Text style={styles.totalAmount}>{Math.round(totalAmount).toLocaleString('vi-VN')}đ</Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.buttonWrapper}
          onPress={handlePlaceOrder}
          disabled={isPlacingOrder || cartItems.length === 0}
        >
          <LinearGradient colors={['#0a84ff', '#007aff']} style={styles.button}>
            {isPlacingOrder ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Đặt hàng ngay</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#f5f6fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    padding: 15,
    paddingBottom: 30,
    alignItems: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    marginBottom: 15,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  backButtonText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 5,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 25,
    color: '#111',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#fff',
    width: '100%',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 10,
  },
  input: {
    marginBottom: 10,
    backgroundColor: '#fcfcfc',
  },
  inputMultiline: {
    marginBottom: 10,
    backgroundColor: '#fcfcfc',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
  },
  paymentOptionSelected: {
    borderColor: '#0a84ff',
    backgroundColor: '#e6f2ff',
  },
  paymentIcon: {
    marginRight: 10,
  },
  paymentOptionText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  emptyCheckoutContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 50,
    width: '100%',
  },
  emptyCheckoutText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 20,
    textAlign: 'center',
  },
  emptyCheckoutSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
    marginBottom: 30,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  productItemLast: {
    borderBottomWidth: 0,
    marginBottom: 0,
    paddingBottom: 0,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    resizeMode: 'cover',
    backgroundColor: '#e0e0e0',
  },
  noImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  productDetails: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  productSubtotal: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#0a84ff',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 15,
    marginTop: 15,
  },
  totalText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0a84ff',
  },
  buttonWrapper: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 20,
  },
  button: {
    paddingVertical: 15,
    alignItems: 'center',
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});