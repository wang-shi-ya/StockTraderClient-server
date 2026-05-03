const crypto = require('crypto');

function hashPassword(password, salt) {
  const hash = crypto.createHash('sha256');
  hash.update(password + salt);
  return hash.digest('hex');
}

function generateSalt() {
  return crypto.randomUUID().replace(/-/g, '');
}

function verifyPassword(password, salt, storedHash) {
  const candidate = hashPassword(password, salt);
  return candidate === storedHash;
}

module.exports = { hashPassword, generateSalt, verifyPassword };
