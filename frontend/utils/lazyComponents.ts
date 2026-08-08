import dynamic from "next/dynamic";

// Lazy-loaded heavy 3D components - code-split to reduce initial bundle size
// Each of these imports THREE.js, Babylon.js, or Deck.gl which add ~200KB+ to the bundle

export const LazyAtmosphericParticles = dynamic(
  () => import("../components/AtmosphericParticles").then((mod) => mod.AtmosphericParticles),
  { ssr: false }
);

export const LazyCinematicWebGLBackdrop = dynamic(
  () => import("../components/CinematicWebGLBackdrop").then((mod) => mod.CinematicWebGLBackdrop),
  { ssr: false }
);

export const LazyGlobalRiskAtlasMap = dynamic(
  () => import("../components/GlobalRiskAtlasMap").then((mod) => mod.GlobalRiskAtlasMap),
  { ssr: false }
);

export const LazyExplainability3DGraph = dynamic(
  () => import("../components/Explainability3DGraph").then((mod) => mod.Explainability3DGraph),
  { ssr: false }
);

export const LazyVisualizationPanel = dynamic(
  () => import("../components/VisualizationPanel").then((mod) => mod.VisualizationPanel),
  { ssr: false }
);

export const LazyBabylonTwinStage = dynamic(
  () => import("../components/BabylonTwinStage").then((mod) => mod.BabylonTwinStage),
  { ssr: false }
);
