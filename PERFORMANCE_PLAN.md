# Cikka: premium and smooth implementation plan

Goal: hold 60/120 fps on a mid-range Android in a **release build**, respond to every tap within 100 ms, and use the same motion everywhere.

Measure before each phase and after it with the Perf Monitor (dev menu) and Flashlight (`flashlight measure`) on a cheap Android phone. Never judge smoothness in dev mode.

---

## Phase 0: Foundations (day 1, big wins, low risk)

| # | Task | Where |
|---|------|-------|
| 0.1 | Turn on the React Compiler: add `['babel-plugin-react-compiler', {}]` as the **first** plugin and set `"experiments": { "reactCompiler": true }` in app.json. It memoizes automatically across all 55 screens. | `babel.config.js`, `app.json` |
| 0.2 | Check that the Hermes engine and the New Architecture are on, and that release builds use R8 and shrink resources (`expo-build-properties`). | `app.json` |
| 0.3 | Add Sentry with performance tracing to find slow screens from real users. | `_layout.tsx` |
| 0.4 | Turn on TypeScript `strict` and ESLint with `react-hooks` and `react-compiler`. Fix whatever the compiler reports it cannot optimize. | repo |

## Phase 1: Navigation bar (the ultra-smooth part)

File: `src/components/home/FloatingBottomNav.tsx` (1,366 lines) and `src/context/NavVisibilityContext.tsx`

1. **Replace `PanResponder` with `react-native-gesture-handler` v2** (`Gesture.Pan()` / `Gesture.Tap()`, run as worklets). Tab drag and the sliding pill then run on the UI thread and stay smooth even while JavaScript is busy.
2. **Move hide-on-scroll to the UI thread.** Today every scroll event calls `onScrollHandler`, which updates React state and re-renders the nav. Instead:
   - each screen uses `useAnimatedScrollHandler` and writes into a shared `navTranslateY` SharedValue (exposed by the context),
   - the nav reads that value in `useAnimatedStyle`. **No React re-render while scrolling.**
   - Keep `isNavVisible` as React state only for rare cases (force-hide on keyboard or checkout).
3. **Active pill:** drive the pill position with `withSpring(index * tabWidth, NAV_SPRING)` from a SharedValue, and update the tab index from the gesture end callback (`runOnJS` only once, to set the route).
4. **Tab switch:** make the press handler fire on `onPressIn`, show the pill and play a haptic immediately, then switch content in the same frame. Keep the existing `Freeze` and deferred `contentTab`, but make sure the newly shown tab draws a lightweight first frame (skeleton) and fills in afterwards.
5. **Replace `Vibration.vibrate`** with `expo-haptics` (`selectionAsync` on tab change, `impactAsync(Light)` on the plus button). These are crisper and consistent on iOS.
6. **Split the file:** `NavDock`, `NavTab`, `ActivePill`, `QuickMenu`, `GenieCapsule`, `navMotion.ts`. Each part re-renders on its own.
7. **Quick menu and genie** use `Animated.View entering/exiting` layout animations instead of manually timed opacity values.
8. Blur background: use one `BlurView` with `experimentalBlurMethod="dimezisBlurView"` on Android, or fall back to a semi-transparent solid on low-end devices (check `Device.totalMemory`).

**Done when:** a tab tap gives feedback in under 16 ms, the pill never drops a frame during a JavaScript stress test, and scrolling any tab shows zero nav re-renders (check with React DevTools "highlight updates").

## Phase 2: A shared motion and interaction system

Create `src/theme/motion.ts`:
```ts
export const SPRING = {
  snappy: { damping: 20, stiffness: 400, mass: 0.6 },
  smooth: { damping: 22, stiffness: 220 },
  bouncy: { damping: 12, stiffness: 260 },
};
export const DURATION = { fast: 150, base: 240, slow: 380 };
```
Components (`src/components/ui/`):
- `PressableScale`: scales to 0.97 on the UI thread, with an optional haptic. **Replace every TouchableOpacity** in the app.
- `Skeleton` / `Shimmer`: one Reanimated shimmer shared by all loaders.
- `Sheet`: a single bottom sheet built on `@gorhom/bottom-sheet` v5.
- `Toast`: a single queued toast with a spring entrance.
- `FadeInImage`: a wrapper around `expo-image` with `transition={200}`, `cachePolicy="memory-disk"` and a blurhash placeholder.

## Phase 3: Pop-ups and modals (37 files use `<Modal>`)

1. Replace RN `<Modal>` with the shared `Sheet` (for bottom sheets) or with expo-router `presentation: 'formSheet' | 'transparentModal'` (for full dialogs). RN `Modal` creates a new native window, which causes first-open stutter and a status-bar flash.
2. Standard behavior for every pop-up: a backdrop fading to 40% black over 200 ms, content entering with `SPRING.smooth`, swipe-to-dismiss, a hardware back button that closes it, and a haptic on open.
3. Mount heavy pop-up content only after it opens (render a placeholder first, then the content after the first frame).
4. Priority list: BankPickerModal, ProductHoldPreviewModal, AddReviewModal, the payment and UPI pop-ups, the coupon pop-ups, and then the rest.

## Phase 4: Lists and images (every screen)

1. Convert every scrolling `ScrollView + .map()` list to **FlashList v2**: Mall grids, coupons, orders, payment history, notifications, favorites, statements, reviews.
   - Use `getItemType` for mixed feeds (banners, carousels, grids) on Home and Mall.
   - The whole Home and Mall page becomes **one** FlashList made of sections, not nested ScrollViews.
2. Replace RN `<Image>` (about 19 files) with `FadeInImage`. Prefetch images on the next screen with `Image.prefetch`.
3. Wrap list item components in `React.memo` (the compiler covers most of this) and keep `renderItem` stable.

## Phase 5: Data layer (no spinners)

1. Add **TanStack Query** with an AsyncStorage (or MMKV) persister. Switch the 10 files that call `fetch` directly to `useQuery` and `useMutation` hooks in `src/api/`.
2. **Optimistic updates** for the cart, wishlist, coupon claims and reward cart, with rollback on error.
3. **Prefetch** on press-in for product, coupon and category data (`queryClient.prefetchQuery`).
4. Replace AsyncStorage with **react-native-mmkv** for synchronous, instant storage reads (contexts hydrate before the first paint, so the splash screen no longer flickers).
5. Split the contexts (Cart, Wallet, Wishlist, and so on) into separate state and actions contexts, or move them to **Zustand** with selectors, so an update to the cart doesn't re-render Profile.

## Phase 6: Break up the giant screens

| File | Lines | Split into |
|------|-------|------------|
| ProfileScreen | 8,190 | Header, Stats, MenuSections, Settings sheets, one hook per section |
| HubbleCouponsSection | 6,876 | Grid, Card, Filters, DetailSheet, useCoupons |
| MallCheckoutScreen | 5,961 | Address, Items, Payment, Summary, useCheckout |
| MallScreen | 4,692 | sectioned FlashList with Banner, Categories, Deals, ProductGrid |
| RewardCheckout / BillpayWebview / Home | ~3,400 each | same pattern |

Rule: no file over about 400 lines, and no screen keeps more than about 5 `useState` values (group the rest into `useReducer` or a store).

## Phase 7: Screen transitions and polish

- The native stack uses `animation: 'ios_from_right'` on both platforms, a matching `animationDuration`, and `gestureEnabled` for full-screen swipe back.
- **Shared element transitions** (Reanimated `sharedTransitionTag`) for product card → product page and coupon → coupon detail.
- Success screens (payment, order, card) use a Lottie or Reanimated checkmark, a `notificationAsync(Success)` haptic, and confetti.
- Keyboard: add `react-native-keyboard-controller` to OTP, PAN, address, card and checkout forms.
- Empty, error and offline states on every screen, plus a `NetInfo` banner.
- The splash screen hands off smoothly into Home (keep the splash up until fonts, auth and the first query are ready).

## Phase 8: Release hardening

- Error boundaries on each tab and each modal.
- Remove leftover `console.log` calls (Babel already strips them in production; also clean up the source).
- Watch Sentry for slow frames and frozen frames, and set a budget for each screen.
- Test matrix: low-end Android (2–3 GB RAM), mid-range Android, an iPhone 11 or newer, with release builds only.

---

## Suggested order and effort

| Order | Phase | Effort | Impact |
|-------|-------|--------|--------|
| 1 | 0: Compiler and build | 0.5 day | High |
| 2 | 1: Nav bar | 2–3 days | Very high |
| 3 | 2: Motion system | 1–2 days | High |
| 4 | 4: Lists and images | 3–4 days | Very high |
| 5 | 3: Pop-ups | 3 days | High |
| 6 | 5: Data layer | 3–4 days | High |
| 7 | 6: Split screens | ongoing, alongside the other phases | Medium–high |
| 8 | 7–8: Polish and hardening | 3 days | Premium feel |

New dependencies: `@tanstack/react-query`, `react-native-mmkv`, `@gorhom/bottom-sheet`, `react-native-keyboard-controller`, `@sentry/react-native`, `lottie-react-native` (optional), `zustand` (optional).
