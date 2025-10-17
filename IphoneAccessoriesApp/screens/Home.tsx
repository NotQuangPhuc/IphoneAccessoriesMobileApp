import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/FontAwesome';
import { Keyboard } from 'react-native';
import BASE_URL from '../config/apiConfig'; // Import BASE_URL từ file cấu hình

type RootStackParamList = {
  Details: { productId: number };
  Home: undefined;
  ProductList: { categoryId: number; categoryName: string; categoryDescription: string };
};
type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Details' | 'ProductList'>;
type Product = {
  MaSanPham: number;
  TenSanPham: string;
  MoTa: string;
  Gia: number;
  Anh: string; // Đây sẽ là URL của Cloudinary
  MaDanhMuc: number;
  SoLuongTon: number;
};
type Category = {
  id: number;
  name: string;
  description: string;
  image?: any; // Vẫn là local asset
};
type PromotionDetailProduct = {
  maChiTietKhuyenMai: number;
  maKhuyenMai: number;
  maSanPham: number;
  phanTramGiam: number;
  TenSanPham: string;
  Gia: number;
  Anh: string; // Đây sẽ là URL của Cloudinary
};
type Promotion = {
  MaKhuyenMai: number | null;
  TenKhuyenMai: string;
  NgayBatDau: string;
  NgayKetThuc: string;
  details: PromotionDetailProduct[];
};

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('Phụ kiện nổi bật');
  const [randomProducts, setRandomProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [promotionsLoading, setPromotionsLoading] = useState(true);
  const [promotionsError, setPromotionsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSearchResults = async (keyword: string) => {
    if (!keyword.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch(
        `${BASE_URL}/products/products/search?tenSanPham=${encodeURIComponent(keyword)}`
      );
      const data = await response.json();
      setSearchResults(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('Lỗi tìm kiếm:', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      setCategoriesError(null);
      const response = await fetch(`${BASE_URL}/categories/categories`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      const categoryImages: Record<number, any> = {
        1: require('../assets/categories/danhmucoplung.png'),
        2: require('../assets/categories/danhmuckinhcuongluc.png'),
        3: require('../assets/categories/danhmucsaccap.png'),
        4: require('../assets/categories/danhmucairpods.png'),
        5: require('../assets/categories/danhmucmagsafe.png'),
      };
      const mappedCategories: Category[] = data.map((item: any) => ({
        id: item.MaDanhMuc ?? 0,
        name: item.TenDanhMuc ?? 'Không có tên',
        description: item.MoTa ?? '',
        image: categoryImages[item.MaDanhMuc] || require('../assets/product/caseairpods.png'),
      }));
      setCategories(mappedCategories);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('Lỗi fetch categories:', errorMessage);
      setCategoriesError(`Không thể tải danh mục: ${errorMessage}`);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchRandomProducts = async () => {
    try {
      setProductsLoading(true);
      setProductsError(null);
      const response = await fetch(`${BASE_URL}/products/products`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data: any[] = await response.json();
      const validProducts = data
        .filter((item) => item.MaSanPham && item.TenSanPham && item.Gia != null)
        .map((item) => ({
          MaSanPham: item.MaSanPham ?? 0,
          TenSanPham: item.TenSanPham ?? 'Không có tên',
          MoTa: item.MoTa ?? '',
          Gia: item.Gia ?? 0,
          Anh: item.Anh ?? '', // URL từ Cloudinary
          MaDanhMuc: item.MaDanhMuc ?? 0,
          SoLuongTon: item.SoLuongTon ?? 0,
        }));
      const shuffled = validProducts.sort(() => 0.5 - Math.random());
      setRandomProducts(shuffled.slice(0, 10));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('Lỗi fetch random products:', errorMessage);
      setProductsError(`Không thể tải sản phẩm: ${errorMessage}`);
    } finally {
      setProductsLoading(false);
    }
  };

  const fetchPromotionsWithDetails = async () => {
    try {
      setPromotionsLoading(true);
      setPromotionsError(null);

      const promotionsResponse = await fetch(`${BASE_URL}/promotions/promotions`);
      if (!promotionsResponse.ok) throw new Error('Không thể tải chương trình khuyến mãi');
      const promotionsData = await promotionsResponse.json();

      const promotionsWithDetails = await Promise.all(
        promotionsData.map(async (promo: any) => {
          if (!promo.MaKhuyenMai || typeof promo.MaKhuyenMai !== 'number') {
            return {
              MaKhuyenMai: null,
              TenKhuyenMai: promo.TenKhuyenMai || 'Không có tên',
              NgayBatDau: promo.NgayBatDau
                ? new Date(promo.NgayBatDau).toLocaleDateString('vi-VN')
                : '',
              NgayKetThuc: promo.NgayKetThuc
                ? new Date(promo.NgayKetThuc).toLocaleDateString('vi-VN')
                : '',
              details: [],
            };
          }

          try {
            const detailsResponse = await fetch(
              `${BASE_URL}/promotion-details/promotion-details/with-products/${promo.MaKhuyenMai}`
            );
            const detailsData = detailsResponse.ok ? await detailsResponse.json() : [];
            return {
              MaKhuyenMai: promo.MaKhuyenMai,
              TenKhuyenMai: promo.TenKhuyenMai || 'Không có tên',
              NgayBatDau: new Date(promo.NgayBatDau).toLocaleDateString('vi-VN'),
              NgayKetThuc: new Date(promo.NgayKetThuc).toLocaleDateString('vi-VN'),
              details: detailsData,
            };
          } catch (error) {
            return {
              MaKhuyenMai: promo.MaKhuyenMai,
              TenKhuyenMai: promo.TenKhuyenMai || 'Không có tên',
              NgayBatDau: new Date(promo.NgayBatDau).toLocaleDateString('vi-VN'),
              NgayKetThuc: new Date(promo.NgayKetThuc).toLocaleDateString('vi-VN'),
              details: [],
            };
          }
        })
      );

      setPromotions(promotionsWithDetails.filter((p) => p.MaKhuyenMai && p.details.length > 0));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setPromotionsError(`Lỗi tải khuyến mãi: ${errorMessage}`);
    } finally {
      setPromotionsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchPromotionsWithDetails(),
      fetchCategories(),
      fetchRandomProducts(),
    ]);
    setRefreshing(false);
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchSearchResults(searchTerm);
    }, 400);
    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  useEffect(() => {
    fetchPromotionsWithDetails();
    fetchCategories();
    fetchRandomProducts();
  }, []);

  const createMainData = () => {
    const data = [];

    data.push({ type: 'header', id: 'header' });

    if (promotionsLoading) {
      data.push({ type: 'loading', id: 'promotionsLoading', message: 'Đang tải khuyến mãi...' });
    } else if (promotionsError) {
      data.push({ type: 'error', id: 'promotionsError', error: promotionsError, retryAction: fetchPromotionsWithDetails });
    } else if (promotions.length === 0) {
      data.push({
        type: 'noPromotions',
        id: 'noPromotions',
        message: 'Hiện không có chương trình khuyến mãi nào.',
      });
    } else {
      promotions.forEach((promo) => {
        data.push({ type: 'promotionHeader', id: `promoHeader_${promo.MaKhuyenMai}`, data: promo });
        data.push({ type: 'promotionItems', id: `promoItems_${promo.MaKhuyenMai}`, data: promo.details });
      });
    }

    data.push({ type: 'categoryTabs', id: 'categoryTabs' });

    if (activeTab === 'Phụ kiện nổi bật') {
      if (categoriesLoading) {
        data.push({ type: 'loading', id: 'categoriesLoading', message: 'Đang tải danh mục...' });
      } else if (categoriesError) {
        data.push({ type: 'error', id: 'categoriesError', error: categoriesError, retryAction: fetchCategories });
      } else {
        categories.forEach((category) => {
          data.push({ type: 'category', id: `category_${category.id}`, data: category });
        });
      }
    } else {
      if (productsLoading) {
        data.push({ type: 'loading', id: 'productsLoading', message: 'Đang tải sản phẩm...' });
      } else if (productsError) {
        data.push({ type: 'error', id: 'productsError', error: productsError, retryAction: fetchRandomProducts });
      } else {
        randomProducts.forEach((product) => {
          data.push({ type: 'product', id: `product_${product.MaSanPham}`, data: product });
        });
      }
    }

    return data;
  };

  const renderMainItem = ({ item }: { item: any }) => {
    switch (item.type) {
      case 'header':
        return (
          <View style={styles.header}>
            <View style={styles.searchBar}>
              <Icon name="search" size={16} color="#888" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Tìm phụ kiện iPhone..."
                placeholderTextColor="#888"
                value={searchTerm}
                onChangeText={setSearchTerm}
              />
              {searchTerm.length > 0 && (
                <TouchableOpacity onPress={() => setSearchTerm('')}>
                  <Icon name="times-circle" size={16} color="#888" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        );

      case 'promotionHeader':
        const promo = item.data;
        return (
          <View style={styles.sectionHeader}>
            <View style={styles.promotionHeaderContent}>
              <Icon name="gift" size={20} color="#FF3B30" style={{ marginRight: 8 }} />
              <View>
                <Text style={styles.sectionTitle}>{promo.TenKhuyenMai.toUpperCase()}</Text>
                <Text style={styles.promoDate}>
                  {`${promo.NgayBatDau} - ${promo.NgayKetThuc}`}
                </Text>
              </View>
            </View>
          </View>
        );

      case 'promotionItems':
        return (
          <FlatList
            horizontal
            data={item.data}
            renderItem={({ item: promoItem }: { item: PromotionDetailProduct }) => {
              const originalPrice = promoItem.Gia;
              const discountPercentage = promoItem.phanTramGiam;
              const discountedPrice = originalPrice * (1 - discountPercentage / 100);
              // Sử dụng promoItem.Anh từ Cloudinary
              const imageSource = promoItem.Anh ? { uri: promoItem.Anh } : require('../assets/product/caseairpods.png');

              return (
                <TouchableOpacity
                  style={styles.promoCard}
                  onPress={() => navigation.navigate('Details', { productId: promoItem.maSanPham })}
                  activeOpacity={0.7}
                >
                  <Image source={imageSource} style={styles.promoImage} resizeMode="cover" />
                  <View style={styles.promoDiscountBadge}>
                    <Text style={styles.promoDiscountText}>-{discountPercentage}%</Text>
                  </View>
                  <View style={styles.promoInfo}>
                    <Text style={styles.promoTitle} numberOfLines={2}>
                      {promoItem.TenSanPham}
                    </Text>
                    <View style={styles.priceContainer}>
                      <Text style={styles.promoPrice}>
                        {Math.round(discountedPrice).toLocaleString('vi-VN')}đ
                      </Text>
                      <Text style={styles.promoOriginalPrice}>
                        {Math.round(originalPrice).toLocaleString('vi-VN')}đ
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            }}
            keyExtractor={(promoItem) => promoItem.maChiTietKhuyenMai.toString()}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promoList}
            nestedScrollEnabled={true}
          />
        );

      case 'categoryTabs':
        return (
          <View style={styles.categoryTabs}>
            {[{ name: 'Phụ kiện nổi bật' }, { name: 'Dành riêng cho bạn' }].map((tab, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.categoryTab, activeTab === tab.name && styles.activeTab]}
                onPress={() => setActiveTab(tab.name)}
                activeOpacity={0.7}
              >
                <Text style={[styles.categoryTabText, activeTab === tab.name && styles.activeTabText]}>
                  {tab.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      case 'loading':
        return (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>{item.message}</Text>
          </View>
        );

      case 'error':
        return (
          <View style={styles.errorContainer}>
            <Icon name="exclamation-circle" size={40} color="#FF3B30" />
            <Text style={styles.errorText}>{item.error}</Text>
            <TouchableOpacity onPress={item.retryAction} style={styles.retryButton}>
              <Text style={styles.retryText}>Thử lại</Text>
            </TouchableOpacity>
          </View>
        );

      case 'noPromotions':
        return (
          <View style={styles.emptyContainer}>
            <Icon name="tag" size={40} color="#ccc" />
            <Text style={styles.emptyText}>{item.message}</Text>
          </View>
        );

      case 'category':
        return (
          <TouchableOpacity
            style={styles.categoryCard}
            onPress={() =>
              navigation.navigate('ProductList', {
                categoryId: item.data.id,
                categoryName: item.data.name,
                categoryDescription: item.data.description,
              })
            }
            activeOpacity={0.7}
          >
            <Image source={item.data.image} style={styles.categoryLogo} resizeMode="cover" />
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryName} numberOfLines={1}>
                {item.data.name}
              </Text>
              <Text style={styles.categoryDesc} numberOfLines={2}>
                {item.data.description}
              </Text>
              <View style={styles.tagsContainer}>
                <View style={styles.tag}>
                  <Icon name="bolt" size={10} color="#FF9500" style={{ marginRight: 4 }} />
                  <Text style={styles.tagText}>Flash Sale</Text>
                </View>
                <View style={styles.tag}>
                  <Icon name="tag" size={10} color="#007AFF" style={{ marginRight: 4 }} />
                  <Text style={styles.tagText}>Giảm 10%</Text>
                </View>
              </View>
            </View>
            <Icon name="chevron-right" size={16} color="#ccc" />
          </TouchableOpacity>
        );

      case 'product':
        // Sử dụng item.data.Anh từ Cloudinary
        const productImageSource = item.data.Anh ? { uri: item.data.Anh } : require('../assets/product/iphone_case.png');
        return (
          <TouchableOpacity
            style={styles.productCard}
            onPress={() => navigation.navigate('Details', { productId: item.data.MaSanPham })}
            activeOpacity={0.7}
          >
            <View style={styles.imageWrapper}>
              <Image source={productImageSource} style={styles.productImage} />
            </View>
            <View style={styles.productInfo}>
              <Text style={styles.productName} numberOfLines={2}>{item.data.TenSanPham}</Text>
              <Text style={styles.productPrice}>{Math.round(item.data.Gia).toLocaleString('vi-VN')}đ</Text>
              <Text style={styles.productDesc} numberOfLines={1}>{item.data.MoTa}</Text>
              <View style={styles.stockBadge}>
                <Icon name="check-circle" size={12} color="#34C759" style={{ marginRight: 4 }} />
                <Text style={styles.stockText}>Còn {item.data.SoLuongTon} sản phẩm</Text>
              </View>
            </View>
          </TouchableOpacity>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={createMainData()}
        renderItem={renderMainItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.mainList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
            tintColor="#007AFF"
          />
        }
      />

      {searchTerm.length > 0 && (
        <View style={styles.searchResultsOverlay}>
          {loading ? (
            <View style={styles.searchLoadingContainer}>
              <ActivityIndicator size="small" color="#007AFF" />
            </View>
          ) : searchResults.length > 0 ? (
            <FlatList
              data={searchResults}
              keyExtractor={(searchItem) => searchItem.MaSanPham.toString()}
              renderItem={({ item: searchItem }) => {
                // Sử dụng searchItem.Anh từ Cloudinary
                const searchImageSource = searchItem.Anh ? { uri: searchItem.Anh } : require('../assets/product/iphone_case.png');
                return (
                  <TouchableOpacity
                    style={styles.searchResultItem}
                    onPress={() => {
                      setSearchTerm('');
                      setSearchResults([]);
                      Keyboard.dismiss();
                      navigation.navigate('Details', { productId: searchItem.MaSanPham });
                    }}
                    activeOpacity={0.7}
                  >
                    <Image source={searchImageSource} style={styles.resultImage} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={styles.resultName}>
                        {searchItem.TenSanPham}
                      </Text>
                      <Text style={styles.resultPrice}>
                        {Math.round(searchItem.Gia).toLocaleString('vi-VN')}đ
                      </Text>
                    </View>
                    <Icon name="arrow-right" size={14} color="#ccc" />
                  </TouchableOpacity>
                );
              }}
              style={{ maxHeight: 300 }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
            />
          ) : (
            <View style={styles.noResultContainer}>
              <Icon name="search" size={30} color="#ccc" />
              <Text style={styles.noResultText}>Không tìm thấy sản phẩm</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  mainList: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  header: {
    padding: 15,
    paddingTop: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#333',
  },
  sectionHeader: {
    padding: 15,
    paddingBottom: 10,
    backgroundColor: '#fff',
    marginTop: 8,
  },
  promotionHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoDate: {
    color: '#666',
    fontSize: 13,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#333',
  },
  promoList: {
    paddingHorizontal: 15,
    paddingBottom: 15,
    backgroundColor: '#fff',
  },
  promoCard: {
    width: 160,
    marginRight: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  promoImage: {
    width: '100%',
    height: 140,
  },
  promoDiscountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#FF3B30',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  promoDiscountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  promoInfo: {
    padding: 10,
  },
  promoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    minHeight: 36,
    marginBottom: 6,
  },
  priceContainer: {
    flexDirection: 'column',
    gap: 2,
  },
  promoPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF3B30',
  },
  promoOriginalPrice: {
    fontSize: 12,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  categoryTabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    marginTop: 8,
    marginBottom: 8,
  },
  categoryTab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
  },
  activeTab: {
    backgroundColor: '#007aff',
  },
  categoryTabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  activeTabText: {
    color: '#fff',
  },
  categoryCard: {
    marginBottom: 8,
    marginHorizontal: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  categoryLogo: {
    width: 70,
    height: 70,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#f9f9f9',
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#333',
  },
  categoryDesc: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
    lineHeight: 18,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FF9500',
  },
  searchResultsOverlay: {
    position: 'absolute',
    top: 75,
    left: 15,
    right: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    maxHeight: 300,
  },
  searchLoadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  resultImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#f9f9f9',
  },
  resultName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  resultPrice: {
    fontSize: 13,
    color: '#007AFF',
    fontWeight: '600',
  },
  noResultContainer: {
    padding: 30,
    alignItems: 'center',
  },
  noResultText: {
    textAlign: 'center',
    marginTop: 10,
    color: '#999',
    fontSize: 14,
  },
  loadingContainer: {
    padding: 30,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  errorContainer: {
    padding: 30,
    alignItems: 'center',
  },
  errorText: {
    color: '#FF3B30',
    marginTop: 10,
    marginBottom: 15,
    textAlign: 'center',
    fontSize: 14,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 10,
    color: '#999',
    fontSize: 14,
  },
  productCard: {
    marginBottom: 8,
    marginHorizontal: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  imageWrapper: {
    width: 70,
    height: 70,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#f9f9f9',
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
    color: '#333',
    lineHeight: 20,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  productDesc: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
  },
  stockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stockText: {
    fontSize: 12,
    color: '#34C759',
    fontWeight: '500',
  },
});