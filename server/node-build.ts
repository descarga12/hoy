import path from "path";
import { createServer } from "./index";
import * as express from "express";

const app = createServer();
const port = process.env.PORT || 3000;

// In production, serve the built SPA files (be resilient to different paths)
import fs from "fs";
const __dirname = import.meta.dirname;
const candidatePaths = [
  path.join(__dirname, "../spa"),
  path.join(__dirname, "../dist/spa"),
  path.join(process.cwd(), "dist/spa"),
  path.join(process.cwd(), "spa"),
  path.join(process.cwd(), "client/dist"),
  path.join(process.cwd(), "client"),
  path.join(process.cwd(), "public"),
];
const distPath = candidatePaths.find((p) => fs.existsSync(p)) || path.join(__dirname, "../spa");

// Serve static files
app.use(express.static(distPath));

// Handle React Router - serve index.html for all non-API routes
app.use((req, res) => {
  // Don't serve index.html for API routes
  if (req.path.startsWith("/api/") || req.path.startsWith("/health")) {
    return res.status(404).json({ error: "API endpoint not found" });
  }

  const indexFile = path.join(distPath, "index.html");
  if (!fs.existsSync(indexFile)) {
    // If index.html is missing, return a helpful 404 with diagnostics
    return res.status(404).send(`index.html not found in ${distPath}`);
  }

  res.sendFile(indexFile);
});

app.listen(port, () => {
  console.log(`🚀 Fusion Starter server running on port ${port}`);
  console.log(`📱 Frontend: http://localhost:${port}`);
  console.log(`🔧 API: http://localhost:${port}/api`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("🛑 Received SIGTERM, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("🛑 Received SIGINT, shutting down gracefully");
  process.exit(0);
});
