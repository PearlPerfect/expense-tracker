import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  paymentMethod: string;
  date: string;
  notes?: string;
}

interface ExpenseCardProps {
  expense: Expense;
  onPress?: () => void;
  showCategory?: boolean;
}

const categoryIcons: { [key: string]: string } = {
  food: 'fast-food',
  transport: 'car',
  shopping: 'cart',
  entertainment: 'film',
  bills: 'receipt',
  healthcare: 'medkit',
  education: 'school',
  other: 'ellipsis-horizontal',
};

const categoryColors: { [key: string]: string } = {
  food: '#FF6B6B',
  transport: '#4ECDC4',
  shopping: '#FFD166',
  entertainment: '#06D6A0',
  bills: '#118AB2',
  healthcare: '#073B4C',
  education: '#7209B7',
  other: '#6C757D',
};

export default function ExpenseCard({ expense, onPress, showCategory = true }: ExpenseCardProps) {
  const formattedDate = new Date(expense.date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  const paymentMethodIcons: { [key: string]: string } = {
    cash: 'cash',
    card: 'card',
    digital: 'phone-portrait',
    bank: 'business',
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.iconContainer}>
        <View
          style={[
            styles.iconBackground,
            { backgroundColor: categoryColors[expense.category] + '20' },
          ]}
        >
          <Ionicons
            name={categoryIcons[expense.category] as any}
            size={24}
            color={categoryColors[expense.category]}
          />
        </View>
      </View>
      
      <View style={styles.details}>
        <View style={styles.row}>
          <Text style={styles.description} numberOfLines={1}>
            {expense.description}
          </Text>
          <Text style={styles.amount}>${expense.amount.toFixed(2)}</Text>
        </View>
        
        <View style={styles.row}>
          <View style={styles.metaContainer}>
            <Text style={styles.date}>{formattedDate}</Text>
            {showCategory && (
              <View style={styles.categoryTag}>
                <Text style={styles.categoryText}>
                  {expense.category.charAt(0).toUpperCase() + expense.category.slice(1)}
                </Text>
              </View>
            )}
            {expense.paymentMethod && (
              <View style={styles.paymentMethod}>
                <Ionicons
                  name={paymentMethodIcons[expense.paymentMethod] as any}
                  size={12}
                  color={colors.textSecondary}
                />
                <Text style={styles.paymentText}>
                  {expense.paymentMethod.charAt(0).toUpperCase() + expense.paymentMethod.slice(1)}
                </Text>
              </View>
            )}
          </View>
          {expense.notes && (
            <Ionicons name="document-text" size={16} color={colors.textSecondary} />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 16,
  },
  iconBackground: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  details: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  description: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    marginRight: 12,
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  metaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    flex: 1,
  },
  date: {
    fontSize: 14,
    color: colors.textSecondary,
    marginRight: 12,
  },
  categoryTag: {
    backgroundColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  categoryText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  paymentText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});