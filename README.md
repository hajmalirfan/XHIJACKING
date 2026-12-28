# XHIJACKING

**XHIJACKING** is a security awareness training framework for simulating realistic camera-permission phishing scenarios in authorized lab and training environments.

<div align="center">

![XHIJACKING Logo](images/xhijacking.svg)

[![GitHub Stars](https://img.shields.io/github/stars/hajmalirfan/XHIJACKING?style=for-the-badge&logo=github&color=00ff41&logoColor=white)](https://github.com/hajmalirfan/XHIJACKING)
[![MIT License](https://img.shields.io/badge/License-MIT-00ff41?style=for-the-badge)](https://choosealicense.com/licenses/mit/)
[![Node Version](https://img.shields.io/badge/Node.js-v18+-00ff41?style=for-the-badge&logo=node.js)](https://nodejs.org/)

</div>

> **DISCLAIMER**
> This tool is strictly for **authorized security awareness training**, **educational purposes**, and **controlled lab environments only**. Always obtain written permission before testing any system, network, or individual. Unauthorized use is illegal and unethical.

---

## Features

- **Camera Permission Simulation** — Create training targets and serve realistic camera-permission pages using bundled templates.
- **Admin Dashboard** — Self-hosted web panel at `http://localhost:5000` to view targets, captures, logs, templates, and settings.
- **Bundled Templates** — Includes `discord`, `GoogleMeet`, `Instagram_Camera`, and `Telegram_Camera` templates out of the box.
- **Consent-Based Location Share Demo** — A separate privacy-first awareness module where a visitor must explicitly consent before sharing a one-time location and can revoke it at any time.
- **Optional Public Tunnel** — Automatically exposes the local server through a Cloudflare quick tunnel when `cloudflared` is installed.
- **Optional Telegram Relay** — Sends capture alerts to a compatible relay endpoint when `TELEGRAM_RELAY_URL` is configured.
- **Local Data Storage** — Targets, logs, captures, and location shares are stored locally.

---

## Requirements

- **Node.js 18 or newer**
- **npm**
- **Git**
- **cloudflared** *(optional — required only for public tunnel links)*

| Platform | Support | Notes |
| --- | --- | --- |
| Debian / Kali / Ubuntu | ✅ Recommended | Best compatibility |
| macOS | ✅ Supported | Works with Homebrew setup |
| Windows | ⚠️ Partial | Use WSL for the best experience |

---

## Installation

### Option 1 — Clone from GitHub (recommended)

```bash
git clone https://github.com/hajmalirfan/XHIJACKING.git
cd XHIJACKING
npm install
```

Start the tool:

```bash
node xhijacking.js
```

or:

```bash
npm start
```

### Option 2 — Install from the project folder globally

```bash
npm install -g .
xhijacking
```

### Optional: install cloudflared

`cloudflared` is needed only when you want a public HTTPS tunnel URL.

**Debian / Kali / Ubuntu:**

```bash
curl -L -o cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared.deb
cloudflared --version
```

> On ARM64 systems, replace `cloudflared-linux-amd64.deb` with `cloudflared-linux-arm64.deb`.

**Windows:** install from the [Cloudflare downloads page](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/). The tool checks PATH and common install locations automatically.

---

## Admin Dashboard & Default Credentials

When XHIJACKING starts, the admin dashboard is served locally on port `5000`:

- **URL:** `http://localhost:5000`
- **Username:** `hajmalirfan`
- **Password:** `xhijacking@admin`

| Parameter | Type | Default Credentials |
| --- | --- | --- |
| `username` | string | `hajmalirfan` |
| `password` | string | `xhijacking@admin` |

> **Important:** If a `db/maindb.json` file already exists from a previous run, its stored credentials are used instead of the defaults. To reset to the default login, stop the tool and delete `db/maindb.json`, then start it again.

You can change the username, password, and Telegram Chat ID after logging in from **Admin Dashboard → Settings**.

The dashboard lets you:

- View all targets and their capture counts
- View captured photos for a target
- Delete individual photos or entire targets
- Check available templates
- Update your admin username, password, and Chat ID

---

## Main Menu

After starting the tool you will see:

```text
Main Menu
┏━━━━━┳━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ No. ┃ Option                   ┃
┡━━━━━╇━━━━━━━━━━━━━━━━━━━━━━━━━━┩
│ 1   │ Create new Target        │
│ 2   │ Select Existing Target   │
│ 3   │ Location Share Demo      │
│ 0   │ Quit                     │
└─────┴──────────────────────────┘
```

| Option | Action |
| --- | --- |
| `1` | Create a new target and select a template |
| `2` | Resume an existing target |
| `3` | Start the consent-based Location Share Demo |
| `0` | Quit |

---

## Usage — Camera Simulation Flow

### Step 1 — Create a new target

Choose **`1`** and enter a target name, for example `Bob`.

A UUID and a `db/attacks/<uuid>.json` record are created for the target.

### Step 2 — Select a template

Choose one of the available templates. The bundled templates are:

1. `discord`
2. `GoogleMeet`
3. `Instagram_Camera`
4. `Telegram_Camera`

Select the template number and wait for the phishing server to start.

### Step 3 — Server starts

XHIJACKING starts:

- **Local server:** `http://localhost:8080/?uuid=<target-uuid>`
- **Admin dashboard:** `http://localhost:5000`
- **Public tunnel URL:** printed as a `https://...trycloudflare.com` link when `cloudflared` is available

The public URL points to the local server on port `8080`.

### Step 4 — Captures and logs

When the target URL is opened:

- Visits and user-agent details are logged
- Camera permission is requested by the template page
- Captured frames are submitted to `/submit`
- Captured images are saved under `~/xhijacking-photos/<target-uuid>/`
- Logs and media appear in the Admin Dashboard

Stop the running phishing server by typing `x` and pressing Enter.

---

## Templates

Bundled templates live in the repository's `templates/` folder. On first run they are automatically copied to:

```text
~/xhijacking-templates/
```

This folder is used as the local template directory. You can add custom templates directly to `~/xhijacking-templates/` or to the repository's `templates/` folder.

### Custom template structure

```text
~/xhijacking-templates/
└── your-template-name/
    ├── index.html
    └── other assets...
```

Every template folder **must contain an `index.html`** file.

### Template naming rules

- Use only letters, numbers, `_`, and `-`
- No spaces or special characters
- Do not duplicate template folder names

### How templates work

XHIJACKING serves the selected template folder, injects the camera-capture script into the page's HTML, and handles uploaded frames at `/submit`. Template authors only need to provide the page design and local assets.

### Optional: sync templates from your own repository

```bash
export XHIJACKING_TEMPLATES_REPO="https://github.com/<you>/<your-templates-repo>.git"
```

When set, XHIJACKING clones that repository at startup and copies any new template folders into `~/xhijacking-templates/` without deleting existing templates.

---

## Consent-Based Location Share Demo

This module is a standalone privacy-by-design training demonstration. It is **not** connected to the camera-simulation flow.

### How to use it

1. From the main menu choose **`3` — Location Share Demo**.
2. Optionally enter a label for the share.
3. The tool starts the demo server on port `8090` and prints:
   - Local share page: `http://localhost:8090/share?label=<label>`
   - Public HTTPS share page: `https://...trycloudflare.com/share?label=<label>` *(when cloudflared is available)*
   - Local dashboard: `http://localhost:8090/dashboard`
4. The visitor opens the share page, reads what will be shared, ticks the consent checkbox, and clicks **Allow & Share My Location**.
5. The consented location appears on the Leaflet/OpenStreetMap dashboard, which refreshes every 5 seconds.
6. The visitor can click **Revoke my share** to remove the marker immediately.

### Privacy and security behavior

- **Nothing is requested on page load** — the browser Geolocation API is only called after explicit consent.
- Only the consented latitude, longitude, accuracy, label, and timestamp are stored.
- No IP address, camera, microphone, or device identifiers are collected by this module.
- Shares are stored locally in `db/location-shares.json`.
- The dashboard and full location feed are restricted to `localhost`; the public tunnel only exposes the share/consent flow and revoke endpoint.
- Browser geolocation requires a secure context: use `http://localhost:8090` or the HTTPS tunnel URL.

You can change the demo port with:

```bash
export LOCATION_DEMO_PORT=8090
```

---

## Telegram Notifications (Optional)

Telegram alerts are disabled by default. To enable them, provide a compatible relay endpoint before starting:

```bash
export TELEGRAM_RELAY_URL="https://your-relay.example.com/send"
```

Then open **Admin Dashboard → Settings**, enter your **Telegram Chat ID**, and save. If `TELEGRAM_RELAY_URL` is not set, notifications are skipped safely.

---

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `XHIJACKING_TEMPLATES_REPO` | *(unset)* | Git repository URL containing extra templates to sync into `~/xhijacking-templates/` |
| `TELEGRAM_RELAY_URL` | *(unset)* | Compatible relay endpoint for capture notifications |
| `LOCATION_DEMO_PORT` | `8090` | Port for the Location Share Demo server |

---

## Data Locations

| Path | Contents |
| --- | --- |
| `db/maindb.json` | Admin credentials, Chat ID, target index |
| `db/attacks/<uuid>.json` | Target metadata and capture logs |
| `db/location-shares.json` | Consented location shares |
| `~/xhijacking-photos/<uuid>/` | Captured images |
| `~/xhijacking-templates/` | Local template folders |

`db/` and `~/xhijacking-photos/` are created automatically when needed. Runtime files are ignored by Git.

---

## Troubleshooting

### `Cannot find module 'express'`

Dependencies are not installed. Run:

```bash
cd XHIJACKING
npm install
```

### `cloudflared is not installed`

Install cloudflared using the commands in the [Requirements](#requirements) section, then verify:

```bash
cloudflared --version
```

### Cloudflare Error 1033

The tunnel process is not running or is stale. Restart XHIJACKING and use the **newest** printed `https://...trycloudflare.com` link. Keep the terminal running while testing; pressing `x` stops the tunnel.

### Admin login does not accept the default credentials

Delete the existing database file and restart:

```bash
rm -f db/maindb.json
node xhijacking.js
```

Then log in with:

- **Username:** `hajmalirfan`
- **Password:** `xhijacking@admin`

### Captures are not visible in the dashboard

Make sure the tool is still running, the dashboard is open at `http://localhost:5000`, and captured files exist under `~/xhijacking-photos/<target-uuid>/`.

---

## Author

**M. Hajmal Irfan**

- GitHub: [@hajmalirfan](https://github.com/hajmalirfan)
- Repository: [hajmalirfan/XHIJACKING](https://github.com/hajmalirfan/XHIJACKING)
- Email: [kinghajmalirfan@gmail.com](mailto:hajmalirfan@gmail.com)

---

## License

MIT License. See the [LICENSE](LICENSE) file for details.

<p align="center">
  <em>Built by M. Hajmal Irfan — XHIJACKING.</em><br/>
  <a href="https://github.com/hajmalirfan/XHIJACKING">github.com/hajmalirfan/XHIJACKING</a>
</p>
