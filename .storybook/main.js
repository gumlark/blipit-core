export default {
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.stories.jsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  core: { disableTelemetry: true },
  viteFinal(config) {
    return { ...config, base: "./" };
  },
};
