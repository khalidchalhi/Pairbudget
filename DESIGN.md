# PairBudget

PairBudget is a shared household ledger for two people. Organize each screen around what they have left, what moved, and who was involved.

## Identity

- The mark joins two folded slips. The dashboard and homepage enlarge the fold on the balance and example surfaces to connect the working app with the public site.
- Cobalt `#2943C5` carries primary actions and the zero balance. Slate `#171D34`, mist `#F3F5FA`, and white carry the working surfaces.
- Green `#08774F` marks funds and positive balances. Red `#C12D40` marks spending and negative balances. Keep signs, arrows, and the balance status visible alongside color. The meter shows the available share in green and the spent share in red.
- DM Sans handles Latin interface text and figures. Noto Sans Arabic handles Arabic. Use tabular figures and isolate amounts and user-entered names when they mix text directions.

## Interface

- Desktop uses a single workspace header with Home, History, Pockets, language, and account actions. Mobile keeps the destinations in the bottom dock and the add action within thumb reach on the dashboard.
- Use the desktop grid for a running balance and member details alongside recent activity. Stack balance, activity, and members in that order on a phone. The balance meter uses recorded spending divided by total funds.
- History reads as a dated statement. Keep amounts aligned, retain time and attribution, group row actions in a keyboard-accessible disclosure, and put search and filters directly above the records. Totals refer to the results shown.
- Pocket management lists names, members, balances, and actions in rows. Profile puts account and language preferences side by side on desktop and stacks them on mobile.
- Use the spacing and geometry tokens in [globals.css](src/app/globals.css). Maintain 44 px interactive targets, keyboard focus, right-to-left layouts, and reduced-motion support.

## Design references

- Clario shows how a public page can explain a financial app using a product preview. PairBudget uses its own sample household ledger in a wide preview below the headline. [Clario on Dribbble](https://dribbble.com/shots/26831302-Clario-home-page)
- Uizard's expense tracker demonstrates a compact transaction workspace. PairBudget applies that density to a dated statement with an inline search and filter toolbar. [Expense tracking template](https://uizard.io/templates/web-app-templates/expense-tracking-web-app/)
- Pinterest's mobile examples and Kodo's household concept informed the compact dock, prominent balance, and explicit member area. [Mobile finance examples](https://www.pinterest.com/pin/328129522875294547/) · [Kodo on Dribbble](https://dribbble.com/shots/27217583-Kodo-Family-Budget-Management-Finance-App-by-Taqwah)

## Brand assets

- [Current app icon](src/app/icon.svg)
- [Original brick brand board](docs/brand/board.png), [vector mark](docs/brand/mark.svg), and [outlined wordmark](docs/brand/wordmark.svg)

Interface cleanup informed by [Unslop by Damir Sokolovsky](https://heydamir.design/unslop).
