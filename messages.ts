import { answersPlugin } from "./plugin.ts";

export const messages = answersPlugin.messages({
	en: {
		kindTitle: "Answers",
		toolsNote: "Lets agents show a choice as a chart with clickable options.",
		toolsHidden: "Agents here don't show answer charts.",
		toolShow: "Show a choice",
		showed: "Showed a choice",
		showing: "Showing a choice",
		showedTimes: (count: number) => (count === 1 ? "showed a choice" : `showed ${count} choices`),
		recommended: "Default",
		gets: "Gets",
		gives: "Gives up",
		scores: "The scores as a table",
		option: "Option",
		pick: "Choose an option",
		go: (name: string) => `Go with ${name}`,
		sent: "Sent",
		other: "Something else",
		otherHint: "Something else…",
		sendOther: "Send reply",
		reply: (question: string, name: string) => `${question} Go with: ${name}`,
		replyOther: (question: string, text: string) => `${question} Something else: ${text}`,
	},
});
