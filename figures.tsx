// The figures an explanation is made of. Every number drawn can also be read: on the bar, or in a folded table.
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { type Figure as AnyFigure, type Bars, type Lines, place, range, type Scatter, type Table } from "./explain.ts";
import { messages } from "./messages.ts";
import styles from "./visualize.module.css";

export const COLORS = ["var(--semantic-color-text-link)", "#d9822b", "#8b6fd6", "#2f9e77"];

const WIDTH = 480;
const HEIGHT = 240;
const LEFT = 56;
const RIGHT = 464;
const TOP = 16;
const BOTTOM = 196;

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 4 });
const show = (value: number, unit?: string) =>
	unit === undefined ? number.format(value) : `${number.format(value)} ${unit}`;

const color = (index: number) => ({ "--answer-color": COLORS[index % COLORS.length] }) as React.CSSProperties;

export function Figure({ figure, label }: { readonly figure: AnyFigure; readonly label: string }) {
	switch (figure.kind) {
		case "table":
			return <Grid table={figure} />;
		case "bars":
			return <BarChart bars={figure} />;
		case "lines":
			return <LineChart label={label} lines={figure} />;
		case "scatter":
			return <ScatterChart label={label} scatter={figure} />;
		case "numbers":
			return (
				<div className={styles.numbers}>
					{figure.items.map((item) => (
						<div key={item.label}>
							<div className={styles.big}>{item.value}</div>
							<div className={styles.quiet}>{item.label}</div>
						</div>
					))}
				</div>
			);
	}
}

/** A table that scrolls sideways where it is wider than the conversation. */
function Grid({ table }: { readonly table: Table }) {
	return (
		<div className={styles.scroll}>
			<table className={styles.table}>
				<thead>
					<tr>
						{table.columns.map((column, index) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: a call's cells never change
							<th key={index}>{column}</th>
						))}
					</tr>
				</thead>
				<tbody>
					{table.rows.map((row, at) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: as above
						<tr aria-current={table.mark === at + 1 || undefined} key={at}>
							{row.map((cell, index) => (
								// biome-ignore lint/suspicious/noArrayIndexKey: as above
								<td key={index}>{cell}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

function Legend({ names }: { readonly names: readonly string[] }) {
	return (
		<div className={styles.legend}>
			{names.map((name, index) => (
				<span className={styles.name} key={name} style={color(index)}>
					<i className={styles.dot} />
					{name}
				</span>
			))}
		</div>
	);
}

function BarChart({ bars }: { readonly bars: Bars }) {
	const scale = range(
		bars.items.flatMap((item) => item.values),
		true,
	);
	const zero = place(0, scale);
	return (
		<div className={styles.bars}>
			{bars.series === undefined ? null : <Legend names={bars.series} />}
			{bars.items.map((item, at) => (
				<div
					className={styles.bar}
					data-marked={bars.mark === item.label || undefined}
					// biome-ignore lint/suspicious/noArrayIndexKey: a call's bars never change
					key={at}
				>
					<span className={styles.barLabel}>{item.label}</span>
					<div>
						{item.values.map((value, index) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: as above
							<div className={styles.barRow} key={index} style={color(index)}>
								<div className={styles.track}>
									<i
										style={{
											insetInlineStart: `${Math.min(place(value, scale), zero) * 100}%`,
											inlineSize: `${Math.abs(place(value, scale) - zero) * 100}%`,
										}}
									/>
								</div>
								<span className={styles.value}>{show(value, bars.unit)}</span>
							</div>
						))}
					</div>
				</div>
			))}
		</div>
	);
}

type AxisProps = { readonly low: number; readonly high: number; readonly unit?: string | undefined };

/** Three level lines, each with its value. */
function Levels({ low, high, unit }: AxisProps) {
	return [0, 0.5, 1].map((at) => {
		const y = BOTTOM - at * (BOTTOM - TOP);
		return (
			<g key={at}>
				<line className={styles.ring} x1={LEFT} x2={RIGHT} y1={y} y2={y} />
				<text textAnchor="end" x={LEFT - 6} y={y + 4}>
					{show(low + at * (high - low), at === 1 ? unit : undefined)}
				</text>
			</g>
		);
	});
}

function LineChart({ lines, label }: { readonly lines: Lines; readonly label: string }) {
	const scale = range(lines.series.flatMap((line) => line.values));
	const x = (at: number) =>
		lines.x.length === 1 ? (LEFT + RIGHT) / 2 : LEFT + (at / (lines.x.length - 1)) * (RIGHT - LEFT);
	const y = (value: number) => BOTTOM - place(value, scale) * (BOTTOM - TOP);
	// About five x labels, the last always among them.
	const step = Math.max(1, Math.ceil((lines.x.length - 1) / 4));
	const labelled = lines.x.map((_, at) => at).filter((at) => at % step === 0 && lines.x.length - 1 - at >= step / 2);
	const table: Table = {
		kind: "table",
		columns: ["", ...lines.series.map((line) => line.name)],
		rows: lines.x.map((name, at) => [name, ...lines.series.map((line) => show(line.values[at]!, lines.unit))]),
	};
	return (
		<>
			<Legend names={lines.series.map((line) => line.name)} />
			<svg aria-label={label} className={styles.chart} role="img" viewBox={`0 0 ${WIDTH} ${HEIGHT - 20}`}>
				<Levels {...scale} unit={lines.unit} />
				{lines.series.map((line, index) => (
					<g key={line.name} style={color(index)}>
						<polyline
							className={styles.line}
							points={line.values.map((value, at) => `${x(at)},${y(value)}`).join(" ")}
						/>
						{line.values.map((value, at) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: a call's points never change
							<circle className={styles.mark} cx={x(at)} cy={y(value)} key={at} r={3} />
						))}
					</g>
				))}
				{[...labelled, lines.x.length - 1].map((at) => (
					<text
						key={at}
						textAnchor={at === 0 ? "start" : at === lines.x.length - 1 ? "end" : "middle"}
						x={x(at)}
						y={BOTTOM + 18}
					>
						{lines.x[at]}
					</text>
				))}
			</svg>
			<Values table={table} />
		</>
	);
}

function ScatterChart({ scatter, label }: { readonly scatter: Scatter; readonly label: string }) {
	const across = range(scatter.points.map((point) => point.x));
	const up = range(scatter.points.map((point) => point.y));
	// Room inside the frame, so no point sits on an axis.
	const x = (value: number) => LEFT + 16 + place(value, across) * (RIGHT - LEFT - 32);
	const y = (value: number) => BOTTOM - place(value, up) * (BOTTOM - TOP);
	const table: Table = {
		kind: "table",
		columns: ["", scatter.x, scatter.y],
		rows: scatter.points.map((point) => [point.label, show(point.x), show(point.y)]),
	};
	return (
		<>
			<div className={styles.axis}>↑ {scatter.y}</div>
			<svg aria-label={label} className={styles.chart} role="img" viewBox={`0 0 ${WIDTH} ${HEIGHT - 20}`}>
				<Levels {...up} />
				{scatter.points.map((point, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: a call's points never change
					<g key={index} style={color(0)}>
						<circle className={styles.mark} cx={x(point.x)} cy={y(point.y)} r={5} />
						<text
							textAnchor={x(point.x) > WIDTH / 2 ? "end" : "start"}
							x={x(point.x) + (x(point.x) > WIDTH / 2 ? -8 : 8)}
							y={y(point.y) - 6}
						>
							{point.label}
						</text>
					</g>
				))}
				<text x={LEFT + 16} y={BOTTOM + 18}>
					{show(across.low)}
				</text>
				<text textAnchor="end" x={RIGHT - 16} y={BOTTOM + 18}>
					{show(across.high)}
				</text>
			</svg>
			<div className={`${styles.axis} ${styles.end}`}>{scatter.x} →</div>
			<Values table={table} />
		</>
	);
}

function Values({ table }: { readonly table: Table }) {
	const { t } = useMessages(messages);
	return (
		<details>
			<summary className={styles.quiet}>{t("values")}</summary>
			<Grid table={table} />
		</details>
	);
}
