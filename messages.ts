import { visualizePlugin } from "./plugin.ts";

export const messages = visualizePlugin.messages({
	en: {
		kindTitle: "Visualize",
		toolsNote: "Lets agents show choices and findings as charts and tables.",
		toolsHidden: "Agents here don't draw charts in the conversation.",
		toolChoose: "Show a choice",
		toolExplain: "Explain a finding",
		explained: "Explained a finding",
		explaining: "Explaining a finding",
		explainedTimes: (count: number) => (count === 1 ? "explained a finding" : `explained ${count} findings`),
		notes: "How this is known",
		values: "The values as a table",
		showed: "Showed a choice",
		showing: "Showing a choice",
		showedTimes: (count: number) => (count === 1 ? "showed a choice" : `showed ${count} choices`),
		recommended: "Default",
		gets: "Gets",
		gives: "Gives up",
		tradeoffs: "Pros and cons",
		confirm: "Confirm",
		sent: "Sent",
		other: "Something else",
		otherHint: "Something else…",
		reply: (question: string, name: string) => `${question} Go with: ${name}`,
		replyOther: (question: string, text: string) => `${question} Something else: ${text}`,
	},
});
