import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../views/screens/HomeScreen';
import GameSettingsScreen from '../views/screens/GameSettingsScreen';
import GameScreen from '../views/screens/GameScreen';
import GalleryScreen from '../views/screens/GalleryScreen';
import StatisticsScreen from '../views/screens/StatisticsScreen';
import TutorialScreen from '../views/screens/TutorialScreen';
import ImageLibraryScreen from '../views/screens/ImageLibraryScreen';
import ImageCropScreen from '../views/screens/ImageCropScreen';

export type RootStackParamList = {
  Home: undefined;
  GameSettings: { selectedImageUri?: string } | undefined;
  Game: { gameId: number };
  Gallery: undefined;
  Statistics: undefined;
  Tutorial: undefined;
  ImageLibrary: undefined;
  ImageCrop: { imageUri: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#111827' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="GameSettings" component={GameSettingsScreen} />
      <Stack.Screen name="Game" component={GameScreen} />
      <Stack.Screen name="Gallery" component={GalleryScreen} />
      <Stack.Screen name="Statistics" component={StatisticsScreen} />
      <Stack.Screen name="Tutorial" component={TutorialScreen} />
      <Stack.Screen name="ImageLibrary" component={ImageLibraryScreen} />
    </Stack.Navigator>
  );
}
