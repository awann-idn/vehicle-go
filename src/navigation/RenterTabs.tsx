import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Bell, ClipboardList, Home, MessageCircle, User } from 'lucide-react-native';
import { RenterTabParamList } from './types';
import RenterHomeScreen from '../screens/renter/RenterHomeScreen';
import RenterOrdersScreen from '../screens/renter/RenterOrdersScreen';
import ChatListScreen from '../screens/renter/ChatListScreen';
import NotificationsScreen from '../screens/renter/NotificationsScreen';
import RenterProfileScreen from '../screens/renter/RenterProfileScreen';
import { colors } from '../theme/colors';
import { useAuth } from '../features/auth/useAuth';
import { useUnreadNotificationsCount } from '../hooks/useNotifications';
import { useUnreadChatCount } from '../hooks/useChat';
import { FloatingTabBar } from '../components/FloatingTabBar';

const Tab = createBottomTabNavigator<RenterTabParamList>();

const icons = {
  Home: Home,
  Pesanan: ClipboardList,
  Chat: MessageCircle,
  Notifikasi: Bell,
  Profil: User,
};

export default function RenterTabs() {
  const { user } = useAuth();
  const unreadCount = useUnreadNotificationsCount(user?.id);
  const unreadChatCount = useUnreadChatCount(user?.id);

  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} icons={icons} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={RenterHomeScreen as any} />
      <Tab.Screen name="Pesanan" component={RenterOrdersScreen as any} />
      <Tab.Screen
        name="Chat"
        component={ChatListScreen as any}
        options={{
          tabBarBadge: unreadChatCount > 0 ? unreadChatCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, fontSize: 10 },
        }}
      />
      <Tab.Screen
        name="Notifikasi"
        component={NotificationsScreen as any}
        options={{
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, fontSize: 10 },
        }}
      />
      <Tab.Screen name="Profil" component={RenterProfileScreen as any} />
    </Tab.Navigator>
  );
}
