import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  query, 
  where, 
  orderBy,
  Timestamp,
  DocumentData,
  QuerySnapshot
} from 'firebase/firestore';
import { db } from './config';
import { Expense, CreateExpenseDto } from '@/types/expense';

const expensesCollection = collection(db, 'expenses');

export const expenseService = {
  // Add new expense
  async addExpense(expenseData: CreateExpenseDto, userId: string): Promise<string> {
    try {
      const docRef = await addDoc(expensesCollection, {
        ...expenseData,
        userId,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      return docRef.id;
    } catch (error) {
      console.error('Error adding expense:', error);
      throw error;
    }
  },

  // Update existing expense
  async updateExpense(id: string, updates: Partial<CreateExpenseDto>): Promise<void> {
    try {
      const expenseRef = doc(db, 'expenses', id);
      await updateDoc(expenseRef, {
        ...updates,
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error updating expense:', error);
      throw error;
    }
  },

  // Delete expense
  async deleteExpense(id: string): Promise<void> {
    try {
      const expenseRef = doc(db, 'expenses', id);
      await deleteDoc(expenseRef);
    } catch (error) {
      console.error('Error deleting expense:', error);
      throw error;
    }
  },

  // Get all expenses for a user
  async getUserExpenses(userId: string): Promise<Expense[]> {
    try {
      const q = query(
        expensesCollection,
        where('userId', '==', userId),
        orderBy('date', 'desc')
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          description: data.description,
          amount: data.amount,
          category: data.category,
          paymentMethod: data.paymentMethod,
          date: data.date,
          notes: data.notes || '',
          createdAt: data.createdAt?.toDate().toISOString() || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate().toISOString(),
          userId: data.userId,
        } as Expense;
      });
    } catch (error) {
      console.error('Error getting expenses:', error);
      throw error;
    }
  },

  // Get expenses by date range
  async getExpensesByDateRange(userId: string, startDate: Date, endDate: Date): Promise<Expense[]> {
    try {
      const q = query(
        expensesCollection,
        where('userId', '==', userId),
        where('date', '>=', startDate.toISOString().split('T')[0]),
        where('date', '<=', endDate.toISOString().split('T')[0]),
        orderBy('date', 'desc')
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          description: data.description,
          amount: data.amount,
          category: data.category,
          paymentMethod: data.paymentMethod,
          date: data.date,
          notes: data.notes || '',
          createdAt: data.createdAt?.toDate().toISOString() || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate().toISOString(),
          userId: data.userId,
        } as Expense;
      });
    } catch (error) {
      console.error('Error getting expenses by date range:', error);
      throw error;
    }
  },

  // Get expenses by category
  async getExpensesByCategory(userId: string, category: string): Promise<Expense[]> {
    try {
      const q = query(
        expensesCollection,
        where('userId', '==', userId),
        where('category', '==', category),
        orderBy('date', 'desc')
      );
      
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      
      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          description: data.description,
          amount: data.amount,
          category: data.category,
          paymentMethod: data.paymentMethod,
          date: data.date,
          notes: data.notes || '',
          createdAt: data.createdAt?.toDate().toISOString() || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate().toISOString(),
          userId: data.userId,
        } as Expense;
      });
    } catch (error) {
      console.error('Error getting expenses by category:', error);
      throw error;
    }
  },

  // Get total spent by category
  async getCategoryTotals(userId: string): Promise<{ [category: string]: number }> {
    try {
      const expenses = await this.getUserExpenses(userId);
      const totals: { [category: string]: number } = {};
      
      expenses.forEach(expense => {
        if (!totals[expense.category]) {
          totals[expense.category] = 0;
        }
        totals[expense.category] += expense.amount;
      });
      
      return totals;
    } catch (error) {
      console.error('Error getting category totals:', error);
      throw error;
    }
  },

  // Get monthly summary
  async getMonthlySummary(userId: string, year: number, month: number): Promise<{
    total: number;
    dailyAverage: number;
    categoryBreakdown: { [category: string]: number };
  }> {
    try {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      
      const expenses = await this.getExpensesByDateRange(userId, startDate, endDate);
      
      const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
      const dailyAverage = total / endDate.getDate();
      
      const categoryBreakdown: { [category: string]: number } = {};
      expenses.forEach(expense => {
        if (!categoryBreakdown[expense.category]) {
          categoryBreakdown[expense.category] = 0;
        }
        categoryBreakdown[expense.category] += expense.amount;
      });
      
      return {
        total,
        dailyAverage,
        categoryBreakdown,
      };
    } catch (error) {
      console.error('Error getting monthly summary:', error);
      throw error;
    }
  },
};