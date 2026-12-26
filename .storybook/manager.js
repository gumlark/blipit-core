import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";
addons.setConfig({
  theme: create({
    base: "dark",
    brandTitle: "BlipIt · Component guide",
    brandUrl: "https://github.com/gumlark/blipit-core",
    brandTarget: "_blank",
    colorPrimary: "#ffb342",
    colorSecondary: "#ffcb66",
    appBg: "#081b19",
    appContentBg: "#061917",
    appPreviewBg: "#061917",
    appBorderColor: "#2d4c48",
    textColor: "#fcebc8",
    barSelectedColor: "#ffcb66",
    barTextColor: "#d1e4df",
    barBg: "#0e2926",
  }),
});
