// The visualize tools on the page: their switches in Settings, and what draws each call inline.
import { agentTool, defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { CheckRow, DescriptionIcon } from "@earendil-works/pi-roam/v1/web";
import { switchesPage } from "@earendil-works/pi-roam/v1/web/harness";
import { toolCard } from "@earendil-works/pi-roam/v1/web/transcript";
import { ChoiceCard } from "./choice-card.tsx";
import { SWITCHES, VisualizeToolsKind } from "./contract.ts";
import { ExplanationCard } from "./explain-card.tsx";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	switchesPage(self, VisualizeToolsKind, {
		makeRow: CheckRow,
		title: messages.message("kindTitle"),
		icon: DescriptionIcon,
		switches: SWITCHES,
		note: messages.message("toolsNote"),
		hiddenLine: messages.message("toolsHidden"),
		labels: {
			choose: { label: messages.message("toolChoose") },
			explain: { label: messages.message("toolExplain") },
		},
	});
	toolCard(self, agentTool(VisualizeToolsKind.name, "choose"), {
		describe: () => ({ kind: "tool", verb: messages.message("showed") }),
		running: () => ({ kind: "tool", verb: messages.message("showing") }),
		summary: (count) => ({ message: messages.message("showedTimes", count), count }),
		hasResult: (call) => call.status === "done",
		result: ChoiceCard,
	});
	toolCard(self, agentTool(VisualizeToolsKind.name, "explain"), {
		describe: () => ({ kind: "tool", verb: messages.message("explained") }),
		running: () => ({ kind: "tool", verb: messages.message("explaining") }),
		summary: (count) => ({ message: messages.message("explainedTimes", count), count }),
		hasResult: (call) => call.status === "done",
		result: ExplanationCard,
	});
});
