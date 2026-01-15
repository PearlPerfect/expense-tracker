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

interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

interface CategoryPickerProps {
  categories: Category[];
  selectedCategory: Category;
  onSelectCategory: (category: Category) => void;
}

export function CategoryPicker({
  categories,
  selectedCategory,
  onSelectCategory,
}: CategoryPickerProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {categories.map((category) => (
        <TouchableOpacity
          key={category.id}
          style={[
            styles.categoryItem,
            selectedCategory.id === category.id && styles.categoryItemSelected,
            { borderColor: category.color },
          ]}
          onPress={() => onSelectCategory(category)}
        >
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: category.color + (selectedCategory.id === category.id ? '' : '20') },
            ]}
          >
            <Ionicons
              name={category.icon as any}
              size={20}
              color={selectedCategory.id === category.id ? '#fff' : category.color}
            />
          </View>
          <Text
            style={[
              styles.categoryText,
              selectedCategory.id === category.id && styles.categoryTextSelected,
            ]}
          >
            {category.name}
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
  categoryItem: {
    alignItems: 'center',
    marginRight: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: colors.surface,
    minWidth: 80,
  },
  categoryItemSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '500',
    textAlign: 'center',
  },
  categoryTextSelected: {
    color: '#fff',
  },
});