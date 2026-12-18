// Preview de Storybook: carga las fuentes de marca y las variables CSS del DS.
import type { Preview } from "@storybook/react";
import { rootCssText } from "../src/theme/css-variables.js";
import { googleFontsHref } from "../src/tokens.js";
import { skeletonKeyframesCss } from "../src/components/Skeleton/Skeleton.types.js";

if (typeof document !== "undefined") {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = googleFontsHref;
  document.head.appendChild(link);

  const style = document.createElement("style");
  style.textContent = `${rootCssText()}\n${skeletonKeyframesCss}`;
  document.head.appendChild(style);
}

const preview: Preview = {
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { manual: false },
  },
};

export default preview;
