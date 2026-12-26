import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./skins.css";
import { registerServiceWorker } from "./pwa/register-sw";
import { blockForeignEmbedding } from "./lib/antiEmbed";

if (import.meta.env.PROD) blockForeignEmbedding();

createRoot(document.getElementById("root")!).render(<App />);

registerServiceWorker();
