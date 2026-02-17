import React from "react";
import { View, Text, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { hexToRGBA } from "../../utils/colors";

type TipsSectionProps = {
  colors: any;
  styles: any;
  tips: any[];
  tipsMeta: { asOf?: string };
  onSeeAll: () => void;
};

const TipsSection: React.FC<TipsSectionProps> = ({
  colors: c,
  styles,
  tips,
  tipsMeta,
  onSeeAll,
}) => {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Tips & Reminders</Text>
        <View style={styles.summaryActions}>
          <Pressable onPress={onSeeAll}>
            <Text style={[styles.seeAllText, { color: c.accentTextStrong }]}>See All</Text>
          </Pressable>
        </View>
      </View>
      {tipsMeta.asOf && (
        <Text style={[styles.recentMeta, { color: c.muted }]}>
          As of {new Date(tipsMeta.asOf).toLocaleString()}
        </Text>
      )}
      {tips.slice(0, 2).map((tip, idx) => (
        <View
          key={`${tip.id}-${idx}`}
          style={[
            styles.tipsCard,
            { backgroundColor: hexToRGBA(c.info, 0.1), marginTop: idx > 0 ? 12 : 0 },
          ]}
        >
          <Feather name="info" size={20} color={c.info} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.tipTitle, { color: c.text }]}>{tip.title}</Text>
            <Text style={[styles.tipText, { color: c.text }]}>{tip.body}</Text>
          </View>
        </View>
      ))}
    </View>
  );
};

export default TipsSection;
