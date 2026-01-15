import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '@/constants/colors';

interface BudgetProgressProps {
  spent: number;
  budget: number;
  label?: string;
}

export default function BudgetProgress({ spent, budget, label = 'Monthly Budget' }: BudgetProgressProps) {
  const percentage = Math.min((spent / budget) * 100, 100);
  const remaining = budget - spent;
  const isOverBudget = spent > budget;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.remaining, isOverBudget && styles.overBudget]}>
          {isOverBudget ? `Over by $${(spent - budget).toFixed(2)}` : `$${remaining.toFixed(2)} left`}
        </Text>
      </View>
      
      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${percentage}%`,
              backgroundColor: isOverBudget ? colors.error : colors.success,
            },
          ]}
        />
      </View>
      
      <View style={styles.stats}>
        <Text style={styles.statText}>
          Spent: <Text style={styles.statValue}>${spent.toFixed(2)}</Text>
        </Text>
        <Text style={styles.statText}>
          Budget: <Text style={styles.statValue}>$${budget.toFixed(2)}</Text>
        </Text>
        <Text style={[styles.statText, isOverBudget && styles.overBudgetText]}>
          {percentage.toFixed(1)}%
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  remaining: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.success,
  },
  overBudget: {
    color: colors.error,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  statText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  statValue: {
    fontWeight: '600',
    color: colors.text,
  },
  overBudgetText: {
    color: colors.error,
    fontWeight: '600',
  },
});