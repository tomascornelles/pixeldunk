import "./ui/styles.css";
import { registerServiceWorker } from "./pwa/register";
import { mountApp } from "./ui/app";

const canvasHost = document.getElementById("game-root") as HTMLElement;
const uiRoot = document.getElementById("ui-root") as HTMLElement;

mountApp(uiRoot, canvasHost);
registerServiceWorker();
