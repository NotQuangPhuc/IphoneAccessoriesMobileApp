import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import Icon from 'react-native-vector-icons/FontAwesome';
import { Ionicons } from '@expo/vector-icons';
import BASE_URL from '../config/apiConfig'; // Import BASE_URL từ file cấu hình
import { Dimensions } from 'react-native';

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
  // State cho modal lựa chọn series
  const [seriesModalVisible, setSeriesModalVisible] = useState(false);
  const [selectedSeries, setSelectedSeries] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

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

      // Bước 2: Lấy tất cả khuyến mãi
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
        const productDiscounts = allPromotionDetails.filter(
          (detail: any) => {
            const maSP = detail.maSanPham || detail.MaSanPham;
            return maSP === product.MaSanPham;
          }
        );

        if (productDiscounts.length > 0) {
          const maxDiscount = productDiscounts.reduce((max: any, current: any) => {
            const currentPercent = parseFloat(current.phanTramGiam || current.PhanTramGiam || 0);
            const maxPercent = parseFloat(max.phanTramGiam || max.PhanTramGiam || 0);
            return currentPercent > maxPercent ? current : max;
          });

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

  const processAddToCart = async (productToAdd: Product, series: string | null) => {
    if (!productToAdd) return;

    const priceToSave = productToAdd.giaGiam || productToAdd.Gia;

    setIsAddingToCart(true);

    try {
      const userJson = await AsyncStorage.getItem('user');
      if (!userJson) {
        Alert.alert('Lỗi', 'Không tìm thấy thông tin người dùng. Vui lòng đăng nhập lại.');
        setIsAddingToCart(false);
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
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ MaNguoiDung: maNguoiDung }),
        });
        if (!createCartResponse.ok) throw new Error('Không thể tạo giỏ hàng');
        userCart = await createCartResponse.json();
      }

      const maGioHang = userCart.MaGioHang || userCart.id;

      const cartDetailsResponse = await fetch(`${BASE_URL}/cartdetails/cartdetails`);
      const allCartDetails = await cartDetailsResponse.json();

      let itemNameForCart = productToAdd.TenSanPham;
      if (series) {
        itemNameForCart = `${productToAdd.TenSanPham} - ${series}`;
      }

      const existingItem = allCartDetails.find(
        (item: any) =>
          item.MaGioHang === maGioHang &&
          item.MaSanPham === productToAdd.MaSanPham
      );

      let maChiTietGioHang;
      if (existingItem) {
        const updateResponse = await fetch(`${BASE_URL}/cartdetails/cartdetails/${existingItem.MaChiTietGioHang}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            SoLuong: existingItem.SoLuong + 1,
            Gia: priceToSave,
          }),
        });
        if (!updateResponse.ok) throw new Error('Không thể cập nhật giỏ hàng');
        maChiTietGioHang = existingItem.MaChiTietGioHang;
      } else {
        const addResponse = await fetch(`${BASE_URL}/cartdetails/cartdetails`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            MaGioHang: maGioHang,
            MaSanPham: productToAdd.MaSanPham,
            SoLuong: 1,
            Gia: priceToSave,
          }),
        });
        if (!addResponse.ok) throw new Error('Không thể thêm sản phẩm vào giỏ hàng');
        const newCartDetail = await addResponse.json();
        maChiTietGioHang = newCartDetail.MaChiTietGioHang || newCartDetail.id;
      }

      // Lưu series vào AsyncStorage
      if (series) {
        await AsyncStorage.setItem(`cartItemSeries_${maChiTietGioHang}`, series);
      }

      Alert.alert(
        '✅ Thành công',
        `Đã thêm "${itemNameForCart}" vào giỏ hàng!`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Lỗi khi thêm vào giỏ hàng:', error);
      Alert.alert(
        'Lỗi',
        'Không thể thêm sản phẩm vào giỏ hàng. Vui lòng thử lại!',
        [{ text: 'OK' }]
      );
    } finally {
      setIsAddingToCart(false);
      setSeriesModalVisible(false);
      setSelectedSeries(null);
      setSelectedProduct(null);
    }
  };

  const handleAddToCart = async (product: Product, event: any) => {
    event.stopPropagation();

    if (!isLoggedIn) {
      Alert.alert(
        '🔒 Yêu cầu đăng nhập',
        'Bạn cần phải đăng nhập để sử dụng chức năng giỏ hàng!',
        [
          { text: 'Hủy', style: 'cancel' },
          { text: 'Đăng nhập', onPress: () => navigation.navigate('Login') }
        ]
      );
      return;
    }

    if (product.MaDanhMuc === 1 || product.MaDanhMuc === 2) {
      setSelectedProduct(product);
      setSelectedSeries(null);
      setSeriesModalVisible(true);
      return;
    }

    await processAddToCart(product, null);
  };

  const renderProduct = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => navigation.navigate('Details', { productId: item.MaSanPham })}
      activeOpacity={0.7}
    >
      <View style={styles.imageWrapper}>
        <Image
          source={item.Anh ? { uri: item.Anh } : require('../assets/product/iphone_case.png')}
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
          style={[styles.addButton, isAddingToCart && styles.disabledButton]}
          onPress={(e) => handleAddToCart(item, e)}
          disabled={isAddingToCart}
        >
          {isAddingToCart && selectedProduct?.MaSanPham === item.MaSanPham ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Icon name="shopping-cart" size={12} color="#fff" />
          )}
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

      <Modal
        visible={seriesModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSeriesModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn phiên bản iPhone</Text>
              <TouchableOpacity onPress={() => setSeriesModalVisible(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: Dimensions.get('window').height * 0.5 }}>
              {[
                'iPhone 7', 'iPhone 7 Plus',
                'iPhone 8', 'iPhone 8 Plus', 'iPhone X', 'iPhone Xs',
                'iPhone 11', 'iPhone 11 Pro', 'iPhone 11 Pro Max',
                'iPhone SE (2020)',
                'iPhone 12', 'iPhone 12 Mini', 'iPhone 12 Pro', 'iPhone 12 Pro Max',
                'iPhone 13', 'iPhone 13 Mini', 'iPhone 13 Pro', 'iPhone 13 Pro Max',
                'iPhone SE (2022)',
                'iPhone 14', 'iPhone 14 Plus', 'iPhone 14 Pro', 'iPhone 14 Pro Max',
                'iPhone 15', 'iPhone 15 Plus', 'iPhone 15 Pro', 'iPhone 15 Pro Max',
                'iPhone 16', 'iPhone 16 Plus', 'iPhone 16 Pro', 'iPhone 16 Pro Max', 'iPhone 16e',
                'iPhone 17', 'iPhone 17 Plus', 'iPhone 17 Pro', 'iPhone 17 Pro Max', 'iPhone 17 Air',
              ].map((series) => (
                <TouchableOpacity
                  key={series}
                  style={[
                    styles.seriesOption,
                    selectedSeries === series && styles.selectedSeriesOption
                  ]}
                  onPress={() => setSelectedSeries(series)}
                >
                  <Text style={[
                    styles.seriesOptionText,
                    selectedSeries === series && styles.selectedSeriesOptionText
                  ]}>
                    {series}
                  </Text>
                  {selectedSeries === series && (
                    <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[
                styles.submitButton,
                !selectedSeries && styles.disabledButton,
                isAddingToCart && styles.disabledButton
              ]}
              onPress={() => {
                if (selectedSeries && selectedProduct) {
                  processAddToCart(selectedProduct, selectedSeries);
                } else if (!selectedSeries) {
                  Alert.alert('Lỗi', 'Vui lòng chọn một phiên bản.');
                }
              }}
              disabled={!selectedSeries || isAddingToCart}
            >
              {isAddingToCart ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitButtonText}>Thêm vào giỏ hàng</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  seriesOption: {
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  selectedSeriesOption: {
    backgroundColor: '#e6f2ff',
  },
  seriesOptionText: {
    fontSize: 16,
    color: '#333',
  },
  selectedSeriesOptionText: {
    fontWeight: 'bold',
    color: '#007AFF',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    backgroundColor: '#a9a9a9',
  },
});