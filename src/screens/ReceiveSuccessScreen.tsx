import React from "react";
import { View } from "react-native";
import { useRoute } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { SuccessSummaryCard } from "../components/ui/SuccessSummaryCard";
import { PdfActions } from "../components/ui/PdfActions";

export default function ReceiveSuccessScreen() {
  const route = useRoute<any>();

  const grnNos: string[] = route.params?.grnNos ?? [];

  const makeHtml = () => `
    <html>
      <body style="font-family: Arial; padding: 16px;">
        <h2>GRN Receipt Confirmation</h2>
        <p><b>Received:</b></p>
        <ul>
          ${grnNos.map((g) => `<li>${g}</li>`).join("")}
        </ul>
        <p>Status: RECEIVED (will sync when online)</p>
      </body>
    </html>
  `;

  const viewPdf = async () => {
    await Print.printAsync({ html: makeHtml() });
  };

  const sharePdf = async () => {
    const file = await Print.printToFileAsync({ html: makeHtml() });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <SuccessSummaryCard title="GRN Received" subtitle={grnNos.join(", ")} />
      <PdfActions viewLabel="View Receipt PDF" onView={viewPdf} onShare={sharePdf} />
    </View>
  );
}
