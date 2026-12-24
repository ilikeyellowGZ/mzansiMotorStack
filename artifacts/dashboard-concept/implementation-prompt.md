# Upgrade the existing graph and fix the demo logo link

Make only the two changes below in MzansiMotorStack. Ignore the generated mockups. Keep the existing desktop and mobile layouts, cards, page sections, typography, spacing, branding and navigation in place. Do not add dashboard panels, metrics, filters or pages.

## 1. Improve the existing graph in place

Inspect the framework, package manifest, lockfile, chart dependencies and DESIGN.md first. For this React and Vite project, use Chart.js with react-chartjs-2. If npm is still the package manager and both packages are missing, run `npm install chart.js react-chartjs-2`. Add only missing packages with the existing package manager. Avoid a second charting library.

In the demo Overview in `src/App.tsx`, replace the hand-built `ChartBar` rendering inside “Activity this week” with a responsive Chart.js bar chart. Keep the existing panel, heading, period, summary figures and position. Scope styling to the graph.

- Make it easy to see which day was busiest. Use forest-green bars with rounded tops, a restrained amber or gold accent for the peak, faint grid lines, a zero baseline, readable weekday labels and a spacious tooltip with the day and activity count. Identify the peak in text as well.
- Keep the preview label. Use a single series of daily counts for the graph, summary, tooltips and table. The old CSS heights are visual percentages. If real daily counts are unavailable, use clearly labelled, consistent demo fixtures. Keep missing values distinct from zero. Leave live data and backend logic unchanged.
- Animate bars rising together once over about 750 ms with smooth easing. Transition changed values over about 350 ms. Avoid replay on unrelated renders, looping and bouncing. Disable animations when `prefers-reduced-motion` is active, including when the preference changes.
- Fit the available space using a stable-height wrapper with `min-width: 0`, `responsive: true` and `maintainAspectRatio: false`. Prevent clipping and resize loops. Give the chart an accessible name, a short text summary and a keyboard-accessible “View data” disclosure within the panel containing the same values as the tooltips.

## 2. Return to the landing page from the demo logo

Keep “Try demo” opening `/demo`. From any demo screen, clicking, tapping or pressing Enter on the existing MzansiMotorStack logo must take the user directly to the public landing page at `/` in the same tab, even if they opened a demo URL directly.

- Update the sidebar and mobile header `Brand` links in `src/App.tsx`. Use the existing React Router link to `/` with the accessible name “MzansiMotorStack home”.
- Cover the separate demo team page in `src/auth/ClerkAuth.tsx`. Change only the preview logo destination. Preserve the team page’s workspace return link and the signed-in logo behaviour.
- Keep the logo artwork, size and placement unchanged. Keep the Overview navigation item pointing to `/demo`. Leave authentication, permissions and all other navigation intact.

## Acceptance criteria

- Run the project tests and production build using `npm test` and `npm run build` if the scripts are unchanged.
- Compare before and after on desktop and mobile. Only the graph area should look different. Verify animation, reduced motion, resizing, keyboard access, tooltip and table consistency, missing values and genuine zeroes.
- Test the full journey from the landing page through “Try demo” and back via the logo. Repeat from a nested demo route and `/demo/team`, including direct visits. Confirm Overview still opens the demo dashboard and signed-in navigation is unchanged.
- Report changed files, verification results and any data limitations.
