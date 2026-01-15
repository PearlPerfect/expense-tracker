import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, darkColors } from '@/constants/colors';

interface StatsCardProps {
  title: string;
  value: string;
  icon: string;
  color: string;
  change?: string;
  settings?: any;
}

export function StatsCard({ title, value, icon, color, change, settings }: StatsCardProps) {
  const currentColors = settings?.darkMode ? darkColors : colors;

  return (
    <View style={[styles.container, { 
      backgroundColor: currentColors.surface,
      borderColor: currentColors.border 
    }]}>
      <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon as any} size={24} color={color} />
      </View>
      <Text style={[styles.value, { color: currentColors.text }]}>{value}</Text>
      <Text style={[styles.title, { color: currentColors.textSecondary }]}>{title}</Text>
      {change && (
        <View style={styles.changeContainer}>
          <Ionicons
            name={change.startsWith('↑') ? 'trending-up' : 'trending-down'}
            size={12}
            color={change.startsWith('↑') ? currentColors.success : currentColors.error}
          />
          <Text
            style={[
              styles.changeText,
              change.startsWith('↑') ? styles.positiveChange : styles.negativeChange,
              { color: change.startsWith('↑') ? currentColors.success : currentColors.error }
            ]}
          >
            {change}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  value: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  title: {
    fontSize: 14,
    textAlign: 'center',
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  changeText: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  positiveChange: {
  },
  negativeChange: {
  },
});