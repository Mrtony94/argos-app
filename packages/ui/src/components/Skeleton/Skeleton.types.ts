import type { RadiusToken } from "../../tokens.js";

export interface SkeletonProps {
  /** Ancho (px o porcentaje). Por defecto `"100%"`. */
  width?: number | string;
  /** Alto en px. Por defecto 16. */
  height?: number;
  /** Radio de esquina. Por defecto `"md"`. */
  radius?: RadiusToken;
  /** Etiqueta accesible del contenido que está cargando. */
  accessibilityLabel?: string;
  testID?: string;
}

/** Nombre de la animación CSS de pulso (web). */
export const SKELETON_ANIMATION = "argos-skeleton-pulse";

/** Keyframes de la animación de pulso. La web la incluye una vez en su hoja global. */
export const skeletonKeyframesCss = `@keyframes ${SKELETON_ANIMATION} {
  0% { opacity: 1; }
  50% { opacity: 0.45; }
  100% { opacity: 1; }
}`;
