import { StyleSheet, Text, View, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useState, useEffect } from 'react';
import BASE_URL from '../config/apiConfig'; // Import BASE_URL từ file cấu hình

type RootStackParamList = {
  ProductList: { categoryId: number; categoryName: string; categoryDescription: string };
  Details: { productId: number };
};

type CategoriesScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ProductList'>;

type Category = {
  id: number;
  name: string;
  description: string;
  image?: any;
};

export default function CategoriesScreen() {
  const navigation = useNavigation<CategoriesScreenNavigationProp>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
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
        id: item.MaDanhMuc,
        name: item.TenDanhMuc,
        description: item.MoTa || '',
        image: categoryImages[item.MaDanhMuc] || require('../assets/product/caseairpods.png'), // ảnh mặc định
      }));
      setCategories(mappedCategories);
    } catch (err) {
      console.error('Lỗi fetch categories:', err);
      setError('Không thể tải danh mục từ server.');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item, index }: { item: Category; index: number }) => {
    // Kiểm tra nếu là item cuối và có số lẻ items
    const isLastOddItem = index === categories.length - 1 && categories.length % 2 === 1;
    
    return (
      <TouchableOpacity
        style={[
          styles.card,
          isLastOddItem && styles.cardLastOdd // Style đặc biệt cho item cuối lẻ
        ]}
        onPress={() =>
          navigation.navigate('ProductList', {
            categoryId: item.id,
            categoryName: item.name,
            categoryDescription: item.description,
          })
        }
      >
        <Image source={item.image} style={styles.cardImage} />
        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardDesc} numberOfLines={2}>
            {item.description}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // Custom function để xử lý columnWrapperStyle
  const getColumnWrapperStyle = ({ index }: { index: number }) => {
    // Nếu là hàng cuối và có item lẻ, căn trái
    const isLastRow = index === Math.floor(categories.length / 2);
    const hasOddItems = categories.length % 2 === 1;
    
    if (isLastRow && hasOddItems) {
      return { justifyContent: 'flex-start', paddingHorizontal: 10 };
    }
    return { justifyContent: 'space-between', paddingHorizontal: 10 };
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ marginTop: 10 }}>Đang tải danh mục...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: 'red', marginBottom: 10 }}>{error}</Text>
        <TouchableOpacity onPress={fetchCategories} style={styles.retryButton}>
          <Text style={styles.retryText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={categories}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 10 }}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={<Text style={{ textAlign: 'center' }}>Không có danh mục nào.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    paddingTop: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 15,
    overflow: 'hidden',
    elevation: 3, // Android shadow
    shadowColor: '#000', // iOS shadow
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    width: '47%', // Đặt width cố định để đảm bảo kích thước đồng nhất
  },
  cardLastOdd: {
    // Style cho item cuối khi số lẻ - giữ nguyên kích thước
    width: '47%',
    marginRight: 'auto', // Đẩy về phía trái
  },
  cardImage: {
    width: '100%',
    height: 120,
    resizeMode: 'cover',
  },
  cardContent: {
    padding: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  cardDesc: {
    fontSize: 13,
    color: '#666',
    marginTop: 5,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
  },
});