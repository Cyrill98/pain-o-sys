# Hosting on a Raspberry Pi

This runs the whole app on a Pi with `docker-compose.pi.yml`: the app, PostgreSQL and a Cloudflare Tunnel. The tunnel gives a public HTTPS address without opening any port on your router.

## What you need

- A Raspberry Pi 4 or 5. 4 GB of RAM or more is recommended, mainly for building the image.
- Raspberry Pi OS **64-bit** (`uname -m` prints `aarch64`).
- Preferably a USB SSD. A database and photos can wear out an SD card.
- A Cloudflare account and a **domain that uses Cloudflare's DNS**.

## 1. Install Docker

Follow Docker's [instructions for Debian](https://docs.docker.com/engine/install/debian/), which apply to 64-bit Raspberry Pi OS. Then let your user run Docker, and log out and in again:

```bash
sudo usermod -aG docker $USER
```

Note that members of the `docker` group effectively have root access.

## 2. Get the code

```bash
git clone https://github.com/Cyrill98/pain-o-sys.git painting-system
cd painting-system
cp .env.pi.example .env.pi
chmod 600 .env.pi
```

## 3. Create the Cloudflare pieces

1. **Turnstile:** add a widget for your domain. Copy the site key and secret key.
2. **Tunnel:** in the Cloudflare dashboard create a tunnel and copy its **token** (the long value in the `cloudflared` command it shows; you don't need to run that command).
3. In the tunnel, add a **public hostname**: your domain, service type **HTTP**, URL `app:3000`.

## 4. Fill in `.env.pi`

Set `SITE_URL`, both Turnstile keys and `TUNNEL_TOKEN`. Generate `DB_PASSWORD` and `SESSION_SECRET` with:

```bash
openssl rand -hex 32
```

`SITE_URL` must be exactly the address visitors use, or sending a request fails.

## 5. Start

```bash
docker compose -f docker-compose.pi.yml --env-file .env.pi up -d --build
```

The first build takes a while and downloads the wall-selection model files. Check it:

```bash
docker compose -f docker-compose.pi.yml --env-file .env.pi ps
```

```bash
curl -s http://localhost:3000/api/health
```

Then create the admin account (it asks for a password):

```bash
docker compose -f docker-compose.pi.yml --env-file .env.pi exec app node apps/api/dist/create-admin.js --email you@example.com --name "Your name"
```

Sign in at `https://<your domain>/en/admin/login`, set the WhatsApp number and add colors. Then run the checks in [DEPLOY.md, step 6](DEPLOY.md#6-check-that-it-works).

The containers restart by themselves after a reboot or power cut.

## 6. Back up

```bash
scripts/pi-backup.sh /path/to/usb-drive/painting-backups
```

A backup on the same disk as the app is lost with that disk, so use another drive or copy the folder to another machine. To run it every night at 02:00, add this with `crontab -e` (use your own paths):

```
0 2 * * * /home/pi/painting-system/scripts/pi-backup.sh /mnt/backup/painting >> /home/pi/painting-backup.log 2>&1
```

If the backup drive isn't mounted, the script writes to the empty mount folder on the Pi's own disk, so check now and then that new backups appear on the drive.

Backups hold client details and photos. They are removed after 14 days (`KEEP_DAYS`), so a request deleted in the app can remain in a backup until then. Mention this in the privacy notice.

To restore (this replaces all current data):

```bash
scripts/pi-restore.sh /path/to/painting-backups/painting-YYYYMMDD-HHMMSS
```

Try a restore once before you rely on the backups. Keep a copy of `.env.pi` somewhere safe too: it is not part of the backup.

## 7. Update

```bash
git pull
```

```bash
docker compose -f docker-compose.pi.yml --env-file .env.pi up -d --build
```

Database changes apply automatically on start and are not undone by going back to older code, so back up first. Also keep the system updated with `sudo apt update && sudo apt full-upgrade`.

## If something is wrong

```bash
docker compose -f docker-compose.pi.yml --env-file .env.pi logs --tail 100 app tunnel
```
