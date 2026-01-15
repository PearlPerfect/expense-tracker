import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { useAppSelector } from '@/hooks/redux';
import { colors, darkColors } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';

const screenWidth = Dimensions.get('window').width;

export default function ReportsScreen() {
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('month');
  const expenses = useAppSelector((state) => state.expenses.expenses);
  const settings = useAppSelector((state) => state.settings);

  const periods = [
    { id: 'week', label: 'Week' },
    { id: 'month', label: 'Month' },
    { id: 'year', label: 'Year' },
  ];

  // Calculate real category data from expenses
  const categoryTotals = expenses.reduce((acc, expense) => {
    if (!acc[expense.category]) {
      acc[expense.category] = 0;
    }
    acc[expense.category] += expense.amount;
    return acc;
  }, {} as Record<string, number>);

  const categoryData = [
    { name: 'Food', amount: categoryTotals['food'] || 0, color: '#FF6B6B', legendFontColor: settings.darkMode ? darkColors.text : colors.text },
    { name: 'Transport', amount: categoryTotals['transport'] || 0, color: '#4ECDC4', legendFontColor: settings.darkMode ? darkColors.text : colors.text },
    { name: 'Shopping', amount: categoryTotals['shopping'] || 0, color: '#FFD166', legendFontColor: settings.darkMode ? darkColors.text : colors.text },
    { name: 'Bills', amount: categoryTotals['bills'] || 0, color: '#118AB2', legendFontColor: settings.darkMode ? darkColors.text : colors.text },
    { name: 'Entertainment', amount: categoryTotals['entertainment'] || 0, color: '#06D6A0', legendFontColor: settings.darkMode ? darkColors.text : colors.text },
    { name: 'Other', amount: categoryTotals['other'] || 0, color: '#6C757D', legendFontColor: settings.darkMode ? darkColors.text : colors.text },
  ].filter(item => item.amount > 0); // Only show categories with expenses

  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const averageDaily = expenses.length > 0 ? (totalSpent / 30).toFixed(2) : '0.00';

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

  const currentColors = settings.darkMode ? darkColors : colors;

  const exportData = async () => {
    try {
      if (expenses.length === 0) {
        Alert.alert('No Data', 'There are no expenses to export.');
        return;
      }

      const csvData = expenses.map(expense => 
        `${expense.date},${expense.description},${expense.amount},${expense.category}`
      ).join('\n');
      
      const header = 'Date,Description,Amount,Category\n';
      const csv = header + csvData;
      
      // Platform-specific file handling
      if (Platform.OS === 'web') {
        // Web implementation
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'expenses.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        Alert.alert('Export Successful', 'Your expenses have been downloaded as CSV.');
      } else {
        // Native implementation
        const Sharing = await import('expo-sharing');
        const FileSystem = await import('expo-file-system');
        
        const fileUri = FileSystem.cacheDirectory + 'expenses.csv';
        await FileSystem.writeAsStringAsync(fileUri, csv, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Expenses',
          UTI: 'public.comma-separated-values-text',
        });
      }
    } catch (error) {
      console.error('Export failed:', error);
      Alert.alert('Export Failed', 'Unable to export data. Please try again.');
    }
  };

  const handleShareReport = () => {
    if (expenses.length === 0) {
      Alert.alert('No Data', 'There are no expenses to share.');
      return;
    }
    Alert.alert('Share Report', 'This feature will be available in the next update!');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentColors.background }]}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={[styles.title, { color: currentColors.text }]}>Reports</Text>
          <Text style={[styles.subtitle, { color: currentColors.textSecondary }]}>Track your spending patterns</Text>
        </View>

        <View style={styles.periodSelector}>
          {periods.map((period) => (
            <TouchableOpacity
              key={period.id}
              style={[
                styles.periodButton,
                selectedPeriod === period.id && styles.periodButtonSelected,
                { 
                  backgroundColor: currentColors.surface,
                  borderColor: currentColors.border 
                },
                selectedPeriod === period.id && { 
                  backgroundColor: currentColors.primary,
                  borderColor: currentColors.primary 
                }
              ]}
              onPress={() => setSelectedPeriod(period.id as any)}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  { color: currentColors.text },
                  selectedPeriod === period.id && styles.periodButtonTextSelected,
                ]}
              >
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { 
            backgroundColor: currentColors.surface,
            borderColor: currentColors.border 
          }]}>
            <Text style={[styles.statLabel, { color: currentColors.textSecondary }]}>Total Spent</Text>
            <Text style={[styles.statValue, { color: currentColors.text }]}>{formatCurrency(totalSpent)}</Text>
            <Text style={[styles.statChange, { color: totalSpent > 0 ? currentColors.success : currentColors.textSecondary }]}>
              {totalSpent > 0 ? '↑ Add more expenses to see trends' : 'No expenses yet'}
            </Text>
          </View>
          <View style={[styles.statCard, { 
            backgroundColor: currentColors.surface,
            borderColor: currentColors.border 
          }]}>
            <Text style={[styles.statLabel, { color: currentColors.textSecondary }]}>Average Daily</Text>
            <Text style={[styles.statValue, { color: currentColors.text }]}>{formatCurrency(parseFloat(averageDaily))}</Text>
            <Text style={[styles.statChange, { color: parseFloat(averageDaily) > 0 ? currentColors.success : currentColors.textSecondary }]}>
              {parseFloat(averageDaily) > 0 ? 'Based on 30 days' : 'Start tracking expenses'}
            </Text>
          </View>
        </View>

        {categoryData.length > 0 ? (
          <View style={[styles.chartContainer, { backgroundColor: currentColors.surface }]}>
            <Text style={[styles.chartTitle, { color: currentColors.text }]}>Spending by Category</Text>
            <PieChart
              data={categoryData}
              width={screenWidth - 40}
              height={220}
              chartConfig={{
                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              }}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        ) : (
          <View style={[styles.chartContainer, { backgroundColor: currentColors.surface }]}>
            <Text style={[styles.chartTitle, { color: currentColors.text }]}>Spending by Category</Text>
            <View style={styles.emptyChart}>
              <Ionicons name="pie-chart-outline" size={64} color={currentColors.textSecondary} />
              <Text style={[styles.emptyChartText, { color: currentColors.textSecondary }]}>
                No expenses to display
              </Text>
              <Text style={[styles.emptyChartSubtext, { color: currentColors.textSecondary }]}>
                Add expenses to see category breakdown
              </Text>
            </View>
          </View>
        )}

        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={[styles.actionButton, { 
              backgroundColor: currentColors.surface,
              borderColor: currentColors.border 
            }]} 
            onPress={exportData}
          >
            <Ionicons name="download-outline" size={24} color={currentColors.primary} />
            <Text style={[styles.actionButtonText, { color: currentColors.primary }]}>Export Data</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionButton, { 
              backgroundColor: currentColors.surface,
              borderColor: currentColors.border 
            }]} 
            onPress={handleShareReport}
          >
            <Ionicons name="share-outline" size={24} color={currentColors.primary} />
            <Text style={[styles.actionButtonText, { color: currentColors.primary }]}>Share Report</Text>
          </TouchableOpacity>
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
  periodSelector: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 20,
    gap: 10,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  periodButtonSelected: {
    // Styles handled inline
  },
  periodButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  periodButtonTextSelected: {
    color: '#fff',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 20,
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  statLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statChange: {
    fontSize: 12,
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
  emptyChart: {
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyChartText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyChartSubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 40,
    gap: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
});