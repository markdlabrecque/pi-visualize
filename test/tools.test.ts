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

async function script(code: string): Promise<string> {
	h.respond([
		fauxAssistantMessage([fauxToolCall("codemode", { code })], { stopReason: "toolUse" }),
		fauxAssistantMessage([fauxText("Done.")]),
	]);
	assert.equal((await h.ask("Show it.", context)).status, "done");
	return h.results().at(-1)!.text;
}

const show = (first: number[]) =>
	`return await tools.mark__visualize__tools__choose(${JSON.stringify({
		questions: [
			{
				question: "Where?",
				criteria: ["Reliability", "Savings"],
				options: [
					{ name: "Cloud", scores: first, gets: "a", gives: "b" },
					{ name: "Drive", scores: [2, 5], gets: "c", gives: "d" },
				],
			},
		],
	})});`;

it("takes a choice it can draw and refuses one with a score missing", async () => {
	assert.match(await script(show([5, 1])), /"conversation":\s*"1"/);
	assert.match(await script(show([5, 1, 3])), /one score per criterion \(2\)/);
});

it("tells the agent to ask with the choice card", async () => {
	await script(show([5, 1]));
	assert.match(h.sections().get("visualize") ?? "", /mark__visualize__tools__choose instead of prose/);
});

const explain = (row: string[]) =>
	`return await tools.mark__visualize__tools__explain(${JSON.stringify({
		title: "T",
		answer: "A.",
		blocks: [{ heading: "H", takeaway: "S.", figure: { kind: "table", columns: ["a", "b"], rows: [row] } }],
	})});`;

it("takes an explanation it can draw and refuses a ragged table", async () => {
	assert.match(await script(explain(["1", "2"])), /"shown":\s*1/);
	assert.match(await script(explain(["1", "2", "3"])), /figure 1: every row needs one cell per column/);
});
