import React, { createContext, useContext, useState, useEffect } from 'react';
import { colors } from '@/constants/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppSelector } from '@/hooks/redux';

interface ThemeContextType {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  currentColors: typeof colors.light;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const settings = useAppSelector((state) => state.settings);

  // Load dark mode preference from AsyncStorage
  useEffect(() => {
    const loadDarkModePreference = async () => {
      try {
        const savedDarkMode = await AsyncStorage.getItem('darkMode');
        if (savedDarkMode !== null) {
          setIsDarkMode(JSON.parse(savedDarkMode));
        } else {
          // Use Redux state if no saved preference
          setIsDarkMode(settings.darkMode);
        }
      } catch (error) {
        console.error('Error loading dark mode preference:', error);
      }
    };
    
    loadDarkModePreference();
  }, [settings.darkMode]);

  // Save dark mode preference to AsyncStorage
  useEffect(() => {
    const saveDarkModePreference = async () => {
      try {
        await AsyncStorage.setItem('darkMode', JSON.stringify(isDarkMode));
      } catch (error) {
        console.error('Error saving dark mode preference:', error);
      }
    };
    
    saveDarkModePreference();
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  const currentColors = isDarkMode ? colors.dark : colors.light;

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleDarkMode, currentColors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};