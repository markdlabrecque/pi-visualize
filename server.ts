// The answer tool's switch on the server.
import { defineFacet } from "@earendil-works/pi-roam/v1";
import { switchesValue } from "@earendil-works/pi-roam/v1/harness";
import { serveToolSwitches } from "@earendil-works/pi-roam/v1/server/harness";
import { SWITCHES, VisualizeToolsKind } from "./contract.ts";
import { visualizePlugin } from "./plugin.ts";

const Switches = visualizePlugin.thingValue(VisualizeToolsKind, "switches", switchesValue(SWITCHES));

export default defineFacet((host) => {
	serveToolSwitches(host, VisualizeToolsKind, SWITCHES, Switches);
});
