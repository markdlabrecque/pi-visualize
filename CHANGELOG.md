## [Unreleased]

### Added

- Each `choose` question must say what problem it addresses and why it matters, shown under it.

### Changed

- What each option gets and gives up is in a "Pros and cons" section, collapsed by default.

### Removed

- The scores as a table.
- `choose` and `explain` from scripts: the agent calls them itself.

### Fixed

- A large set of questions or explanation succeeded and drew nothing: a script's call keeps at most 1,024 characters.

## [0.4.0]

### Changed

- `choose` takes a set of questions and draws them in one card, with one Confirm button at the end, enabled once every
  question is answered. The picks arrive as one message.

## [0.3.0]

### Added

- A prompt section telling agents to put every decision to the person as a `choose` card, while `choose` is switched on.

## [0.2.0]

### Changed

- Renamed from Answers (`mark.answers`) to Visualize; `show` is now `choose`. Older calls no longer draw.

### Added

- `explain`: findings as large numbers, bar, line and scatter charts, and tables.

## [0.1.0]

### Added

- First version.
