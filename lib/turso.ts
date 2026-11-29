import { createClient, type Client } from "@libsql/client/web";
let connection: Client | undefined;
export function tursoConnection(url: string, authToken: string) {
  return (connection ??= createClient({
    url: url.replace(/^turso:\/\//, "libsql://"),
    authToken,
  }));
}
export async function tursoOperation(
  db: Client,
  name: string,
  b: Record<string, unknown>,
) {
  switch (name) {
    case "fig_read": {
      const {
        rows: [r],
      } = await db.execute(
        "SELECT doc,rev,epoch,group_hash FROM fig_trip WHERE id=1",
      );
      if (!r) throw Error("Inicialize o banco Turso.");
      return {
        epoch: Number(r.epoch),
        rev: Number(r.rev),
        group_hash: r.group_hash,
        doc: r.doc === null ? null : JSON.parse(String(r.doc)),
      };
    }
    case "fig_save": {
      const guard = " WHERE id=1 AND rev=? AND epoch=?";
      const version = [Number(b.expected_rev), Number(b.expected_epoch)];
      const save = {
        sql: "UPDATE fig_trip SET doc=?, rev=rev+1, epoch=epoch+?" + guard,
        args: [JSON.stringify(b.new_doc), b.archive_old ? 1 : 0, ...version],
      };
      if (!b.archive_old) return (await db.execute(save)).rowsAffected === 1;
      const [, result] = await db.batch(
        [
          {
            sql:
              "INSERT INTO fig_archives(doc) SELECT COALESCE(doc,?) FROM fig_trip" +
              guard,
            args: [JSON.stringify(b.previous_defaults), ...version],
          },
          save,
        ],
        "write",
      );
      return result.rowsAffected === 1;
    }
    case "fig_rotate":
      return (
        (
          await db.execute({
            sql: "UPDATE fig_trip SET group_hash=?,epoch=epoch+1,rev=rev+1 WHERE id=1 AND epoch=?",
            args: [String(b.new_hash), Number(b.expected_epoch)],
          })
        ).rowsAffected === 1
      );
    case "fig_throttle": {
      const {
        rows: [r],
      } = await db.execute({
        sql: `INSERT INTO fig_attempts(bucket,started,attempts) VALUES(?,unixepoch(),1)
 ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN started<=unixepoch()-900 THEN 1 ELSE min(attempts+1,1000) END,
 started=CASE WHEN started<=unixepoch()-900 THEN unixepoch() ELSE started END RETURNING attempts`,
        args: [String(b.p_bucket)],
      });
      return Number(r.attempts) <= 12;
    }
    case "fig_login_success":
      await db.execute({
        sql: "UPDATE fig_attempts SET attempts=max(0,attempts-1) WHERE bucket=?",
        args: [String(b.p_bucket)],
      });
      return true;
    default:
      throw Error("Operação desconhecida.");
  }
}
