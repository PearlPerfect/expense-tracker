import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Linking,
  Platform,
  Modal,
  TextInput,
} from 'react-native';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { signOut } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { colors, darkColors } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { 
  setBudget, 
  setCurrency, 
  setDarkMode, 
  setBiometricAuth,
  setNotifications,
  setEmailVerified
} from '@/store/slices/settingsSlice';

// Added Naira to currencies
const currencies = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' }, 
];

// Fixed Slider component with display name (for web)
const SliderComponent = React.forwardRef(({ 
  value, 
  onValueChange, 
  minimumValue, 
  maximumValue, 
  step, 
  ...props 
}: any, ref: any) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onValueChange(parseFloat(e.target.value));
  };
  
  return (
    <input
      ref={ref}
      type="range"
      value={value}
      onChange={handleChange}
      min={minimumValue}
      max={maximumValue}
      step={step}
      style={{
        width: '100%',
        height: 40,
      }}
      {...props}
    />
  );
});
SliderComponent.displayName = 'SliderComponent';

// Conditional Slider import for web compatibility
let Slider: any;
if (Platform.OS !== 'web') {
  Slider = require('@react-native-community/slider').default;
} else {
  Slider = SliderComponent;
}

interface SettingItem {
  icon: string;
  label: string;
  type: 'switch' | 'slider' | 'button' | 'link' | 'info' | 'currency';
  value?: any;
  onPress?: () => void;
  onValueChange?: (value: any) => void;
  destructive?: boolean;
  min?: number;
  max?: number;
  step?: number;
}

interface SettingSection {
  title: string;
  items: SettingItem[];
}

export default function SettingsScreen() {
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showBudgetInput, setShowBudgetInput] = useState(false);
  const [customBudget, setCustomBudget] = useState(settings.monthlyBudget.toString());

  const currentColors = settings.darkMode ? darkColors : colors;

  // Helper function to get currency symbol - MOVED TO TOP LEVEL
  const getCurrencySymbol = () => {
    const currency = currencies.find(c => c.code === settings.currency);
    return currency?.symbol || '$';
  };

  // Load saved settings on component mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedSettings = await AsyncStorage.getItem('user_settings');
        if (savedSettings) {
          const parsedSettings = JSON.parse(savedSettings);
          // Update Redux store with saved settings
          Object.keys(parsedSettings).forEach(key => {
            if (key === 'currency') dispatch(setCurrency(parsedSettings[key]));
            if (key === 'darkMode') dispatch(setDarkMode(parsedSettings[key]));
            if (key === 'biometricAuth') dispatch(setBiometricAuth(parsedSettings[key]));
            if (key === 'notifications') dispatch(setNotifications(parsedSettings[key]));
            if (key === 'monthlyBudget') dispatch(setBudget(parsedSettings[key]));
            if (key === 'emailVerified') dispatch(setEmailVerified(parsedSettings[key]));
          });
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    };
    
    loadSettings();
  }, [dispatch]);

  // Save settings whenever they change
  useEffect(() => {
    const saveSettings = async () => {
      try {
        await AsyncStorage.setItem('user_settings', JSON.stringify(settings));
      } catch (error) {
        console.error('Failed to save settings:', error);
      }
    };
    
    saveSettings();
  }, [settings]);

  const toggleBiometric = async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware || !isEnrolled) {
      Alert.alert(
        'Biometric Unavailable',
        'Your device does not support biometric authentication or no biometrics are enrolled.'
      );
      return;
    }

    dispatch(setBiometricAuth(!settings.biometricAuth));
  };

  const handleBudgetChange = (value: number) => {
    dispatch(setBudget(value));
  };

  const handleCustomBudgetSave = () => {
    const budgetValue = parseFloat(customBudget);
    if (!isNaN(budgetValue) && budgetValue >= 0) {
      dispatch(setBudget(budgetValue));
      setShowBudgetInput(false);
      Alert.alert('Success', 'Monthly budget updated!');
    } else {
      Alert.alert('Error', 'Please enter a valid budget amount');
    }
  };

  const handleCurrencySelect = (currency: any) => {
    dispatch(setCurrency(currency.code));
    setShowCurrencyModal(false);
    Alert.alert('Currency Updated', `Currency changed to ${currency.name}`);
  };

  const handleDarkModeToggle = (value: boolean) => {
    dispatch(setDarkMode(value));
  };

  const handleNotificationsToggle = (value: boolean) => {
    dispatch(setNotifications(value));
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
              // Clear local storage
              await AsyncStorage.clear();
              // Reset Redux state
              dispatch(setCurrency('USD'));
              dispatch(setDarkMode(false));
              dispatch(setBiometricAuth(false));
              dispatch(setNotifications(true));
              dispatch(setBudget(0));
              dispatch(setEmailVerified(false));
              
              // Force app reload to show auth screens
              if (Platform.OS === 'web') {
                window.location.reload();
              }
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
        },
      ]
    );
  };

  const clearAllData = () => {
    Alert.alert(
      'Clear All Data',
      'This will delete all your expenses and settings. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.clear();
              // Clear Redux store
              dispatch(setCurrency('USD'));
              dispatch(setDarkMode(false));
              dispatch(setBiometricAuth(false));
              dispatch(setNotifications(true));
              dispatch(setBudget(0));
              dispatch(setEmailVerified(false));
              
              Alert.alert('Success', 'All data has been cleared.');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear data.');
            }
          },
        },
      ]
    );
  };

  const exportBackup = async () => {
    try {
      const allData = {
        settings: settings,
        timestamp: new Date().toISOString(),
      };
      
      const dataStr = JSON.stringify(allData, null, 2);
      
      if (Platform.OS === 'web') {
        // Web implementation
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'expense-tracker-backup.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        Alert.alert('Backup Successful', 'Your data has been downloaded as JSON.');
      } else {
        // Native implementation
        const Sharing = await import('expo-sharing');
        const FileSystem = await import('expo-file-system');
        
        const fileUri = FileSystem.cacheDirectory + 'expense-tracker-backup.json';
        await FileSystem.writeAsStringAsync(fileUri, dataStr, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Export Backup',
          UTI: 'public.json',
        });
      }
    } catch (error) {
      console.error('Backup failed:', error);
      Alert.alert('Backup Failed', 'Unable to create backup. Please try again.');
    }
  };

  const sections: SettingSection[] = [
    {
      title: 'Preferences',
      items: [
        {
          icon: 'wallet',
          label: 'Monthly Budget',
          type: 'slider',
          value: settings.monthlyBudget,
          onValueChange: handleBudgetChange,
          min: 0,
          max: 10000,
          step: 100,
        },
        {
          icon: 'cash',
          label: 'Currency',
          type: 'button',
          value: currencies.find(c => c.code === settings.currency)?.name || 'US Dollar',
          onPress: () => setShowCurrencyModal(true),
        },
        {
          icon: 'moon',
          label: 'Dark Mode',
          type: 'switch',
          value: settings.darkMode,
          onValueChange: handleDarkModeToggle,
        },
      ],
    },
    {
      title: 'Security',
      items: [
        {
          icon: 'finger-print',
          label: 'Biometric Login',
          type: 'switch',
          value: settings.biometricAuth,
          onValueChange: toggleBiometric,
        },
        {
          icon: 'notifications',
          label: 'Notifications',
          type: 'switch',
          value: settings.notifications,
          onValueChange: handleNotificationsToggle,
        },
      ],
    },
    {
      title: 'Account',
      items: [
        {
          icon: 'mail',
          label: 'Email Verification',
          type: 'info',
          value: settings.emailVerified ? 'Verified' : 'Not Verified',
        },
        {
          icon: 'key',
          label: 'Change Password',
          type: 'button',
          onPress: () => Alert.alert('Change Password', 'This feature will be available soon!'),
        },
        {
          icon: 'log-out',
          label: 'Logout',
          type: 'button',
          destructive: true,
          onPress: handleLogout,
        },
      ],
    },
    {
      title: 'Data Management',
      items: [
        {
          icon: 'cloud-upload',
          label: 'Backup Data',
          type: 'button',
          onPress: exportBackup,
        },
        {
          icon: 'trash',
          label: 'Clear All Data',
          type: 'button',
          destructive: true,
          onPress: clearAllData,
        },
      ],
    },
    {
      title: 'About',
      items: [
        {
          icon: 'document-text',
          label: 'Privacy Policy',
          type: 'link',
          onPress: () => Linking.openURL('https://perfectpearl.github.io/expense-tracker-privacy'),
        },
        {
          icon: 'help-circle',
          label: 'Help & Support',
          type: 'link',
          onPress: () => Linking.openURL('https://github.com/PearlPerfect/expense-tracker/issues'),
        },
        {
          icon: 'information-circle',
          label: 'App Version',
          type: 'info',
          value: '1.0.0',
        },
      ],
    },
  ];

  const renderSettingItem = (item: SettingItem) => {
    switch (item.type) {
      case 'switch':
        return (
          <View style={[styles.settingItem, { borderBottomColor: currentColors.border }]}>
            <View style={styles.settingItemLeft}>
              <Ionicons
                name={item.icon as any}
                size={22}
                color={currentColors.primary}
                style={styles.settingIcon}
              />
              <Text style={[styles.settingLabel, { color: currentColors.text }]}>{item.label}</Text>
            </View>
            <Switch
              value={item.value}
              onValueChange={item.onValueChange}
              trackColor={{ false: currentColors.border, true: currentColors.primary }}
              thumbColor="#fff"
            />
          </View>
        );

      case 'slider':
        return (
          <View style={[styles.settingItem, { borderBottomColor: currentColors.border }]}>
            <View style={styles.settingItemLeft}>
              <Ionicons
                name={item.icon as any}
                size={22}
                color={currentColors.primary}
                style={styles.settingIcon}
              />
              <View>
                <Text style={[styles.settingLabel, { color: currentColors.text }]}>{item.label}</Text>
                <TouchableOpacity onPress={() => setShowBudgetInput(true)}>
                  <Text style={[styles.settingValue, { color: currentColors.textSecondary }]}>
                    {getCurrencySymbol()}{item.value?.toLocaleString()}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={item.min}
              maximumValue={item.max}
              step={item.step}
              value={item.value}
              onValueChange={item.onValueChange}
              minimumTrackTintColor={currentColors.primary}
              maximumTrackTintColor={currentColors.border}
              thumbTintColor={currentColors.primary}
            />
          </View>
        );

      case 'button':
        return (
          <TouchableOpacity
            style={[
              styles.settingButton,
              item.destructive && styles.settingButtonDestructive,
              { borderBottomColor: currentColors.border }
            ]}
            onPress={item.onPress}
          >
            <Ionicons
              name={item.icon as any}
              size={22}
              color={item.destructive ? currentColors.error : currentColors.primary}
              style={styles.settingIcon}
            />
            <Text
              style={[
                styles.settingButtonLabel,
                item.destructive && styles.settingButtonLabelDestructive,
                { color: item.destructive ? currentColors.error : currentColors.primary }
              ]}
            >
              {item.label}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={item.destructive ? currentColors.error : currentColors.textSecondary}
            />
          </TouchableOpacity>
        );

      case 'link':
        return (
          <TouchableOpacity
            style={[styles.settingItem, { borderBottomColor: currentColors.border }]}
            onPress={item.onPress}
          >
            <View style={styles.settingItemLeft}>
              <Ionicons
                name={item.icon as any}
                size={22}
                color={currentColors.primary}
                style={styles.settingIcon}
              />
              <Text style={[styles.settingLabel, { color: currentColors.text }]}>{item.label}</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={currentColors.textSecondary}
            />
          </TouchableOpacity>
        );

      case 'info':
        return (
          <View style={[styles.settingItem, { borderBottomColor: currentColors.border }]}>
            <View style={styles.settingItemLeft}>
              <Ionicons
                name={item.icon as any}
                size={22}
                color={currentColors.primary}
                style={styles.settingIcon}
              />
              <Text style={[styles.settingLabel, { color: currentColors.text }]}>{item.label}</Text>
            </View>
            <View style={[
              styles.verificationBadge,
              { backgroundColor: item.value === 'Verified' ? currentColors.success + '20' : currentColors.error + '20' }
            ]}>
              <Text style={[
                styles.verificationText,
                { color: item.value === 'Verified' ? currentColors.success : currentColors.error }
              ]}>
                {item.value}
              </Text>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  const CurrencyModal = () => (
    <Modal
      visible={showCurrencyModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowCurrencyModal(false)}
    >
      <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
        <View style={[styles.modalContent, { backgroundColor: currentColors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: currentColors.text }]}>Select Currency</Text>
            <TouchableOpacity onPress={() => setShowCurrencyModal(false)}>
              <Ionicons name="close" size={24} color={currentColors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView>
            {currencies.map((currency) => (
              <TouchableOpacity
                key={currency.code}
                style={[
                  styles.currencyOption,
                  { 
                    backgroundColor: settings.currency === currency.code ? currentColors.primary : currentColors.background,
                    borderColor: currentColors.border 
                  }
                ]}
                onPress={() => handleCurrencySelect(currency)}
              >
                <Text style={[
                  styles.currencySymbol,
                  { color: settings.currency === currency.code ? '#fff' : currentColors.text }
                ]}>
                  {currency.symbol}
                </Text>
                <View style={styles.currencyInfo}>
                  <Text style={[
                    styles.currencyName,
                    { color: settings.currency === currency.code ? '#fff' : currentColors.text }
                  ]}>
                    {currency.name}
                  </Text>
                  <Text style={[
                    styles.currencyCode,
                    { color: settings.currency === currency.code ? 'rgba(255,255,255,0.8)' : currentColors.textSecondary }
                  ]}>
                    {currency.code}
                  </Text>
                </View>
                {settings.currency === currency.code && (
                  <Ionicons name="checkmark" size={20} color="#fff" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const BudgetInputModal = () => (
    <Modal
      visible={showBudgetInput}
      transparent
      animationType="slide"
      onRequestClose={() => setShowBudgetInput(false)}
    >
      <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
        <View style={[styles.modalContent, { backgroundColor: currentColors.surface, padding: 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: currentColors.text }]}>Set Monthly Budget</Text>
            <TouchableOpacity onPress={() => setShowBudgetInput(false)}>
              <Ionicons name="close" size={24} color={currentColors.text} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.budgetInputContainer}>
            <Text style={[styles.budgetInputLabel, { color: currentColors.textSecondary }]}>
              Enter your monthly budget
            </Text>
            
            <View style={[styles.budgetInputWrapper, { borderColor: currentColors.border }]}>
              <Text style={[styles.budgetInputSymbol, { color: currentColors.text }]}>
                {getCurrencySymbol()}
              </Text>
              <TextInput
                style={[styles.budgetInput, { color: currentColors.text }]}
                value={customBudget}
                onChangeText={setCustomBudget}
                placeholder="0.00"
                keyboardType="decimal-pad"
                placeholderTextColor={currentColors.textSecondary}
                autoFocus
              />
            </View>
            
            <View style={styles.budgetQuickButtons}>
              {[100, 500, 1000, 2000, 5000].map((amount) => (
                <TouchableOpacity
                  key={amount}
                  style={[styles.budgetQuickButton, { backgroundColor: currentColors.background }]}
                  onPress={() => setCustomBudget(amount.toString())}
                >
                  <Text style={[styles.budgetQuickButtonText, { color: currentColors.text }]}>
                    {getCurrencySymbol()}{amount}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: currentColors.primary }]}
            onPress={handleCustomBudgetSave}
          >
            <Text style={styles.saveButtonText}>Save Budget</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentColors.background }]}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={[styles.title, { color: currentColors.text }]}>Settings</Text>
          <Text style={[styles.subtitle, { color: currentColors.textSecondary }]}>Customize your experience</Text>
        </View>

        {sections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: currentColors.text }]}>{section.title}</Text>
            <View style={[styles.sectionContent, { 
              backgroundColor: currentColors.surface,
              borderColor: currentColors.border 
            }]}>
              {section.items.map((item, itemIndex) => (
                <View key={itemIndex}>
                  {renderSettingItem(item)}
                </View>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: currentColors.textSecondary }]}>Expense Tracker v1.0.0</Text>
          <Text style={[styles.footerSubtext, { color: currentColors.textSecondary }]}>Made by PerfectPearl</Text>
        </View>
      </ScrollView>

      <CurrencyModal />
      <BudgetInputModal />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 4,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionContent: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    marginRight: 12,
  },
  settingLabel: {
    fontSize: 16,
    flex: 1,
  },
  settingValue: {
    fontSize: 14,
    marginTop: 2,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  slider: {
    width: 200,
    height: 40,
  },
  settingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  settingButtonDestructive: {
    // Additional styles for destructive buttons
  },
  settingButtonLabel: {
    fontSize: 16,
    flex: 1,
  },
  settingButtonLabelDestructive: {
    // Destructive button label styles
  },
  verificationBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  verificationText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  footerText: {
    fontSize: 14,
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  currencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  currencySymbol: {
    fontSize: 24,
    width: 40,
  },
  currencyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  currencyName: {
    fontSize: 16,
    fontWeight: '500',
  },
  currencyCode: {
    fontSize: 14,
    marginTop: 2,
  },
  budgetInputContainer: {
    padding: 20,
  },
  budgetInputLabel: {
    fontSize: 16,
    marginBottom: 16,
  },
  budgetInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  budgetInputSymbol: {
    fontSize: 20,
    fontWeight: '600',
    marginRight: 8,
  },
  budgetInput: {
    flex: 1,
    fontSize: 20,
    paddingVertical: 14,
  },
  budgetQuickButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  budgetQuickButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  budgetQuickButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  saveButton: {
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});