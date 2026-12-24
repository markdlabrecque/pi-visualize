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

/**
 * The newest answer among `entries` that a person sent at or after `since`; `undefined` when there is none.
 */
export function sentAnswer(
	entries: readonly Entry[],
	names: readonly string[],
	words: Words,
	since: number,
): Answer | undefined {
	for (let at = entries.length - 1; at >= 0; at -= 1) {
		const entry = entries[at]!;
		if (entry.kind !== INPUT_ENTRY) continue;
		if ((entry.data as { author?: { kind?: string } } | undefined)?.author?.kind !== "person") continue;
		const message = entry.model?.[0] as Said | undefined;
		if (message === undefined || (message.timestamp ?? 0) < since || !Array.isArray(message.content)) continue;
		const said = saidParts(message.content as readonly { text?: string }[], entry)
			.map((part) => part.text ?? "")
			.join("");
		const answer = answerOf(said, names, words);
		if (answer !== undefined) return answer;
	}
	return undefined;
}
