import { allIds, recipients } from "./fields.js";
import { schema, persist, save, loadSQL } from "./tournament/store.js";
import { randomUUID } from "node:crypto";
import { connectionError, retryConnection, logFailure } from "./connection.js";
import { elo } from "./results.js";
import { TOP, RECENT } from "../public/shared/config.js";
import pg from "pg";
import { INITIAL_ELO } from "../public/shared/config.js";
import { memory } from "./memory.js";
export async function database(url = process.env.DATABASE_URL) {
  if (!url) {
    console.warn("Brak DATABASE_URL. Profile i mecze znikną po restarcie.");
    console.log("UNLOCK_ALL_FIELDS_FOR: odblokowano boiska dla 0 kont");
    return memory();
  }
  const uri = new URL(url);
  // Keep certificate verification enabled even for URLs with sslmode=require.
  for (const key of ["sslmode", "ssl", "sslrootcert", "sslcert", "sslkey"])
    uri.searchParams.delete(key);
  return postgres(
    new pg.Pool({
      connectionString: uri.href,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: { rejectUnauthorized: true },
    }),
  );
}
export async function postgres(pool) {
  pool.on("error", (err) =>
    logFailure("Postgres: błąd bezczynnego połączenia", err),
  );
  const query = (...args) => retryConnection(() => pool.query(...args));
  await query(`
 CREATE TABLE IF NOT EXISTS players(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nick text NOT NULL,nick_lower text NOT NULL UNIQUE,
 pin_hash text NOT NULL,avatar jsonb NOT NULL DEFAULT '{}',elo integer NOT NULL DEFAULT ${INITIAL_ELO},
 wins integer NOT NULL DEFAULT 0, losses integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS sessions(token text PRIMARY KEY,player_id uuid NOT NULL REFERENCES players,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS king_matches(id uuid primary key,data jsonb not null,created_at timestamptz not null default now());
 CREATE TABLE IF NOT EXISTS king_ratings(pair text primary key,data jsonb not null);
CREATE TABLE IF NOT EXISTS training_attempts(id uuid primary key,owner text not null,nick text not null,score integer not null,speed integer not null,created_at timestamptz not null default now());
 CREATE TABLE IF NOT EXISTS app_migrations(id text PRIMARY KEY,done_at timestamptz DEFAULT now());
 CREATE INDEX IF NOT EXISTS training_owner ON training_attempts(owner,created_at desc);
CREATE TABLE IF NOT EXISTS doubles_matches(id uuid primary key,data jsonb not null,created_at timestamptz not null default now());
 CREATE TABLE IF NOT EXISTS doubles_pairs(pair text primary key,data jsonb not null);
 CREATE TABLE IF NOT EXISTS matches(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),mode text NOT NULL CHECK(mode IN ('pvp','bot')),
 player1_id uuid NOT NULL REFERENCES players,player2_id uuid REFERENCES players,bot_level text,
 score1 integer NOT NULL,score2 integer NOT NULL,winner integer NOT NULL CHECK(winner IN (0,1)),
 elo_change integer NOT NULL,settings jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
 alter table players add column if not exists field text not null default 'classic';
 alter table players add column if not exists free_field_claimed boolean not null default false;
 alter table players add column if not exists unlocked_fields jsonb not null default '[]';
 ${schema}
 CREATE INDEX IF NOT EXISTS matches_left ON matches(player1_id,created_at DESC);
 CREATE INDEX IF NOT EXISTS matches_right ON matches(player2_id,created_at DESC);
 `);
  // One atomic statement. Only the server that claimed the migration deletes attempts.
  await query(`WITH claimed AS (
    INSERT INTO app_migrations(id) VALUES ('reset-training-2026-12')
    ON CONFLICT (id) DO NOTHING RETURNING id
  )
  DELETE FROM training_attempts WHERE EXISTS (SELECT 1 FROM claimed)`);
  const count = recipients().length
    ? (
        await query(
          "update players set unlocked_fields=$1 where nick_lower=any($2::text[])",
          [JSON.stringify(allIds), recipients()],
        )
      ).rowCount
    : 0;
  console.log(
    "UNLOCK_ALL_FIELDS_FOR: odblokowano boiska dla " + count + " kont",
  );
  const one = async (sql, ...values) => (await query(sql, values)).rows[0];
  return {
    async recordTraining(key, { nick, score, speed }) {
      await query(
        "insert into training_attempts(id,owner,nick,score,speed) values($1,$2,$3,$4,$5) on conflict do nothing",
        [randomUUID(), key, nick, score, speed],
      );
    },
    async training(key) {
      const rows = await query(
        `with best as (select distinct on(owner) owner,nick,max(score) over w score,max(speed) over w speed,(count(*) over w)::int attempts from training_attempts window w as(partition by owner) order by owner,created_at desc),
 ranked as (select *,row_number() over(order by score desc,owner)::int as rank from best)
 select * from ranked where rank<=$1 or owner=$2 order by rank`,
        [TOP, key],
      );
      const history = await query(
        "select score,speed,created_at as date from training_attempts where owner=$1 order by created_at desc limit $2",
        [key, RECENT],
      );
      return trainingReport(rows.rows, key, history.rows);
    },
    recordKing(m) {
      const id = randomUUID();
      return retryConnection(() => saveRated(pool, { ...m, mode: "king" }, id));
    },
    async kingHistory(id) {
      return (
        await query(
          "select data,created_at from king_matches where data->'participants' @> $1::jsonb order by created_at desc limit $2",
          [JSON.stringify([{ id }]), RECENT],
        )
      ).rows.map((r) => ({ ...r.data, created_at: r.created_at }));
    },
    async kingRecords(ids = []) {
      return (
        await query(
          `with best as (
 select p->>'id' as id,(array_agg(p->>'nick' order by created_at desc))[1] as nick,
 (array_agg(concat_ws(' + ',case when data#>>'{participants,0,id}' is not null then data#>>'{participants,0,nick}' end,
 case when data#>>'{participants,1,id}' is not null then data#>>'{participants,1,nick}' end)
 order by (data#>>'{settings,stats,longest}')::int desc,created_at,id))[1] as owners,
 max((data#>>'{settings,stats,longest}')::int) as longest,
 coalesce(max((data#>'{settings,stats,sides}'->(slot::int-1)->>'speed')::int),0) as speed
 from king_matches cross join lateral jsonb_array_elements(data->'participants') with ordinality as players(p,slot)
 where p->>'id' is not null group by p->>'id'
 ), ranked as (select *,row_number() over(order by longest desc,id) as l,row_number() over(order by speed desc,id) as v from best)
 select id,nick,longest,speed,owners from ranked where l<=10 or v<=10 or id=any($1::text[])`,
          [ids],
        )
      ).rows;
    },
    async kingStats(id) {
      const { matches, wins, longest } = await one(
        `select count(*)::int as matches,count(*) filter(where data->'participants'->((data->>'winner')::int)->>'id'=$1)::int as wins,coalesce(max((data->'settings'->'stats'->>'longest')::int),0) as longest from king_matches where data->'participants' @> $2::jsonb`,
        id,
        JSON.stringify([{ id }]),
      );
      return {
        wins,
        losses: matches - wins,
        longest,
        speed:
          (await this.kingRecords([id])).find((r) => r.id === id)?.speed ?? 0,
        elo: (await this.kingRating(id))?.elo ?? INITIAL_ELO,
      };
    },
    async kingRating(id) {
      return (await one("select data from king_ratings where pair=$1", id))
        ?.data;
    },
    async kings(best = false) {
      return (
        await query(
          "select data from king_ratings order by (data->>($1::text))::int desc,pair limit $2",
          [best ? "longest" : "elo", best ? 10 : TOP],
        )
      ).rows.map((r) => r.data);
    },
    recordDouble(m) {
      const id = randomUUID();
      return retryConnection(() => saveRated(pool, m, id));
    },
    async doubles(id) {
      return (
        await query(
          "select * from doubles_matches where data->'participants' @> $1::jsonb order by created_at desc",
          [JSON.stringify([{ id }])],
        )
      ).rows.map((r) => ({ ...r.data, created_at: r.created_at }));
    },
    async pairs() {
      return (
        await query(
          "select data from doubles_pairs order by (data->>'elo')::int desc limit $1",
          [TOP],
        )
      ).rows.map((r) => r.data);
    },
    saveCup: (t) => retryConnection(() => save(pool, t)),
    cups: async () => (await query(loadSQL)).rows.map((r) => r.cup),
    async record(m, t) {
      // Reuse the match ID even if the server committed but the reply was lost.
      const id = m.id ?? randomUUID();
      return retryConnection(() => recordAttempt(pool, m, id, t));
    },
    async statistics(id) {
      return aggregate(
        (
          await query(
            `select m.player1_id,m.player2_id,m.bot_level,m.settings,m.created_at,m.winner,p.nick a,q.nick b,p.avatar ava,q.avatar avb from matches m join players p on p.id=m.player1_id left join players q on q.id=m.player2_id where $1::uuid is null or m.player1_id=$1 or m.player2_id=$1 order by m.created_at,m.id`,
            [id ?? null],
          )
        ).rows,
        id,
      );
    },
    async ranking(id) {
      return (
        await query(
          `select * from (select id,nick,avatar,elo,wins,losses,row_number() over(order by elo desc,id)::int as rank from players) r
 where rank<=$1 or id=$2 order by rank`,
          [TOP, id ?? null],
        )
      ).rows;
    },
    async history(id) {
      return (
        await query(
          `select p.nick,p.avatar,m.bot_level,m.created_at,m.settings,
 case when m.player1_id=$1 then score1 else score2 end as mine,
 case when m.player1_id=$1 then score2 else score1 end as theirs,
 (m.player1_id=$1)=(m.winner=0) as win,
 case when m.player1_id=$1 then elo_change else -elo_change end as change,
 (m.settings->>'forfeit')::boolean as forfeit
 from matches m left join players p on p.id=case when m.player1_id=$1 then m.player2_id else m.player1_id end
 where m.player1_id=$1 or m.player2_id=$1 order by m.created_at desc limit $2`,
          [id, RECENT],
        )
      ).rows;
    },

    claimField: (p, field) =>
      one(
        `update players set free_field_claimed=true, unlocked_fields=unlocked_fields || jsonb_build_array($2::text)
 where id=$1 and not free_field_claimed and not (unlocked_fields ? $2::text) returning *`,
        p.id,
        field,
      ),
    unlock: (p) =>
      one(
        "update players set unlocked_fields=$2 where id=$1",
        p.id,
        JSON.stringify(allIds),
      ),
    avatar: (p, a, field) =>
      one(
        "update players set avatar=$2,field=coalesce($3,field) where id=$1",
        p.id,
        a,
        field,
      ),
    register: (nick, key, hash) =>
      one(
        "insert into players(nick,nick_lower,pin_hash,id) values($1,$2,$3,$4) on conflict(nick_lower) do update set nick=players.nick where players.id=excluded.id returning *",
        nick,
        key,
        hash,
        randomUUID(),
      ),
    find: (key) => one("select * from players where nick_lower=$1", key),
    session: (token, p) =>
      one(
        "insert into sessions(token,player_id) values($1,$2) on conflict(token) do nothing",
        token,
        p.id,
      ),
    resolve: (token) =>
      one(
        "select p.* from players p join sessions s on p.id=s.player_id where s.token=$1",
        token,
      ),
    logout: (token) => one("delete from sessions where token=$1", token),
    close: () => pool.end(),
  };
}

async function recordAttempt(pool, m, id, t) {
  const c = await pool.connect();
  let discard = false;
  const onError = (err) => {
    discard = true;
    logFailure("Postgres: przerwane połączenie transakcji", err);
  };
  c.on?.("error", onError);
  try {
    await c.query("BEGIN");
    const { player1_id: a, player2_id: b, winner } = m;
    let change = 0;
    if (b) {
      // Lock both players in a stable order before calculating Elo.
      const { rows } = await c.query(
        "select id,elo from players where id in ($1,$2) order by id for update",
        [a, b],
      );
      change = elo(
        rows.find((p) => p.id === a).elo,
        rows.find((p) => p.id === b).elo,
        winner,
      );
    }
    const inserted = await c.query(
      "insert into matches(id,mode,player1_id,player2_id,bot_level,score1,score2,winner,elo_change,settings,tournament_match_id) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict(id) do nothing",
      [
        id,
        m.mode,
        a,
        b,
        m.bot_level,
        m.score1,
        m.score2,
        winner,
        change,
        m.settings,
        m.tournament_match_id,
      ],
    );
    if (inserted.rowCount === 0) {
      const { rows } = await c.query(
        "select elo_change from matches where id=$1",
        [id],
      );
      change = rows[0].elo_change;
    } else if (b) {
      if (t) await persist(c, t);
      for (const [player, diff, won] of [
        [a, change, 1 - winner],
        [b, -change, winner],
      ]) {
        await c.query(
          "update players set elo=elo+$2,wins=wins+$3,losses=losses+$4 where id=$1",
          [player, diff, won, 1 - won],
        );
      }
    }
    await c.query("COMMIT");
    return change;
  } catch (err) {
    discard ||= connectionError(err);
    if (!discard) {
      try {
        await c.query("ROLLBACK");
      } catch {
        discard = true;
      }
    }
    throw err;
  } finally {
    c.off?.("error", onError);
    c.release(discard);
  }
}

import { aggregate } from "./stats.js";
import { saveRated } from "./pairs.js";
import { trainingReport } from "./training.js";
