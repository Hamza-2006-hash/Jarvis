import type { MetadataRoute } from "next";

/** Permet d'installer JARVIS sur l'écran d'accueil du téléphone, comme une application. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JARVIS",
    short_name: "JARVIS",
    description: "Système d'intelligence personnel",
    start_url: "/",
    display: "standalone",
    background_color: "#020509",
    theme_color: "#020509",
    lang: "fr",
    icons: [
      { src: "/icons/jarvis.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
