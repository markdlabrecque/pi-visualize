import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import type { Explanation } from "../explain.ts";
import { ExplanationView } from "../explain-card.tsx";

const block = (heading: string, figure: Explanation["blocks"][number]["figure"]) => ({
	heading,
	takeaway: `${heading} shows`,
	figure,
});
const explanation: Explanation = {
	title: "Slow builds",
	answer: "The cache is off.",
	blocks: [
		block("Numbers", { kind: "numbers", items: [{ value: "4x", label: "slower" }] }),
		block("Bars", {
			kind: "bars",
			unit: "s",
			mark: "b",
			items: [
				{ label: "a", values: [-2] },
				{ label: "b", values: [8] },
			],
		}),
		block("Lines", { kind: "lines", x: ["mon", "tue"], series: [{ name: "time", values: [1, 9] }] }),
		block("Scatter", {
			kind: "scatter",
			x: "size",
			y: "time",
			points: [
				{ label: "p", x: 1, y: 2 },
				{ label: "q", x: 3, y: 4 },
			],
		}),
		block("Table", {
			kind: "table",
			columns: ["k", "v"],
			mark: 2,
			rows: [
				["one", "1"],
				["two", "2"],
			],
		}),
	],
	notes: ["Not rerun."],
};

let page: PageStandIns;
beforeEach(async () => {
	page = await pageStandIns({ builtIns: ["things", "transcript", "mentions", "preferences"] }, context);
});
afterEach(() => page.close(context));

it("draws the answer and every kind of figure, with each value readable", async () => {
	page.render(<ExplanationView explanation={explanation} />);
	await page.screen.findByText("The cache is off.");
	for (const text of ["4x", "-2 s", "8 s", "Not rerun."]) assert.ok(page.screen.queryByText(text) !== null, text);
	assert.equal(page.screen.queryAllByRole("img").length, 2);
	// The line's and the scatter's values are in their folded tables.
	assert.equal(page.screen.queryAllByText("The values as a table").length, 2);
	assert.equal(document.querySelector("tr[aria-current]")?.textContent, "two2");
	assert.deepEqual(page.errors, []);
});
