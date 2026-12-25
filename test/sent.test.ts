import assert from "node:assert/strict";
import { it } from "node:test";
import { INPUT_ENTRY } from "@earendil-works/pi-roam/v1/harness";
import { sentAnswer } from "../sent.ts";

const input = (said: string, timestamp: number, kind = "person") => ({
	kind: INPUT_ENTRY,
	data: { author: { kind } },
	model: [{ content: [{ text: "<sender/>" }, { text: said }], timestamp }],
});
const words = { pick: (name: string) => `Go: ${name}`, other: (text: string) => `Else: ${text}` };
const answer = (entries: ReturnType<typeof input>[]) => sentAnswer(entries, [{ names: ["A", "B"], words }], 10);

it("takes a person's newest reply sent after the call, and nothing else", () => {
	assert.deepEqual(answer([input("Go: A", 11), input("Go: B", 12), input("thanks", 13)]), [{ name: "B" }]);
	assert.deepEqual(answer([input("Go: A", 11), input("Else: both", 12)]), [{ other: "both" }]);
	assert.equal(answer([input("Go: A", 9)]), undefined);
	assert.equal(answer([input("Go: A", 11, "agent")]), undefined);
	assert.equal(answer([input("I said Go: A", 11), input("Else: ", 12)]), undefined);
});

it("takes a set's reply only when it answers every question, in order", () => {
	const asked = [
		{ names: ["A"], words },
		{ names: ["B"], words },
	];
	assert.deepEqual(sentAnswer([input("Go: A\nElse: no", 11)], asked, 10), [{ name: "A" }, { other: "no" }]);
	assert.equal(sentAnswer([input("Go: A", 11), input("Go: B\nGo: A", 12)], asked, 10), undefined);
});
