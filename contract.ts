// The visualize tools' kind (`mark.visualize.tools`): a switch per tool. The plugin seeds one, so every session has them.
import { toolSwitches } from "@earendil-works/pi-roam/v1/harness";
import { visualizePlugin } from "./plugin.ts";

export { messages } from "./messages.ts";

export const SWITCHES = ["choose", "explain"] as const;

export const VisualizeToolsKind = visualizePlugin.thing("tools", toolSwitches(SWITCHES, "Visualize"));
