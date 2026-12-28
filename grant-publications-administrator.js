/* One-time, operator-run bootstrap. Never expose this as an HTTP endpoint. */
const { Pool } = require('pg');

async function main() {
  const phone = process.env.ADMIN_BOOTSTRAP_PHONE;
  const connectionString = process.env.DATABASE_URL;
  if (!phone || !/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error('Set ADMIN_BOOTSTRAP_PHONE to the verified E.164 phone number of the intended administrator.');
  if (!connectionString) throw new Error('DATABASE_URL is required.');

  const pool = new Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 10000,
    ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: true },
    application_name: 'pathfinder-admin-bootstrap',
  });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const user = await client.query(
      `SELECT u.id
         FROM identity.users u
         JOIN identity.user_contacts c ON c.user_id = u.id
        WHERE c.contact_type = 'phone'
          AND c.normalized_value = $1
          AND c.verified_at IS NOT NULL
          AND u.status = 'active'
        LIMIT 2`,
      [phone],
    );
    if (user.rowCount !== 1) throw new Error('No unique active account with a verified matching phone was found. No role was assigned.');
    const role = await client.query(
      `SELECT r.id
         FROM identity.roles r
         JOIN identity.role_permissions rp ON rp.role_id = r.id
         JOIN identity.permissions p ON p.id = rp.permission_id
        WHERE r.role_key = 'administrator'
          AND p.permission_key = 'publications.manage'
        LIMIT 1`,
    );
    if (!role.rowCount) throw new Error('Administrator capability is not seeded. Apply the administrator migration first.');
    await client.query(
      `INSERT INTO identity.user_roles(user_id, role_id, assigned_by)
       VALUES ($1, $2, NULL)
       ON CONFLICT (user_id, role_id) DO UPDATE SET expires_at = NULL`,
      [user.rows[0].id, role.rows[0].id],
    );
    await client.query('COMMIT');
    console.log('Administrator role assigned to the verified active account.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error.message || 'Administrator bootstrap failed.');
  process.exitCode = 1;
});
