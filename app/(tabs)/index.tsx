import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { useAppSelector } from '@/hooks/redux';
import ExpenseCard from '@/components/ui/ExpenseCard';
import BudgetProgress from '@/components/ui/BudgetProgress';
import { StatsCard } from '@/components/ui/StatsCard';
import { colors, darkColors } from '@/constants/colors';
import { useAppDispatch } from '@/hooks/redux';
import { fetchExpenses } from '@/store/slices/expenseSlice';

const screenWidth = Dimensions.get('window').width;

export default function DashboardScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const dispatch = useAppDispatch();
  const expenses = useAppSelector((state) => state.expenses.expenses);
  const budget = useAppSelector((state) => state.budget.monthlyBudget);
  const settings = useAppSelector((state) => state.settings);
  const loading = useAppSelector((state) => state.expenses.loading);

  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remainingBudget = budget - totalExpenses;
  const dailyAverage = expenses.length > 0 ? (totalExpenses / 30).toFixed(2) : '0.00';

  const currentColors = settings.darkMode ? darkColors : colors;

  useEffect(() => {
    dispatch(fetchExpenses());
  }, [dispatch]);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    dispatch(fetchExpenses()).finally(() => {
      setRefreshing(false);
    });
  }, [dispatch]);

  const chartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        data: expenses.length > 0 ? [65, 78, 56, 89, 76, 82, 90] : [0, 0, 0, 0, 0, 0, 0],
        color: (opacity = 1) => `rgba(124, 58, 237, ${opacity})`,
        strokeWidth: 2,
      },
    ],
  };

  const recentExpenses = expenses.slice(0, 5);

  // Format currency based on settings
  const formatCurrency = (amount: number) => {
    if (settings.currency === 'NGN') {
      return `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else if (settings.currency === 'EUR') {
      return `€${amount.toLocaleString('en-EU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else if (settings.currency === 'GBP') {
      return `£${amount.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else if (settings.currency === 'JPY') {
      return `¥${amount.toLocaleString('ja-JP', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    } else {
      return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentColors.background }]}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: currentColors.text }]}>Dashboard</Text>
          <Text style={[styles.subtitle, { color: currentColors.textSecondary }]}>Welcome back! 👋</Text>
        </View>

        <View style={styles.statsRow}>
          <StatsCard
            title="Total Spent"
            value={formatCurrency(totalExpenses)}
            icon="wallet"
            color={currentColors.primary}
            settings={settings}
          />
          <StatsCard
            title="Remaining"
            value={formatCurrency(Math.max(0, remainingBudget))}
            icon="trending-up"
            color={remainingBudget > 0 ? currentColors.success : currentColors.error}
            settings={settings}
          />
        </View>

        <View style={styles.statsRow}>
          <StatsCard
            title="Daily Average"
            value={formatCurrency(parseFloat(dailyAverage))}
            icon="calendar"
            color={currentColors.info}
            settings={settings}
          />
          <StatsCard
            title="Expenses"
            value={expenses.length.toString()}
            icon="receipt"
            color={currentColors.warning}
            settings={settings}
          />
        </View>

        <BudgetProgress 
          spent={totalExpenses} 
          budget={budget} 
          currencySymbol={settings.currency === 'NGN' ? '₦' : '$'}
        />

        <View style={[styles.chartContainer, { backgroundColor: currentColors.surface }]}>
          <Text style={[styles.chartTitle, { color: currentColors.text }]}>Weekly Overview</Text>
          <LineChart
            data={chartData}
            width={screenWidth - 40}
            height={220}
            chartConfig={{
              backgroundColor: currentColors.surface,
              backgroundGradientFrom: currentColors.surface,
              backgroundGradientTo: currentColors.surface,
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(124, 58, 237, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(${settings.darkMode ? '241, 245, 249' : '17, 24, 39'}, ${opacity})`,
              style: {
                borderRadius: 16,
              },
              propsForDots: {
                r: '6',
                strokeWidth: '2',
                stroke: '#7C3AED',
              },
            }}
            bezier
            style={styles.chart}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: currentColors.text }]}>Recent Expenses</Text>
            <TouchableOpacity>
              <Text style={[styles.seeAll, { color: currentColors.primary }]}>See All</Text>
            </TouchableOpacity>
          </View>
          {recentExpenses.map((expense) => (
            <ExpenseCard 
              key={expense.id} 
              expense={expense} 
              currencySymbol={settings.currency === 'NGN' ? '₦' : '$'}
            />
          ))}
          {recentExpenses.length === 0 && (
            <View style={[styles.emptyState, { backgroundColor: currentColors.surface }]}>
              <Text style={[styles.emptyText, { color: currentColors.text }]}>No expenses yet</Text>
              <Text style={[styles.emptySubtext, { color: currentColors.textSecondary }]}>Add your first expense!</Text>
            </View>
          )}
        </View>
      </ScrollView>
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
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 10,
    gap: 10,
  },
  chartContainer: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    borderRadius: 12,
    marginTop: 10,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
  },
});