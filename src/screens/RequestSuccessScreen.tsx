
import React from "react";
import { View } from "react-native";
import { useRoute } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { SuccessSummaryCard } from "../components/ui/SuccessSummaryCard";
import { PdfActions } from "../components/ui/PdfActions";

export default function RequestSuccessScreen() {
  const route = useRoute<any>();

  const refNo = route.params?.refNo ?? "REQ-XXXXXX";

  const makeHtml = () => `
    <html>
      <body style="font-family: Arial; padding: 16px;">
        <h2>Stock Request</h2>
        <p><b>Reference:</b> ${refNo}</p>
        <p>This is a simple request. Dealer will convert to Sales.</p>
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
      <SuccessSummaryCard title="Request Submitted" subtitle={`Ref: ${refNo}`} />
      <PdfActions onView={viewPdf} onShare={sharePdf} />
    </View>
  );
}
