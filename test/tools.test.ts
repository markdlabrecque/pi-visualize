// The answer tool as an agent calls it, on a faux model: a drawable choice is accepted with its conversation, one the
// page could not draw is refused with why.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import {
	TEST_MODEL_PROVIDER,
	type TestHarness,
	type TestServer,
	testHarness,
	testServer,
} from "@earendil-works/pi-roam/v1/testing";
import { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-roam/v1/worker";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let t: TestServer;
let h: TestHarness;
beforeEach(async () => {
	t = await testServer({ plugins: [ROOT, TEST_MODEL_PROVIDER] }, context);
	h = await testHarness(t, { plugins: [ROOT] }, context);
});
afterEach(async () => {
	try {
		await h?.close(context);
	} finally {
		await t?.close(context);
	}
});

async function call(name: "choose" | "explain", args: object) {
	h.respond([
		fauxAssistantMessage([fauxToolCall(`mark__visualize__tools__${name}`, { ...args })], { stopReason: "toolUse" }),
		fauxAssistantMessage([fauxText("Done.")]),
	]);
	assert.equal((await h.ask("Show it.", context)).status, "done");
	return h.results().at(-1)!;
}

const question = (first: number[], at = 0) => ({
	question: `Question ${at}: where should it go?`,
	background: "Nothing is backed up yet.",
	criteria: ["Reliability", "Savings"],
	options: [
		{ name: "Cloud", scores: first, gets: "Off-site copies", gives: "A monthly bill" },
		{ name: "Drive", scores: [2, 5], gets: "Cheap and simple", gives: "Manual work" },
	],
});

it("takes a choice it can draw and refuses one with a score missing", async () => {
	assert.match((await call("choose", { questions: [question([5, 1])] })).text, /"conversation":\s*"1"/);
	const refused = await call("choose", { questions: [question([5, 1, 3])] });
	assert.match(refused.text, /one score per criterion \(2\)/);
});

it("takes a set too large to draw from a script", async () => {
	const questions = Array.from({ length: 6 }, (_, at) => question([5, 1], at));
	assert.ok(JSON.stringify(questions).length > 1024);
	assert.equal((await call("choose", { questions })).isError, false);
});

it("tells the agent to ask with the choice card", async () => {
	await call("choose", { questions: [question([5, 1])] });
	assert.match(h.sections().get("visualize") ?? "", /mark__visualize__tools__choose instead of prose/);
});

const table = (row: string[]) => ({
	title: "T",
	answer: "A.",
	blocks: [{ heading: "H", takeaway: "S.", figure: { kind: "table", columns: ["a", "b"], rows: [row] } }],
});

it("takes an explanation it can draw and refuses a ragged table", async () => {
	assert.match((await call("explain", table(["1", "2"]))).text, /"shown":\s*1/);
	assert.match((await call("explain", table(["1", "2", "3"]))).text, /figure 1: every row needs one cell per column/);
});
