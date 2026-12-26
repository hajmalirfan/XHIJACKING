#!/usr/bin/env node
/**
 * Xhijacking - Camera Awareness & Security Training Toolkit (CLI)
 * ---------------------------------------------------------------
 *
 * Author      : M. Hajmal Irfan (https://github.com/hajmalirfan)
 * GitHub      : https://github.com/hajmalirfan/XHIJACKING
 * Project     : xhijacking - A CLI framework for camera security awareness, phishing simulation, and cybersecurity training labs.
 *
 * License     : Open-source — strictly for educational, awareness, and authorized security training purposes ONLY.
 *
 * Note to Users:
 * --------------
 * 🔐 This tool is intended solely for educational use, security awareness programs, and authorized red-team / lab environments.
 * 🚫 Unauthorized use of this tool against individuals, devices, or networks without explicit permission is illegal and unethical.
 * ❗ If you use or modify this code, PLEASE GIVE PROPER CREDIT to the original author and repository.
 *
 * Warning to Code Thieves:
 * ------------------------
 * ❌ Removing this header or claiming this project as your own without credit is unethical and violates open-source community principles.
 * 🧠 Writing your own code earns respect. Copy-pasting without attribution does not.
 * ✅ Be an ethical hacker. Respect developers' efforts and give credit where it’s due.
 */

const { phishingServer  } = require('./server');
const { createAttack,getAttacks,getChatId  } = require("./dbgateway");
const { randomUUID } = require("crypto");
const { showTemplateMenuAndSelect,ensureTemplatesRepo  } = require('./templates');
const {sleep,RED,ORANGE,RESET,startLoader } = require('./const');
const { mainbanner } = require('./banner');
const { spawn } = require("child_process");


async function createattack(name, rl,mainMenu) {
  const uuid = randomUUID();
  const now = new Date();

  const result = await showTemplateMenuAndSelect(rl);

  if (result.action === "select") {
    const currentDateTime = 
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ` +
    `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
    await createAttack({
        uuid,
        datetime: currentDateTime,
        name,
        template: result.name
        });
    
    
    const stop = startLoader("Starting server");
    let publicUrl = null;
    let tunnelProcess = null;
    try {
      const tunnel = await startCloudflareTunnel("http://localhost:8080");
      publicUrl = tunnel.url;
      tunnelProcess = tunnel.process;
    } catch (e) {
      console.error("Failed to start tunnel:", e.message);
    }
    stop(); 
    mainbanner();
    console.log(`\n[+] New Target Created: ${ORANGE}${name}${RESET}`);
    console.log(`[+] ${ORANGE}${name}${RESET} UUID: ${ORANGE}${uuid}${RESET}`);
    console.log(`[+] Template selected: ${ORANGE}${result.name}${RESET}`);
    console.log(`[+] Admin page URL: ${ORANGE}http://localhost:5000/${RESET}`);
    console.log(`[+] Xhijacking server running at: ${ORANGE}http://localhost:8080/?uuid=${uuid}${RESET}`);

    if (publicUrl) {
      console.log(`[+] Xhijacking server Target URL: ${ORANGE}${publicUrl}?uuid=${uuid}${RESET}`);
    }

    console.log(`[+] Serving files from: ${ORANGE}${result.path}${RESET}`);
    console.log(`[+] Created At: ${ORANGE}${currentDateTime}${RESET}`);

    const server = phishingServer(name,publicUrl,result.name,result.path, 8080, rl, mainMenu, tunnelProcess);
      
    
 
  }
  
  else {
    console.log("\n[!] Returning to previous menu...");
    if (typeof mainMenu === "function") mainMenu();
  }

}

async function resumeattack(name,template,uuid, currentDateTime,rl,mainMenu) {

    const templates = ensureTemplatesRepo();
    const stop = startLoader("Starting server");
    let publicUrl = null;
    let tunnelProcess = null;
    const finalpath = templates + "/" + template;
    console.log(finalpath);
    try {
      const tunnel = await startCloudflareTunnel("http://localhost:8080");
      publicUrl = tunnel.url;
      tunnelProcess = tunnel.process;
    } catch (e) {
      console.error("Failed to start tunnel:", e.message);
    }
    stop(); 
    mainbanner();
    console.log(`\n[+] New Target Created: ${ORANGE}${name}${RESET}`);
    console.log(`[+] ${ORANGE}${name}${RESET} UUID: ${ORANGE}${uuid}${RESET}`);
    console.log(`[+] Template selected: ${ORANGE}${template}${RESET}`);
    console.log(`[+] Admin page URL: ${ORANGE}http://localhost:5000${RESET}`);
    console.log(`[+] Xhijacking server running at: ${ORANGE}http://localhost:8080/?uuid=${uuid}${RESET}`);

    if (publicUrl) {
      console.log(`[+] Xhijacking server Target URL: ${ORANGE}${publicUrl}?uuid=${uuid}${RESET}`);
    }

    console.log(`[+] Serving files from: ${ORANGE}${finalpath}${RESET}`);
    console.log(`[+] Created At: ${ORANGE}${currentDateTime}${RESET}`);

    const server = phishingServer(name,publicUrl,template,finalpath, 8080, rl, mainMenu, tunnelProcess);
  
  }

function pad(str, width) {
  str = String(str ?? "");
  return str.length > width
    ? str.slice(0, width - 1) + "…"
    : str.padEnd(width, " ");
}

function showSelectTargetMenu(rl, onSelect, onBack) {
  const attacks = getAttacks();

  if (!attacks || attacks.length === 0) {
    console.log("\n[!] No existing targets found.\n");
    return onBack?.();
  }

  const COL_NO = 4;
  const COL_NAME = 15;
  const COL_UUID = 36;
  const COL_TEMPLATE = 19;
  const COL_DATE = 19;

  console.log(`\n${RED}     Select Existing Target\n${RESET}`);

  const top =
`${RESET}┏━━━━┳━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━━━┓
${RESET}┃ No ┃ Target Name    ┃ UUID                                 ┃ Template           ┃ Created At          ┃
${RESET}┡━━━━╇━━━━━━━━━━━━━━━━╇━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╇━━━━━━━━━━━━━━━━━━━━╇━━━━━━━━━━━━━━━━━━━━━┩`;

  console.log(top);

  attacks.forEach((atk, i) => {
    const no = pad(i + 1, COL_NO - 1);
    const name = pad(atk.name, COL_NAME);
    const uuid = pad(atk.uuid, COL_UUID);
    const template = pad(atk.template, COL_TEMPLATE);
    const date = pad(atk.datetime, COL_DATE);

    const row =
`${RESET}┃ ${RED}${no}${RESET}┃ ` +
`${ORANGE}${name}${RESET}┃ ` +
`${uuid} ┃ ` +
`${template}┃ ` +
`${date} ┃`;

    console.log(row);
  });

  const bottom =
`${RESET}└────┴────────────────┴──────────────────────────────────────┴────────────────────┴─────────────────────┘`;

  console.log(bottom);
  console.log(`${RESET}Enter target number (or 0 to go back):`);

  rl.question("👉 Select: ", (ans) => {
    const idx = parseInt(ans.trim(), 10);

    if (idx === 0) return onBack?.();

    if (Number.isNaN(idx) || idx < 1 || idx > attacks.length) {
      console.log("\n❌ Invalid selection.\n");
      return showSelectTargetMenu(rl, onSelect, onBack);
    }

    const selected = attacks[idx - 1];
    onSelect?.(selected);
  });
}



function findCloudflared() {
  const { execSync } = require("child_process");
  const fs = require("fs");
  const path = require("path");
  const os = require("os");

  // 1. Check if cloudflared is in PATH (cross-platform)
  const lookup = process.platform === "win32" ? "where cloudflared" : "command -v cloudflared";
  try {
    const found = execSync(lookup, { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim()
      .split(/\r?\n/)[0]
      .trim();
    if (found) return found;
  } catch (_) { /* not in PATH */ }

  // 2. Common Windows install locations
  const candidates = process.platform === "win32"
    ? [
        "C:\\Program Files (x86)\\cloudflared\\cloudflared.exe",
        "C:\\Program Files\\cloudflared\\cloudflared.exe",
        "C:\\Program Files\\Cloudflare\\cloudflared\\cloudflared.exe",
        path.join(process.env.USERPROFILE || "", ".cloudflared", "cloudflared.exe")
      ]
    : [
        "/usr/bin/cloudflared",
        "/usr/local/bin/cloudflared",
        "/snap/bin/cloudflared",
        path.join(os.homedir(), ".local", "bin", "cloudflared"),
        path.join(os.homedir(), ".cloudflared", "cloudflared")
      ];

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }

  return null;
}

const CLOUDFLARED_INSTALL_HINT =
  "cloudflared is not installed. On Debian/Kali: curl -L -o cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb && sudo dpkg -i cloudflared.deb (other platforms: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)";

function startCloudflareTunnel(localUrl = "http://localhost:8080") {
  return new Promise((resolve, reject) => {
    const cfPath = findCloudflared();

    if (!cfPath) {
      reject(new Error(CLOUDFLARED_INSTALL_HINT));
      return;
    }

    const cf = spawn(cfPath, ["tunnel", "--url", localUrl], {
      stdio: ["ignore", "pipe", "pipe"]
    });

    let resolved = false;
    let timeoutId = null;
    let stopping = false;

    const clearTimer = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const stopProcess = () => {
      stopping = true;
      if (cf && !cf.killed && cf.exitCode === null) {
        cf.kill("SIGINT");
      }
    };

    const onData = (data) => {
      const text = data.toString();

      // Match trycloudflare and other cloudflared tunnel URLs
      const match = text.match(/https:\/\/[^\s|]+\.(trycloudflare\.com|cfargotunnel\.com)/);
      if (match && !resolved) {
        resolved = true;
        // Keep cloudflared running: the tunnel is only usable while this
        // process stays alive. The caller stops it when the server stops.
        clearTimer();
        resolve({ url: match[0], process: cf });
      }
    };

    cf.stdout.on("data", onData);
    cf.stderr.on("data", onData); // some versions print URL to stderr

    cf.on("error", (err) => {
      stopProcess();
      if (!resolved) {
        resolved = true;
        clearTimer();
        if (err.code === "ENOENT") {
          reject(new Error(CLOUDFLARED_INSTALL_HINT));
        } else {
          reject(new Error(`cloudflared failed to start: ${err.message}`));
        }
      }
    });

    cf.on("close", (code) => {
      if (!resolved) {
        resolved = true;
        clearTimer();
        reject(new Error(`cloudflared exited unexpectedly with code ${code}`));
      } else if (!stopping) {
        console.log(`\n[!] Cloudflare tunnel closed unexpectedly (code ${code}). The public link is no longer reachable.`);
      }
    });

    // 30 second timeout so the tool doesn't hang forever
    timeoutId = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        stopProcess();
        reject(new Error("cloudflared tunnel timeout: no public URL received within 30 seconds"));
      }
    }, 30000);

    process.on("SIGINT", () => {
      stopProcess();
      process.exit(0);
    });
  });
}



module.exports = { createattack ,showSelectTargetMenu,resumeattack,startCloudflareTunnel};
