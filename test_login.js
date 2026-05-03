// Quick diagnostic: test DB connection and login
require('dotenv').config();
const pool = require('./config/db');
const { verifyPassword } = require('./utils/password');

async function main() {
  console.log('=== Testing DB connection ===');
  try {
    const conn = await pool.getConnection();
    console.log('DB connection: OK');

    // Check users table
    const [users] = await conn.query('SELECT COUNT(*) as cnt FROM users');
    console.log('Users in DB:', users[0].cnt);

    // Check admin table
    const [admins] = await conn.query('SELECT COUNT(*) as cnt FROM admin');
    console.log('Admins in DB:', admins[0].cnt);

    // If users exist, test password hashing
    if (users[0].cnt > 0) {
      const [sample] = await conn.query(
        'SELECT username, password_hash, salt FROM users LIMIT 1'
      );
      const u = sample[0];
      console.log('\nSample user:', u.username);
      console.log('  hash:', u.password_hash?.substring(0, 16) + '...');
      console.log('  salt:', u.salt);
      console.log('  salt length:', (u.salt || '').length);

      // Test: SHA256("test" + salt)
      const crypto = require('crypto');
      const testHash = crypto.createHash('sha256').update('test' + (u.salt || '')).digest('hex');
      console.log('  SHA256("test" + salt) =', testHash.substring(0, 16) + '...');
    }

    if (admins[0].cnt > 0) {
      const [sample] = await conn.query(
        'SELECT username, password_hash, salt FROM admin LIMIT 1'
      );
      const a = sample[0];
      console.log('\nSample admin:', a.username);
      console.log('  hash:', a.password_hash?.substring(0, 16) + '...');
      console.log('  salt:', a.salt);
      console.log('  salt length:', (a.salt || '').length);
    }

    conn.release();
  } catch (err) {
    console.error('DB connection FAILED:', err.message);
  }
}

main().then(() => process.exit(0));
