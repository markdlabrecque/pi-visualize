// The answer tool on the page: its switch in Settings, and the card that draws a call inline.
import { agentTool, defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { CheckRow, DescriptionIcon } from "@earendil-works/pi-roam/v1/web";
import { switchesPage } from "@earendil-works/pi-roam/v1/web/harness";
import { toolCard } from "@earendil-works/pi-roam/v1/web/transcript";
import { AnswerCard } from "./card.tsx";
import { AnswerToolsKind, SWITCHES } from "./contract.ts";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	switchesPage(self, AnswerToolsKind, {
		makeRow: CheckRow,
		title: messages.message("kindTitle"),
		icon: DescriptionIcon,
		switches: SWITCHES,
		note: messages.message("toolsNote"),
		hiddenLine: messages.message("toolsHidden"),
		labels: { show: { label: messages.message("toolShow") } },
	});
	toolCard(self, agentTool(AnswerToolsKind.name, "show"), {
		describe: () => ({ kind: "tool", verb: messages.message("showed") }),
		running: () => ({ kind: "tool", verb: messages.message("showing") }),
		summary: (count) => ({ message: messages.message("showedTimes", count), count }),
		hasResult: (call) => call.status === "done",
		result: AnswerCard,
	});
});
