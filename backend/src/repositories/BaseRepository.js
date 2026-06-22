import { pool } from '../db/pool.js';

/**
 * BaseRepository is the ONLY gateway to the database for tenant-owned data.
 *
 * It is constructed per-request with the tenantId taken from req.context
 * (which only the authenticate middleware can set, from a verified JWT).
 * Every helper it exposes injects `tenant_id = $tenant` into the query, so
 * there is no method on a repository that can read or write another tenant's
 * rows — tenant scoping is structural, not a check a route might forget.
 *
 * Route handlers never import `pool`; they only ever hold a repository bound
 * to their own tenant. That is what makes cross-tenant leakage impossible.
 */
export class BaseRepository {
  #tenantId;
  #table;

  constructor(tenantId, table) {
    if (tenantId == null) {
      throw new Error('BaseRepository requires a tenantId — refusing un-scoped access');
    }
    this.#tenantId = tenantId;
    this.#table = table;
  }

  get tenantId() {
    return this.#tenantId;
  }

  // Return all rows for this tenant, optional ORDER BY (column name allow-listed
  // by the caller — never user input).
  async findAllScoped({ orderBy } = {}) {
    const order = orderBy ? ` ORDER BY ${orderBy}` : '';
    const { rows } = await pool.query(
      `SELECT * FROM ${this.#table} WHERE tenant_id = $1${order}`,
      [this.#tenantId]
    );
    return rows;
  }

  // Look up a single row BY ID AND TENANT. A row owned by another tenant
  // simply isn't found — the cross-tenant 403 falls out of this for free.
  async findByIdScoped(id) {
    const { rows } = await pool.query(
      `SELECT * FROM ${this.#table} WHERE id = $1 AND tenant_id = $2`,
      [id, this.#tenantId]
    );
    return rows[0] ?? null;
  }

  // Insert always stamps the bound tenant_id; callers cannot override it.
  async insertScoped(columns, values) {
    const cols = ['tenant_id', ...columns];
    const params = [this.#tenantId, ...values];
    const placeholders = params.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await pool.query(
      `INSERT INTO ${this.#table} (${cols.join(', ')})
       VALUES (${placeholders}) RETURNING *`,
      params
    );
    return rows[0];
  }

  // Delete is also tenant-scoped: returns the deleted row, or null if the id
  // did not belong to this tenant (so the caller can return 404/403).
  async deleteByIdScoped(id) {
    const { rows } = await pool.query(
      `DELETE FROM ${this.#table} WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [id, this.#tenantId]
    );
    return rows[0] ?? null;
  }
}
