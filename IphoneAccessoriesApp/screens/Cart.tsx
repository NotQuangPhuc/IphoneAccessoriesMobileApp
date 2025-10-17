import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/FontAwesome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Ionicons } from '@expo/vector-icons'; // Import Ionicons cho biểu tượng ảnh mặc định
import BASE_URL from '../config/apiConfig'; // Import BASE_URL từ file cấu hình

type RootStackParamList = {
  Cart: undefined;
  Checkout: undefined;
  Login: undefined;
  Details: { productId: number }; // Thêm Details để có thể navigate đến trang chi tiết sản phẩm từ giỏ hàng
};

type CartScreenNavigationProp = StackNavigationProp<RootStackParamList>;

type CartItem = {
  MaChiTietGioHang: number;
  MaGioHang: number;
  MaSanPham: number;
  SoLuong: number;
  Gia: number;
  TenSanPham?: string;
  Anh?: string; // Đường dẫn ảnh từ Cloudinary
};

export default function CartScreen() {
  const navigation = useNavigation<CartScreenNavigationProp>();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userCart, setUserCart] = useState<any>(null);

  useFocusEffect(
    React.useCallback(() => {
      checkLoginStatus();
    }, [])
  );

  const checkLoginStatus = async () => {
    try {
      setIsLoading(true);
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        setIsLoggedIn(true);
        const user = JSON.parse(userJson);
        await fetchCartData(user.MaNguoiDung);
      } else {
        setIsLoggedIn(false);
        setCartItems([]);
      }
    } catch (error) {
      console.error('Error checking login status:', error);
      setIsLoggedIn(false);
      setCartItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCartData = async (maNguoiDung: number) => {
    try {
      // Bước 1: Lấy giỏ hàng của user
      const cartResponse = await fetch(`${BASE_URL}/carts/cart`);
      const allCarts = await cartResponse.json();
      const cart = allCarts.find((c: any) => c.MaNguoiDung === maNguoiDung);

      if (!cart) {
        setCartItems([]);
        setUserCart(null);
        return;
      }

      setUserCart(cart);
      const maGioHang = cart.MaGioHang || cart.id;

      // Bước 2: Lấy chi tiết giỏ hàng
      const cartDetailsResponse = await fetch(`${BASE_URL}/cartdetails/cartdetails`);
      const allCartDetails = await cartDetailsResponse.json();
      const userCartDetails = allCartDetails.filter(
        (item: any) => item.MaGioHang === maGioHang
      );

      // Bước 3: Lấy thông tin sản phẩm cho từng item
      const cartItemsWithProducts = await Promise.all(
        userCartDetails.map(async (item: CartItem) => {
          try {
            const productResponse = await fetch(`${BASE_URL}/products/products/${item.MaSanPham}`);
            const productData = await productResponse.json();
            const product = Array.isArray(productData) ? productData[0] : productData;
            
            return {
              ...item,
              TenSanPham: product?.TenSanPham || 'Sản phẩm không xác định',
              Anh: product?.Anh,
            };
          } catch (error) {
            console.error(`Error fetching product ${item.MaSanPham}:`, error);
            return {
              ...item,
              TenSanPham: 'Sản phẩm không xác định',
              Anh: undefined, // Đảm bảo không có ảnh nếu lỗi
            };
          }
        })
      );

      setCartItems(cartItemsWithProducts);
    } catch (error) {
      console.error('Error fetching cart data:', error);
      Alert.alert('Lỗi', 'Không thể tải giỏ hàng. Vui lòng thử lại!');
      setCartItems([]);
    }
  };

  const total = cartItems.reduce((sum, item) => sum + item.Gia * item.SoLuong, 0);

  const updateQuantity = async (item: CartItem, change: number) => {
    // Lấy thông tin sản phẩm để kiểm tra số lượng tồn kho
    let productDetails;
    try {
        const productResponse = await fetch(`${BASE_URL}/products/products/${item.MaSanPham}`);
        const productData = await productResponse.json();
        productDetails = Array.isArray(productData) ? productData[0] : productData;
    } catch (error) {
        console.error('Error fetching product details for quantity check:', error);
        Alert.alert('Lỗi', 'Không thể lấy thông tin sản phẩm để kiểm tra số lượng tồn kho.');
        return;
    }

    if (!productDetails || productDetails.SoLuongTon === undefined) {
        Alert.alert('Lỗi', 'Không thể xác định số lượng tồn kho của sản phẩm.');
        return;
    }

    const newQuantity = item.SoLuong + change;

    if (newQuantity < 1) {
        // Nếu giảm về 0, hỏi người dùng có muốn xóa không
        Alert.alert(
            'Xác nhận xóa',
            `Bạn có muốn xóa "${item.TenSanPham}" khỏi giỏ hàng không?`,
            [
                { text: 'Hủy', style: 'cancel' },
                { text: 'Xóa', style: 'destructive', onPress: () => deleteItem(item) }
            ]
        );
        return;
    }

    if (newQuantity > productDetails.SoLuongTon) {
        Alert.alert('Hết hàng', `Sản phẩm "${item.TenSanPham}" chỉ còn ${productDetails.SoLuongTon} sản phẩm trong kho.`);
        return;
    }
    
    try {
      const response = await fetch(`${BASE_URL}/cartdetails/cartdetails/${item.MaChiTietGioHang}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          SoLuong: newQuantity,
          Gia: item.Gia,
        }),
      });

      if (!response.ok) {
        throw new Error('Không thể cập nhật số lượng');
      }

      // Cập nhật UI
      setCartItems(prevItems =>
        prevItems.map(i => 
          i.MaChiTietGioHang === item.MaChiTietGioHang
            ? { ...i, SoLuong: newQuantity }
            : i
        )
      );
    } catch (error) {
      console.error('Error updating quantity:', error);
      Alert.alert('Lỗi', 'Không thể cập nhật số lượng. Vui lòng thử lại!');
    }
  };

  const deleteItem = async (item: CartItem) => {
    Alert.alert(
      'Xác nhận xóa',
      `Bạn có chắc muốn xóa "${item.TenSanPham}" khỏi giỏ hàng?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${BASE_URL}/cartdetails/cartdetails/${item.MaChiTietGioHang}`, {
                method: 'DELETE',
              });

              if (!response.ok) {
                throw new Error('Không thể xóa sản phẩm');
              }

              // Cập nhật UI
              setCartItems(prevItems =>
                prevItems.filter(i => i.MaChiTietGioHang !== item.MaChiTietGioHang)
              );

              Alert.alert('Thành công', 'Đã xóa sản phẩm khỏi giỏ hàng');
            } catch (error) {
              console.error('Error deleting item:', error);
              Alert.alert('Lỗi', 'Không thể xóa sản phẩm. Vui lòng thử lại!');
            }
          }
        }
      ]
    );
  };

  const renderItem = ({ item }: { item: CartItem }) => (
    <TouchableOpacity 
      style={styles.item}
      onPress={() => navigation.navigate('Details', { productId: item.MaSanPham })} // Cho phép chuyển đến trang chi tiết
    >
        {item.Anh ? (
            <Image 
                source={{ uri: item.Anh }} 
                style={styles.itemImage} 
                onError={(e) => console.log('Lỗi tải ảnh giỏ hàng:', e.nativeEvent.error)}
            />
        ) : (
            <View style={styles.noImagePlaceholder}>
                <Ionicons name="image-outline" size={30} color="#bbb" />
            </View>
        )}
      
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.TenSanPham}</Text>
        <Text style={styles.itemPrice}>{Math.round(item.Gia).toLocaleString('vi-VN')}đ</Text>
        <View style={styles.quantityContainer}>
          <TouchableOpacity 
            style={styles.quantityButton} 
            onPress={() => updateQuantity(item, -1)}
          >
            <Text style={styles.quantityButtonText}>-</Text>
          </TouchableOpacity>
          <Text style={styles.itemQuantity}>{item.SoLuong}</Text>
          <TouchableOpacity 
            style={styles.quantityButton} 
            onPress={() => updateQuantity(item, 1)}
          >
            <Text style={styles.quantityButtonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.itemActions}>
        <Text style={styles.subtotal}>
          {Math.round(item.Gia * item.SoLuong).toLocaleString('vi-VN')}đ
        </Text>
        <TouchableOpacity 
          style={styles.deleteButton} 
          onPress={() => deleteItem(item)}
        >
          <Icon name="trash" size={20} color="#dc3545" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ marginTop: 10 }}>Đang tải giỏ hàng...</Text>
      </View>
    );
  }

  if (!isLoggedIn) {
    return (
      <View style={styles.loginRequiredContainer}>
        <MaterialCommunityIcons name="cart-off" size={100} color="#ccc" />
        <Text style={styles.loginRequiredTitle}>Vui lòng đăng nhập</Text>
        <Text style={styles.loginRequiredText}>
          Bạn cần đăng nhập để xem giỏ hàng và thực hiện mua sắm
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
      <FlatList
        data={cartItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.MaChiTietGioHang.toString()}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyCartContainer}>
            <MaterialCommunityIcons name="cart-outline" size={80} color="#ccc" />
            <Text style={styles.emptyCartText}>Giỏ hàng trống</Text>
            <Text style={styles.emptyCartSubtext}>
              Hãy thêm sản phẩm vào giỏ hàng để tiếp tục mua sắm
            </Text>
          </View>
        }
      />

      {cartItems.length > 0 && (
        <View style={styles.footer}>
          <Text style={styles.total}>Tổng: {Math.round(total).toLocaleString('vi-VN')}đ</Text>
          <TouchableOpacity 
            style={styles.checkoutButton} 
            onPress={() => navigation.navigate('Checkout')}
          >
            <Text style={styles.checkoutButtonText}>Thanh toán</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    padding: 15,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginRequiredContainer: {
    flex: 1,
    backgroundColor: '#f9f9f9',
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
  emptyCartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyCartText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 20,
  },
  emptyCartSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
  },
  item: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  itemImage: {
    width: 70,
    height: 70,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#e0e0e0', // Màu nền dự phòng cho ảnh
    resizeMode: 'cover',
  },
  noImagePlaceholder: { // Thêm style này cho trường hợp không có ảnh
    width: 70,
    height: 70,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
    marginBottom: 4,
  },
  itemQuantity: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    width: 40,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  quantityButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
    padding: 6,
    marginHorizontal: 5,
  },
  quantityButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  itemActions: {
    alignItems: 'flex-end',
  },
  subtotal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 8,
  },
  deleteButton: {
    padding: 8,
  },
  footer: {
    borderTopWidth: 1,
    borderColor: '#ddd',
    paddingTop: 15,
    marginTop: 10,
  },
  total: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  checkoutButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  checkoutButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
});