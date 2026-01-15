import { configureStore } from '@reduxjs/toolkit';
import expenseReducer from './slices/expenseSlice';
import budgetReducer from './slices/budgetSlice';
import settingsReducer from './slices/settingsSlice';

export const store = configureStore({
  reducer: {
    expenses: expenseReducer,
    budget: budgetReducer,
    settings: settingsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;