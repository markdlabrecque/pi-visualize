// The answer tool's switch on the server.
import { defineFacet } from "@earendil-works/pi-roam/v1";
import { switchesValue } from "@earendil-works/pi-roam/v1/harness";
import { serveToolSwitches } from "@earendil-works/pi-roam/v1/server/harness";
import { AnswerToolsKind, SWITCHES } from "./contract.ts";
import { answersPlugin } from "./plugin.ts";

const Switches = answersPlugin.thingValue(AnswerToolsKind, "switches", switchesValue(SWITCHES));

export default defineFacet((host) => {
	serveToolSwitches(host, AnswerToolsKind, SWITCHES, Switches);
});
