// Fix admin password — regenerate salt and hash with Node.js
require('dotenv').config();
const pool = require('./config/db');
const crypto = require('crypto');

function hashPassword(password, salt) {
  return crypto.createHash('sha256').update(password + salt).digest('hex');
}

async function main() {
  const conn = await pool.getConnection();
  try {
    // Fix admin account
    const salt = crypto.randomUUID().replace(/-/g, '');
    const hash = hashPassword('admin', salt);
    await conn.query(
      'UPDATE admin SET password_hash = ?, salt = ? WHERE username = ?',
      [hash, salt, 'admin']
    );
    console.log('Admin "admin" password reset. New hash:', hash.substring(0, 16) + '...');
    console.log('You can now login with: admin / admin');

    // Check other admins/users for missing salts
    const [noSaltAdmins] = await conn.query(
      "SELECT username FROM admin WHERE salt IS NULL OR salt = ''"
    );
    const [noSaltUsers] = await conn.query(
      "SELECT username FROM users WHERE salt IS NULL OR salt = ''"
    );
    if (noSaltAdmins.length > 0) {
      console.log('\nOther admins without salt:', noSaltAdmins.map(r => r.username));
    }
    if (noSaltUsers.length > 0) {
      console.log('Users without salt:', noSaltUsers.map(r => r.username));
    }

    conn.release();
    console.log('\nDone.');
  } catch (err) {
    console.error('Error:', err);
  }
}

main().then(() => process.exit(0));
