import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import Icon from 'react-native-vector-icons/FontAwesome';
import BASE_URL from '../config/apiConfig'; // Import BASE_URL từ file cấu hình

type RootStackParamList = {
  ProductList: { categoryId: number; categoryName: string; categoryDescription: string };
  Details: { productId: number };
  Login: undefined;
};

type ProductListScreenNavigationProp = StackNavigationProp<RootStackParamList>;

type Product = {
  MaSanPham: number;
  TenSanPham: string;
  MoTa: string;
  Gia: number;
  Anh: string; // Đây sẽ là URL của Cloudinary
  MaDanhMuc: number;
  SoLuongTon: number;
  SoLuongDaBan: number;
  phanTramGiam?: number;
  giaGiam?: number;
};

export default function ProductListScreen() {
  const navigation = useNavigation<ProductListScreenNavigationProp>();
  const route = useRoute<any>();
  const { categoryId, categoryName, categoryDescription } = route.params;
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      checkLoginStatus();
    }, [])
  );

  useEffect(() => {
    fetchProductsWithDiscounts();
  }, [categoryId]);

  const checkLoginStatus = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      setIsLoggedIn(!!userJson);
    } catch (error) {
      console.error('Error checking login status:', error);
      setIsLoggedIn(false);
    }
  };

  const fetchProductsWithDiscounts = async () => {
    try {
      setLoading(true);
      setError(null);

      // Bước 1: Lấy danh sách sản phẩm theo danh mục
      const productsResponse = await fetch(`${BASE_URL}/products/products/byCategory/${categoryId}`);
      if (!productsResponse.ok) throw new Error(`HTTP error! status: ${productsResponse.status}`);
      const productsData = await productsResponse.json();

      // Bước 2: Lấy tất cả khuyến mãi (không kiểm tra ngày hết hạn)
      const promotionsResponse = await fetch(`${BASE_URL}/promotions/promotions`);
      const promotionsData = promotionsResponse.ok ? await promotionsResponse.json() : [];

      // Bước 3: Lấy chi tiết khuyến mãi cho tất cả chương trình
      const allPromotionDetails: any[] = [];
      for (const promo of promotionsData) {
        try {
          const detailsResponse = await fetch(
            `${BASE_URL}/promotion-details/promotion-details/with-products/${promo.MaKhuyenMai}`
          );
          if (detailsResponse.ok) {
            const details = await detailsResponse.json();
            allPromotionDetails.push(...details);
          }
        } catch (err) {
          console.error(`Error fetching promotion details for ${promo.MaKhuyenMai}:`, err);
        }
      }

      // Bước 4: Áp dụng giảm giá vào sản phẩm
      const productsWithDiscounts = productsData.map((product: Product) => {
        // Tìm khuyến mãi cao nhất cho sản phẩm này
        const productDiscounts = allPromotionDetails.filter(
          (detail: any) => {
            const maSP = detail.maSanPham || detail.MaSanPham;
            return maSP === product.MaSanPham;
          }
        );

        if (productDiscounts.length > 0) {
          // Lấy khuyến mãi có phần trăm giảm cao nhất
          const maxDiscount = productDiscounts.reduce((max: any, current: any) => {
            // Convert string to number
            const currentPercent = parseFloat(current.phanTramGiam || current.PhanTramGiam || 0);
            const maxPercent = parseFloat(max.phanTramGiam || max.PhanTramGiam || 0);
            return currentPercent > maxPercent ? current : max;
          });

          // Convert string to number
          const discountPercent = parseFloat(maxDiscount.phanTramGiam || maxDiscount.PhanTramGiam || 0);

          if (discountPercent > 0) {
            const discountedPrice = product.Gia * (1 - discountPercent / 100);
            return {
              ...product,
              phanTramGiam: discountPercent,
              giaGiam: discountedPrice,
            };
          }
        }

        return product;
      });

      setProducts(productsWithDiscounts);
    } catch (err) {
      console.error('Lỗi fetch products:', err);
      setError('Không thể tải sản phẩm từ server.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (product: Product) => {
    if (!isLoggedIn) {
      Alert.alert(
        '🔒 Yêu cầu đăng nhập',
        'Bạn cần phải đăng nhập để sử dụng chức năng giỏ hàng!',
        [
          { text: 'Hủy', style: 'cancel' },
          {
            text: 'Đăng nhập',
            onPress: () => navigation.navigate('Login')
          }
        ]
      );
      return;
    }

    try {
      const userJson = await AsyncStorage.getItem('user');
      if (!userJson) {
        Alert.alert('Lỗi', 'Không tìm thấy thông tin người dùng');
        return;
      }

      const user = JSON.parse(userJson);
      const maNguoiDung = user.MaNguoiDung;

      const cartResponse = await fetch(`${BASE_URL}/carts/cart`);
      const allCarts = await cartResponse.json();

      let userCart = allCarts.find((cart: any) => cart.MaNguoiDung === maNguoiDung);

      if (!userCart) {
        const createCartResponse = await fetch(`${BASE_URL}/carts/cart`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            MaNguoiDung: maNguoiDung
          }),
        });

        if (!createCartResponse.ok) {
          throw new Error('Không thể tạo giỏ hàng');
        }

        userCart = await createCartResponse.json();
      }

      const maGioHang = userCart.MaGioHang || userCart.id;

      const cartDetailsResponse = await fetch(`${BASE_URL}/cartdetails/cartdetails`);
      const allCartDetails = await cartDetailsResponse.json();

      const existingItem = allCartDetails.find(
        (item: any) => item.MaGioHang === maGioHang && item.MaSanPham === product.MaSanPham
      );

      // Lưu giá đã giảm nếu có, không thì lưu giá gốc
      const priceToSave = product.giaGiam || product.Gia;

      if (existingItem) {
        const updateResponse = await fetch(`${BASE_URL}/cartdetails/cartdetails/${existingItem.MaChiTietGioHang}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            SoLuong: existingItem.SoLuong + 1,
            Gia: priceToSave,
          }),
        });

        if (!updateResponse.ok) {
          throw new Error('Không thể cập nhật giỏ hàng');
        }
      } else {
        const addResponse = await fetch(`${BASE_URL}/cartdetails/cartdetails`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            MaGioHang: maGioHang,
            MaSanPham: product.MaSanPham,
            SoLuong: 1,
            Gia: priceToSave,
          }),
        });

        if (!addResponse.ok) {
          throw new Error('Không thể thêm sản phẩm vào giỏ hàng');
        }
      }

      Alert.alert(
        '✅ Thành công',
        `Đã thêm "${product.TenSanPham}" vào giỏ hàng!`,
        [{ text: 'OK' }]
      );

    } catch (error) {
      console.error('Lỗi khi thêm vào giỏ hàng:', error);
      Alert.alert(
        'Lỗi',
        'Không thể thêm sản phẩm vào giỏ hàng. Vui lòng thử lại!',
        [{ text: 'OK' }]
      );
    }
  };

  const renderProduct = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => navigation.navigate('Details', { productId: item.MaSanPham })}
      activeOpacity={0.7}
    >
      <View style={styles.imageWrapper}>
        {/* Sử dụng item.Anh từ Cloudinary */}
        <Image
          source={item.Anh ? { uri: item.Anh } : require('../assets/product/iphone_case.png')} // Fallback image
          style={styles.productImage}
        />
        {item.phanTramGiam && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>-{item.phanTramGiam}%</Text>
          </View>
        )}
      </View>
      <Text style={styles.productName} numberOfLines={2}>{item.TenSanPham}</Text>

      {item.giaGiam ? (
        <View style={styles.priceContainer}>
          <Text style={styles.productPrice}>
            {Math.round(item.giaGiam).toLocaleString('vi-VN')}đ
          </Text>
          <Text style={styles.originalPrice}>
            {Math.round(item.Gia).toLocaleString('vi-VN')}đ
          </Text>
        </View>
      ) : (
        <Text style={styles.productPrice}>
          {Math.round(item.Gia).toLocaleString('vi-VN')}đ
        </Text>
      )}

      <View style={styles.bottomRow}>
        <Text style={styles.soldText}>
          {item.SoLuongDaBan ? `${item.SoLuongDaBan.toLocaleString('vi-VN')} đã bán` : ''}
        </Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={(e) => {
            e.stopPropagation();
            handleAddToCart(item);
          }}
        >
          <Icon name="shopping-cart" size={12} color="#fff" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Đang tải sản phẩm...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Icon name="exclamation-circle" size={50} color="#FF3B30" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchProductsWithDiscounts}>
          <Text style={styles.retryButtonText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.categoryHeader}>
        <Text style={styles.categoryTitle}>{categoryName}</Text>
        {categoryDescription ? (
          <Text style={styles.categoryDesc}>{categoryDescription}</Text>
        ) : null}
        <Text style={styles.productCount}>
          {products.length} sản phẩm
        </Text>
      </View>

      <FlatList
        style={{ flex: 1 }}
        data={products}
        renderItem={renderProduct}
        keyExtractor={(item) => item.MaSanPham.toString()}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="inbox" size={60} color="#ccc" />
            <Text style={styles.emptyListText}>Không có sản phẩm nào.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  errorText: {
    color: '#FF3B30',
    marginTop: 15,
    marginBottom: 15,
    textAlign: 'center',
    fontSize: 14,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  categoryHeader: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  categoryTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  categoryDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    lineHeight: 20,
  },
  productCount: {
    fontSize: 13,
    color: '#999',
    marginTop: 6,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  listContent: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  productCard: {
    backgroundColor: '#fff',
    width: '48%',
    marginBottom: 12,
    borderRadius: 12,
    padding: 10,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  imageWrapper: {
    width: '100%',
    height: 140,
    borderRadius: 8,
    marginBottom: 8,
    overflow: 'hidden',
    backgroundColor: '#f9f9f9',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: '#FF3B30',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  discountText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
    minHeight: 36,
    lineHeight: 18,
  },
  priceContainer: {
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF3B30',
    marginBottom: 2,
  },
  originalPrice: {
    fontSize: 12,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  soldText: {
    fontSize: 11,
    color: '#888',
    flex: 1,
  },
  addButton: {
    backgroundColor: '#007AFF',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyListText: {
    textAlign: 'center',
    marginTop: 15,
    color: '#999',
    fontSize: 14,
  },
});