// The visualize tools (`mark__visualize__tools__choose`, `__explain`). They change nothing: the transcript draws each
// from its call, so the model calls them itself: only its own calls keep their arguments whole.
import {
	agentTool,
	arr,
	bool,
	contribute,
	defineFacet,
	type FacetSelf,
	forbidden,
	int,
	invalid,
	lit,
	num,
	obj,
	opt,
	str,
	union,
	until,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import { conversationKey, switchOf } from "@earendil-works/pi-roam/v1/harness";
import { defineExtension } from "@earendil-works/pi-roam/v1/worker";
import {
	againWhen,
	type DirectTool,
	defineTool,
	HarnessPlugins,
	type HarnessTool,
	type HeldThing,
	managedPart,
	switchesTools,
	thingHarness,
} from "@earendil-works/pi-roam/v1/worker/harness";
import { askSection } from "./ask-section.ts";
import { problem } from "./choice.ts";
import { SWITCHES, VisualizeToolsKind } from "./contract.ts";
import { explanationProblem } from "./explain.ts";
import { visualizePlugin } from "./plugin.ts";

const Option = obj({
	name: str({ min: 1, max: 60 }),
	scores: arr(int({ min: 1, max: 5 }), { min: 2, max: 6 }),
	gets: str({ min: 1, max: 160 }),
	gives: str({ min: 1, max: 160 }),
	default: opt(bool()),
});

const Question = obj({
	question: str({ min: 1, max: 200 }),
	background: str({ min: 1, max: 400 }),
	criteria: arr(str({ min: 1, max: 24 }), { min: 2, max: 6 }),
	options: arr(Option, { min: 2, max: 4 }),
});

const Label = str({ min: 1, max: 80 });
const Unit = opt(str({ min: 1, max: 16 }));
const Values = arr(num(), { min: 1, max: 60 });

const Figure = union([
	obj({
		kind: lit("table"),
		columns: arr(str({ max: 60 }), { min: 2, max: 8 }),
		rows: arr(arr(str({ max: 200 }), { min: 2, max: 8 }), { min: 1, max: 40 }),
		mark: opt(int({ min: 1 })),
	}),
	obj({
		kind: lit("bars"),
		unit: Unit,
		series: opt(arr(Label, { min: 1, max: 4 })),
		items: arr(obj({ label: Label, values: arr(num(), { min: 1, max: 4 }) }), { min: 1, max: 30 }),
		mark: opt(Label),
	}),
	obj({
		kind: lit("lines"),
		unit: Unit,
		x: arr(str({ min: 1, max: 24 }), { min: 2, max: 60 }),
		series: arr(obj({ name: Label, values: Values }), { min: 1, max: 4 }),
	}),
	obj({
		kind: lit("scatter"),
		x: Label,
		y: Label,
		points: arr(obj({ label: str({ min: 1, max: 24 }), x: num(), y: num() }), { min: 2, max: 30 }),
	}),
	obj({
		kind: lit("numbers"),
		items: arr(obj({ value: str({ min: 1, max: 24 }), label: Label }), { min: 1, max: 4 }),
	}),
]);

export default defineFacet((host, self) => {
	contribute(host, visualizePlugin.id("ask"), (part) => {
		part.contribute(HarnessPlugins, [
			defineExtension({ name: visualizePlugin.id("agent"), sections: [askSection()] }),
		]);
	});
	switched(self, [choose(), explain()]);
	switchesTools(self, VisualizeToolsKind, {
		description:
			"Visualize: draw inline charts and tables, to explain complicated findings or data, and to lay out a choice " +
			"a person has to make.",
		instructions:
			"explain: findings with numbers, comparisons, change over time or many facts. choose: options that trade off. " +
			"After a call, add at most two lines; don't repeat what it shows. Plain text for simple answers.",
		names: SWITCHES,
		seed: "Visualize",
	});
});

/**
 * `tools` offered to the model while the kind's thing in effect has their switch on. Pi Roam's `switchedTools` does this
 * for tools behind code mode only, and these two must be the model's own calls.
 */
function switched(self: FacetSelf, tools: readonly DirectTool[]) {
	let nearestNow: string | undefined;
	thingHarness(self, VisualizeToolsKind, (things) => {
		const nearest = things.at(-1);
		nearestNow = nearest?.thing;
		const use = nearest === undefined ? undefined : withTicks(nearest.ref, "use");
		if (nearest === undefined || use === undefined) return {};
		const off = use.disabled.value;
		return {
			tools: tools
				.filter((tool) => !(off as readonly string[]).includes(switchOf(tool.name)))
				.map((tool) => guarded(tool, nearest, () => nearest.thing === nearestNow)),
			...managedPart(off),
			// The switches off as one string in the kind's order.
			again: againWhen([use.disabled], (now) =>
				[...SWITCHES, "manage"].filter((name) => (now as readonly string[]).includes(name)).join(","),
			),
		};
	});
}

/** `tool`, refusing a call the model made before its thing went out of effect or its switch was turned off. */
function guarded(tool: DirectTool, held: HeldThing<typeof VisualizeToolsKind>, inEffect: () => boolean): HarnessTool {
	const name = switchOf(tool.name) as (typeof SWITCHES)[number];
	return {
		...tool,
		execute: async (args, api, context) => {
			if (held.ref.state.value.kind === "loading") {
				await until(held.ref.state, (now) => now.kind !== "loading", context);
			}
			const use = held.ref.state.value.kind === "live" ? withTicks(held.ref, "use") : undefined;
			if (!inEffect() || use === undefined || use.disabled.value.includes(name)) {
				throw forbidden(`visualize: ${tool.name} is not given here`);
			}
			return tool.execute(args, api, context);
		},
	};
}

function choose() {
	return defineTool({
		// A switched tool carries its full installed name.
		name: agentTool(VisualizeToolsKind.name, "choose"),
		description:
			"Shows the person 1 to 8 questions inline, confirmed together with one button: put all the questions of a " +
			"round in one call. Each has `background`, shown under the question: the problem it solves or fixes and " +
			"why that matters, in one or two plain sentences, readable without the conversation. Only what is needed " +
			"to answer, nothing more, and not repeating the options. Each has 2 to 4 options compared on 2 to 6 short criteria (two make a grid, the " +
			"first up and the second across; three or more a radar per option). Each option has one score per criterion, " +
			"1 to 5, higher is always better (so name a cost criterion 'Savings'), what it gets and what it gives up, " +
			"and `default: true` on the one you recommend. Their picks, or their own words in place of one, reach you " +
			"together as their next message, a line per question.",
		parameters: obj({ questions: arr(Question, { min: 1, max: 8 }) }),
		direct: true,
		replay: "safe",
		// Never from a script: a script's calls keep too little of their arguments to draw from (1,024 characters).
		callers: ["model"],
		execute: async ({ questions }, api) => {
			const wrong = questions.map(problem).find((each) => each !== undefined);
			if (wrong !== undefined) throw invalid("args", `visualize: ${wrong}`);
			// `at`: a reply sent from here is newer than the call.
			const sent = { conversation: String(conversationKey(api.conversationId)), at: api.now() };
			return { output: [{ type: "text" as const, text: JSON.stringify(sent) }], details: sent };
		},
	});
}

function explain() {
	return defineTool({
		name: agentTool(VisualizeToolsKind.name, "explain"),
		description:
			"Explains a finding inline: `answer` (one sentence, first), then 1 to 8 blocks, each a heading, the one " +
			"sentence its figure shows (`takeaway`) and a figure: numbers (the deciding figures, large), bars (compare " +
			"amounts), lines (change over ordered x), scatter (two measures), table (exact or worded facts; `mark` the " +
			"row that matters). Put evidence and what you did not check in `notes`. Real data only, never invented.",
		parameters: obj({
			title: str({ min: 1, max: 120 }),
			answer: str({ min: 1, max: 300 }),
			blocks: arr(obj({ heading: Label, takeaway: str({ min: 1, max: 240 }), figure: Figure }), { min: 1, max: 8 }),
			notes: opt(arr(str({ min: 1, max: 400 }), { min: 1, max: 12 })),
		}),
		direct: true,
		replay: "safe",
		callers: ["model"],
		execute: async (explanation) => {
			const wrong = explanationProblem(explanation);
			if (wrong !== undefined) throw invalid("args", `visualize: ${wrong}`);
			return { output: [{ type: "text" as const, text: JSON.stringify({ shown: explanation.blocks.length }) }] };
		},
	});
}
