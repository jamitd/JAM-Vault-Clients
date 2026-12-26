import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

import "../libs/storybook/src/addons/feature-flags/panel";

const lightTheme = create({
  base: "light",
  //logo and Title
  brandTitle: "JAM Vault Component Library",
  brandUrl: "/",
  brandImage: "images/logo.svg",
  brandTarget: "_self",

  //Colors
  colorPrimary: "#686868",
  colorSecondary: "#57194B",

  // UI
  appBg: "#F9F8F9",
  appContentBg: "#ffffff",
  appBorderColor: "#CED4DC",

  // Text colors
  textColor: "#212529",
  textInverseColor: "#ffffff",

  // Toolbar default and active colors
  barTextColor: "#686868",
  barSelectedColor: "#57194B",
  barBg: "#ffffff",

  // Form colors
  inputBg: "#ffffff",
  inputBorder: "#686868",
  inputTextColor: "#686868",
});

const darkTheme = create({
  base: "dark",

  //logo and Title
  brandTitle: "JAM Vault Component Library",
  brandUrl: "/",
  brandImage: "images/logo.svg",
  brandTarget: "_self",

  //Colors
  colorSecondary: "#6A99F0",
  barSelectedColor: "#6A99F0",
});

export const getPreferredColorScheme = () => {
  if (!globalThis || !globalThis.matchMedia) {
    return "light";
  }

  const isDarkThemePreferred = globalThis.matchMedia("(prefers-color-scheme: dark)").matches;
  if (isDarkThemePreferred) {
    return "dark";
  }

  return "light";
};

addons.setConfig({
  theme: getPreferredColorScheme() === "dark" ? darkTheme : lightTheme,
});
