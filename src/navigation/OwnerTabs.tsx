import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Car, ClipboardList, LayoutDashboard, MessageCircle, User } from 'lucide-react-native';
import { OwnerTabParamList } from './types';
import OwnerDashboardScreen from '../screens/owner/OwnerDashboardScreen';
import OwnerOrdersScreen from '../screens/owner/OwnerOrdersScreen';
import OwnerFleetScreen from '../screens/owner/OwnerFleetScreen';
import OwnerProfileScreen from '../screens/owner/OwnerProfileScreen';
import ChatListScreen from '../screens/renter/ChatListScreen';
import { colors } from '../theme/colors';
import { useAuth } from '../features/auth/useAuth';
import { useUnreadChatCount } from '../hooks/useChat';
import { FloatingTabBar } from '../components/FloatingTabBar';

const Tab = createBottomTabNavigator<OwnerTabParamList>();

const icons = {
  Dashboard: LayoutDashboard,
  Pesanan: ClipboardList,
  Armada: Car,
  Chat: MessageCircle,
  Profil: User,
};

export default function OwnerTabs() {
  const { user } = useAuth();
  const unreadChatCount = useUnreadChatCount(user?.id);
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} icons={icons} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Dashboard" component={OwnerDashboardScreen as any} />
      <Tab.Screen name="Pesanan" component={OwnerOrdersScreen as any} />
      <Tab.Screen name="Armada" component={OwnerFleetScreen as any} />
      <Tab.Screen
        name="Chat"
        component={ChatListScreen as any}
        options={{
          tabBarBadge: unreadChatCount > 0 ? unreadChatCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, fontSize: 10 },
        }}
      />
      <Tab.Screen name="Profil" component={OwnerProfileScreen as any} />
    </Tab.Navigator>
  );
}
