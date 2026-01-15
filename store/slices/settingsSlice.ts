import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UserSettings {
  currency: string;
  biometricAuth: boolean;
  notifications: boolean;
  darkMode: boolean;
  monthlyBudget: number;
  emailVerified: boolean;
}

const initialState: UserSettings = {
  currency: 'USD',
  biometricAuth: false,
  notifications: true,
  darkMode: false,
  monthlyBudget: 0, 
  emailVerified: false,
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setCurrency: (state, action: PayloadAction<string>) => {
      state.currency = action.payload;
    },
    setBiometricAuth: (state, action: PayloadAction<boolean>) => {
      state.biometricAuth = action.payload;
    },
    setNotifications: (state, action: PayloadAction<boolean>) => {
      state.notifications = action.payload;
    },
    setDarkMode: (state, action: PayloadAction<boolean>) => {
      state.darkMode = action.payload;
    },
    setBudget: (state, action: PayloadAction<number>) => {
      state.monthlyBudget = action.payload;
    },
    setEmailVerified: (state, action: PayloadAction<boolean>) => {
      state.emailVerified = action.payload;
    },
    updateSettings: (state, action: PayloadAction<Partial<UserSettings>>) => {
      return { ...state, ...action.payload };
    },
  },
});

export const {
  setCurrency,
  setBiometricAuth,
  setNotifications,
  setDarkMode,
  setBudget,
  setEmailVerified,
  updateSettings,
} = settingsSlice.actions;

export default settingsSlice.reducer;