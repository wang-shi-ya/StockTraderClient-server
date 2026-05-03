require('dotenv').config();
const pool = require('./config/db');
const { hashPassword, verifyPassword } = require('./utils/password');

async function main() {
  const conn = await pool.getConnection();
  try {
    // Exactly the same query as adminService.login
    const [rows] = await conn.query(
      'SELECT password_hash, COALESCE(salt, ""), status, real_name FROM admin WHERE username = ?',
      ['admin']
    );

    if (rows.length === 0) {
      console.log('ERROR: admin user not found!');
      return;
    }

    const admin = rows[0];
    console.log('password_hash:', admin.password_hash);
    console.log('salt column raw:', JSON.stringify(admin.salt));
    console.log('COALESCE result:', JSON.stringify(admin['COALESCE(salt, "")']));

    // Note: mysql2 returns COALESCE(salt, "") with that key name
    const salt = admin.salt || '';
    console.log('\nsalt (after || ""):', JSON.stringify(salt));
    console.log('salt length:', salt.length);

    const storedHash = admin.password_hash;
    const computedHash = hashPassword('admin', salt);
    console.log('\nstoredHash:  ', storedHash);
    console.log('computedHash:', computedHash);
    console.log('match:', storedHash === computedHash);

    // Try with the actual salt from admin table
    const [rawAdmin] = await conn.query('SELECT salt FROM admin WHERE username = ?', ['admin']);
    console.log('\nRaw salt from DB:', JSON.stringify(rawAdmin[0].salt));

    // Compute with raw salt
    if (rawAdmin[0].salt) {
      const rawHash = hashPassword('admin', rawAdmin[0].salt);
      console.log('Hash with raw salt:', rawHash);
      console.log('Matches stored:', rawHash === storedHash);
    }

    conn.release();
  } catch (err) {
    console.error(err);
  }
}

main().then(() => process.exit(0));
