// The choice as the reader sees it, inline where the call happened: the chart, the options to pick, and a button that
// sends the pick as the reader's own message. Nothing here runs anything the agent wrote.
import { type Context, type SessionId, uuidv7 } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { AgentConversation, ROOT_MAIN } from "@earendil-works/pi-roam/v1/sessions";
import { ErrorLine, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { ToolCall } from "@earendil-works/pi-roam/v1/web/transcript";
import { useState } from "react";
import { type Choice, grid, type Option, parseChoice } from "./choice.ts";
import { messages } from "./messages.ts";
import { type Answer, type Entry, sentAnswer } from "./sent.ts";
import styles from "./visualize.module.css";

const READ = ["view"] as const;
const COLORS = ["var(--semantic-color-text-link)", "#d9822b", "#8b6fd6", "#2f9e77"];

export function ChoiceCard({ call }: { readonly call: ToolCall; readonly inline: boolean }) {
	const kept = call.subject ?? (call.args.kind === "object" ? call.args.value : undefined);
	const choice = parseChoice(kept);
	if (choice === undefined) return null;
	const conversation = typeof kept?.conversation === "string" ? (kept.conversation as ConversationKey) : ROOT_MAIN;
	const since = typeof kept?.at === "number" ? kept.at : 0;
	return <Picker choice={choice} conversation={conversation} session={call.session} since={since} />;
}

type PickerProps = {
	readonly choice: Choice;
	readonly session: SessionId;
	readonly conversation: ConversationKey;
	/** When the call ran: only a later reply answers it. */
	readonly since: number;
};

function Picker({ choice, session, conversation, since }: PickerProps) {
	const { t } = useMessages(messages);
	const hold = useHeld(AgentConversation, { session, conversation }, READ);
	// The newest entries of the conversation, followed live.
	const view = hold.kind === "ready" ? (hold.held.data.view as { entries: readonly Entry[] } | null) : null;
	const earlier = sentAnswer(
		view?.entries ?? [],
		choice.options.map((option) => option.name),
		{
			pick: (name) => t("reply", choice.question, name),
			other: (text) => t("replyOther", choice.question, text),
		},
		since,
	);
	// `undefined` for a reader without Send: they see the chart, with no button.
	const sender = hold.kind === "ready" ? hold.held.can.send : undefined;
	const submit =
		sender &&
		(async (text: string, ctx: Context) => {
			await sender.submit({ parts: [text], whenBusy: "followUp", requestId: uuidv7() }, ctx);
		});
	return <ChoiceView choice={choice} earlier={earlier} submit={submit} />;
}

type ViewProps = {
	readonly choice: Choice;
	/** The answer the conversation already holds. */
	readonly earlier?: Answer | undefined;
	/** Sends the reader's pick as their message; `undefined` for a reader who may not send. */
	readonly submit: ((text: string, ctx: Context) => Promise<void>) | undefined;
};

/** The choice drawn, apart from where its pick goes. */
export function ChoiceView({ choice, earlier, submit }: ViewProps) {
	const { t } = useMessages(messages);
	// What the reader has done on this card since it drew: picked an option, or typed their own answer.
	const [draft, setDraft] = useState<Answer>();
	// Sent from this card just now, which may still be queued and so not in the conversation yet.
	const [sentHere, setSent] = useState<Answer>();
	const action = useAction();
	const sent = sentHere ?? earlier;
	const answer = draft ?? sent;
	const picked = answer !== undefined && "name" in answer ? answer.name : undefined;
	const other = answer !== undefined && "other" in answer ? answer.other : "";
	const setPicked = (name: string) => setDraft({ name });
	const two = choice.criteria.length === 2;
	const words = other.trim();
	const isSent =
		sent !== undefined &&
		("name" in sent ? sent.name === picked : picked === undefined && sent.other === words && words !== "");
	const ready = (picked !== undefined || words !== "") && !isSent;
	const send = () =>
		ready &&
		submit !== undefined &&
		!action.pending &&
		action.run(async (ctx) => {
			const reply: Answer = picked === undefined ? { other: words } : { name: picked };
			await submit(
				"name" in reply ? t("reply", choice.question, reply.name) : t("replyOther", choice.question, reply.other),
				ctx,
			);
			setSent(reply);
		});
	return (
		<section className={styles.answer}>
			<strong>{choice.question}</strong>
			{two ? <Grid choice={choice} onPick={setPicked} picked={picked} /> : null}
			<div className={styles.options}>
				{choice.options.map((option, index) => (
					<button
						aria-pressed={picked === option.name}
						className={styles.option}
						key={option.name}
						onClick={() => setPicked(option.name)}
						style={{ "--answer-color": COLORS[index] } as React.CSSProperties}
						type="button"
					>
						<Name option={option} />
						{two ? null : <Radar criteria={choice.criteria} option={option} />}
						<span>
							{t("gets")}: {option.gets}
						</span>
						<span className={styles.quiet}>
							{t("gives")}: {option.gives}
						</span>
					</button>
				))}
			</div>
			{submit === undefined ? null : (
				<form
					className={styles.foot}
					onSubmit={(event) => {
						event.preventDefault();
						send();
					}}
				>
					<input
						aria-label={t("other")}
						className={styles.other}
						maxLength={2000}
						onChange={(event) => setDraft({ other: event.target.value })}
						placeholder={t("otherHint")}
						type="text"
						value={other}
					/>
					<button className={styles.go} disabled={!ready || action.pending} type="submit">
						{picked !== undefined ? t("go", picked) : words !== "" ? t("sendOther") : t("pick")}
					</button>
					<output className={styles.quiet}>{isSent ? t("sent") : ""}</output>
					<ErrorLine text={action.error} />
				</form>
			)}
			<details>
				<summary className={styles.quiet}>{t("scores")}</summary>
				<table className={styles.table}>
					<thead>
						<tr>
							<th>{t("option")}</th>
							{choice.criteria.map((criterion) => (
								<th key={criterion}>{criterion}</th>
							))}
						</tr>
					</thead>
					<tbody>
						{choice.options.map((option) => (
							<tr key={option.name}>
								<td>{option.name}</td>
								{option.scores.map((score, index) => (
									// biome-ignore lint/suspicious/noArrayIndexKey: one score per criterion, in order
									<td key={index}>{score}</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</details>
		</section>
	);
}

function Name({ option }: { readonly option: Option }) {
	const { t } = useMessages(messages);
	return (
		<span className={styles.name}>
			<i className={styles.dot} />
			<b>{option.name}</b>
			{option.default === true ? <em className={styles.tag}>{t("recommended")}</em> : null}
		</span>
	);
}

type GridProps = {
	readonly choice: Choice;
	readonly picked: string | undefined;
	readonly onPick: (name: string) => void;
};

function Grid({ choice, picked, onPick }: GridProps) {
	const { rows, columns, cells } = grid(choice);
	const places = Array.from({ length: rows * columns }, (_, at) => [Math.floor(at / columns) + 1, (at % columns) + 1]);
	return (
		<div>
			<div className={styles.axis}>↑ {choice.criteria[0]}</div>
			<div
				className={styles.plot}
				style={{
					gridTemplateRows: `repeat(${rows}, minmax(3.5rem, auto))`,
					gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
				}}
			>
				{places.map(([row, column]) => (
					<div className={styles.cell} key={`${row}/${column}`} style={{ gridArea: `${row} / ${column}` }}>
						{cells.map((cell, index) =>
							cell.row === row && cell.column === column ? (
								<button
									aria-pressed={picked === cell.option.name}
									className={styles.point}
									key={cell.option.name}
									onClick={() => onPick(cell.option.name)}
									style={{ "--answer-color": COLORS[index] } as React.CSSProperties}
									type="button"
								>
									<Name option={cell.option} />
								</button>
							) : null,
						)}
					</div>
				))}
			</div>
			<div className={`${styles.axis} ${styles.end}`}>{choice.criteria[1]} →</div>
		</div>
	);
}

/** One option's shape over the criteria, 1 at the middle ring to 5 at the edge. */
function Radar({ criteria, option }: { readonly criteria: readonly string[]; readonly option: Option }) {
	const at = (index: number, radius: number) => {
		const angle = -Math.PI / 2 + (index * 2 * Math.PI) / criteria.length;
		return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
	};
	const shape = (radius: (index: number) => number) =>
		criteria.map((_, index) => at(index, radius(index)).join(",")).join(" ");
	const label = criteria.map((criterion, index) => `${criterion} ${option.scores[index]}`).join(", ");
	return (
		<svg aria-label={label} className={styles.radar} role="img" viewBox="-150 -88 300 176">
			{[20, 40, 60].map((radius) => (
				<polygon className={styles.ring} key={radius} points={shape(() => radius)} />
			))}
			<polygon className={styles.shape} points={shape((index) => option.scores[index]! * 12)} />
			{criteria.map((criterion, index) => {
				const [x, y] = at(index, 72);
				return (
					<text key={criterion} textAnchor={Math.abs(x) < 5 ? "middle" : x > 0 ? "start" : "end"} x={x} y={y + 4}>
						{criterion}
					</text>
				);
			})}
		</svg>
	);
}
