import React from "react";
import { View, Text, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

type QuickActionsGridProps = {
  colors: any;
  styles: any;
  quickActions: Array<{ id: number; title: string; icon: any; color: string }>;
  onPress: (action: any) => void;
};

const QuickActionsGrid: React.FC<QuickActionsGridProps> = ({
  colors: c,
  styles,
  quickActions,
  onPress,
}) => {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: c.text }]}>Quick Actions</Text>
      <View style={styles.quickActionsGrid}>
        {quickActions.map((action) => (
          <Pressable
            key={action.id}
            onPress={() => onPress(action)}
            style={({ pressed }) => [
              styles.quickActionCard,
              {
                backgroundColor: action.color,
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            <Feather name={action.icon} size={28} color="#FFFFFF" />
            <Text style={styles.quickActionTitle}>{action.title}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

export default QuickActionsGrid;
