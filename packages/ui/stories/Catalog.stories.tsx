// Story del catálogo completo. Cada componente base aparece en claro, oscuro y
// deshabilitado dentro de `CatalogPanel`.
import type { Meta, StoryObj } from "@storybook/react";
import { CatalogPanel } from "../src/catalog/Catalog.js";

const meta: Meta<typeof CatalogPanel> = {
  title: "Argos/Catálogo",
  component: CatalogPanel,
  parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof CatalogPanel>;

export const Claro: Story = { args: { scheme: "light" } };
export const Oscuro: Story = { args: { scheme: "dark" } };
