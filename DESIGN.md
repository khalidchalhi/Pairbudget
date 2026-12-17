# PairBudget

PairBudget is a shared ledger for two people. The identity draws on paper slips and the envelopes people use to set aside household money.

## Identity

- The mark joins two folded slips across a diagonal seam. Use the brick version on light surfaces and the paper version on brick or ink. The unboxed mark needs room on every side equal to at least one sixth of its width.
- Brick `#A53E2B` carries the primary action, the balance, and the mark. The working surfaces use Paper `#F5F1EB`, Oat `#EDE7DF`, and Ink `#28231F`. Reserve semantic colors for financial direction, warnings, and errors.
- DM Sans sets forms, navigation, and descriptions. Newsreader gives pocket names and balances an editorial voice. Noto Sans Arabic sets Arabic display and interface text.
- Keep copy specific to the task. Use “Add funds”, “Record an expense”, and “Invite partner” in the places where those actions happen.

## Interface

- Use the spacing, radii, and page geometry in [globals.css](src/app/globals.css). Controls have a 44 px minimum target. Use logical CSS properties for Arabic and allow long amounts and descriptions to wrap.
- The pocket dashboard starts with its name and entry actions, then the current balance, ledger, and pocket actions. The balance is the sole high-color surface. On narrow screens, balance spans both totals and pocket details follow the ledger.
- Management and history use a shared page gutter. Keep create and join available from pocket management and keep row actions next to their record.
- Use the same visible feedback for mouse, touch, and keyboard. Limit motion to short feedback on controls and overlay transitions, with reduced motion support.

## Brand assets

- [Brand board](docs/brand/board.png)
- [Vector mark](docs/brand/mark.svg)
- [Outlined wordmark and mark](docs/brand/wordmark.svg)
- [App icon](src/app/icon.svg)
- [Paper still life](docs/brand/paper-study.webp)

Interface cleanup informed by [Unslop by Damir Sokolovsky](https://heydamir.design/unslop).
