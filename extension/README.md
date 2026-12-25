# Browser extension

Manifest V3. It reads the current page only when you press "Measure this page".

Permissions: `activeTab` (the tab you are on, after you open the popup), `scripting` (run the measurement), `storage` (your ticked checks).

## Install in Chrome or Edge

1. Run `npm run build` if you changed the checks.
2. Open `chrome://extensions` or `edge://extensions`.
3. Turn on Developer mode, choose "Load unpacked" and select this folder.

Not published to any store. Firefox has not been tested.
