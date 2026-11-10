import { rmSync } from "node:fs";
import path from "node:path";

import { E2E_PREFIX, psql } from "./helpers";

const STORAGE_DIR = path.resolve(__dirname, "../../charikaIA/storage");

/**
 * Delete everything created by the e2e tests: uploaded files on disk, the
 * organizations they belong to (memberships, invitations and document rows
 * cascade), then the accounts (tokens cascade).
 */
export default function globalTeardown() {
  const e2eOrgs = `SELECT m.organization_id FROM memberships m JOIN users u ON u.id = m.user_id WHERE u.email LIKE '${E2E_PREFIX}%'`;

  // Files first: once the rows are gone we no longer know which folders are ours.
  const orgIds = psql(`SELECT DISTINCT organization_id FROM (${e2eOrgs}) AS o`)
    .split("\n")
    .filter((id) => /^[0-9a-f-]{36}$/.test(id));
  for (const id of orgIds)
    rmSync(path.join(STORAGE_DIR, id), { recursive: true, force: true });

  const left = psql(
    `DELETE FROM billing_events WHERE organization_id IN (${e2eOrgs}); ` +
      `DELETE FROM organizations WHERE id IN (${e2eOrgs}); ` +
      `DELETE FROM outgoing_emails WHERE to_email LIKE '${E2E_PREFIX}%'; ` +
      `DELETE FROM users WHERE email LIKE '${E2E_PREFIX}%'; ` +
      `SELECT count(*) FROM users WHERE email LIKE '${E2E_PREFIX}%'`,
  );
  // Test emails caught by Mailpit (local only).
  void fetch(
    `http://127.0.0.1:8025/api/v1/search?query=${encodeURIComponent(`to:${E2E_PREFIX}`)}`,
    { method: "DELETE" },
  ).catch(() => undefined);
  console.log(
    `\n[teardown] e2e accounts remaining: ${left.split("\n").at(-1)}, file folders removed: ${orgIds.length}`,
  );
}
