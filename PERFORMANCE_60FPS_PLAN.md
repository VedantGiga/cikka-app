# Cikka App — 60 FPS Performance Plan

**Goal:** every screen, scroll, button, pop-up and transition runs at a steady 60 fps (or 90/120 on high-refresh phones), with taps answered instantly.

**Hard rule:** no visual or behaviour change. Every change below keeps the same pixels, animations, data and flows. It only changes *how much work* happens and *on which thread*. Every phase ends with a side-by-side visual check against the current build.

---

## 0. Measure first (and measure the right build)

Lag seen in **development mode / Expo Go is not representative**. Dev builds run unminified JS with extra checks and are often 2–5× slower. All measurements and the final sign-off must use a **release build** (`eas build --profile preview`, or `npx expo run:android --variant release`).

| Tool | What for |
|---|---|
| **Flashlight** (`npx @perf-profiler/profiler`) on a mid/low-end Android (e.g. a ₹10–15k phone) | Real FPS, JS-thread and UI-thread CPU per screen; produces a score we can track phase by phase |
| RN **Perf Monitor** (dev menu) | Quick UI/JS fps check while developing |
| **React DevTools Profiler** ("Highlight updates") | Finds components re-rendering for no reason |
| Android **GPU overdraw** + "Profile HWUI rendering" (developer options) | Finds stacked, overdrawn layers |
| Hermes **sampling profiler** | Finds slow JS functions during mount and taps |

**Baseline deliverable (day 1–2):** one Flashlight report per key flow, all in a release build on the same low-end phone:

- app launch → Home
- Home scroll
- tab switch Home → Mall → Pay → Rewards → Profile
- Mall scroll (full catalogue)
- open product, add to cart, checkout
- Pay screen
- open/close the main pop-ups (add card, Razorpay modal, share/hold preview)
- Order Placed
- Rewards

**Target for each flow:** average ≥ 58 fps, no frame over 32 ms in steady scrolling, and taps showing visible feedback in under 100 ms.

---

## 1. What the code review found (ranked by expected impact)

Measured on `cikka-app/src` (~115k lines of TSX).

### 1.1 Hidden tabs keep working in the background — **highest impact**

`app/(main)/(tabs)/_layout.tsx`:
- Every tab visited stays mounted and stacked full-screen.
- Inactive tabs are only hidden with `opacity: 0` (`getLayerVisibilityStyle`).
- `enableFreeze(true)` in the root layout only freezes *native-stack* screens, not these hand-made tab layers.

**Effect:** after the user visits all 5 tabs, the hidden 4 keep:
- running their looping animations (MallScreen alone has 9 `Animated.loop`/`withRepeat`),
- running timers,
- re-rendering on every context change (cart, wallet, notifications, address).

They also stay as full-screen layers the GPU has to compose. This is the most likely cause of "fluctuating" frame rates that get worse the longer the app is used.

### 1.2 Long screens render everything at once

- **Lists:** there are 128 `ScrollView`s, against 4 `FlatList`s and 2 `FlashList`s (FlashList 2 is already installed).
- **Mall catalogue:** `MallScreen` renders **every product card** via `rows.map(...)` inside a `ScrollView`, so the whole catalogue mounts at once. That means a slow tab open, high memory, and dropped frames while images decode.
- **`.map()` loops:** about 90 of them render inside JSX, in Home, Rewards, coupons, history lists and notifications.

### 1.3 Very large screen components

The biggest components re-render as one unit, so any state change re-runs thousands of lines:

| File | Lines |
|---|---|
| `ProfileScreen.tsx` | 8,170 (36 `useState`s) |
| `HubbleCouponsSection.tsx` | 6,804 |
| `MallCheckoutScreen.tsx` | 6,020 |
| `MallScreen.tsx` | 4,671 |
| `HomeScreen.tsx` | 3,410 |
| `RewardCheckoutScreen.tsx` | 3,408 |
| `BillpayWebviewScreen.tsx` | 3,405 |

### 1.4 Animations

- **Mostly fine already:** 362 `useNativeDriver: true` against 4 `false`, and Reanimated 4 is installed and used in 14 files.
- **The 4 `useNativeDriver: false` animations** run on the JS thread. One is the tracking expand animation in `MallOrderPlacedScreen` (animating `height`).
- **32 `Animated.loop`s** run forever, including while the screen is hidden or off-screen.
- **9 `LayoutAnimation` calls** relayout the whole tree.
- **Scroll handling is already good:** handlers write to refs/shared values and the nav-visibility context is split into state and actions.

### 1.5 Images

- **29 files still use React Native's `<Image>`.** It has weaker caching and decodes full-size images. Among them: Mall checkout, Mall product, Pay, Order Placed, Payment history, Cart and Notifications.
- `expo-image` (already installed) is used in 24 files.
- Remote product images are loaded at full resolution into small cards.

### 1.6 Expensive styling

- **Shadows:** 305 `shadowRadius` and 332 `elevation`.
- **Gradients:** 159 `LinearGradient`.
- **Blur:** 9 `BlurView`.

These are fine individually but costly when stacked inside scrolling lists (offscreen rendering, overdraw), especially on Android.

### 1.7 JS-thread work during interactions

- **Inline arrow functions:** 432 `onPress={() => …}`. That's harmless alone, but it defeats `React.memo` on list items.
- **Synchronous parsing:** 82 `JSON.parse` and 46 `AsyncStorage.getItem` calls. Some run during screen mount, such as the order-placed data parsing.
- **Timers:** 29 `setInterval`s, including Billpay, Setu proxy, Home and the notifications context.
- **Logs:** `console.log` is already stripped in production by `transform-remove-console`, which is good.

---

## 2. Plan

### Phase 1: Stop hidden work (1–2 days) · expected biggest win

1. **Freeze inactive tabs.** Wrap each tab layer's content in `<Freeze freeze={!isVisible}>` from `react-native-screens` (already a dependency).
   - A frozen tab keeps its state and scroll position but stops re-rendering.
   - On return it shows exactly as left: no UI change, still instant.
   - Keep the current `opacity` and z-index scheme, so the switch animation stays identical.
2. **Pause loops and timers when not visible.** Using the `isActive` prop that already exists, plus `useIsFocused` for stack screens:
   - start each `Animated.loop`/`withRepeat` when visible and stop it when hidden;
   - the same for `setInterval` (Home, NotificationsContext polling, Billpay).

   They look the same to the user, because they only stop while not on screen.
3. **Hide inactive layers from the GPU.** Set `display: 'none'` on hidden layers only *after* the tab-switch transition ends. If a frame flash appears, keep opacity and use `renderToHardwareTextureAndroid={false}` and `needsOffscreenAlphaCompositing={false}` instead. Verify on device that nothing changes visually.

### Phase 2: Virtualise long lists (3–4 days)

4. **Mall catalogue** → `FlashList` with `numColumns` (2 on phone, current tablet count) and the existing `MemoizedMallProductCard` as `renderItem`.
   - Same card, same spacing (`ItemSeparatorComponent` and column gaps match current margins).
   - Section headers (fests, curated groups) become list items via `getItemType`.
   - Keep the existing `onScroll` handler (nav hide/show, fest detection).
5. **Other long lists** → `FlashList`, same pattern:
   - Notifications
   - Payment history
   - Order history (Profile)
   - Hubble coupons
   - All coupon categories
   - Wallet transactions
   - Rewards catalogue
6. **Short static lists stay as they are.** For example, 5 menu rows in a `ScrollView` → leave them.

### Phase 3: Cut unnecessary re-renders (3–4 days)

7. **Profile pass.** Run the React Profiler "highlight updates" on each tab and fix what re-renders without changing:
   - `React.memo` on list rows and cards that aren't memoised yet;
   - stable callbacks (`useCallback`) for props passed to memoised children;
   - move frequently-changing state (timers, countdowns, input text) into small child components, so the 3–8k-line parent doesn't re-render every second.
8. **Split context reads.** Where a screen uses one value from a big context (cart count, wallet balance), use a selector hook or a small subscriber component. All 10 providers already memoise their `value`, so this is about consumers.
9. **Split the giant screens into memoised sections.** Profile, Mall, Home, checkout. This is a pure refactor: the same JSX moves into `React.memo` components with the same props. No visual change.

### Phase 4: Animations on the UI thread (2 days)

10. **Convert the 4 `useNativeDriver: false` animations** to Reanimated shared values:
    - layout/height animations use Reanimated `Layout`/`withTiming` on `height`, running on the UI thread;
    - same durations and easings, so they look identical.
11. **Replace `LayoutAnimation`** (9 calls) with Reanimated layout transitions where it animates large trees.
12. **Confirm every scroll-linked effect uses `Animated.event(…, { useNativeDriver: true })` or Reanimated `useAnimatedScrollHandler`.** Most already do.

### Phase 5: Images (2 days)

13. **Swap React Native `<Image>` for `expo-image`** in the 29 files. Same props, same `contentFit`/`resizeMode`, same look, plus:
    - `cachePolicy="memory-disk"`
    - `recyclingKey` inside lists
    - `transition={0}` wherever there is currently no fade, so nothing visibly changes
14. **Request thumbnails sized to the card** (e.g. `?w=400`) for product images, if the image host or CDN supports it. Prefetch the next screen's hero image on press (`Image.prefetch`).

### Phase 6: Interactions & pop-ups feel instant (2 days)

15. **Pressables:** make sure every button shows its pressed state immediately. Keep the current visuals, and defer heavy `onPress` work (navigation data building, `JSON.parse`, `AsyncStorage`) with `requestAnimationFrame`/`InteractionManager.runAfterInteractions` so the press feedback paints first.
16. **Modals / bottom sheets:** mount heavy modal content only while open (most already do), and keep the modal component mounted between opens where the content is cheap, so opening doesn't re-create it.
17. **Navigation:** pass IDs instead of big JSON strings between screens. Cart and order data are currently `JSON.stringify`-ed into params and parsed on mount. Read them from the existing contexts or in-memory state instead (the same data, so no logic change).

### Phase 7: Styling cost in scrolling content (1–2 days)

18. **Lists with shadows:** set `shouldRasterizeIOS` on static shadowed cards. On Android, check overdraw with the GPU overdraw tool and remove only *invisible* stacked backgrounds, such as a `View` background fully covered by its child.
19. **Static gradients and blurs inside lists:** render them once as a background layer, not per item, only where it looks pixel-identical.

### Phase 8: Startup (1–2 days)

20. Keep the splash screen until the first tab is ready (already the case). Then:
    - lazy-load secondary tabs (already partly done via `mountedTabs`);
    - defer non-critical startup work (reward-config sync, notification polling, analytics) with `InteractionManager.runAfterInteractions`;
    - confirm the release build uses Hermes bytecode.

---

## 3. Guardrails — "no UI or logic change"

- **One area per pull request.** Each PR is reviewed with before/after **screenshots and a screen recording** of the same flow.
- **Visual check:** run a screenshot diff (Maestro flows plus image comparison) on the key screens, in light state, empty state and with items.
- **Behaviour check:** the existing backend/unit tests, plus a manual checklist per changed screen (tap every button, open every pop-up). Pay special attention to:
  - nav-bar hide/show on scroll
  - fest detection
  - tab scroll-position restore
  - deep links
- **Speed check:** re-run Flashlight after each phase. A phase is done only if fps went up and nothing visual changed.
- **No dependency upgrades** in this work (Expo 54 / RN 0.81 / Reanimated 4 stay). Every tool needed is already installed.

## 4. Timeline

| Phase | Days | Expected effect |
|---|---|---|
| 0 Baseline | 1–2 | Numbers per flow |
| 1 Stop hidden work | 1–2 | Big: removes background load that grows with each visited tab |
| 2 Virtualise lists | 3–4 | Big: Mall/Profile/coupons open faster, smooth scroll, lower memory |
| 3 Re-renders | 3–4 | Medium–big: faster taps on large screens |
| 4 UI-thread animations | 2 | Smooth expanding sections and transitions |
| 5 Images | 2 | Fewer scroll hitches from image decoding |
| 6 Interactions/pop-ups | 2 | Instant press feedback, faster pop-ups |
| 7 Styling cost | 1–2 | Smaller, device-dependent gains |
| 8 Startup | 1–2 | Faster cold start |

About **3–4 weeks** for one developer, shippable phase by phase. Phases 1 and 2 alone should remove most of the visible lag.

## 5. What I need from you

1. **The phone that lags most.** Which phone(s) show the lag, and are you testing a **release** build or Expo dev mode? If it's dev mode, part of the lag will disappear in release on its own.
2. **The worst 3 screens or flows**, so they go first.
3. **Approval to start with Phase 0 + Phase 1**: measurement plus freezing hidden tabs. It's the lowest-risk, highest-impact step.
