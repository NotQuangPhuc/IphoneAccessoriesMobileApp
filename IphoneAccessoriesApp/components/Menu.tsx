import { StyleSheet, View, TouchableOpacity, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

type RootStackParamList = {
  Home: undefined;
  Categories: undefined;
  Cart: undefined;
  Account: undefined; // Đổi từ News -> Account
};

type MenuNavigationProp = StackNavigationProp<RootStackParamList>;

export default function Menu() {
  const navigation = useNavigation<MenuNavigationProp>();

  const menuItems = [
    { name: 'Trang chủ', screen: 'Home' },
    { name: 'Danh mục', screen: 'Categories' },
    { name: 'Giỏ hàng', screen: 'Cart' },
    { name: 'Tài khoản', screen: 'Account' }, // Đổi route sang Account
  ];

  return (
    <View style={styles.container}>
      {menuItems.map((item, index) => (
        <TouchableOpacity
          key={index}
          style={styles.menuItem}
          onPress={() => navigation.navigate(item.screen as keyof RootStackParamList)}
        >
          <Text style={styles.menuText}>{item.name}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 200,
    backgroundColor: '#fff',
    padding: 10,
    borderRightWidth: 1,
    borderColor: '#ccc',
  },
  menuItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  menuText: {
    fontSize: 16,
  },
});
