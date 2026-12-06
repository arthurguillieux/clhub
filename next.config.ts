import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a self-contained server bundle so the Docker image doesn't need
  // the full node_modules tree — important for a NAS with limited RAM.
  output: "standalone",
  // sharp (core/storage/avatar.ts, itemPhoto.ts) dlopens its native .node
  // binding and a sibling libvips .so at runtime — standalone output's file
  // tracer can't see through that the way it can a plain import, and
  // silently drops the shared library. Marking sharp external makes Next
  // leave it as a normal `require` instead of trying to trace/bundle it,
  // which is what actually gets the full package (native binary included)
  // copied into .next/standalone.
  serverExternalPackages: ["sharp"],
  // Photos are shrunk in the browser (core/ui/shrinkFile.ts); this is the safety net for what slips
  // through (a HEIC the browser can't decode, a long audio clip for a quiz): the default is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  // One stamp per build, inlined in the server and in the pages alike: a page left open across a
  // new version notices it (core/ui/components/UpdateBanner.tsx, /api/version).
  env: { CLHUB_BUILD: process.env.CLHUB_BUILD ?? String(Date.now()) },
  // e2e/global-setup.ts spawns its own `next dev` alongside whatever dev
  // server a developer might already have running — a separate build cache
  // avoids any contention or cross-talk between the two.
  distDir: process.env.E2E_DIST_DIR || ".next",
  // « Les menus du club » became « Les repas du CLHUB »: old links and bookmarks still land.
  async redirects() {
    return [
      { source: "/menus", destination: "/repas", permanent: true },
      { source: "/menus/new", destination: "/repas/nouveau", permanent: true },
      { source: "/menus/:id/edit", destination: "/repas/:id", permanent: true },
      { source: "/menus/:id", destination: "/repas/:id", permanent: true },
    ];
  },
};

export default nextConfig;
