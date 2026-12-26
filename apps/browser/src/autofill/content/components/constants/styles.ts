import { Theme } from "@bitwarden/common/platform/enums";

import { IconProps } from "../common-types";

const lightTheme = {
  transparent: {
    hover: `rgb(0 0 0 / 0.02)`,
  },
  shadow: `rgba(190 190 190)`,
  primary: {
    100: `rgba(240, 228, 237)`,
    300: `rgba(138, 96, 128)`,
    600: `rgba(87, 25, 75)`,
    700: `rgba(67, 18, 57)`,
  },
  secondary: {
    100: `rgba(237, 235, 237)`,
    300: `rgba(190, 190, 190)`,
    500: `rgba(104, 104, 104)`,
    600: `rgba(92, 90, 92)`,
    700: `rgba(65, 64, 65)`,
  },
  success: {
    100: `rgba(240, 228, 237)`,
    600: `rgba(138, 96, 128)`,
    700: `rgba(67, 18, 57)`,
  },
  danger: {
    100: `rgba(255, 236, 239)`,
    600: `rgba(203, 38, 58)`,
    700: `rgba(149, 27, 42)`,
  },
  warning: {
    100: `rgba(255, 248, 228)`,
    600: `rgba(255, 191, 0)`,
    700: `rgba(172, 88, 0)`,
  },
  info: {
    100: `rgba(240, 228, 237)`,
    600: `rgba(138, 96, 128)`,
    700: `rgba(67, 18, 57)`,
  },
  art: {
    primary: `rgba(36, 10, 31)`,
    accent: `rgba(212, 17, 70)`,
  },
  text: {
    main: `rgba(39, 39, 39)`,
    muted: `rgba(104, 104, 104)`,
    contrast: `rgba(255, 255, 255)`,
    alt2: `rgba(255, 255, 255)`,
    code: `rgba(192, 17, 118)`,
  },
  background: {
    DEFAULT: `rgba(255, 255, 255)`,
    alt: `rgba(248, 246, 248)`,
    alt2: `rgba(87, 25, 75)`,
    alt3: `rgba(67, 18, 57)`,
    alt4: `rgba(36, 10, 31)`,
  },
  brandLogo: `rgba(87, 25, 75)`,
  passwordSpecial: `rgba(184, 0, 23)`,
  passwordNumber: `rgba(122, 47, 107)`,
};

const darkTheme = {
  transparent: {
    hover: `rgb(255 255 255 / 0.02)`,
  },
  shadow: `rgba(0, 0, 0)`,
  primary: {
    100: `rgba(74, 36, 66)`,
    300: `rgba(138, 96, 128)`,
    600: `rgba(242, 183, 199)`,
    700: `rgba(249, 219, 227)`,
  },
  secondary: {
    100: `rgba(65, 64, 65)`,
    300: `rgba(90, 88, 90)`,
    500: `rgba(133, 130, 133)`,
    600: `rgba(158, 155, 158)`,
    700: `rgba(172, 169, 172)`,
  },
  success: {
    100: `rgba(11, 111, 21)`,
    600: `rgba(107, 241, 120)`,
    700: `rgba(191, 236, 195)`,
  },
  danger: {
    100: `rgba(149, 27, 42)`,
    600: `rgba(255, 78, 99)`,
    700: `rgba(255, 236, 239)`,
  },
  warning: {
    100: `rgba(172, 88, 0)`,
    600: `rgba(255, 191, 0)`,
    700: `rgba(255, 248, 228)`,
  },
  info: {
    100: `rgba(138, 96, 128)`,
    600: `rgba(205, 185, 203)`,
    700: `rgba(240, 228, 237)`,
  },
  art: {
    primary: `rgba(248, 246, 248)`,
    accent: `rgba(226, 89, 125)`,
  },
  text: {
    main: `rgba(248, 246, 248)`,
    muted: `rgba(176, 172, 176)`,
    contrast: `rgba(28 27 28)`,
    alt2: `rgba(255, 255, 255)`,
    code: `rgba(255, 143, 208)`,
  },
  background: {
    DEFAULT: `rgba(39, 39, 39)`,
    alt: `rgba(28, 27, 28)`,
    alt2: `rgba(51, 50, 51)`,
    alt3: `rgba(65, 64, 65)`,
    alt4: `rgba(28, 27, 28)`,
  },
  brandLogo: `rgba(255, 255, 255)`,
  passwordSpecial: `rgba(255, 141, 133)`,
  passwordNumber: `rgba(242, 183, 199)`,
};

export const themes = {
  light: lightTheme,
  dark: darkTheme,

  // For compatibility
  system: lightTheme,
};

export const spacing = {
  4: `16px`,
  3: `12px`,
  2: `8px`,
  "1.5": `6px`,
  1: `4px`,
};

export const border = {
  radius: {
    large: `8px`,
    full: `9999px`,
  },
};

export const typography = {
  body1: `
    line-height: 24px;
    font-family: Inter, sans-serif;
    font-size: 16px;
  `,
  body2: `
    line-height: 20px;
    font-family: Inter, sans-serif;
    font-size: 14px;
  `,
  helperMedium: `
    line-height: 16px;
    font-family: Inter, sans-serif;
    font-size: 12px;
  `,
};

export const ruleNames = {
  fill: "fill",
  stroke: "stroke",
} as const;

type RuleName = (typeof ruleNames)[keyof typeof ruleNames];

/*
 * `color` is an intentionally generic name here, since either fill or stroke may apply, due to
 * inconsistent SVG construction. This consequently precludes dynamic multi-colored icons here.
 */
export const buildIconColorRule = (color: string, rule: RuleName = ruleNames.fill) => `
  ${rule}: ${color};
`;

export const resolveIconColor = ({ color, disabled, theme }: IconProps) =>
  disabled ? themes[theme].secondary["300"] : color || themes[theme].text.main;

export const animations = {
  spin: `
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(359deg);
    }
  `,
};

export function scrollbarStyles(theme: Theme, color?: { thumb?: string; track?: string }) {
  const thumbColor = color?.thumb || themes[theme].secondary["500"];
  const trackColor = color?.track || themes[theme].background.alt;

  return {
    /* FireFox & Chrome support */
    default: `
      scrollbar-color: ${thumbColor} ${trackColor};
    `,
    /* Safari Support */
    safari: `
      ::-webkit-scrollbar {
        overflow: auto;
      }
      ::-webkit-scrollbar-thumb {
        border-width: 4px;
        border-style: solid;
        border-radius: 0.5rem;
        border-color: transparent;
        background-clip: content-box;
        background-color: ${thumbColor};
      }
      ::-webkit-scrollbar-track {
        ${trackColor};
      }
      ::-webkit-scrollbar-thumb:hover {
        ${themes[theme].secondary["600"]};
      }
    `,
  };
}
