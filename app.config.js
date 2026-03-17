export default ({ config }) => {
  return {
    ...config,
    extra: {
      ...(config.extra || {}),
      googleWebClientId:
        process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
        config.extra?.googleWebClientId ||
        null,
      googleIosClientId:
        process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
        config.extra?.googleIosClientId ||
        null,
      googleAndroidClientId:
        process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ||
        config.extra?.googleAndroidClientId ||
        null,
    },
  };
};

