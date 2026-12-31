# Visualize

Draws complex answers inline in the conversation. The agent sends data only; the plugin draws it.

- `mark__visualize__tools__explain`: a finding. The answer in one sentence, then figures, each with the sentence it
  shows: large numbers, bar, line and scatter charts, tables. Evidence and caveats fold away.
- `mark__visualize__tools__choose`: a choice. One card per set of questions: each
  states the problem and why it matters under the question, then has a grid for two criteria or a radar chart per option for three or more, a collapsed "Pros and cons" section and a "Something else" field. One Confirm
  button at the end, enabled once every question is answered, sends all the picks as one message.

The agent calls both tools itself, never from a script: a script's calls keep too little of their arguments to draw a
large set from. That puts both tools' definitions in every request while they are on.

While `choose` is on, a prompt section tells agents to ask every decision with it, all of a round's questions in one card.

A sent set stays marked after a reload: the card reads it from the conversation's newest entries. A very old choice
may come back unmarked. A choice's scores are the agent's judgment, not measurements.
