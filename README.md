# sit-apartment-monitor

Monitors Sit student housing and sends a push alert to your phone when a matching unit becomes available.

## How it works

The script polls Sit's public GraphQL API every 60 seconds, filtering server-side by location and residence type (e.g. apartments in Trondheim). When a matching unit becomes available, it fires a normal-priority Pushover notification (respects your phone's silent mode and Do Not Disturb), and optionally sends an SMS with the booking link via Twilio.

## Prerequisites

- Node.js 20+
- A [Pushover](https://pushover.net/) account with the app installed on your iPhone
- (Optional) A [Twilio](https://www.twilio.com/) account for SMS backup

## Pushover setup

This is the primary alert channel. Notifications are sent at normal priority, so they respect your iPhone's silent/ring switch and Do Not Disturb.

1. Create an account at [pushover.net](https://pushover.net/)
2. Install the **Pushover** app on your iPhone from the App Store
3. Open the app and log in — this registers your device
4. On the Pushover website, create a new **Application** (e.g. "SIT Monitor")
5. Note your **User Key** (on the dashboard) and the **API Token/Key** for the application you created

## Twilio setup (optional)

Twilio is only used as a backup SMS channel. The monitor runs fine without it.

1. Create an account at [twilio.com](https://www.twilio.com/)
2. Buy a phone number (or use the trial number)
3. Note your **Account SID**, **Auth Token**, **Twilio phone number**, and your **own phone number**
4. If you skip Twilio, just leave the `TWILIO_*` values at their defaults in `.env`

## Installation

```bash
git clone <repo-url> sit-apartment-monitor
cd sit-apartment-monitor
npm install
```

## Configuration

```bash
cp .env.example .env
```

Edit `.env`:

| Variable | Required | Default | Description |
|---|---|---|---|
| `LOCATIONS` | Yes* | — | Comma-separated parent locations: `Trondheim`, `Ålesund`, `Gjøvik` |
| `RESIDENCE_CATEGORIES` | No | apartments | Comma-separated types (see below); defaults to apartments only |
| `UNITS` | Yes* | — | Comma-separated unit IDs (e.g. `MA34-11,PK04-51`) to monitor specific units |
| `POLL_INTERVAL` | No | `60` | Seconds between checks (minimum 10) |

\* Set at least one of `LOCATIONS` or `UNITS`.

### Residence categories

- **Apartments** (*leiligheter*): `1-roms`, `2-roms`, `3-roms`, `4-roms`, `5-roms`, `2rompar`
- **Dorm rooms** (*hybler*): `HybelK`, `HybelKB`

If `RESIDENCE_CATEGORIES` is unset, the monitor defaults to apartments only. To monitor everything, list all categories.
| `PUSHOVER_USER_KEY` | Yes | — | Your Pushover user key |
| `PUSHOVER_API_TOKEN` | Yes | — | Your Pushover application API token |
| `TWILIO_ACCOUNT_SID` | No | — | Twilio Account SID (skip to disable SMS) |
| `TWILIO_AUTH_TOKEN` | No | — | Twilio Auth Token |
| `TWILIO_PHONE_NUMBER` | No | — | Your Twilio phone number (sender) |
| `TWILIO_TO_NUMBER` | No | — | Your personal phone number (receiver) |
| `ALERT_COOLDOWN_MINUTES` | No | `30` | Minutes before re-alerting for the same unit |

### Finding unit IDs

Unit IDs are the last part of the URL on `bolig.sit.no`. For example:

- `https://bolig.sit.no/en/unit/ma34-11/` → `MA34-11`
- `https://bolig.sit.no/en/unit/pk04-51/` → `PK04-51`

## Usage

### Test your alerting

Before running the monitor, verify that alerts actually reach your phone:

```bash
npm run test-alert
```

This sends a test Pushover notification (and SMS if Twilio is configured). You should receive it on your iPhone, respecting your current silent/Do Not Disturb settings.

### Run the monitor

```bash
npm start
```

You'll see output like:

```
=== Sit Bolig Monitor ===
Locations: Trondheim
Residence categories: 1-roms, 2-roms, 3-roms, 4-roms, 5-roms, 2rompar
Poll interval: 60s
Alert cooldown: 30min
Pushover: enabled
Twilio: disabled
=========================

[2026-05-13T12:00:00.000Z] Checking availability...
  No matching units available
```

When a unit becomes available it appears in the output and triggers an alert:

```
[2026-05-13T12:01:00.000Z] Checking availability...
  MA34-11: AVAILABLE (from 2026-07-06)
```

### Development mode (auto-restart on file changes)

```bash
npm run dev
```

## Hosting on a VPS (Hetzner or similar)

### 1. Install Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

### 2. Install PM2

PM2 keeps the process running and restarts it on crash or server reboot.

```bash
sudo npm install -g pm2
```

### 3. Deploy

```bash
git clone <repo-url> /opt/sit-apartment-monitor
cd /opt/sit-apartment-monitor
npm ci --production
cp .env.example .env
# Edit .env with your real credentials
nano .env
```

### 4. Start with PM2

```bash
pm2 start src/index.js --name sit-apartment-monitor
pm2 save
pm2 startup
```

The `pm2 startup` command prints a command to run — copy/paste it to make PM2 start on boot.

### 5. Useful PM2 commands

```bash
pm2 status              # Check if running
pm2 logs sit-apartment-monitor       # Tail logs
pm2 restart sit-apartment-monitor    # Restart after config change
pm2 stop sit-apartment-monitor       # Stop the monitor
pm2 delete sit-apartment-monitor     # Remove from PM2
```

### 6. Log rotation

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

## Updating

```bash
cd /opt/sit-apartment-monitor
git pull
npm ci --production
pm2 restart sit-apartment-monitor
```

If you changed `.env` settings:

```bash
nano .env
pm2 restart sit-apartment-monitor
```

## How alerts behave

- **On first availability**: Pushover notification fires immediately at normal priority (respects silent mode and Do Not Disturb), with a tap-through booking link
- **While still available**: Re-alerts every `ALERT_COOLDOWN_MINUTES` (default 30 min) in case you missed the first one
- **When unit goes unavailable**: Alert state resets so the next availability triggers a fresh alert
- **If the API is down**: Logs an error and continues polling — never crashes
