// Datos del catálogo (textos de muestra). NO son claves de i18n: el catálogo es una
// herramienta interna de revisión del DS, no una pantalla de producto. Las apps que lo
// monten pasan estos textos tal cual.

import type { ColorScheme } from "../tokens.js";

export const CATALOG_SCHEMES: ColorScheme[] = ["light", "dark"];

export const demoTabs = [
  { key: "hoy", label: "Hoy" },
  { key: "semana", label: "Semana" },
  { key: "mes", label: "Mes" },
];

export const demoBadges = [
  { variant: "ok", label: "Reservado" },
  { variant: "warn", label: "Lista de espera" },
  { variant: "off", label: "Cerrado" },
  { variant: "hot", label: "Casi lleno" },
  { variant: "danger", label: "Cancelado" },
] as const;

export const demoButtons = [
  { variant: "accent", label: "Reservar" },
  { variant: "dark", label: "Continuar" },
  { variant: "ghost", label: "Ver más" },
  { variant: "danger", label: "Cancelar" },
] as const;

export const demoTableColumns = [
  { key: "atleta", header: "Atleta" },
  { key: "wod", header: "WOD" },
  { key: "tiempo", header: "Tiempo", align: "right" as const },
];

export const demoTableRows = [
  { id: "1", cells: { atleta: "Alex", wod: "Fran", tiempo: "4:12" } },
  { id: "2", cells: { atleta: "Sara", wod: "Fran", tiempo: "5:03" } },
];
