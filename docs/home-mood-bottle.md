# Homepage mood guide

The full SIYAG collection precedes Best sellers. A small draggable 50 ml bottle appears only inside the homepage component. Its wide cylindrical body, black domed cap, gold liquid and ivory label follow the approved SIYAG bottle, with an infinity mark instead of a product number.

The exact approved transparent bottle artwork is used on every device from the first frame, with a small vertical float. There is no perspective warping, mesh substitution, stretching or WebGL dependency. Motion respects reduced-motion preferences and pauses with the finder open. The bottle has no visible caption. Its width is 64–78 px and its height is 92–110 px; it is mounted at the viewport's physical left edge in both languages; changing language resets its starting position to that edge.

Tap or use the keyboard to open the existing four-step mood finder. Completing it navigates to `/shop?mood=…&occasion=…&note=…&for=…`. The normal catalogue filters the full assortment, keeps the mood choices in a collapsed summary with removable wrapping chips, and keeps its regular sorting, size selection, pagination and live inventory. Each choice advances immediately; the final choice opens the filtered catalogue. The embedded finder has one short heading, compact progress and option cards, a Back action, and no internal scrolling. The standalone scent finder remains available with the same automatic progression. Mood results skip the discovery banner and category rail so products appear sooner. A single matching product uses a centered card up to 420 px wide instead of leaving an empty column.

Dragging moves the bottle without opening the finder. Releasing it over the bottom drop target hides it for the browser tab session; Escape while the bottle is focused provides a keyboard alternative; there is no visible close icon. Drag cancellation and viewport resizing keep the bottle within reach. Prices, stock, product IDs and checkout have not been changed.

The bottle artwork was edited from the approved SIYAG 7 50 ml photograph using the built-in image tool: preserve the exact physical bottle, isolate to alpha, and replace only the numeral with a thin olive infinity symbol. The served asset is `public/brand/mood-bottle-infinity.webp`.

A clearly visible 56–60 px fixed WhatsApp chat icon is present on public storefront pages, linking directly to https://wa.me/201027499616. It sits on the right and moves above the product purchase dock when present. Admin pages use their existing separate frame.

When a mood combination has no exact catalogue match, the server returns up to six real closest alternatives, preserving the audience and explicit catalogue filters and preferring live stock. The response marks these as alternatives so the storefront shows a custom fragrance invitation above them, linking to the existing `/custom-fragrance` form. Exact matches retain their normal presentation.
