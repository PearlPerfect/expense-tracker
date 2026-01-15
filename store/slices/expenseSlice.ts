import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Expense, CreateExpenseDto } from '@/types/expense';
import { expenseService } from '@/firebase/expenseService';
import { auth } from '@/firebase/config';

// Async thunks
export const fetchExpenses = createAsyncThunk(
  'expenses/fetchExpenses',
  async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');
    
    return await expenseService.getUserExpenses(user.uid);
  }
);

export const addNewExpense = createAsyncThunk(
  'expenses/addExpense',
  async (expenseData: CreateExpenseDto) => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');
    
    const id = await expenseService.addExpense(expenseData, user.uid);
    return { 
      id, 
      ...expenseData, 
      userId: user.uid,
      createdAt: new Date().toISOString() 
    } as Expense;
  }
);

export const updateExistingExpense = createAsyncThunk(
  'expenses/updateExpense',
  async ({ id, ...updates }: Partial<Expense> & { id: string }) => {
    await expenseService.updateExpense(id, updates);
    return { id, ...updates };
  }
);

export const deleteExistingExpense = createAsyncThunk(
  'expenses/deleteExpense',
  async (id: string) => {
    await expenseService.deleteExpense(id);
    return id;
  }
);

interface ExpensesState {
  expenses: Expense[];
  loading: boolean;
  error: string | null;
}

const initialState: ExpensesState = {
  expenses: [],
  loading: false,
  error: null,
};

const expenseSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    clearExpenses: (state) => {
      state.expenses = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch expenses
      .addCase(fetchExpenses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExpenses.fulfilled, (state, action: PayloadAction<Expense[]>) => {
        state.loading = false;
        state.expenses = action.payload;
      })
      .addCase(fetchExpenses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch expenses';
      })
      
      // Add expense
      .addCase(addNewExpense.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addNewExpense.fulfilled, (state, action: PayloadAction<Expense>) => {
        state.loading = false;
        state.expenses.unshift(action.payload);
      })
      .addCase(addNewExpense.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to add expense';
      })
      
      // Update expense
      .addCase(updateExistingExpense.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateExistingExpense.fulfilled, (state, action: PayloadAction<Partial<Expense> & { id: string }>) => {
        state.loading = false;
        const index = state.expenses.findIndex(exp => exp.id === action.payload.id);
        if (index !== -1) {
          state.expenses[index] = { ...state.expenses[index], ...action.payload };
        }
      })
      .addCase(updateExistingExpense.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to update expense';
      })
      
      // Delete expense
      .addCase(deleteExistingExpense.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteExistingExpense.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.expenses = state.expenses.filter(exp => exp.id !== action.payload);
      })
      .addCase(deleteExistingExpense.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to delete expense';
      });
  },
});

export const {
  clearExpenses,
} = expenseSlice.actions;

export default expenseSlice.reducer;