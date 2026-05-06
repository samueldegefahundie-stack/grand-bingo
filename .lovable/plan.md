## Diagnosis
The money icon is not showing for two confirmed reasons:

1. **The game page is explicitly hiding it when `Hide Win Amount` is enabled.**  
   In `src/pages/GamePage.tsx`, the bottom-right money badge only renders when `!settings.hideWinAmount`.

2. **Your current settings have `Hide Win Amount = Yes`.**  
   I verified that on the Settings page in the live preview.

There is also a design bug causing this to happen unexpectedly:

3. **The eye toggle on `NewGamePage` is wired to the wrong setting.**  
   On `src/pages/NewGamePage.tsx`, the control labeled like a **House % visibility** toggle is actually flipping `hideWinAmount`. So hiding the house selector can also hide the in-game win-money display. That is why the badge keeps “disappearing” even though you asked for it to stay visible.

4. **Mobile layout is also too wide.**  
   On the `/game` screen at your current mobile viewport, the page horizontally overflows and pushes the right-side panel off-screen. That is separate from the money icon bug, but it confirms the game screen needs a small-screen layout cleanup.

## Implementation Plan
1. **Decouple the settings**
   - Keep `hideWinAmount` only for the actual in-game winnings display.
   - Add a separate setting for hiding/showing the House % control on the setup screen.

2. **Stop `NewGamePage` from accidentally hiding the game winnings UI**
   - Rewire the eye toggle so it only affects the House % selector.
   - Update the label/title text so it matches what the control really does.

3. **Make the game winnings badge always visible in the game window**
   - Remove the accidental dependency that hides the money icon.
   - Keep the money icon + large win amount anchored at the bottom-right of the game screen as requested.

4. **Fix the mobile game layout**
   - Rework the `/game` layout so the right-side content no longer overflows off-screen on narrow viewports.
   - Ensure the floating win-money badge remains visible inside the viewport on mobile.

5. **Verify the exact states that previously broke**
   - Fresh game with zero selected cards
   - Active game after selecting cards and bet
   - Review mode after Finish
   - Mobile viewport matching your current preview width

## Technical details
- Files likely involved:
  - `src/contexts/SettingsContext.tsx`
  - `src/pages/NewGamePage.tsx`
  - `src/pages/GamePage.tsx`
  - possibly `src/pages/SettingsPage.tsx` for clearer wording

- Specific bug already confirmed:
  - `NewGamePage` uses `updateSettings({ hideWinAmount: !settings.hideWinAmount })` for a control titled like **Hide house %**, which is semantically wrong and explains the disappearing win-money display.

Once you approve, I’ll implement the fix so the money icon and win amount stay visible where you wanted them.