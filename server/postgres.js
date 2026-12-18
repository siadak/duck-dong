import pg from "pg";
import { INITIAL_ELO } from "../public/shared/config.js";
import { memory } from "./memory.js";
export async function database(url = process.env.DATABASE_URL) {
  if (!url) {
    console.warn("Brak DATABASE_URL. Profile i mecze znikną po restarcie.");
    return memory();
  }
  const uri = new URL(url);
  // Keep certificate verification enabled even for URLs with sslmode=require.
  for (const key of ["sslmode", "ssl", "sslrootcert", "sslcert", "sslkey"])
    uri.searchParams.delete(key);
  return postgres(
    new pg.Pool({
      connectionString: uri.href,
      ssl: { rejectUnauthorized: true },
    }),
  );
}
export async function postgres(pool) {
  await pool.query(`
 CREATE TABLE IF NOT EXISTS players(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nick text NOT NULL,nick_lower text NOT NULL UNIQUE,
 pin_hash text NOT NULL,avatar jsonb NOT NULL DEFAULT '{}',elo integer NOT NULL DEFAULT ${INITIAL_ELO},
 wins integer NOT NULL DEFAULT 0, losses integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS sessions(token text PRIMARY KEY,player_id uuid NOT NULL REFERENCES players,created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS matches(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),mode text NOT NULL CHECK(mode IN ('pvp','bot')),
 player1_id uuid NOT NULL REFERENCES players,player2_id uuid REFERENCES players,bot_level text,
 score1 integer NOT NULL,score2 integer NOT NULL,winner integer NOT NULL CHECK(winner IN (0,1)),
 elo_change integer NOT NULL,settings jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
 CREATE INDEX IF NOT EXISTS matches_left ON matches(player1_id,created_at DESC);
 CREATE INDEX IF NOT EXISTS matches_right ON matches(player2_id,created_at DESC);
 `);
  const one = async (sql, ...values) => (await pool.query(sql, values)).rows[0];
  return {
    avatar: (p, a) => one("update players set avatar=$2 where id=$1", p.id, a),
    register: (nick, key, hash) =>
      one(
        "insert into players(nick,nick_lower,pin_hash) values($1,$2,$3) on conflict do nothing returning *",
        nick,
        key,
        hash,
      ),
    find: (key) => one("select * from players where nick_lower=$1", key),
    session: (token, p) =>
      one("insert into sessions(token,player_id) values($1,$2)", token, p.id),
    resolve: (token) =>
      one(
        "select p.* from players p join sessions s on p.id=s.player_id where s.token=$1",
        token,
      ),
    logout: (token) => one("delete from sessions where token=$1", token),
    close: () => pool.end(),
  };
}
