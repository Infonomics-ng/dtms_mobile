import React from "react";
import { PrimaryButton } from "../ui/PrimaryButton";
import { useAppTheme } from "../../context/ThemeProvider";

type PdfActionsProps = {
  viewLabel?: string;
  shareLabel?: string;
  onView: () => void;
  onShare: () => void;
};

export function PdfActions({
  viewLabel = "View PDF",
  shareLabel = "Share",
  onView,
  onShare,
}: PdfActionsProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  return (
    <>
      <PrimaryButton
        title={viewLabel}
        onPress={onView}
        backgroundColor={c.surface2}
        borderColor={c.border}
        textColor={c.text}
        textStyle={{ fontWeight: "800" }}
      />

      <PrimaryButton
        title={shareLabel}
        onPress={onShare}
        backgroundColor={c.surface2}
        borderColor={c.border}
        textColor={c.text}
        textStyle={{ fontWeight: "800" }}
      />
    </>
  );
}
