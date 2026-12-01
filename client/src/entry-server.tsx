import { renderToString } from "react-dom/server";
import App from "./App";

/** Build-time only: renders a route to static HTML so the first paint does not wait for JavaScript. */
export function render(path: string) {
  return renderToString(<App ssrPath={path} />);
}
