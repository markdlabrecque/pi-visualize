// What `explain` takes: a finding told as an answer and a few figures. Data only; the page draws it.

export type Table = {
	readonly kind: "table";
	readonly columns: readonly string[];
	readonly rows: readonly (readonly string[])[];
	/** The row that matters, counted from 1. */
	readonly mark?: number;
};

export type Bars = {
	readonly kind: "bars";
	readonly unit?: string;
	/** Names for each item's values, when there is more than one. */
	readonly series?: readonly string[];
	readonly items: readonly { readonly label: string; readonly values: readonly number[] }[];
	/** The label of the bar that matters. */
	readonly mark?: string;
};

export type Lines = {
	readonly kind: "lines";
	readonly unit?: string;
	readonly x: readonly string[];
	readonly series: readonly { readonly name: string; readonly values: readonly number[] }[];
};

export type Scatter = {
	readonly kind: "scatter";
	readonly x: string;
	readonly y: string;
	readonly points: readonly { readonly label: string; readonly x: number; readonly y: number }[];
};

export type Numbers = {
	readonly kind: "numbers";
	readonly items: readonly { readonly value: string; readonly label: string }[];
};

export type Figure = Table | Bars | Lines | Scatter | Numbers;

export type Block = {
	readonly heading: string;
	/** The one sentence the figure shows. */
	readonly takeaway: string;
	readonly figure: Figure;
};

export type Explanation = {
	readonly title: string;
	readonly answer: string;
	readonly blocks: readonly Block[];
	/** How it is known and what is not: folded away. */
	readonly notes?: readonly string[];
};

function figureProblem(figure: Figure): string | undefined {
	switch (figure.kind) {
		case "table":
			if (figure.rows.some((row) => row.length !== figure.columns.length))
				return "every row needs one cell per column";
			if (figure.mark !== undefined && figure.mark > figure.rows.length) return "mark names no row";
			return undefined;
		case "bars": {
			const width = figure.series?.length ?? 1;
			if (figure.items.some((item) => item.values.length !== width)) return "every item needs one value per series";
			if (figure.mark !== undefined && !figure.items.some((item) => item.label === figure.mark)) {
				return "mark names no item";
			}
			return undefined;
		}
		case "lines":
			return figure.series.some((line) => line.values.length !== figure.x.length)
				? "every line needs one value per x label"
				: undefined;
		default:
			return undefined;
	}
}

/** Why `explanation` cannot be drawn, or `undefined` when it can: what the tool's schema does not say. */
export function explanationProblem({ blocks }: Explanation): string | undefined {
	for (const [index, block] of blocks.entries()) {
		const wrong = figureProblem(block.figure);
		if (wrong !== undefined) return `figure ${index + 1}: ${wrong}`;
	}
	return undefined;
}

type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === "object" && value !== null;
const isText = (value: unknown): value is string => typeof value === "string";
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const list = (value: unknown, each: (one: unknown) => boolean) =>
	Array.isArray(value) && value.length > 0 && value.every(each);
const texts = (value: unknown) => list(value, isText);
const numbers = (value: unknown) => list(value, isNumber);

function isFigure(value: unknown): value is Figure {
	if (!isObject(value)) return false;
	switch (value.kind) {
		case "table":
			return texts(value.columns) && list(value.rows, texts);
		case "bars":
			return (
				(value.series === undefined || texts(value.series)) &&
				list(value.items, (item) => isObject(item) && isText(item.label) && numbers(item.values))
			);
		case "lines":
			return (
				texts(value.x) && list(value.series, (line) => isObject(line) && isText(line.name) && numbers(line.values))
			);
		case "scatter":
			return (
				isText(value.x) &&
				isText(value.y) &&
				list(value.points, (p) => isObject(p) && isText(p.label) && isNumber(p.x) && isNumber(p.y))
			);
		case "numbers":
			return list(value.items, (item) => isObject(item) && isText(item.value) && isText(item.label));
		default:
			return false;
	}
}

/** What a call kept, if the page can draw it (a trust boundary: the page believes none of it). */
export function parseExplanation(value: unknown): Explanation | undefined {
	if (!isObject(value) || !isText(value.title) || !isText(value.answer)) return undefined;
	const block = (one: unknown) => isObject(one) && isText(one.heading) && isText(one.takeaway) && isFigure(one.figure);
	if (!list(value.blocks, block) || !(value.notes === undefined || texts(value.notes))) return undefined;
	const parsed = value as unknown as Explanation;
	return explanationProblem(parsed) === undefined ? parsed : undefined;
}

/** The range an axis covers over `values`, never empty; `zero` takes zero in, as a bar's length must. */
export function range(values: readonly number[], zero = false): { readonly low: number; readonly high: number } {
	const low = Math.min(...values, ...(zero ? [0] : []));
	const high = Math.max(...values, ...(zero ? [0] : []));
	return low === high ? { low, high: low + 1 } : { low, high };
}

/** Where `value` falls in a range, 0 to 1. */
export function place(value: number, { low, high }: { readonly low: number; readonly high: number }): number {
	return (value - low) / (high - low);
}
