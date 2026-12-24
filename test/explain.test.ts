import assert from "node:assert/strict";
import { it } from "node:test";
import { parseExplanation, place, range } from "../explain.ts";

const of = (figure: unknown) => ({ title: "T", answer: "A.", blocks: [{ heading: "H", takeaway: "S.", figure }] });

it("draws only figures whose parts line up", () => {
	assert.ok(parseExplanation(of({ kind: "table", columns: ["a", "b"], rows: [["1", "2"]] })));
	for (const figure of [
		{ kind: "table", columns: ["a", "b"], rows: [["1"]] },
		{ kind: "bars", series: ["x", "y"], items: [{ label: "a", values: [1] }] },
		{ kind: "lines", x: ["a", "b"], series: [{ name: "n", values: [1] }] },
		{ kind: "scatter", x: "a", y: "b", points: [{ label: "p", x: 1, y: Number.NaN }] },
		{ kind: "pie" },
	]) {
		assert.equal(parseExplanation(of(figure)), undefined);
	}
});

it("takes zero into a bar's range and keeps a flat range open", () => {
	assert.deepEqual(range([5, 10], true), { low: 0, high: 10 });
	assert.equal(place(0, range([-10, 10], true)), 0.5);
	assert.deepEqual(range([3, 3]), { low: 3, high: 4 });
});
