import assert from "node:assert/strict";
import { it } from "node:test";
import { grid, parseChoices } from "../choice.ts";

const option = (name: string, scores: number[]) => ({ name, scores, gets: "a", gives: "b" });
const choice = (...options: ReturnType<typeof option>[]) => ({ question: "Q?", criteria: ["Up", "Across"], options });

it("places the better score higher and further right, sharing a level on a tie", () => {
	const { rows, columns, cells } = grid(choice(option("a", [5, 1]), option("b", [3, 3]), option("c", [3, 5])));
	assert.deepEqual([rows, columns], [2, 3]);
	assert.deepEqual(
		cells.map((cell) => [cell.row, cell.column]),
		[
			[1, 1],
			[2, 2],
			[2, 3],
		],
	);
});

it("draws nothing from what a call should not have kept", () => {
	assert.equal(parseChoices(choice(option("a", [5]), option("b", [3, 3]))), undefined);
	assert.equal(parseChoices(choice(option("a", [9, 1]), option("b", [3, 3]))), undefined);
	assert.equal(parseChoices({ question: "Q?" }), undefined);
});

it("reads a set whole or not at all, and the single choice an older call kept", () => {
	const good = choice(option("a", [5, 1]), option("b", [3, 3]));
	assert.equal(parseChoices({ questions: [good, good] })?.length, 2);
	assert.equal(parseChoices(good)?.length, 1);
	assert.equal(parseChoices({ questions: [good, { question: "Q?" }] }), undefined);
	assert.equal(parseChoices({ questions: [] }), undefined);
});
