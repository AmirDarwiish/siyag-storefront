# Homepage mood guide

The full SIYAG collection precedes Best sellers. A small draggable 50 ml bottle appears only inside the homepage component. Its wide cylindrical body, black domed cap, gold liquid and ivory label follow the approved SIYAG bottle, with an infinity mark instead of a product number.

The Three.js model loads in its own client chunk. Browsers without WebGL show an animated transparent cutout of the same bottle. Motion respects reduced-motion preferences, the animation pauses with the finder open, and scene resources are disposed when leaving the homepage. WebGL rendering could not be visually reviewed in the managed browser because its graphics context is disabled; the photographic fallback and user flow were reviewed there.

Tap or use the keyboard to open the existing four-step mood finder. Completing it navigates to `/shop?mood=…&occasion=…&note=…&for=…`. The normal catalogue filters the full assortment, displays removable choice chips, and keeps its regular sorting, size selection, pagination and live inventory. The standalone scent finder remains available.

Dragging moves the bottle without opening the finder. Releasing it over the bottom drop target hides it for the browser tab session; the close button provides an accessible alternative. Drag cancellation and viewport resizing keep the bottle within reach. Prices, stock, product IDs and checkout have not been changed.

The fallback artwork was edited from the approved SIYAG 7 50 ml photograph using the built-in image tool: preserve the exact physical bottle, isolate to alpha, and replace only the numeral with a thin olive infinity symbol. The served asset is `public/brand/mood-bottle-infinity.webp`.
