// Which option was already sent: read from the conversation itself, so it holds after a reload and on any device.
import { INPUT_ENTRY, saidParts } from "@earendil-works/pi-roam/v1/harness";

/** A transcript entry, as far as this reads it. */
export type Entry = {
	readonly kind: string;
	readonly data?: unknown;
	readonly model?: readonly unknown[];
};

type Said = { readonly content?: unknown; readonly timestamp?: number };

/** What was answered: one of the options, or words of the reader's own. */
export type Answer = { readonly name: string } | { readonly other: string };

/** The words an answer is sent as (the card's translated `reply` and `replyOther`, bound to the question). */
export type Words = {
	readonly pick: (name: string) => string;
	readonly other: (text: string) => string;
};

/** The answer `said` is, if it is one: exactly a pick's words, or the own-words opening with something after it. */
function answerOf(said: string, names: readonly string[], words: Words): Answer | undefined {
	const name = names.find((each) => words.pick(each) === said);
	if (name !== undefined) return { name };
	const opening = words.other("");
	return said.startsWith(opening) && said.length > opening.length ? { other: said.slice(opening.length) } : undefined;
}

/** One question of a set: its options' names and the words its answer is sent as. */
export type Asked = { readonly names: readonly string[]; readonly words: Words };

/** A set's answers, a line per question in order, if `said` is that. */
function answersOf(said: string, asked: readonly Asked[]): readonly Answer[] | undefined {
	const lines = said.split("\n");
	if (lines.length !== asked.length) return undefined;
	const answers = asked.map(({ names, words }, at) => answerOf(lines[at]!, names, words));
	return answers.every((answer) => answer !== undefined) ? answers : undefined;
}

/**
 * The newest answers to the whole set among `entries` that a person sent at or after `since`; `undefined` when there are none.
 */
export function sentAnswer(
	entries: readonly Entry[],
	asked: readonly Asked[],
	since: number,
): readonly Answer[] | undefined {
	for (let at = entries.length - 1; at >= 0; at -= 1) {
		const entry = entries[at]!;
		if (entry.kind !== INPUT_ENTRY) continue;
		if ((entry.data as { author?: { kind?: string } } | undefined)?.author?.kind !== "person") continue;
		const message = entry.model?.[0] as Said | undefined;
		if (message === undefined || (message.timestamp ?? 0) < since || !Array.isArray(message.content)) continue;
		const said = saidParts(message.content as readonly { text?: string }[], entry)
			.map((part) => part.text ?? "")
			.join("");
		const answers = answersOf(said, asked);
		if (answers !== undefined) return answers;
	}
	return undefined;
}
