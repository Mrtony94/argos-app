// Storybook (web) del design system de Argos.
//
// NOTA (Etapa 0): la configuración y las stories están escritas, pero Storybook y sus
// dependencias (@storybook/react-vite, etc.) aún no se instalan en el monorepo para no
// cargar el arranque en Windows. `devops` las añade y la CI construye el catálogo
// (`build-storybook`). Ver docs/requests/devops.md.
import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../stories/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-essentials"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
};

export default config;
