#!/usr/bin/env node
/**
 * Location Share Demo (Consent-Based) - Xhijacking training module
 * --------------------------------------------------------------
 * Author      : M. Hajmal Irfan (https://github.com/hajmalirfan)
 * A privacy-by-design demonstration for security awareness labs.
 *
 * How it works:
 *  - The share page asks for the visitor's explicit consent before touching
 *    the browser Geolocation API. Nothing is requested or sent on page load.
 *  - Only after the visitor ticks the consent box and clicks "Allow" are the
 *    latitude/longitude/accuracy shared, once, with the local demo dashboard.
 *  - The visitor can revoke their share at any time; revoked entries are
 *    removed from the dashboard immediately.
 *  - No IP address, user-agent, camera, microphone, or device identifiers are
 *    collected or stored.
 *
 * This module is intentionally separate from the phishing simulation flow and
 * is meant for authorized, consent-based awareness demonstrations only.
 */

const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { RED, ORANGE, CYAN, RESET, startLoader } = require("./const");

const PUBLIC_DIR = path.join(__dirname, "location-share");
const DB_DIR = path.join(process.cwd(), "db");
const SHARES_DB = path.join(DB_DIR, "location-shares.json");
const LEAFLET_DIR = path.join(process.cwd(), "node_modules", "leaflet", "dist");
const DEFAULT_PORT = Number(process.env.LOCATION_DEMO_PORT) || 8090;

// ---------------------------------------------------------------------------
// Storage helpers
// ---------------------------------------------------------------------------

function ensureShareDb() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(SHARES_DB)) {
    fs.writeFileSync(SHARES_DB, JSON.stringify({ shares: [] }, null, 2));
  }
}

function readShares() {
  try {
    if (!fs.existsSync(SHARES_DB)) return [];
    const parsed = JSON.parse(fs.readFileSync(SHARES_DB, "utf8"));
    return Array.isArray(parsed.shares) ? parsed.shares : [];
  } catch (_) {
    return [];
  }
}

function writeShares(shares) {
  ensureShareDb();
  fs.writeFileSync(SHARES_DB, JSON.stringify({ shares }, null, 2));
}

function publicView(share) {
  return {
    id: share.id,
    label: share.label,
    lat: share.lat,
    lng: share.lng,
    accuracy: share.accuracy,
    sharedAt: share.sharedAt
  };
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

function startLocationShareServer(port = DEFAULT_PORT) {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));
  app.use(express.static(PUBLIC_DIR, { index: false }));

  // Serve Leaflet locally when installed so the demo also works offline.
  if (fs.existsSync(LEAFLET_DIR)) {
    app.use("/vendor/leaflet", express.static(LEAFLET_DIR));
  }

  // The admin dashboard and full feed must stay local: the tunnel is only for
  // the consent page. Cloudflared adds forwarding headers, so any request
  // carrying them is treated as remote.
  function localOnly(req, res, next) {
    const forwarded =
      req.headers["x-forwarded-for"] ||
      req.headers["cf-connecting-ip"] ||
      req.headers["x-real-ip"];
    const remote = req.socket.remoteAddress || "";
    const loopback =
      remote === "127.0.0.1" ||
      remote === "::1" ||
      remote === "::ffff:127.0.0.1";

    if (forwarded || !loopback) {
      return res.status(403).type("text/plain").send(
        "The demo dashboard and full location feed are only available from localhost for privacy. Open http://localhost:" +
          DEFAULT_PORT +
          "/dashboard on the admin machine."
      );
    }
    next();
  }

  app.get("/", (_req, res) => res.redirect("/share"));

  app.get("/share", (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "share.html"));
  });

  app.get("/dashboard", localOnly, (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "dashboard.html"));
  });

  // Explicit-consent submission endpoint.
  app.post("/api/consent", (req, res) => {
    const body = req.body || {};

    // Hard requirement: the client must send an explicit consent flag.
    if (body.consent !== true) {
      return res.status(400).json({
        error: "Explicit consent is required before a location can be shared."
      });
    }

    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const accuracy = Number(body.accuracy);

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return res.status(400).json({ error: "Invalid latitude." });
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      return res.status(400).json({ error: "Invalid longitude." });
    }
    if (!Number.isFinite(accuracy) || accuracy < 0) {
      return res.status(400).json({ error: "Invalid accuracy value." });
    }

    const label =
      typeof body.label === "string" && body.label.trim()
        ? body.label.trim().slice(0, 80)
        : "Demo participant";

    const share = {
      id: crypto.randomUUID(),
      label,
      lat,
      lng,
      accuracy: Math.round(accuracy),
      sharedAt: new Date().toISOString(),
      consent: true,
      revokedAt: null
    };

    const shares = readShares();
    shares.push(share);
    writeShares(shares);

    console.log(
      `\n[+] Consented location shared: ${ORANGE}${label}${RESET} ` +
        `(${lat.toFixed(5)}, ${lng.toFixed(5)})`
    );

    res.status(201).json({ success: true, share: publicView(share) });
  });

  // Dashboard feed: only non-revoked, explicitly consented shares.
  app.get("/api/locations", localOnly, (_req, res) => {
    const locations = readShares()
      .filter((s) => s.consent === true && !s.revokedAt)
      .sort((a, b) => new Date(b.sharedAt) - new Date(a.sharedAt))
      .map(publicView);

    res.json({ count: locations.length, locations });
  });

  // Lets a sharer check only their own share id (used to restore the revoke
  // button after a page reload) without exposing the full feed.
  app.get("/api/share/:id", (req, res) => {
    const share = readShares().find((s) => s.id === req.params.id);
    if (!share || share.revokedAt) {
      return res.json({ active: false });
    }
    res.json({ active: true, share: publicView(share) });
  });

  // Revocation endpoint: the sharer can withdraw their location.
  app.post("/api/revoke", (req, res) => {
    const { id } = req.body || {};
    if (!id || typeof id !== "string") {
      return res.status(400).json({ error: "Share id is required." });
    }

    const shares = readShares();
    const share = shares.find((s) => s.id === id);
    if (!share) {
      return res.status(404).json({ error: "Share not found." });
    }

    if (!share.revokedAt) {
      share.revokedAt = new Date().toISOString();
      writeShares(shares);
      console.log(`[!] Share revoked: ${ORANGE}${share.label}${RESET}`);
    }

    res.json({ success: true, id });
  });

  ensureShareDb();

  const server = app.listen(port, () => {
    console.log(`[✓] Location share demo running on port ${port}`);
  });

  return server;
}

// ---------------------------------------------------------------------------
// CLI flow
// ---------------------------------------------------------------------------

function startLocationShareDemo(rl, onReturnToMenu) {
  rl.question(
    "👉 Label for this share (leave empty for 'Demo participant'): ",
    async (answer) => {
      const label = (answer || "").trim() || "Demo participant";
      const port = DEFAULT_PORT;

      const server = startLocationShareServer(port);
      server.appLabel = label;

      let tunnelProcess = null;
      let publicUrl = null;

      try {
        // Loaded lazily so the main menu does not pay the cost when unused.
        const { startCloudflareTunnel } = require("./utils");
        const stopLoader = startLoader("Starting optional Cloudflare tunnel");
        try {
          const tunnel = await startCloudflareTunnel(
            `http://localhost:${port}`
          );
          publicUrl = tunnel.url;
          tunnelProcess = tunnel.process;
        } catch (e) {
          console.log(`\n[i] Cloudflare tunnel not started: ${e.message}`);
        } finally {
          stopLoader();
        }
      } catch (e) {
        console.log(`\n[i] Cloudflare tunnel unavailable: ${e.message}`);
      }

      console.log(`\n${CYAN}📍 Consent-Based Location Share Demo${RESET}`);
      const shareQuery = `?label=${encodeURIComponent(label)}`;
      console.log(
        `[+] Share page (send this link): ${ORANGE}${publicUrl || `http://localhost:${port}`}/share${shareQuery}${RESET}`
      );
      if (publicUrl) {
        console.log(
          `[+] Local share page: ${ORANGE}http://localhost:${port}/share${shareQuery}${RESET}`
        );
      }
      console.log(
        `[+] Admin dashboard:   ${ORANGE}http://localhost:${port}/dashboard${RESET} (localhost only)`
      );
      console.log(`[+] Share label:      ${ORANGE}${label}${RESET}`);
      console.log(
        `\n[i] The visitor must explicitly consent before any location is shared.`
      );
      console.log(
        `[i] Dashboard + full feed are restricted to localhost for privacy; the tunnel only serves the consent page.`
      );
      console.log(
        `[i] Browser geolocation needs a secure context: use localhost or the HTTPS tunnel link.`
      );
      console.log(`[i] Press 'x' + Enter to stop the demo server.\n`);

      const onLine = (input) => {
        if (String(input).trim().toLowerCase() !== "x") {
          console.log("[i] Demo server running. Press 'x' + Enter to stop.");
          return;
        }

        console.log("\n[!] Stopping location share demo...");

        if (tunnelProcess && !tunnelProcess.killed) {
          tunnelProcess.kill("SIGINT");
          console.log("[✓] Cloudflare tunnel stopped.");
        }

        rl.removeListener("line", onLine);

        server.close(() => {
          console.log("[✓] Location share demo stopped.\n");
          if (typeof onReturnToMenu === "function") onReturnToMenu();
        });
      };

      rl.on("line", onLine);
    }
  );
}

module.exports = {
  startLocationShareDemo,
  startLocationShareServer,
  SHARES_DB
};
