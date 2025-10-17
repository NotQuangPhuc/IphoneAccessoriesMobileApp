import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TextInput } from 'react-native-paper';
import axios from 'axios';
import BASE_URL from '../config/apiConfig';

type RootStackParamList = {
  Home: undefined;
  Account: undefined;
  Orders: undefined;
  Details: { itemId: number };
  Login: undefined;
  AccountDetails: undefined;
};

type AccountDetailsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'AccountDetails'>;

interface UserData {
  MaNguoiDung: number;
  HoTen: string;
  Email: string;
  SoDienThoai: string;
}

export default function AccountDetailsScreen() {
  const navigation = useNavigation<AccountDetailsScreenNavigationProp>();

  const [initialUserData, setInitialUserData] = useState<UserData | null>(null);
  const [hoTen, setHoTen] = useState('');
  const [email, setEmail] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');
  const [loading, setLoading] = useState(false);
  const [isDataChanged, setIsDataChanged] = useState(false);

  // State cho chức năng đổi mật khẩu
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadUserData();
    }, [])
  );

  useEffect(() => {
    if (initialUserData) {
      const changed = hoTen !== initialUserData.HoTen ||
                      email !== initialUserData.Email ||
                      soDienThoai !== initialUserData.SoDienThoai;
      setIsDataChanged(changed);
    }
  }, [hoTen, email, soDienThoai, initialUserData]);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user: UserData = JSON.parse(userJson);
        setInitialUserData(user);
        setHoTen(user.HoTen || '');
        setEmail(user.Email || '');
        setSoDienThoai(user.SoDienThoai || '');
      } else {
        Alert.alert('Chưa đăng nhập', 'Vui lòng đăng nhập để xem thông tin tài khoản.');
        navigation.navigate('Login');
      }
    } catch (error) {
      console.error('Lỗi khi tải thông tin người dùng:', (error as Error).message);
      Alert.alert('Lỗi', 'Không thể tải thông tin tài khoản. Vui lòng thử lại.');
      navigation.goBack();
    }
  };

  const handleSaveChanges = async () => {
    if (!initialUserData) return;

    setLoading(true);

    try {
      const apiUrl = `${BASE_URL}/users/users/${initialUserData.MaNguoiDung}`;
      
      const response = await axios.put(apiUrl, {
        HoTen: hoTen,
        Email: email,
        SoDienThoai: soDienThoai,
      });

      const updatedUser = {
        ...initialUserData,
        HoTen: hoTen,
        Email: email,
        SoDienThoai: soDienThoai,
      };
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      setInitialUserData(updatedUser);
      setIsDataChanged(false);

      Alert.alert('Thành công', response.data.message || 'Thông tin tài khoản đã được cập nhật!');

    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('Lỗi khi cập nhật thông tin:', error.response?.data || error.message);
        Alert.alert('Lỗi', error.response?.data?.message || error.message || 'Có lỗi xảy ra khi cập nhật thông tin. Vui lòng thử lại.');
      } else if (error instanceof Error) {
        console.error('Lỗi khi cập nhật thông tin:', error.message);
        Alert.alert('Lỗi', error.message || 'Có lỗi xảy ra khi cập nhật thông tin. Vui lòng thử lại.');
      } else {
        console.error('Lỗi không xác định khi cập nhật thông tin:', error);
        Alert.alert('Lỗi', 'Có lỗi không xác định xảy ra khi cập nhật thông tin. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!initialUserData) return;

    // Kiểm tra các trường đầu vào
    if (!oldPassword || !newPassword || !confirmNewPassword) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ các trường mật khẩu.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      Alert.alert('Lỗi', 'Mật khẩu mới và xác nhận mật khẩu không khớp.');
      return;
    }

    if (newPassword.length < 4) {
      Alert.alert('Lỗi', 'Mật khẩu mới phải có ít nhất 4 ký tự.');
      return;
    }

    setPasswordChangeLoading(true);

    try {
      // Bước 1: Xác minh mật khẩu cũ bằng cách gọi endpoint /login
      // Gửi cả 2 format để tương thích với backend
      const loginResponse = await axios.post(`${BASE_URL}/users/loginUser`, {
        Email: email,
        MatKhau: oldPassword,
        email: email,
        matKhau: oldPassword,
      });

      if (loginResponse.status !== 200) {
        Alert.alert('Thông báo', 'Mật khẩu cũ không đúng. Vui lòng kiểm tra lại.');
        return;
      }

      // Bước 2: Nếu mật khẩu cũ đúng, cập nhật mật khẩu mới
      const updateResponse = await axios.put(`${BASE_URL}/users/users/${initialUserData.MaNguoiDung}`, {
        MatKhau: newPassword,
      });

      Alert.alert(
        'Thành công',
        'Mật khẩu đã được thay đổi thành công!',
        [
          {
            text: 'OK',
            onPress: () => {
              // Reset các trường mật khẩu
              setOldPassword('');
              setNewPassword('');
              setConfirmNewPassword('');
            }
          }
        ]
      );

    } catch (error) {
      // Chỉ hiển thị thông báo thân thiện, không hiện console error
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const message = error.response?.data?.message;

        // Xử lý các trường hợp lỗi cụ thể
        if (status === 401) {
          // Lỗi xác thực - mật khẩu cũ không đúng
          Alert.alert('Thông báo', 'Mật khẩu cũ không đúng. Vui lòng kiểm tra lại.');
        } else if (status === 400) {
          // Lỗi dữ liệu đầu vào
          Alert.alert('Thông báo', message || 'Thông tin không hợp lệ. Vui lòng kiểm tra lại.');
        } else if (status === 500) {
          // Lỗi server
          Alert.alert('Thông báo', 'Hệ thống đang bận. Vui lòng thử lại sau.');
        } else {
          // Lỗi khác
          Alert.alert('Thông báo', message || 'Không thể đổi mật khẩu. Vui lòng thử lại.');
        }
      } else {
        Alert.alert('Thông báo', 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.');
      }
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView 
            style={styles.container}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Thông tin tài khoản</Text>
            </View>

            {initialUserData ? (
              <>
                {/* Phần thông tin tài khoản */}
                <View style={styles.formSection}>
                  <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>
                  <TextInput
                    label="Họ và Tên"
                    value={hoTen}
                    onChangeText={setHoTen}
                    mode="outlined"
                    style={styles.input}
                    theme={{ colors: { primary: '#0d6efd' } }}
                    outlineColor="#ccc"
                    activeOutlineColor="#0d6efd"
                  />
                  <TextInput
                    label="Email"
                    value={email}
                    onChangeText={setEmail}
                    mode="outlined"
                    keyboardType="email-address"
                    style={styles.input}
                    theme={{ colors: { primary: '#0d6efd' } }}
                    outlineColor="#ccc"
                    activeOutlineColor="#0d6efd"
                  />
                  <TextInput
                    label="Số Điện Thoại"
                    value={soDienThoai}
                    onChangeText={setSoDienThoai}
                    mode="outlined"
                    keyboardType="phone-pad"
                    style={styles.input}
                    theme={{ colors: { primary: '#0d6efd' } }}
                    outlineColor="#ccc"
                    activeOutlineColor="#0d6efd"
                  />

                  <TouchableOpacity
                    style={[styles.saveButton, !isDataChanged && styles.saveButtonDisabled]}
                    onPress={handleSaveChanges}
                    disabled={loading || !isDataChanged}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <MaterialCommunityIcons name="check" size={20} color="#fff" style={styles.buttonIcon} />
                        <Text style={styles.saveButtonText}>Lưu thay đổi</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Phần đổi mật khẩu */}
                <View style={styles.formSection}>
                  <Text style={styles.sectionTitle}>Đổi mật khẩu</Text>
                  <Text style={styles.sectionDescription}>
                    Để đổi mật khẩu, vui lòng nhập mật khẩu cũ và mật khẩu mới của bạn.
                  </Text>

                  <TextInput
                    label="Mật khẩu cũ"
                    value={oldPassword}
                    onChangeText={setOldPassword}
                    mode="outlined"
                    secureTextEntry={!showOldPassword}
                    style={styles.input}
                    theme={{ colors: { primary: '#ffc107' } }}
                    outlineColor="#ccc"
                    activeOutlineColor="#ffc107"
                    right={
                      <TextInput.Icon
                        icon={showOldPassword ? "eye-off" : "eye"}
                        onPress={() => setShowOldPassword(!showOldPassword)}
                      />
                    }
                  />

                  <TextInput
                    label="Mật khẩu mới"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    mode="outlined"
                    secureTextEntry={!showNewPassword}
                    style={styles.input}
                    theme={{ colors: { primary: '#ffc107' } }}
                    outlineColor="#ccc"
                    activeOutlineColor="#ffc107"
                    placeholder="Nhập mật khẩu mới"
                    right={
                      <TextInput.Icon
                        icon={showNewPassword ? "eye-off" : "eye"}
                        onPress={() => setShowNewPassword(!showNewPassword)}
                      />
                    }
                  />

                  <TextInput
                    label="Xác nhận mật khẩu mới"
                    value={confirmNewPassword}
                    onChangeText={setConfirmNewPassword}
                    mode="outlined"
                    secureTextEntry={!showConfirmPassword}
                    style={styles.input}
                    theme={{ colors: { primary: '#ffc107' } }}
                    outlineColor="#ccc"
                    activeOutlineColor="#ffc107"
                    placeholder="Xác nhận mật khẩu mới"
                    right={
                      <TextInput.Icon
                        icon={showConfirmPassword ? "eye-off" : "eye"}
                        onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      />
                    }
                  />

                  <TouchableOpacity
                    style={styles.changePasswordButton}
                    onPress={handleChangePassword}
                    disabled={passwordChangeLoading}
                  >
                    {passwordChangeLoading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <MaterialCommunityIcons name="key" size={20} color="#fff" style={styles.buttonIcon} />
                        <Text style={styles.changePasswordButtonText}>Đổi mật khẩu</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0d6efd" />
                <Text style={styles.loadingText}>Đang tải thông tin...</Text>
              </View>
            )}
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d6efd',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: 10,
  },
  backButton: {
    marginRight: 15,
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  formSection: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    borderRadius: 8,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
    lineHeight: 20,
  },
  input: {
    marginBottom: 15,
    backgroundColor: '#f9f9f9',
  },
  inputDisabled: {
    marginBottom: 15,
    backgroundColor: '#e0e0e0',
  },
  saveButton: {
    backgroundColor: '#0d6efd',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#a0c7fa',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  changePasswordButton: {
    backgroundColor: '#ffc107',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  changePasswordButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonIcon: {
    marginRight: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#555',
  },
});