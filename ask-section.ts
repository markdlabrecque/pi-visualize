// The prompt section `visualize`: put decisions to the person as choice cards. Given while the agent is offered
// `choose` (its switch on). Fixed text, so it is one system entry while given.

import { agentTool } from "@earendil-works/pi-roam/v1";
import { section } from "@earendil-works/pi-roam/v1/worker";
import { VisualizeToolsKind } from "./contract.ts";

const CHOOSE = agentTool(VisualizeToolsKind.name, "choose");

export const ASK_TEXT =
	"When the person has to decide between two or more answers (a grilling or clarifying round, a proposed default to " +
	`confirm, a go or no-go), ask with ${CHOOSE} instead of prose, also where a skill gives a written question format. ` +
	"Call it yourself, not from a script. Make one call per round with all its independent questions; the person confirms them together. Compare the options on criteria " +
	"that differ between them and mark your recommendation `default`; a yes/no question has two options. Then add at " +
	"most two lines and end your turn. The picks arrive together as one message.";

export const askSection = () =>
	section("visualize", ({ agent }) => (agent.tools.some(({ name }) => name === CHOOSE) ? ASK_TEXT : undefined));
