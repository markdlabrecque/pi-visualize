// The answer tool's kind (`mark.answers.tools`): one switch, `show`. The plugin seeds one, so every session has it.
import { toolSwitches } from "@earendil-works/pi-roam/v1/harness";
import { answersPlugin } from "./plugin.ts";

export { messages } from "./messages.ts";

export const SWITCHES = ["show"] as const;

export const AnswerToolsKind = answersPlugin.thing("tools", toolSwitches(SWITCHES, "Answers"));
