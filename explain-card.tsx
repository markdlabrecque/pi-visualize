// An explanation as the reader sees it, inline where the call happened: the answer first, then each figure with the one
// sentence it shows. Nothing here runs anything the agent wrote.
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import type { ToolCall } from "@earendil-works/pi-roam/v1/web/transcript";
import { type Explanation, parseExplanation } from "./explain.ts";
import { Figure } from "./figures.tsx";
import { messages } from "./messages.ts";
import styles from "./visualize.module.css";

export function ExplanationCard({ call }: { readonly call: ToolCall; readonly inline: boolean }) {
	const explanation = parseExplanation(call.subject ?? (call.args.kind === "object" ? call.args.value : undefined));
	return explanation === undefined ? null : <ExplanationView explanation={explanation} />;
}

export function ExplanationView({ explanation }: { readonly explanation: Explanation }) {
	const { t } = useMessages(messages);
	const { title, answer, blocks, notes } = explanation;
	return (
		<article className={styles.answer}>
			<header>
				<strong>{title}</strong>
				<p className={styles.lead}>{answer}</p>
			</header>
			{blocks.map((block, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: a call's blocks never change
				<section className={styles.block} key={index}>
					<h4 className={styles.heading}>{block.heading}</h4>
					<p className={styles.quiet}>{block.takeaway}</p>
					<Figure figure={block.figure} label={block.takeaway} />
				</section>
			))}
			{notes === undefined ? null : (
				<details>
					<summary className={styles.quiet}>{t("notes")}</summary>
					<ul className={styles.notes}>
						{notes.map((note, index) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: as above
							<li key={index}>{note}</li>
						))}
					</ul>
				</details>
			)}
		</article>
	);
}
