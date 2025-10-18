import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/Home';
import CategoriesScreen from '../screens/Categories';
import CartScreen from '../screens/Cart';
import AccountScreen from '../screens/Account';
import LoginScreen from '../screens/Login';
import RegisterScreen from '../screens/Register';
import DetailsScreen from '../screens/Details';
import CheckoutScreen from '../screens/Checkout';
import ProductListScreen from '../screens/ProductList';
import OrdersScreen from '../screens/Orders';
import OrderDetailScreen from '../screens/OrderDetail';
import AccountDetailsScreen from '../screens/AccountDetailsScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Định nghĩa kiểu union cho các icon
type TabIconName = 'home' | 'grid' | 'cart' | 'person' | 'help';

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName: TabIconName = 'help';
          switch (route.name) {
            case 'Home':
              iconName = 'home';
              break;
            case 'Categories':
              iconName = 'grid';
              break;
            case 'Cart':
              iconName = 'cart';
              break;
            case 'Account':
              iconName = 'person';
              break;
            default:
              iconName = 'help';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarLabel: ({ focused }) => {
          switch (route.name) {
            case 'Home':
              return 'Trang chủ';
            case 'Categories':
              return 'Danh mục';
            case 'Cart':
              return 'Giỏ hàng';
            case 'Account':
              return 'Tài khoản';
            default:
              return route.name;
          }
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: 'bold',
          textTransform: 'capitalize',
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen} 
        options={{
          tabBarLabel: 'Trang chủ',
          title: 'DQPStore',
        }}
      />
      <Tab.Screen 
        name="Categories" 
        component={CategoriesScreen} 
        options={{
          tabBarLabel: 'Danh mục',
          title: 'Danh mục sản phẩm',
        }}
      />
      <Tab.Screen 
        name="Cart" 
        component={CartScreen} 
        options={{
          tabBarLabel: 'Giỏ hàng',
          title: 'Giỏ hàng',
        }}
      />
      <Tab.Screen 
        name="Account" 
        component={AccountScreen} 
        options={{
          tabBarLabel: 'Tài khoản',
          title: 'Tài khoản của tôi',
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator 
        initialRouteName="Main"
        screenOptions={{
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 18,
          },
          headerTintColor: '#333',
          headerStyle: {
            backgroundColor: '#f8f8f8',
          },
        }}
      >
        <Stack.Screen 
          name="Main" 
          component={MainTabs} 
          options={{ 
            headerShown: false 
          }} 
        />
        <Stack.Screen 
          name="Login" 
          component={LoginScreen} 
          options={{ 
            title: 'Đăng nhập',
            headerShown: false 
          }} 
        />
        <Stack.Screen 
          name="Register" 
          component={RegisterScreen} 
          options={{ 
            title: 'Đăng ký',
            headerShown: false 
          }} 
        />
        <Stack.Screen 
          name="Details" 
          component={DetailsScreen}
          options={{
            title: 'Chi tiết sản phẩm',
          }}
        />
        <Stack.Screen 
          name="Checkout" 
          component={CheckoutScreen}
          options={{
            title: 'Thanh toán',
          }}
        />
        <Stack.Screen 
          name="ProductList" 
          component={ProductListScreen}
          options={{
            title: 'Danh sách sản phẩm',
          }}
        />
        <Stack.Screen 
          name="Orders" 
          component={OrdersScreen} 
          options={{ 
            title: 'Đơn hàng của tôi' 
          }} 
        />
        <Stack.Screen 
          name="OrderDetail" 
          component={OrderDetailScreen} 
          options={{ 
            title: 'Chi tiết đơn hàng' 
          }} 
        />
        <Stack.Screen 
          name="AccountDetails" 
          component={AccountDetailsScreen} 
          options={{ 
            title: 'Thông tin tài khoản' 
          }} 
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}