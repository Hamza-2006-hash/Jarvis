import type { NextConfig } from "next";

// JARVIS est une application privée et dynamique (un seul utilisateur, données
// lues à chaque requête). On garde donc le rendu classique, sans Cache Components.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
