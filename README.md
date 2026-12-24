# Answers

Shows a choice between options inline in the conversation: a grid for two criteria, a radar chart per option for three
or more, clickable options, a "Something else" field for an answer of your own, and a button that sends either as your
message.

Agents call `mark__answers__tools__show` with a question, the criteria, and each option's scores (1 to 5, higher is
better), what it gets, what it gives up and which one is the default. The agent sends data only; the plugin draws it.

A sent pick stays marked after a reload: the card reads it from the conversation's newest entries. A very old choice
may come back unmarked.

The scores are the agent's judgment, not measurements.
