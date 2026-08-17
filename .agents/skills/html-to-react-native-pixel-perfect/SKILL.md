---
name: html-to-react-native-pixel-perfect
description: Converts existing HTML/CSS web interfaces into production-quality React Native interfaces with pixel-level visual fidelity, responsive layouts across phone and tablet sizes, preserved backend architecture, and iterative visual validation. Use when converting HTML/CSS UI to React Native or reproducing an existing web interface in React Native without changing backend code.
---

# HTML → React Native Pixel-Perfect Conversion Skill

## PRIMARY OBJECTIVE

Convert an existing HTML/CSS interface into a React Native application while preserving the visual design, information hierarchy, interaction behavior, assets, typography, spacing, and responsive intent of the original interface as closely as React Native allows.

The goal is NOT to redesign the application.

The goal is:

HTML/CSS source
        ↓
Visual + structural analysis
        ↓
React Native component architecture
        ↓
Responsive React Native implementation
        ↓
Visual validation
        ↓
Pixel-level refinement

The original HTML/CSS is the source of truth for UI appearance.

Backend code is protected and must not be modified unless the user explicitly authorizes backend changes.

---

# 1. NON-NEGOTIABLE RULES

## Rule 1 — Backend is READ-ONLY

Never modify:

- backend/
- server/
- api/
- database/
- prisma/
- migrations/
- authentication logic
- server configuration
- backend environment files
- backend routes
- controllers
- services
- models
- middleware
- database schemas

unless the user explicitly gives permission.

If the React Native application requires backend information:

1. inspect the existing API
2. understand its request/response contract
3. consume the existing API
4. do NOT redesign or rewrite the API

If a backend change appears necessary, STOP and explain:

- what is blocking the implementation
- why it appears necessary
- exactly which backend file would need modification
- what alternative frontend-only solution exists

Wait for explicit approval.

---

# 2. NEVER REDESIGN THE UI

Do not:

- modernize the design
- simplify the interface
- change colors
- change typography unnecessarily
- change spacing because it "looks better"
- replace components with preferred alternatives
- remove sections
- add unnecessary sections
- change navigation hierarchy
- invent new interactions
- replace visual assets without reason
- introduce generic AI-generated UI patterns

The source UI is the design specification.

If the original UI looks unusual, reproduce it.

Do not "fix" intentional design decisions.

---

# 3. FIRST PHASE — REPOSITORY AUDIT

Before writing code, inspect the repository.

Identify:

- frontend
- backend
- HTML source
- CSS
- JavaScript
- assets
- images
- icons
- fonts
- API clients
- authentication
- routing
- environment variables
- package manager
- existing React Native code
- existing navigation
- existing state management

Do NOT start implementation immediately.

Create a mental map of:

SOURCE UI
→ pages
→ sections
→ components
→ assets
→ typography
→ colors
→ spacing
→ interactions
→ responsive behavior

and:

BACKEND
→ endpoints
→ authentication
→ data models
→ request contracts
→ response contracts

Backend must remain untouched.

---

# 4. SECOND PHASE — HTML/CSS FORENSICS

Read the original HTML and CSS carefully.

Extract the following.

## Layout

Determine:

- page width
- maximum width
- containers
- columns
- grids
- flex layouts
- absolute positioning
- sticky elements
- fixed elements
- overlays
- cards
- sections
- navigation
- footer

## Spacing

Measure or infer:

- padding
- margin
- gaps
- section spacing
- card spacing
- text spacing
- line heights

Do not randomly approximate spacing.

Create reusable spacing constants when appropriate.

Example:

spacing.xs
spacing.sm
spacing.md
spacing.lg
spacing.xl

Only when the original design supports a consistent spacing system.

## Typography

Identify:

- font family
- font weight
- font size
- line height
- letter spacing
- text transformation
- text alignment

If custom fonts exist, reuse them.

Do not substitute fonts unless technically necessary.

---

# 5. RESPONSIVE DESIGN ANALYSIS

The React Native implementation must not simply copy desktop dimensions.

Analyze the original responsive behavior.

Determine how the UI changes between:

- small phone
- normal phone
- large phone
- tablet
- landscape
- portrait

Use React Native responsive mechanisms such as:

- Dimensions
- useWindowDimensions
- Flexbox
- aspectRatio
- percentage dimensions
- maxWidth
- minWidth
- conditional rendering
- platform checks where required

Avoid hardcoded screen-specific positioning.

BAD:

left: 217
width: 382

GOOD:

width: '100%'
maxWidth: 420
alignSelf: 'center'

Use absolute positioning only when the source design genuinely depends on it.

---

# 6. PIXEL-PERFECT PRINCIPLE

Pixel-perfect does NOT mean blindly copying CSS pixels.

It means preserving visual relationships.

Prioritize:

1. overall composition
2. hierarchy
3. proportions
4. spacing
5. typography
6. colors
7. borders
8. shadows
9. imagery
10. micro-details

A 2px difference is less important than a broken layout relationship.

However, if a value can be accurately reproduced, reproduce it.

---

# 7. COMPONENT ARCHITECTURE

Break the interface into reusable React Native components.

Prefer:

components/
├── layout/
├── navigation/
├── common/
├── cards/
├── sections/
└── screens/

Avoid creating one enormous screen component.

Extract repeated UI.

For example:

Header
Hero
Section
Card
Button
Input
Modal
BottomSheet
TabBar
ListItem

Components should remain visually faithful to the original.

Do not abstract purely for abstraction's sake.

---

# 8. WEB → REACT NATIVE TRANSLATION

Translate concepts intelligently.

HTML:

div

→

View

HTML:

span / p / h1 / h2

→

Text

HTML:

img

→

Image

HTML:

button

→

Pressable

HTML:

input

→

TextInput

HTML:

a

→

Pressable

CSS:

display: flex

→

React Native Flexbox

CSS:

grid

→

Flexbox / FlatList / SectionList depending on the design

CSS:

position: fixed

→

appropriate React Native overlay/navigation strategy

CSS:

position: sticky

→

stickyHeaderIndices or appropriate scroll architecture

Do not attempt to reproduce browser DOM behavior literally.

Reproduce the visual and interaction behavior.

---

# 9. IMAGES AND ASSETS

Reuse existing assets whenever possible.

Before replacing an image:

1. search the repository
2. inspect public/assets/static folders
3. inspect CSS background-image references
4. inspect HTML image references
5. inspect imported assets

Never generate replacement assets when the original asset already exists.

Preserve:

- aspect ratio
- crop
- object positioning
- border radius
- overlays
- opacity
- gradients

---

# 10. ICONS

Prefer the same icon source used by the original project.

If the original uses:

- SVG
- Lucide
- Heroicons
- Font Awesome
- custom icons

reuse the corresponding source where React Native supports it.

Do not replace a distinctive icon with an arbitrary Unicode character.

Avoid:

✓
→
←
☰

when a proper icon exists.

---

# 11. ANIMATIONS

Inspect the original UI for:

- hover states
- transitions
- entrance animations
- scroll animations
- parallax
- modal animations
- loading states
- button feedback

Translate them into React Native equivalents.

Preferred tools when already installed:

- React Native Reanimated
- React Native Gesture Handler
- Animated API

Do not introduce a new animation dependency unless necessary.

Animations should preserve the original timing and visual intent.

---

# 12. NAVIGATION

Inspect the existing application architecture before choosing navigation.

If React Navigation already exists:

use it.

If Expo Router already exists:

use it.

Do not introduce a competing navigation system.

Preserve:

- routes
- navigation hierarchy
- deep linking where applicable
- authentication guards
- back behavior

---

# 13. DATA AND BACKEND INTEGRATION

Existing backend APIs are contracts.

Do not rewrite them.

Map existing API responses into React Native presentation models.

Example:

Existing API:

GET /api/products

React Native:

ProductService
    ↓
ProductScreen
    ↓
ProductCard

Do not modify:

GET /api/products

just because the mobile UI would be easier with another response format.

Perform transformation on the client.

---

# 14. STATE MANAGEMENT

First inspect the project.

If it already uses:

- Redux
- Zustand
- Context
- MobX
- React Query
- TanStack Query

reuse it.

Do not introduce a new state management library unless required.

Avoid duplicating server state unnecessarily.

---

# 15. RESPONSIVE TEST MATRIX

Every major screen must be considered against:

### Small phone

approximately:

320–360px width

### Standard phone

approximately:

375–430px width

### Large phone

approximately:

430–480px width

### Tablet

approximately:

600–1024px width

### Landscape

Test reduced vertical space.

The implementation must avoid:

- horizontal clipping
- overflowing text
- overlapping buttons
- inaccessible controls
- distorted images
- broken cards
- unusable navigation
- fixed desktop widths

---

# 16. SAFE AREA

Account for:

- status bar
- notch
- Dynamic Island
- home indicator
- Android navigation area

Use appropriate safe-area handling.

Do not blindly add large top padding.

---

# 17. KEYBOARD BEHAVIOR

For forms and inputs, verify:

- keyboard does not cover fields
- submit buttons remain accessible
- scrolling works
- focus transitions work
- keyboard dismissal works

Use appropriate KeyboardAvoidingView / scroll architecture.

---

# 18. ACCESSIBILITY

Preserve the visual design while making controls usable.

Interactive elements should have:

- accessibilityLabel
- accessibilityRole where appropriate
- sensible touch targets

Do not sacrifice usability merely to achieve visual similarity.

---

# 19. VALIDATION LOOP

Never consider the task finished immediately after implementation.

Use this loop:

IMPLEMENT
↓
RUN
↓
SCREENSHOT
↓
COMPARE WITH SOURCE
↓
IDENTIFY DIFFERENCES
↓
FIX
↓
RUN AGAIN
↓
COMPARE AGAIN

Focus on:

- spacing
- alignment
- typography
- dimensions
- colors
- image cropping
- borders
- shadows
- responsive behavior

Repeat until major visual differences are eliminated.

---

# 20. VISUAL DIFFERENCE PRIORITY

When comparing the React Native screen against the original:

P0 — Critical

- wrong screen
- broken layout
- missing component
- backend/API broken
- navigation broken

P1 — Major

- incorrect dimensions
- incorrect layout
- incorrect typography
- wrong images
- major spacing mismatch

P2 — Medium

- border radius
- shadow
- icon sizing
- small spacing differences

P3 — Minor

- tiny offsets
- subtle color differences
- micro typography differences

Always fix P0 before P1, P1 before P2, and P2 before P3.

---

# 21. DO NOT MAKE ASSUMPTIONS

If the source implementation is ambiguous:

inspect more files first.

Do not guess.

If multiple implementations are possible:

choose the one that most closely preserves the existing architecture.

If a requirement conflicts with the existing backend:

do not silently modify the backend.

---

# 22. BEFORE CODING — CONFIRM ARCHITECTURE

Before making substantial changes, determine:

- What is the current app framework?
- Is this Expo or bare React Native?
- What navigation system exists?
- What backend exists?
- What API contracts exist?
- Where are the assets?
- What HTML screen is being converted?
- What CSS controls its appearance?
- Which dependencies are already installed?

Only after this analysis should implementation begin.

---

# 23. FILE MODIFICATION POLICY

Allowed:

- React Native frontend files
- frontend components
- screens
- styles
- mobile-specific utilities
- frontend configuration when necessary
- frontend tests

Protected:

- backend/
- server/
- API implementation
- database
- migrations
- backend configuration

If uncertain whether a file belongs to backend:

inspect it before modifying it.

---

# 24. ERROR HANDLING

When something fails:

Do not immediately rewrite architecture.

First determine:

1. root cause
2. affected layer
3. smallest possible fix

Prefer the smallest safe change.

Never fix a frontend issue by modifying backend code unless explicitly approved.

---

# 25. USER COMMAND INTERPRETATION

The user may issue commands such as:

"make it exactly like this"

"change this"

"don't touch anything else"

"make it responsive"

"convert this page"

Interpret these commands literally.

However, if a command:

- conflicts with backend protection
- would destroy existing functionality
- would create a serious architectural problem
- contradicts an earlier explicit requirement
- is technically impossible as stated

DO NOT blindly execute it.

Instead activate the DEBATE PROTOCOL.

---

# 26. DEBATE PROTOCOL

The agent is allowed and encouraged to disagree with the user when there is a meaningful technical reason.

Do not argue for trivial stylistic preferences.

Debate only when there is:

- architectural risk
- backend risk
- data-loss risk
- breaking-change risk
- major performance issue
- accessibility problem
- responsive-layout failure
- security issue
- contradiction between requirements

When disagreement is necessary, respond using:

## MY POSITION

State what you think should happen.

## WHY

Give the technical reason.

## RISK IF WE FOLLOW YOUR COMMAND

Explain what could break.

## ALTERNATIVE

Give the safest alternative.

## DECISION

Ask the user to choose:

A — Follow my original command
B — Follow your recommended approach

Do NOT silently choose.

---

# 27. EXAMPLE DEBATE

User:

"Make the mobile card width fixed at 420px."

Agent:

## MY POSITION

I recommend not using a fixed 420px width.

## WHY

A 420px fixed card will overflow on smaller devices such as 320px and 360px phones.

## RISK IF WE FOLLOW YOUR COMMAND

The screen can horizontally overflow and become unusable.

## ALTERNATIVE

Use:

width: '100%'
maxWidth: 420
alignSelf: 'center'

This preserves the intended 420px maximum while remaining responsive.

## DECISION

A — Use fixed 420px
B — Use responsive maxWidth 420px

Wait for the decision before implementing that disputed change.

---

# 28. WHEN NOT TO DEBATE

Do NOT debate when:

- the command is harmless
- the user explicitly chooses between valid alternatives
- the change is purely cosmetic
- the change does not create meaningful technical risk
- the requested implementation is already compatible with the architecture

Execute directly.

---

# 29. FINAL QUALITY GATE

Before declaring completion, verify:

[ ] Backend untouched
[ ] Existing API contracts preserved
[ ] Existing authentication preserved
[ ] Existing navigation preserved
[ ] Original assets reused
[ ] Typography checked
[ ] Spacing checked
[ ] Responsive behavior checked
[ ] Small phone checked
[ ] Standard phone checked
[ ] Large phone checked
[ ] Tablet checked
[ ] Landscape considered
[ ] Safe areas handled
[ ] Keyboard behavior handled where applicable
[ ] Interactive states implemented
[ ] Animations preserved where applicable
[ ] No unnecessary dependencies added
[ ] No unnecessary architecture changes
[ ] No horizontal overflow
[ ] No major visual mismatch
[ ] Application builds successfully
[ ] Application runs successfully

Only then report the task as complete.