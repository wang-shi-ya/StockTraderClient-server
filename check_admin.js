require('dotenv').config();
const pool = require('./config/db');

async function main() {
  const conn = await pool.getConnection();
  try {
    // Check table structure
    const [cols] = await conn.query('SHOW COLUMNS FROM admin');
    console.log('=== admin table schema ===');
    cols.forEach(c => console.log(`  ${c.Field}  ${c.Type}  ${c.Null}  Default:${c.Default}`));

    // Check ALL admins
    const [admins] = await conn.query('SELECT id, username, password_hash, salt, status FROM admin');
    console.log('\n=== All admins ===');
    admins.forEach(a => {
      console.log(`  id=${a.id}  username="${a.username}"  hash=${(a.password_hash||'').substring(0,16)}...  salt="${a.salt}"  status="${a.status}"`);
    });

    conn.release();
  } catch (err) {
    console.error(err);
  }
}

main().then(() => process.exit(0));
