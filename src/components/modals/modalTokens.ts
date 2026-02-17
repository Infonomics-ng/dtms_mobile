import { typeScale } from "../../styles/typeScale";

export const modalType = {
  title: { fontSize: typeScale.title.fontSize, fontWeight: "800" as const },
  subtitle: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: "500" as const,
  },
  section: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: "700" as const,
  },
  body: { fontSize: typeScale.body.fontSize, fontWeight: "500" as const },
  caption: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "500" as const,
  },
  button: { fontSize: typeScale.body.fontSize, fontWeight: "700" as const },
};

export const modalIcon = {
  close: 22,
  row: 20,
  medium: 18,
  small: 16,
  tiny: 14,
  empty: 36,
};
