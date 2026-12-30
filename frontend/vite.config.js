import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The API runs on :5001 in development. Proxying `/api` means the frontend can
// call relative URLs, so there is no CORS setup and no hard-coded host.
const api = { "/api": { target: "http://localhost:5001", changeOrigin: true } };

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: api },
  preview: { proxy: api },
});
