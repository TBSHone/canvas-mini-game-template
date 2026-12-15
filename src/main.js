import { Engine } from "./engine.js";
import { DemoScene } from "./demo.js";

const canvas = document.getElementById("game");
const engine = new Engine(canvas);
engine.addScene("demo", new DemoScene());
engine.start("demo");
