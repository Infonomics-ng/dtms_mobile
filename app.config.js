const dotenv = require("dotenv");

dotenv.config({ path: ".env" });

const hasEasProjectId = Boolean(process.env.EXPO_PUBLIC_EAS_PROJECT_ID);
const disableRemoteUpdates =
  process.env.EXPO_DISABLE_UPDATES === "1" || !hasEasProjectId;

module.exports = ({ config }) => ({
  ...config,
  android: {
    ...(config.android || {}),
    package: process.env.EXPO_ANDROID_PACKAGE || "com.intelliops.digitrade.mobilev1",
  },
  ...(disableRemoteUpdates ? { updates: { enabled: false } } : {}),
  extra: {
    ...(config.extra || {}),
    API_ENV: process.env.API_ENV || "UAT",
  },
});
