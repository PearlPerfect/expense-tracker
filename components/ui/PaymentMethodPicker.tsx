import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

interface PaymentMethod {
  id: string;
  name: string;
  icon: string;
}

interface PaymentMethodPickerProps {
  paymentMethods: PaymentMethod[];
  selectedMethod: PaymentMethod;
  onSelectMethod: (method: PaymentMethod) => void;
}

export function PaymentMethodPicker({
  paymentMethods,
  selectedMethod,
  onSelectMethod,
}: PaymentMethodPickerProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {paymentMethods.map((method) => (
        <TouchableOpacity
          key={method.id}
          style={[
            styles.methodItem,
            selectedMethod.id === method.id && styles.methodItemSelected,
          ]}
          onPress={() => onSelectMethod(method)}
        >
          <View
            style={[
              styles.iconContainer,
              selectedMethod.id === method.id && styles.iconContainerSelected,
            ]}
          >
            <Ionicons
              name={method.icon as any}
              size={20}
              color={selectedMethod.id === method.id ? '#fff' : colors.primary}
            />
          </View>
          <Text
            style={[
              styles.methodText,
              selectedMethod.id === method.id && styles.methodTextSelected,
            ]}
          >
            {method.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  methodItem: {
    alignItems: 'center',
    marginRight: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minWidth: 80,
  },
  methodItemSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary + '20',
    marginBottom: 8,
  },
  iconContainerSelected: {
    backgroundColor: '#fff',
  },
  methodText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '500',
    textAlign: 'center',
  },
  methodTextSelected: {
    color: '#fff',
  },
});