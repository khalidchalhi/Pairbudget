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
- On phones the full pocket row opens its dashboard. Give the name, balance, and member count with creation date their own lines. Show the current pocket with a check and a label. Edit reveals separate delete controls for either member. Creating and joining use the same sheet pattern as entering transactions.
- Keep search and filters together on phones. Shorten the type labels before wrapping the controls. Profile puts account and language preferences side by side on desktop and stacks them on mobile.
- Use the spacing and geometry tokens in [globals.css](src/app/globals.css). Maintain 44 px interactive targets, keyboard focus, right-to-left layouts, and reduced-motion support.

## Motion

Use [Motion for React](https://motion.dev/docs/react) for interactive transitions. The shared settings and components live in [Motion.tsx](src/components/ui/Motion.tsx). The headline uses a CSS mask so it starts with the first paint.

- In the homepage example, the counter runs once. Switching to Breakdown keeps the same categories in place and reveals bars showing each share of the original funding.
- Real balances always display the recorded amount. Only the example counter interpolates numbers. The dashboard animates the meter and the arrival of the new value.
- A short spring moves the selected tab and settles rows after a swipe. Swipe toward the start of the line to open the same actions available on the three-dot button. The gesture never commits a transaction.
- Undo restores cleared filters. Existing confirmation and permission checks control changes to the ledger. Progress under the confirmation field follows the exact text required.
- Desktop dialogs open in place. Phone sheets rise from the bottom. Exiting content is inert, and the menu stays clear of the mobile navigation.
- Honor reduced motion on first load and when the device setting changes. Pointer effects are reserved for a mouse. Keep keyboard access and right-to-left gestures available.

## Design references

- Clario shows how a public page can explain a financial app using a product preview. PairBudget uses its own sample household ledger in a wide preview below the headline. [Clario on Dribbble](https://dribbble.com/shots/26831302-Clario-home-page)
- Uizard's expense tracker demonstrates a compact transaction workspace. PairBudget applies that density to a dated statement with an inline search and filter toolbar. [Expense tracking template](https://uizard.io/templates/web-app-templates/expense-tracking-web-app/)
- Pinterest's mobile examples and Kodo's household concept informed the compact dock, prominent balance, and explicit member area. [Mobile finance examples](https://www.pinterest.com/pin/328129522875294547/) · [Kodo on Dribbble](https://dribbble.com/shots/27217583-Kodo-Family-Budget-Management-Finance-App-by-Taqwah)

## Brand assets

- [Current app icon](src/app/icon.svg)
- [Original brick brand board](docs/brand/board.png), [vector mark](docs/brand/mark.svg), and [outlined wordmark](docs/brand/wordmark.svg)

Interface cleanup informed by [Unslop by Damir Sokolovsky](https://heydamir.design/unslop).
