import {
    StyleSheet,
    Text,
    View,
    ActivityIndicator,
    Image,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    Platform,
    SafeAreaView,
    Alert,
    Modal,
    TextInput,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import BASE_URL from '../config/apiConfig'; // Import BASE_URL từ file cấu hình

const { width } = Dimensions.get('window');

type RootStackParamList = {
    Details: { productId: number };
    Login: undefined;
};

type DetailsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Details'>;

type Product = {
    MaSanPham: number;
    TenSanPham: string;
    MoTa: string;
    Gia: number;
    Anh: string; // Đường dẫn ảnh từ Cloudinary
    MaDanhMuc: number;
    SoLuongTon: number;
    SoLuongDaBan: number;
    DanhGiaTrungBinh?: number;
    SoLuongDanhGia?: number;
    phanTramGiam?: number;
    giaGiam?: number;
};

type Review = {
    MaDanhGia: number;
    MaNguoiDung: number;
    MaSanPham: number;
    DiemSo: number;
    BinhLuan: string;
    NgayDanhGia: string;
    PhanHoi?: string; // Thêm trường PhanHoi
};

export default function DetailsScreen() {
    const route = useRoute<any>();
    const navigation = useNavigation<DetailsScreenNavigationProp>();
    const { productId } = route.params;
    const [product, setProduct] = useState<Product | null>(null);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [isAddingToCart, setIsAddingToCart] = useState(false);
    const [currentUserId, setCurrentUserId] = useState<number | null>(null);
    
    // State cho modal đánh giá
    const [reviewModalVisible, setReviewModalVisible] = useState(false);
    const [editingReview, setEditingReview] = useState<Review | null>(null);
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState('');
    const [isSubmittingReview, setIsSubmittingReview] = useState(false);

    // ---- START: THÊM STATE CHO CHỨC NĂNG LỰA CHỌN SERIES ----
    const [seriesModalVisible, setSeriesModalVisible] = useState(false);
    const [selectedSeries, setSelectedSeries] = useState<string | null>(null);
    // ---- END: THÊM STATE CHO CHỨC NĂNG LỰA CHỌN SERIES ----


    useFocusEffect(
        React.useCallback(() => {
            checkLoginStatus();
            fetchData();
        }, [productId])
    );

    useEffect(() => {
        fetchData();
    }, [productId]);

    const checkLoginStatus = async () => {
        try {
            const userJson = await AsyncStorage.getItem('user');
            if (userJson) {
                const user = JSON.parse(userJson);
                setCurrentUserId(user.MaNguoiDung);
                setIsLoggedIn(true);
            } else {
                setIsLoggedIn(false);
                setCurrentUserId(null);
            }
        } catch (error) {
            console.error('Lỗi kiểm tra trạng thái đăng nhập:', error);
            setIsLoggedIn(false);
            setCurrentUserId(null);
        }
    };

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const productResponse = await fetch(`${BASE_URL}/products/products/${productId}`);
            if (!productResponse.ok) throw new Error(`HTTP error! status: ${productResponse.status}`);
            const productData = await productResponse.json();
            const productItem = Array.isArray(productData) ? productData[0] : productData;

            // Đảm bảo API trả về trường PhanHoi
            const reviewsResponse = await fetch(`${BASE_URL}/reviews/reviews/product/${productId}`);
            if (!reviewsResponse.ok) throw new Error(`HTTP error! status: ${reviewsResponse.status}`);
            const reviewsData: Review[] = await reviewsResponse.json();

            if (productItem) {
                const promotionsResponse = await fetch(`${BASE_URL}/promotions/promotions`);
                const promotionsData = promotionsResponse.ok ? await promotionsResponse.json() : [];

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

                const productDiscounts = allPromotionDetails.filter(
                    (detail: any) => (detail.maSanPham || detail.MaSanPham) === productItem.MaSanPham
                );

                let productWithDiscount = { ...productItem };

                if (productDiscounts.length > 0) {
                    const maxDiscount = productDiscounts.reduce((max: any, current: any) =>
                        (parseFloat(current.phanTramGiam || current.PhanTramGiam || 0) > parseFloat(max.phanTramGiam || max.PhanTramGiam || 0) ? current : max)
                    );
                    const discountPercent = parseFloat(maxDiscount.phanTramGiam || maxDiscount.PhanTramGiam || 0);
                    if (discountPercent > 0) {
                        productWithDiscount = {
                            ...productItem,
                            phanTramGiam: discountPercent,
                            giaGiam: productItem.Gia * (1 - discountPercent / 100),
                        };
                    }
                }

                setProduct({
                    ...productWithDiscount,
                    DanhGiaTrungBinh: productItem.DanhGiaTrungBinh ?? calculateAverageRating(reviewsData),
                    SoLuongDanhGia: productItem.SoLuongDanhGia ?? reviewsData.length,
                });
                setReviews(reviewsData);
            } else {
                setError("Sản phẩm không tồn tại.");
                setProduct(null);
                setReviews([]);
            }
        } catch (err) {
            console.error("Lỗi khi tải dữ liệu:", err);
            setError("Không thể tải chi tiết sản phẩm hoặc đánh giá.");
        } finally {
            setLoading(false);
        }
    };

    const calculateAverageRating = (reviewsList: Review[]) => {
        if (reviewsList.length === 0) return 0;
        const totalRating = reviewsList.reduce((sum, review) => sum + review.DiemSo, 0);
        return Math.round((totalRating / reviewsList.length) * 10) / 10;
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

            const maGioHang = userCart.MaGioHang;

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
        }
        };

    // ---- START: CẬP NHẬT handleAddToCart ----
    const handleAddToCart = async () => {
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

        if (!product) return;

        // Nếu là sản phẩm thuộc danh mục iPhone (MaDanhMuc 1 hoặc 2), hiển thị modal lựa chọn series
        if (product.MaDanhMuc === 1 || product.MaDanhMuc === 2) { // Giả định 1 và 2 là MaDanhMuc cho các sản phẩm iPhone
            setSelectedSeries(null); // Đảm bảo không có series nào được chọn sẵn
            setSeriesModalVisible(true);
            return; // Dừng hàm tại đây, chờ người dùng chọn series
        }

        // Cho các sản phẩm khác, thêm trực tiếp vào giỏ hàng
        await processAddToCart(product, null); // Truyền null vì không có series cụ thể
    };
    // ---- END: CẬP NHẬT handleAddToCart ----

    // Hàm mở modal viết đánh giá mới
    const handleWriteReview = () => {
        if (!isLoggedIn) {
            Alert.alert(
                '🔒 Yêu cầu đăng nhập',
                'Bạn cần phải đăng nhập để viết đánh giá!',
                [
                    { text: 'Hủy', style: 'cancel' },
                    { text: 'Đăng nhập', onPress: () => navigation.navigate('Login') }
                ]
            );
            return;
        }
        setEditingReview(null);
        setReviewRating(5);
        setReviewComment('');
        setReviewModalVisible(true);
    };

    // Hàm mở modal chỉnh sửa đánh giá
    const handleEditReview = (review: Review) => {
        setEditingReview(review);
        setReviewRating(review.DiemSo);
        setReviewComment(review.BinhLuan);
        setReviewModalVisible(true);
    };

    // Hàm submit đánh giá (thêm mới hoặc chỉnh sửa)
    const handleSubmitReview = async () => {
      if (!currentUserId || !product) return;

      if (reviewComment.trim().length === 0) {
          Alert.alert('Lỗi', 'Vui lòng nhập nội dung đánh giá!');
          return;
      }

      setIsSubmittingReview(true);

      try {
          if (editingReview) {
              // Chỉnh sửa đánh giá
              const response = await fetch(`${BASE_URL}/reviews/reviews/${editingReview.MaDanhGia}`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                      DiemSo: reviewRating,
                      BinhLuan: reviewComment.trim(),
                  }),
              });

              if (!response.ok) {
                  const errorData = await response.text();
                  console.error('Error response:', errorData);
                  throw new Error('Không thể cập nhật đánh giá');
              }

              Alert.alert('✅ Thành công', 'Đã cập nhật đánh giá!');
          } else {
              // Thêm đánh giá mới
              const newReview = {
                  MaNguoiDung: currentUserId,
                  MaSanPham: product.MaSanPham,
                  DiemSo: reviewRating,
                  BinhLuan: reviewComment.trim(),
                  NgayDanhGia: new Date().toISOString().slice(0, 19).replace('T', ' '), // Format: 'YYYY-MM-DD HH:mm:ss'
              };

              console.log('Sending review data:', newReview); // Debug

              const response = await fetch(`${BASE_URL}/reviews/reviews`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(newReview),
              });

              const responseData = await response.text();
              console.log('Response:', responseData); // Debug

              if (!response.ok) {
                  console.error('Error response:', responseData);
                  throw new Error('Không thể thêm đánh giá');
              }

              Alert.alert('✅ Thành công', 'Đã thêm đánh giá của bạn!');
          }

          setReviewModalVisible(false);
          
          // Đợi 500ms trước khi fetch lại để đảm bảo database đã cập nhật
          setTimeout(() => {
              fetchData();
          }, 500);

      } catch (error) {
          console.error('Lỗi khi submit đánh giá:', error);
          Alert.alert('Lỗi', 'Không thể lưu đánh giá. Vui lòng thử lại!');
      } finally {
          setIsSubmittingReview(false);
      }
  };

    // Hàm xóa đánh giá
    const handleDeleteReview = (reviewId: number) => {
        Alert.alert(
            '⚠️ Xác nhận xóa',
            'Bạn có chắc muốn xóa đánh giá này?',
            [
                { text: 'Hủy', style: 'cancel' },
                {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const response = await fetch(`${BASE_URL}/reviews/reviews/${reviewId}`, {
                                method: 'DELETE',
                            });

                            if (!response.ok) throw new Error('Không thể xóa đánh giá');

                            Alert.alert('✅ Thành công', 'Đã xóa đánh giá!');
                            fetchData(); // Tải lại dữ liệu
                        } catch (error) {
                            console.error('Lỗi khi xóa đánh giá:', error);
                            Alert.alert('Lỗi', 'Không thể xóa đánh giá. Vui lòng thử lại!');
                        }
                    },
                },
            ]
        );
    };

    const renderStars = (rating: number) => {
        const stars = [];
        const roundedRating = Math.round(rating);
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <Ionicons
                    key={i}
                    name={i <= roundedRating ? "star" : "star-outline"}
                    size={16}
                    color="#FFC107"
                    style={{ marginRight: 2 }}
                />
            );
        }
        return <View style={styles.starRatingContainer}>{stars}</View>;
    };

    // Render sao có thể bấm để chọn rating
    const renderSelectableStars = () => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <TouchableOpacity key={i} onPress={() => setReviewRating(i)}>
                    <Ionicons
                        name={i <= reviewRating ? "star" : "star-outline"}
                        size={40}
                        color="#FFC107"
                        style={{ marginHorizontal: 5 }}
                    />
                </TouchableOpacity>
            );
        }
        return <View style={styles.selectableStarsContainer}>{stars}</View>;
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={{ marginTop: 10 }}>Đang tải chi tiết sản phẩm...</Text>
            </View>
        );
    }

    if (error || !product) {
        return (
            <View style={styles.center}>
                <Text style={{ color: "red", fontSize: 16, textAlign: 'center', paddingHorizontal: 20 }}>
                    {error || "Sản phẩm không tồn tại"}
                </Text>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButtonPlaceholder}
                >
                    <Text>Quay lại</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f0f0' }}>
            <ScrollView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
                        <Ionicons name="arrow-back" size={24} color="#333" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => {}} style={styles.headerButton}>
                        <Ionicons name="share-outline" size={24} color="#333" />
                    </TouchableOpacity>
                </View>

                {/* HIỂN THỊ ẢNH TỪ CLOUDINARY */}
                {product.Anh ? (
                    <Image
                        source={{ uri: product.Anh }}
                        style={styles.productImage}
                        onError={(e) => console.log('Lỗi tải ảnh:', e.nativeEvent.error)}
                    />
                ) : (
                    <View style={styles.noImageContainer}>
                        <Ionicons name="image-outline" size={60} color="#bbb" />
                        <Text style={styles.noImageText}>Không có ảnh</Text>
                    </View>
                )}
                

                <View style={styles.infoCard}>
                    <View style={styles.nameContainer}>
                        <Text style={styles.name}>{product.TenSanPham}</Text>
                        {product.giaGiam && (
                            <View style={styles.discountBadge}>
                                <Text style={styles.discountBadgeText}>-{product.phanTramGiam}%</Text>
                            </View>
                        )}
                    </View>
                    
                    {product.giaGiam ? (
                        <View style={styles.priceSection}>
                            <Text style={styles.discountedPrice}>
                                {Math.round(product.giaGiam).toLocaleString("vi-VN")}đ
                            </Text>
                            <Text style={styles.originalPrice}>
                                {Math.round(product.Gia).toLocaleString("vi-VN")}đ
                            </Text>
                        </View>
                    ) : (
                        <Text style={styles.price}>{Math.round(product.Gia).toLocaleString("vi-VN")}đ</Text>
                    )}
                    
                    <View style={styles.ratingSoldContainer}>
                        {product.DanhGiaTrungBinh !== undefined && renderStars(product.DanhGiaTrungBinh)}
                        {product.SoLuongDanhGia !== undefined && (
                            <Text style={styles.reviewCount}>({product.SoLuongDanhGia} đánh giá)</Text>
                        )}
                        <View style={styles.separator} />
                        <Text style={styles.sold}>Đã bán {product.SoLuongDaBan}</Text>
                    </View>
                    <Text style={styles.stockStatus}>
                        {product.SoLuongTon > 0 ? `Còn hàng (${product.SoLuongTon} sản phẩm)` : 'Hết hàng'}
                    </Text>
                </View>

                <View style={styles.descriptionCard}>
                    <Text style={styles.sectionTitle}>Mô tả sản phẩm</Text>
                    <Text style={styles.descriptionText}>{product.MoTa}</Text>
                </View>

                <View style={styles.reviewCard}>
                    <Text style={styles.sectionTitle}>Đánh giá sản phẩm</Text>
                    {reviews.length > 0 ? (
                        reviews.map((review, index) => (
                            <View key={review.MaDanhGia} style={styles.reviewItem}>
                                <View style={styles.reviewHeader}>
                                    <View style={styles.reviewHeaderLeft}>
                                        <Text style={styles.reviewerName}>Người dùng {review.MaNguoiDung}</Text>
                                        {renderStars(review.DiemSo)}
                                    </View>
                                    {currentUserId === review.MaNguoiDung && (
                                        <View style={styles.reviewActions}>
                                            <TouchableOpacity
                                                onPress={() => handleEditReview(review)}
                                                style={styles.actionButton}
                                            >
                                                <Ionicons name="create-outline" size={20} color="#007AFF" />
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                onPress={() => handleDeleteReview(review.MaDanhGia)}
                                                style={styles.actionButton}
                                            >
                                                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                                <Text style={styles.reviewComment}>{review.BinhLuan}</Text>
                                {review.PhanHoi && ( // Hiển thị phản hồi nếu có
                                    <View style={styles.sellerResponseContainer}>
                                        <Text style={styles.sellerResponseLabel}>Phản hồi từ người bán:</Text>
                                        <Text style={styles.sellerResponseText}>{review.PhanHoi}</Text>
                                    </View>
                                )}
                                <Text style={styles.reviewDate}>{new Date(review.NgayDanhGia).toLocaleDateString("vi-VN")}</Text>
                                {index < reviews.length - 1 && <View style={styles.reviewSeparator} />}
                            </View>
                        ))
                    ) : (
                        <View style={styles.noReviewsContainer}>
                            <Ionicons name="chatbox-outline" size={40} color="#bbb" />
                            <Text style={styles.noReviewsText}>Chưa có đánh giá nào</Text>
                        </View>
                    )}
                    <TouchableOpacity style={styles.writeReviewButton} onPress={handleWriteReview}>
                        <Text style={styles.writeReviewButtonText}>Viết đánh giá</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.addToCartButton, isAddingToCart && styles.disabledButton]}
                    onPress={handleAddToCart}
                    disabled={isAddingToCart || product.SoLuongTon === 0}
                >
                    {isAddingToCart ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Ionicons name="cart-outline" size={24} color="#fff" style={{ marginRight: 8 }} />
                            <Text style={styles.addToCartButtonText}>
                                {product.SoLuongTon > 0 ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>

            {/* Modal viết/sửa đánh giá */}
            <Modal
                visible={reviewModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setReviewModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {editingReview ? 'Chỉnh sửa đánh giá' : 'Viết đánh giá'}
                            </Text>
                            <TouchableOpacity onPress={() => setReviewModalVisible(false)}>
                                <Ionicons name="close" size={28} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.ratingLabel}>Đánh giá của bạn:</Text>
                        {renderSelectableStars()}

                        <Text style={styles.commentLabel}>Nhận xét:</Text>
                        <TextInput
                            style={styles.commentInput}
                            placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm..."
                            multiline
                            numberOfLines={6}
                            value={reviewComment}
                            onChangeText={setReviewComment}
                            textAlignVertical="top"
                        />

                        <TouchableOpacity
                            style={[styles.submitButton, isSubmittingReview && styles.disabledButton]}
                            onPress={handleSubmitReview}
                            disabled={isSubmittingReview}
                        >
                            {isSubmittingReview ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.submitButtonText}>
                                    {editingReview ? 'Cập nhật' : 'Gửi đánh giá'}
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* ---- START: MODAL LỰA CHỌN SERIES (ĐÃ THÊM CÁC DÒNG IPHONE MỚI) ---- */}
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
                                'iPhone 16', 'iPhone 16 Plus', 'iPhone 16 Pro', 'iPhone 16 Pro Max', 'iPhone 16e', // Thêm 16e
                                'iPhone 17', 'iPhone 17 Plus', 'iPhone 17 Pro', 'iPhone 17 Pro Max', 'iPhone 17 Air', // Thêm 17 Air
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
                                isAddingToCart && styles.disabledButton // Sử dụng lại state isAddingToCart
                            ]}
                            onPress={() => {
                                if (selectedSeries && product) {
                                    processAddToCart(product, selectedSeries);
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
            {/* ---- END: MODAL LỰA CHỌN SERIES ---- */}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f0f0f0",
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: '#f0f0f0',
    },
    backButtonPlaceholder: {
        marginTop: 20,
        paddingVertical: 10,
        paddingHorizontal: 20,
        backgroundColor: '#ddd',
        borderRadius: 8,
    },
    header: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 40 : 20,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        zIndex: 10,
    },
    headerButton: {
        backgroundColor: 'rgba(255,255,255,0.8)',
        borderRadius: 20,
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 2,
    },
    productImage: {
        width: width,
        height: width,
        backgroundColor: '#e0e0e0',
    },
    infoCard: {
        backgroundColor: '#fff',
        padding: 15,
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        flexWrap: 'wrap',
    },
    name: {
        fontSize: 22,
        fontWeight: "bold",
        color: "#333",
        flex: 1,
        marginRight: 8,
    },
    noImageContainer: {
        width: width,
        height: width,
        backgroundColor: '#e0e0e0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    noImageText: {
        marginTop: 10,
        fontSize: 16,
        color: '#888',
    },
    price: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#007AFF",
        marginBottom: 10,
    },
    priceSection: {
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
    },
    discountBadge: {
        backgroundColor: '#FF3B30',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    discountBadgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    discountedPrice: {
        fontSize: 26,
        fontWeight: "bold",
        color: "#FF3B30",
    },
    originalPrice: {
        fontSize: 16,
        color: "#999",
        textDecorationLine: 'line-through',
        marginLeft: 10,
    },
    ratingSoldContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        flexWrap: 'wrap',
    },
    starRatingContainer: {
        flexDirection: 'row',
    },
    reviewCount: {
        fontSize: 14,
        color: "#777",
        marginLeft: 8,
    },
    separator: {
        width: 1,
        height: 15,
        backgroundColor: '#ddd',
        marginHorizontal: 10,
    },
    sold: {
        fontSize: 14,
        color: "#777",
    },
    stockStatus: {
        fontSize: 15,
        color: "#28a745",
        fontWeight: '500',
        marginTop: 5,
    },
    descriptionCard: {
        backgroundColor: '#fff',
        padding: 15,
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "bold",
        marginBottom: 10,
        color: "#333",
    },
    descriptionText: {
        fontSize: 15,
        color: "#555",
        lineHeight: 22,
    },
    reviewCard: {
        backgroundColor: '#fff',
        padding: 15,
        marginBottom: 80,
    },
    reviewItem: {
        paddingVertical: 10,
    },
    reviewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    reviewHeaderLeft: {
        flex: 1,
    },
    reviewerName: {
        fontWeight: 'bold',
        fontSize: 15,
        color: '#333',
        marginBottom: 4,
    },
    reviewActions: {
        flexDirection: 'row',
        gap: 10,
    },
    actionButton: {
        padding: 5,
    },
    reviewComment: {
        fontSize: 15,
        color: '#555',
        marginBottom: 5,
    },
    reviewDate: {
        fontSize: 13,
        color: '#999',
        textAlign: 'right',
    },
    reviewSeparator: {
        height: 1,
        backgroundColor: '#eee',
        marginTop: 15,
    },
    noReviewsContainer: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    noReviewsText: {
        fontSize: 16,
        color: "#888",
        marginTop: 10,
        marginBottom: 15,
    },
    writeReviewButton: {
        borderColor: '#007AFF',
        borderWidth: 1,
        backgroundColor: 'transparent',
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 15,
    },
    writeReviewButtonText: {
        color: '#007AFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    sellerResponseContainer: {
        backgroundColor: '#f0f8ff', // Light blue background for seller response
        padding: 10,
        borderRadius: 8,
        marginTop: 8,
        borderLeftWidth: 3,
        borderLeftColor: '#4682B4', // Steel blue border
    },
    sellerResponseLabel: {
        fontWeight: 'bold',
        fontSize: 14,
        color: '#4682B4',
        marginBottom: 4,
    },
    sellerResponseText: {
        fontSize: 14,
        color: '#333',
        lineHeight: 20,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        paddingVertical: 10,
        paddingHorizontal: 15,
        backgroundColor: '#fff',
        paddingBottom: Platform.OS === 'ios' ? 25 : 10,
    },
    addToCartButton: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: "#007AFF",
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: 'center',
    },
    addToCartButtonText: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "bold",
    },
    disabledButton: {
        backgroundColor: '#a9a9a9',
    },
    // Modal styles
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
    ratingLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 10,
    },
    selectableStarsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 20,
    },
    commentLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 10,
    },
    commentInput: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 12,
        fontSize: 15,
        minHeight: 120,
        marginBottom: 20,
        backgroundColor: '#f9f9f9',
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
    // ---- START: STYLES MỚI CHO SERIES MODAL ----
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
        backgroundColor: '#e6f2ff', // Màu nền khi được chọn
    },
    seriesOptionText: {
        fontSize: 16,
        color: '#333',
    },
    selectedSeriesOptionText: {
        fontWeight: 'bold',
        color: '#007AFF',
    },
    // ---- END: STYLES MỚI CHO SERIES MODAL ----
});