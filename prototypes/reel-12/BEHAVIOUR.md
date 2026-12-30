# Reel 12 · Vehicle comparison

Help a buyer compare two fictional vehicles side by side. All choices live in the current page. A refresh starts with no selection.

## Inputs and outputs

The input is an ordered list of fictional vehicles with unique string IDs, display names and body styles. Cash prices are whole South African rand, distances are whole kilometres, years are model years and service history is Full, Partial or None. Any comparison field may be absent or null. The list stays fixed during a visit. Open `/?empty` to try an empty list.

| Fictional vehicle | Cash price | Kilometres | Model year | Service history |
| --- | ---: | ---: | ---: | --- |
| Vela S · Hatchback | R 219 900 | 0 km | 2026 | None |
| Kora X · SUV | R 348 500 | 32 400 km | 2023 | Full |
| Luma GT · Coupé | R 289 000 | Unknown | 2024 | Partial |

The output is an ordered selection of up to two IDs, a short status message and a comparison table derived from the selected records. There is no ranking, saved preference, submission or network lookup.

## Interaction rules

| Action or condition | Visible result |
| --- | --- |
| Empty list | Explain that there are no vehicles to compare. Show no selection controls or table. |
| No selection | Show the available choices and instructions. Hide the table until a vehicle is chosen. |
| Choose a vehicle | Add it to the first free column. With one choice, show its values and invite a second choice. |
| Choose a different second vehicle | Keep the first on the left. Put the second on the right and display all four rows. |
| Choose an already selected vehicle | Report that it is already selected. Keep both the order and count unchanged. |
| Choose a third vehicle | Ask which selected vehicle to replace. Keep both columns unchanged until confirmation. Replace only the chosen column. Cancel leaves the comparison intact. |
| Remove one vehicle | Keep the other vehicle in the first column. Removing the last hides the table. |
| Clear all | Return to the initial unselected state. |
| Missing value | Display “Unknown” for a missing field or null. Render known zero as “0 km” or “R 0”. “None” means a known absence of service history. Leave an unselected column visually distinct from missing data. |

## Keyboard and small screens

Tab and Shift+Tab move through the vehicle buttons in display order, then the clear and remove controls. Enter or Space activates a focused button. Keep focus visible and announce selection changes. In the replacement dialog, focus the first replacement option. Escape and Cancel dismiss it. Return focus to the triggering card after closing. Removing a vehicle focuses its card. Clearing all focuses the first card.

At 360 CSS pixels, stack the choices vertically and keep both comparison columns beside their row headings. All four rows, focus indicators and controls must fit without horizontal scrolling. Vertical scrolling is allowed.
