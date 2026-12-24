// The answer tool (`mark__answers__tools__show`). It changes nothing: the transcript draws the chart from the call.
import {
	agentTool,
	arr,
	bool,
	defineFacet,
	int,
	invalid,
	type JsonObject,
	obj,
	opt,
	str,
} from "@earendil-works/pi-roam/v1";
import { conversationKey } from "@earendil-works/pi-roam/v1/harness";
import { answered, defineTool, switchedTools, switchesTools } from "@earendil-works/pi-roam/v1/worker/harness";
import { problem } from "./choice.ts";
import { AnswerToolsKind, SWITCHES } from "./contract.ts";

const Option = obj({
	name: str({ min: 1, max: 60 }),
	scores: arr(int({ min: 1, max: 5 }), { min: 2, max: 6 }),
	gets: str({ min: 1, max: 160 }),
	gives: str({ min: 1, max: 160 }),
	default: opt(bool()),
});

export default defineFacet((_host, self) => {
	switchedTools(self, AnswerToolsKind, [show()]);
	switchesTools(self, AnswerToolsKind, {
		description:
			"Answers: when you ask a person to choose between options that trade off, show the choice inline as a chart " +
			"with clickable options.",
		instructions:
			"Call show once, then end with a short line saying what you recommend and why; don't repeat the options in " +
			"text. Use two criteria for a grid, three or more for radars. Plain text when one answer is obvious.",
		names: SWITCHES,
		seed: "Answers",
	});
});

function show() {
	return defineTool({
		// A switched tool carries its full installed name.
		name: agentTool(AnswerToolsKind.name, "show"),
		description:
			"Shows the person a choice inline: 2 to 4 options compared on 2 to 6 short criteria (two make a grid, the " +
			"first up and the second across; three or more a radar per option). Each option has one score per criterion, " +
			"1 to 5, higher is always better (so name a cost criterion 'Savings'), what it gets and what it gives up, " +
			"and `default: true` on the one you recommend. Their pick, or their own words in place of one, reaches you as their next message.",
		parameters: obj({
			question: str({ min: 1, max: 200 }),
			criteria: arr(str({ min: 1, max: 24 }), { min: 2, max: 6 }),
			options: arr(Option, { min: 2, max: 4 }),
		}),
		structuredOutputSchema: obj({ conversation: str(), at: int() }),
		replay: "safe",
		// Kept whole in a script's result, so the chart still draws after a reload.
		subject: (args, outcome): JsonObject => ({
			...(args as JsonObject),
			...(outcome?.structuredOutput as JsonObject | undefined),
		}),
		execute: async (choice, api) => {
			const wrong = problem(choice);
			if (wrong !== undefined) throw invalid("args", `answers: ${wrong}`);
			// `at`: a reply sent from here is newer than the call.
			return answered({ conversation: String(conversationKey(api.conversationId)), at: api.now() });
		},
	});
}
