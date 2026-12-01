import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const root = document.getElementById("root")!;

// Production HTML is prerendered (see scripts/prerender.mjs); the dev server serves an empty root.
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);
