const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CONTRACTS_DIR = path.join(__dirname, '../contracts');
const LOCK_FILE = path.join(__dirname, '../contracts-lock.json');

function getHash(content) {
  // Normalize line endings to prevent hash mismatches between Windows/Linux
  const normalizedContent = content.replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(normalizedContent, 'utf8').digest('hex');
}

function getAllSolFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getAllSolFiles(filePath, fileList);
    } else if (filePath.endsWith('.sol')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

function run() {
  console.log("🔍 Checking smart contract immutability...");
  let lockData = {};
  if (fs.existsSync(LOCK_FILE)) {
    lockData = JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8'));
  }

  const solFiles = getAllSolFiles(CONTRACTS_DIR);
  let hasError = false;
  let hasNewFiles = false;

  for (const filePath of solFiles) {
    const relativePath = path.relative(CONTRACTS_DIR, filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    const hash = getHash(content);

    if (lockData[relativePath]) {
      if (lockData[relativePath] !== hash) {
        console.error(`\n🚨 ERROR: Contract immutability violation detected!`);
        console.error(`🚨 The file '${relativePath}' has been modified.`);
        console.error(`🚨 Smart contracts are immutable. You cannot change existing contracts.`);
        console.error(`🚨 If you need new logic, create a NEW .sol file instead.\n`);
        hasError = true;
      }
    } else {
      console.log(`✨ New contract detected: ${relativePath}`);
      lockData[relativePath] = hash;
      hasNewFiles = true;
    }
  }

  if (hasError) {
    console.error("❌ Deployment blocked due to contract modifications.");
    process.exit(1);
  }

  if (hasNewFiles || !fs.existsSync(LOCK_FILE)) {
    fs.writeFileSync(LOCK_FILE, JSON.stringify(lockData, null, 2));
    console.log(`🔒 contracts-lock.json updated with new file signatures.`);
  } else {
    console.log(`✅ Contract immutability check passed. No modifications to existing contracts.`);
  }
}

run();
