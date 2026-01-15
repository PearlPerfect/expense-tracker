import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface BudgetState {
  monthlyBudget: number;
  yearlyBudget: number;
  categoryBudgets: {
    [key: string]: number;
  };
}

const initialState: BudgetState = {
  monthlyBudget: 2000,
  yearlyBudget: 24000,
  categoryBudgets: {
    food: 500,
    transport: 300,
    shopping: 400,
    entertainment: 200,
    bills: 600,
    healthcare: 0,
    education: 0,
    other: 0,
  },
};

const budgetSlice = createSlice({
  name: 'budget',
  initialState,
  reducers: {
    setMonthlyBudget: (state, action: PayloadAction<number>) => {
      state.monthlyBudget = action.payload;
    },
    setYearlyBudget: (state, action: PayloadAction<number>) => {
      state.yearlyBudget = action.payload;
    },
    setCategoryBudget: (state, action: PayloadAction<{ category: string; amount: number }>) => {
      state.categoryBudgets[action.payload.category] = action.payload.amount;
    },
    updateAllBudgets: (state, action: PayloadAction<BudgetState>) => {
      return { ...state, ...action.payload };
    },
  },
});

export const {
  setMonthlyBudget,
  setYearlyBudget,
  setCategoryBudget,
  updateAllBudgets,
} = budgetSlice.actions;

export default budgetSlice.reducer;