// What `choose` takes, read back on the page. The page trusts none of it: it parses what the call kept.

export type Option = {
	readonly name: string;
	readonly scores: readonly number[];
	readonly gets: string;
	readonly gives: string;
	readonly default?: boolean;
};

export type Choice = {
	readonly question: string;
	/** Missing from calls made before it was asked for. */
	readonly background?: string;
	readonly criteria: readonly string[];
	readonly options: readonly Option[];
};

/** Why `choice` cannot be drawn, or `undefined` when it can: what the tool's schema does not say. */
export function problem({ criteria, options }: Choice): string | undefined {
	if (options.some((option) => option.scores.length !== criteria.length)) {
		return `give each option one score per criterion (${criteria.length})`;
	}
	if (new Set(options.map((option) => option.name)).size !== options.length) return "option names must differ";
	if (options.filter((option) => option.default === true).length > 1) return "at most one option is the default";
	return undefined;
}

const isText = (value: unknown): value is string => typeof value === "string" && value !== "";

function parseChoice(value: unknown): Choice | undefined {
	const choice = value as Partial<Choice> | null | undefined;
	if (!isText(choice?.question) || !Array.isArray(choice.criteria) || !Array.isArray(choice.options)) return undefined;
	if (choice.criteria.length < 2 || !choice.criteria.every(isText) || choice.options.length < 2) return undefined;
	const drawable = choice.options.every(
		(option: Partial<Option> | null) =>
			isText(option?.name) &&
			isText(option.gets) &&
			isText(option.gives) &&
			Array.isArray(option.scores) &&
			option.scores.every((score) => Number.isInteger(score) && score >= 1 && score <= 5),
	);
	if (!drawable || (choice.background !== undefined && !isText(choice.background))) return undefined;
	const parsed = choice as Choice;
	return problem(parsed) === undefined ? parsed : undefined;
}

/** The set a call kept, or `undefined` unless all of it can be drawn. A call from before sets kept one bare choice. */
export function parseChoices(value: unknown): readonly Choice[] | undefined {
	const kept = value as { readonly questions?: unknown } | null | undefined;
	const questions = Array.isArray(kept?.questions) ? kept.questions : [kept];
	const choices = questions.map(parseChoice);
	return choices.length > 0 && choices.every((choice) => choice !== undefined) ? choices : undefined;
}

/** Where each option sits on a two-criteria grid: columns by the second score, rows by the first, best at top right. */
export function grid({ options }: Choice) {
	const levels = (axis: number) => [...new Set(options.map((option) => option.scores[axis]!))].sort((a, b) => a - b);
	const up = levels(0);
	const across = levels(1);
	return {
		rows: up.length,
		columns: across.length,
		cells: options.map((option) => ({
			option,
			row: up.length - up.indexOf(option.scores[0]!),
			column: across.indexOf(option.scores[1]!) + 1,
		})),
	};
}
