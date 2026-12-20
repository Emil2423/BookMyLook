module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_PUBLIC_BASE_URL?.trim();
  return {
    ...config,
    web: {
      ...config.web,
      bundler: "metro",
      output: "single",
    },
    experiments: {
      ...config.experiments,
      ...(baseUrl ? { baseUrl } : {}),
    },
  };
};
