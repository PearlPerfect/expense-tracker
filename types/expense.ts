export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  paymentMethod: string;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  userId?: string; 
}


export interface CreateExpenseDto {
  description: string;
  amount: number;
  category: string;
  paymentMethod: string;
  date: string;
  notes?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface Budget {
  monthlyBudget: number;
  yearlyBudget: number;
  categories: {
    [category: string]: number;
  };
}

export interface Report {
  period: 'week' | 'month' | 'year';
  totalSpent: number;
  categoryBreakdown: {
    [category: string]: number;
  };
  date: string;
}

export interface UserSettings {
  currency: string;
  biometricAuth: boolean;
  notifications: boolean;
  darkMode: boolean;
  monthlyBudget: number;
}