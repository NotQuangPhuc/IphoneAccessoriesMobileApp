import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';

type RootStackParamList = {
  Home: undefined;
  Account: undefined;
  Orders: undefined;
  Details: { itemId: number };
  Login: undefined;
  AccountDetails: undefined; // <--- THÊM DÒNG NÀY
};

type AccountScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Account'>;

interface AccountItemProps {
  iconName: string;
  title: string | number;
  value?: string | number;
  onPress?: () => void;
}

interface UserData {
  MaNguoiDung: number;
  HoTen: string;
  Email: string;
  SoDienThoai: string;
}

const AccountItem: React.FC<AccountItemProps> = ({ iconName, title, value, onPress }) => (
  <TouchableOpacity style={styles.accountItem} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.itemLeft}>
      <MaterialCommunityIcons name={iconName} size={24} color="#555" />
      <Text style={styles.itemTitle}>{String(title)}</Text>
    </View>
    <View style={styles.itemRight}>
      {value !== undefined && <Text style={styles.itemValue}>{String(value)}</Text>}
      <MaterialCommunityIcons name="chevron-right" size={24} color="#bbb" />
    </View>
  </TouchableOpacity>
);

export default function AccountScreen() {
  const navigation = useNavigation<AccountScreenNavigationProp>();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);

  // Kiểm tra trạng thái đăng nhập khi màn hình được focus
  useFocusEffect(
    React.useCallback(() => {
      checkLoginStatus();
    }, [])
  );

  const checkLoginStatus = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user = JSON.parse(userJson);
        setUserData(user);
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
        setUserData(null);
      }
    } catch (error) {
      console.error('Error checking login status:', error);
      setIsLoggedIn(false);
    }
  };

  const handleLogin = () => {
    navigation.navigate('Login');
  };

  const handleLogout = () => {
    Alert.alert(
      '🚪 Đăng xuất',
      'Bạn có chắc chắn muốn đăng xuất?',
      [
        {
          text: 'Hủy',
          style: 'cancel'
        },
        {
          text: 'Đăng xuất',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('user');
              await AsyncStorage.removeItem('userId');
              await AsyncStorage.removeItem('userName');
              setIsLoggedIn(false);
              setUserData(null);
              Alert.alert(
                '✅ Đã đăng xuất',
                'Bạn đã đăng xuất thành công!',
                [
                  {
                    text: 'OK',
                    onPress: () => navigation.navigate('Home')
                  }
                ]
              );
            } catch (error) {
              Alert.alert('Lỗi', 'Không thể đăng xuất. Vui lòng thử lại!');
            }
          }
        }
      ]
    );
  };

  const handlePress = (item: string) => {
    if (!isLoggedIn && item !== 'Trung tâm trợ giúp' && item !== 'Cài đặt') {
      Alert.alert(
        '🔒 Yêu cầu đăng nhập',
        'Vui lòng đăng nhập để sử dụng tính năng này!',
        [
          { text: 'Hủy', style: 'cancel' },
          { text: 'Đăng nhập', onPress: handleLogin }
        ]
      );
      return;
    }

    console.log(`Pressed: ${item}`);
    if (item === 'Đơn hàng của tôi') {
      navigation.navigate('Orders');
    } else if (item === 'Thông tin tài khoản') { // <--- THÊM LOGIC NÀY
      navigation.navigate('AccountDetails');
    }
  };

  // Giao diện khi chưa đăng nhập
  if (!isLoggedIn) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container}>
          {/* Header - Chưa đăng nhập */}
          <View style={styles.header}>
            <View style={styles.userInfo}>
              <View style={styles.avatarPlaceholder}>
                <MaterialCommunityIcons name="account-outline" size={48} color="#fff" />
              </View>
              <View style={styles.guestInfo}>
                <Text style={styles.guestText}>Chưa đăng nhập</Text>
                <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
                  <Text style={styles.loginButtonText}>Đăng nhập / Đăng ký</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <AccountItem
              iconName="help-circle-outline"
              title="Trung tâm trợ giúp"
              onPress={() => handlePress('Trung tâm trợ giúp')}
            />
          </View>

          <View style={styles.section}>
            <AccountItem
              iconName="cog-outline"
              title="Cài đặt"
              onPress={() => handlePress('Cài đặt')}
            />
          </View>

          <View style={{ height: 50 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Giao diện khi đã đăng nhập
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {/* Header - Đã đăng nhập */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <View style={styles.avatarPlaceholder}>
              <MaterialCommunityIcons name="account" size={48} color="#fff" />
              <View style={styles.verifiedBadge}>
                <MaterialCommunityIcons name="check" size={16} color="#fff" />
              </View>
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{userData?.HoTen}</Text>
              <Text style={styles.userEmail}>{userData?.Email}</Text>
              {userData?.SoDienThoai && (
                <Text style={styles.userPhone}>{userData.SoDienThoai}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Các mục tài khoản */}
        <View style={styles.section}>
          <AccountItem
            iconName="receipt"
            title="Đơn hàng của tôi"
            onPress={() => handlePress('Đơn hàng của tôi')}
          />
          <AccountItem
            iconName="account-edit-outline" // Icon mới cho chỉnh sửa thông tin
            title="Thông tin tài khoản"
            onPress={() => handlePress('Thông tin tài khoản')} // Xử lý sự kiện nhấn
          />
        </View>

        <View style={styles.section}>
          <AccountItem
            iconName="cog-outline"
            title="Cài đặt"
            onPress={() => handlePress('Cài đặt')}
          />
        </View>

        {/* Nút đăng xuất */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <MaterialCommunityIcons name="logout" size={24} color="#dc3545" />
            <Text style={styles.logoutText}>Đăng xuất</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 50 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  header: {
    backgroundColor: '#0d6efd',
    paddingVertical: 20,
    paddingHorizontal: 15,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: 10,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#4a90e2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    position: 'relative',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#28a745',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  guestInfo: {
    flex: 1,
  },
  guestText: {
    fontSize: 18,
    color: '#fff',
    marginBottom: 10,
  },
  loginButton: {
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  loginButtonText: {
    color: '#0d6efd',
    fontSize: 14,
    fontWeight: '600',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#e3f2fd',
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 14,
    color: '#e3f2fd',
  },
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  accountItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 16,
    marginLeft: 15,
    color: '#222',
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemValue: {
    fontSize: 14,
    color: '#888',
    marginRight: 5,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 15,
    justifyContent: 'center',
  },
  logoutText: {
    fontSize: 16,
    color: '#dc3545',
    marginLeft: 10,
    fontWeight: '600',
  },
});