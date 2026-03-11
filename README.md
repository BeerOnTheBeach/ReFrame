# ReFrame – TYPO3 iFrame Refresh Button

A tiny Chrome extension that detects TYPO3 backend iframes and overlays a **one-click refresh button**.
Also comes with a Hotkey.

Clicking the button has the exact same effect as **right-click → Reload frame**, but is more convenient.

## Options

Open the options page via **click the extension icon → Options**

| Option | Description | Default |
|--------|-------------|---------|
| **Button position** | Horizontal placement of the button: `Left`, `Center`, or `Right` | `Left` |
| **Offset – Horizontal** | Distance in px from the left or right iframe edge (ignored for Center) | `10` |
| **Offset – Vertical** | Distance in px from the top iframe edge | `10` |
| **Refresh hotkey** | Key combination to reload the iframe from anywhere on the page. Click the field and press your desired combo to record it. Clear the field to disable the hotkey. | `Alt+R` |

Settings are synced via `chrome.storage.sync` and take effect immediately in any open TYPO3 tab — no reload required.

