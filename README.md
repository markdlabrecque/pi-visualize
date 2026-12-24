# Visualize

Draws complex answers inline in the conversation. The agent sends data only; the plugin draws it.

- `mark__visualize__tools__explain`: a finding. The answer in one sentence, then figures, each with the sentence it
  shows: large numbers, bar, line and scatter charts, tables. Evidence and caveats fold away.
- `mark__visualize__tools__choose`: a choice. A grid for two criteria, a radar chart per option for three or more, a
  button that sends your pick, and a "Something else" field.

A sent pick stays marked after a reload: the card reads it from the conversation's newest entries. A very old choice
may come back unmarked. A choice's scores are the agent's judgment, not measurements.
