// The choice as drawn, on page stand-ins: what it shows, what a press sends, and what a reader without Send gets.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { waitFor } from "@testing-library/dom";
import type { Choice } from "../choice.ts";
import { ChoiceView } from "../choice-card.tsx";

const option = (name: string, scores: number[], isDefault = false) => ({
	name,
	scores,
	gets: `${name} gets`,
	gives: `${name} gives`,
	default: isDefault,
});
const two: Choice = {
	question: "Where?",
	background: "Nothing is backed up yet.",
	criteria: ["Reliability", "Savings"],
	options: [option("Cloud", [5, 1], true), option("Drive", [2, 5])],
};
const three: Choice = {
	question: "Which?",
	criteria: ["Useful", "Quick", "Clear"],
	options: [option("A", [5, 1, 3]), option("B", [2, 5, 4])],
};

let page: PageStandIns;
beforeEach(async () => {
	page = await pageStandIns({ builtIns: ["things", "transcript", "mentions", "preferences"] }, context);
});
afterEach(() => page.close(context));

const button = (name: RegExp) => page.screen.getByRole<HTMLButtonElement>("button", { name });
const radars = () => page.screen.queryAllByRole("img").length;

it("draws two criteria as a grid and three as a radar per option", async () => {
	page.render(<ChoiceView choices={[two]} submit={undefined} />);
	await page.screen.findByText("Where?");
	assert.equal(radars(), 0);
	page.screen.getByText("Nothing is backed up yet.");
	assert.equal(page.screen.getAllByText("Cloud", { selector: "b" }).length, 1);
	const tradeoffs = page.screen.getByText("Pros and cons").closest("details")!;
	assert.equal(tradeoffs.open, false);
	assert.match(tradeoffs.textContent!, /Cloud gets/);
	assert.equal(page.screen.queryByRole("table"), null);
	page.render(<ChoiceView choices={[three]} submit={undefined} />);
	await page.screen.findByText("Which?");
	assert.equal(radars(), 2);
});

it("sends the pick once, as words, and can send a changed mind", async () => {
	const sent: string[] = [];
	page.render(
		<ChoiceView
			choices={[two]}
			submit={async (text) => {
				sent.push(text);
			}}
		/>,
	);
	await page.screen.findByText("Where?");
	assert.equal(button(/Confirm/).disabled, true);
	await page.user.click(button(/^Drive/));
	await page.user.click(button(/Confirm/));
	await page.screen.findByText("Sent");
	assert.deepEqual(sent, ["Where? Go with: Drive"]);
	assert.equal(button(/Confirm/).disabled, true);
	await page.user.click(button(/^Cloud/));
	assert.equal(button(/Confirm/).disabled, false);
});

it("comes back marked with what was already sent", async () => {
	page.render(<ChoiceView choices={[two]} earlier={[{ name: "Drive" }]} submit={async () => {}} />);
	await page.screen.findByText("Sent");
	assert.equal(button(/^Drive/).getAttribute("aria-pressed"), "true");
	assert.equal(button(/Confirm/).disabled, true);
});

it("sends words of the reader's own in place of a pick, on Enter too", async () => {
	const sent: string[] = [];
	page.render(
		<ChoiceView
			choices={[two]}
			submit={async (text) => {
				sent.push(text);
			}}
		/>,
	);
	await page.screen.findByText("Where?");
	await page.user.click(button(/^Drive/));
	const field = page.screen.getByRole("textbox", { name: "Something else: Where?" });
	await page.user.type(field, "Both{Enter}");
	await page.screen.findByText("Sent");
	assert.deepEqual(sent, ["Where? Something else: Both"]);
	assert.equal(button(/^Drive/).getAttribute("aria-pressed"), "false");
	assert.equal(button(/Confirm/).disabled, true);
});

it("says why a send failed, and offers no button to a reader who may not send", async () => {
	page.render(
		<ChoiceView
			choices={[two]}
			submit={async () => {
				throw new Error("no");
			}}
		/>,
	);
	await page.screen.findByText("Where?");
	await page.user.click(button(/^Drive/));
	await page.user.click(button(/Confirm/));
	await waitFor(() => assert.ok(document.querySelector("[data-error-line]") !== null));
	assert.equal(page.screen.queryByText("Sent"), null);
	page.render(<ChoiceView choices={[three]} submit={undefined} />);
	await page.screen.findByText("Which?");
	assert.equal(page.screen.queryByRole("button", { name: /Confirm/ }), null);
});

it("confirms a set with one button, once every question is answered", async () => {
	const sent: string[] = [];
	page.render(
		<ChoiceView
			choices={[two, three]}
			submit={async (text) => {
				sent.push(text);
			}}
		/>,
	);
	await page.screen.findByText("Where?");
	await page.user.click(button(/^Drive/));
	assert.equal(button(/Confirm/).disabled, true);
	await page.user.type(page.screen.getByRole("textbox", { name: "Something else: Which?" }), "Neither{Enter}");
	await page.screen.findByText("Sent");
	assert.deepEqual(sent, ["Where? Go with: Drive\nWhich? Something else: Neither"]);
});
