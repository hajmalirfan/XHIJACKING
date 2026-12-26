# XHIJACKING Templates

Bundled templates:

- `discord` — Discord-style camera / voice call page
- `GoogleMeet` — Google Meet-style camera page
- `Instagram_Camera` — Instagram-style camera permission page
- `Telegram_Camera` — Telegram-style camera permission page

Each template folder contains an `index.html` plus any local images, styles, or scripts it needs. On first run, these folders are copied automatically to `~/xhijacking-templates/`.

## Add your own template

1. Create a folder under `templates/` (or directly in `~/xhijacking-templates/`).
2. Give it an `index.html` and any supporting assets.
3. Use only letters, numbers, `_`, and `-` in the folder name.

## Optional remote sync

Set `XHIJACKING_TEMPLATES_REPO` to a git repository URL and new template folders from that repository will be copied into `~/xhijacking-templates/` at startup.
