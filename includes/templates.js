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



const { mainbanner } = require('./banner');
const { RED , RESET } = require('./const');
const fs = require("fs");
const path = require("path");
const os = require("os");
const readline = require("readline");
const { execSync } = require("child_process");
const { get } = require('http');

// Bundled templates ship with the project so it works out of the box.
const BUNDLED_TEMPLATES_DIR = path.join(__dirname, "..", "templates");

// Optional: point this at your own template repository via env var to sync
// additional templates into ~/xhijacking-templates.
const TEMPLATE_REPO = process.env.XHIJACKING_TEMPLATES_REPO || "";

function syncBundledTemplates(templatesPath) {
  if (!fs.existsSync(BUNDLED_TEMPLATES_DIR)) return;

  const entries = fs
    .readdirSync(BUNDLED_TEMPLATES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."));

  let copied = 0;
  for (const entry of entries) {
    const src = path.join(BUNDLED_TEMPLATES_DIR, entry.name);
    const dest = path.join(templatesPath, entry.name);
    if (!fs.existsSync(dest)) {
      fs.cpSync(src, dest, { recursive: true });
      copied++;
    }
  }

  if (copied > 0) {
    console.log(`[+] Added ${copied} bundled template(s) to ${templatesPath}`);
  }
}

function ensureTemplatesRepo() {
  const homeDir = os.homedir();
  const templatesPath = path.join(homeDir, "xhijacking-templates");
  const tempPath = path.join(homeDir, "xhijacking-templates-latest");

  fs.mkdirSync(templatesPath, { recursive: true });
  syncBundledTemplates(templatesPath);

  if (TEMPLATE_REPO) {
    console.log("\n[+] Fetching latest templates from custom repository...");

    if (fs.existsSync(tempPath)) {
      fs.rmSync(tempPath, { recursive: true, force: true });
    }

    execSync(`git clone ${TEMPLATE_REPO} ${tempPath}`, { stdio: "inherit" });

    fs.readdirSync(tempPath, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .forEach((entry) => {
        const src = path.join(tempPath, entry.name);
        const dest = path.join(templatesPath, entry.name);

        if (!fs.existsSync(dest)) {
          fs.cpSync(src, dest, { recursive: true });
          console.log(`[+] New template added: ${entry.name}`);
        } else {
          console.log(`[!] Skipped existing template: ${entry.name}`);
        }
      });

    fs.rmSync(tempPath, { recursive: true, force: true });
  }

  return templatesPath;
}

function getTemplates() {
  const templatesPath = ensureTemplatesRepo();

  return fs.readdirSync(templatesPath, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith(".")) // hides .git, .github, etc.
    .map(d => d.name);
}


function promptTemplateSelection(onSelect, onBack, onQuit) {
  const templates = getTemplates();
  const templatesPath = ensureTemplatesRepo();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  rl.question("👉 Select a template: ", (choice) => {
    choice = choice.trim().toLowerCase();

    if (choice === "x") {
      rl.close();
      return onBack && onBack();
    }

    if (choice === "0") {
      rl.close();
      return onQuit && onQuit();
    }

    const index = parseInt(choice, 10) - 1;

    if (isNaN(index) || !templates[index]) {
      console.log("\n❌ Invalid selection. Try again.\n");
      rl.close();
      return promptTemplateSelection(onSelect, onBack, onQuit);
    }

    const selectedTemplate = templates[index];
    const fullPath = require("path").join(templatesPath, selectedTemplate);

    rl.close();
    onSelect(fullPath, selectedTemplate);
  });
}




function showTemplateMenuAndSelect(rl) {
  const templates = getTemplates();

  console.clear();
  mainbanner("v2.0");

  const labels = templates.concat(["❌ Previous Menu", "❌ Quit"]);
  const maxLen = Math.max(...labels.map(t => t.length), "Templates".length);
  const colWidth = maxLen + 2;

  const top = `┏━━━━━┳${"━".repeat(colWidth + 2)}┓`;
  const head = `┃ No. ┃ ${"Templates".padEnd(colWidth)} ┃`;
  const mid = `┡━━━━━╇${"━".repeat(colWidth + 2)}┩`;
  const bot = `└─────┴${"─".repeat(colWidth + 2)}┘`;

  console.log(`\n       ${RED}Select Template${RESET}`);
  console.log(top);
  console.log(head);
  console.log(mid);

  templates.forEach((tpl, i) => {
    const name = tpl.padEnd(colWidth);
    console.log(`│ ${RED}${String(i + 1).padEnd(3)}${RESET} │ ${name} │`);
  });

  console.log(`│ ${RED}x  ${RESET} │ ${"Previous Menu".padEnd(colWidth)} │`);
  console.log(`│ ${RED}0  ${RESET} │ ${"❌ Quit".padEnd(colWidth)}│`);
  console.log(bot);

  return new Promise((resolve) => {
    rl.question("\n👉 Select a template: ", (choice) => {
      choice = choice.trim().toLowerCase();

      if (choice === "x") return resolve({ action: "back" });
      if (choice === "0") process.exit(0);

      const index = parseInt(choice, 10) - 1;

      if (!templates[index]) {
        console.log("\n❌ Invalid selection. Try again.");
        return resolve({ action: "retry" });
      }

      const fullPath = path.join(ensureTemplatesRepo(), templates[index]);

      resolve({
        action: "select",
        name: templates[index],
        path: fullPath
      });
    });
  });
}





module.exports = {
  getTemplates,
  showTemplateMenuAndSelect,
  promptTemplateSelection,
  ensureTemplatesRepo
};
