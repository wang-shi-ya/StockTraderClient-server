require('dotenv').config();
const crypto = require('crypto');

function hashPassword(password, salt) {
  return crypto.createHash('sha256').update(password + salt).digest('hex');
}

// Test: SHA256("admin" + salt) for the admin account
const adminSalt = '81610f7e-2698-4679-aa7e-d36210bb5fff';
const storedHash = '16e35d2e17904d9f'; // first 16 chars from the output
const testHash = hashPassword('admin', adminSalt);

console.log('Admin salt:', adminSalt);
console.log('SHA256("admin" + salt) =', testHash);
console.log('Expected (first 16):', storedHash + '...');
console.log('Match:', testHash.startsWith(storedHash));

// Also test user www
const userSalt = '2f38f5af-a850-47bd-9735-c7738179e76b';
const userHash = hashPassword('www', userSalt);
console.log('\nUser "www" salt:', userSalt);
console.log('SHA256("www" + salt) =', userHash);
console.log('Expected (first 16): b6fc394fba8f1189...');
console.log('Match:', userHash.startsWith('b6fc394fba8f1189'));
