import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './screens/HomeScreen';
import ScanScreen from './screens/ScanScreen';
import DetailScreen from './screens/DetailScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#4CAF50' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: '📦  재고 관리' }}
        />
        <Stack.Screen
          name="Scan"
          component={ScanScreen}
          options={{ title: '사진으로 추가' }}
        />
        <Stack.Screen
          name="Detail"
          component={DetailScreen}
          options={{ title: '재고 상세' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
