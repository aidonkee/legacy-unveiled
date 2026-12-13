import { createRoot } from "react-dom/client";
import { EnvValidationError } from "@exhumator/shared";
import ConfigError from "./components/ConfigError";
import { loadWebConfig } from "./config";
import "./index.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("В index.html нет элемента #root");
const root = createRoot(rootElement);

try {
  loadWebConfig(import.meta.env);
  const { default: App } = await import("./App");
  root.render(<App />);
} catch (error) {
  if (!(error instanceof EnvValidationError)) throw error;
  root.render(<ConfigError issues={error.issues} />);
}
