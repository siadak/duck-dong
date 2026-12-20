export const schema = `
create table if not exists tournaments(id uuid primary key,code text unique not null,name text not null,owner_id uuid references players,status text,format text,series text,final_series text,settings jsonb,max_players int,created_at bigint,started_at bigint,finished_at bigint,chat jsonb);
create table if not exists tournament_players(tournament_id uuid references tournaments,player_id uuid references players,seed int,"group" text,final_place int,joined_at bigint,removed boolean, primary key(tournament_id,player_id));
create table if not exists tournament_matches(id text primary key,tournament_id uuid references tournaments,stage text,"group" text,round int,slot int,player1_id uuid references players, player2_id uuid references players,series text,wins1 int,wins2 int,status text,winner_id uuid references players,next_match_id text,next_slot int,loser_next_match_id text,loser_next_slot int,ready_at bigint,deadline bigint,room_code text,extended boolean,games jsonb,field text);
alter table tournaments add column if not exists previous text;
alter table matches add column if not exists tournament_match_id text references tournament_matches;
`;
// Unix milliseconds survive the JSON round trip without time-zone conversions.
export async function persist(c, t) {
  const data = JSON.stringify(t);
  await c.query(
    `insert into tournaments select * from jsonb_populate_record(null::tournaments,$1)
 on conflict(id) do update set status=excluded.status,format=excluded.format,started_at=excluded.started_at,finished_at=excluded.finished_at,chat=excluded.chat`,
    [data],
  );
  await c.query(`delete from tournament_players where tournament_id=$1`, [
    t.id,
  ]);
  await c.query(
    `insert into tournament_players select * from jsonb_populate_recordset(null::tournament_players,$1)`,
    [JSON.stringify(t.players)],
  );
  await c.query(
    `insert into tournament_matches select * from jsonb_populate_recordset(null::tournament_matches,$1)
 on conflict(id) do update set player1_id=excluded.player1_id,player2_id=excluded.player2_id,wins1=excluded.wins1,wins2=excluded.wins2,status=excluded.status,winner_id=excluded.winner_id,ready_at=excluded.ready_at,deadline=excluded.deadline,extended=excluded.extended,games=excluded.games,field=excluded.field`,
    [JSON.stringify(t.matches)],
  );
}
export const loadSQL = `select to_jsonb(t) || jsonb_build_object('owner_name',(select nick from players where id=t.owner_id),'players',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('nick',u.nick,'avatar',u.avatar) order by p.joined_at) from tournament_players p join players u on u.id=p.player_id where tournament_id=t.id),'[]'),'matches',coalesce((select jsonb_agg(m order by round,slot,id) from tournament_matches m where tournament_id=t.id),'[]')) as cup from tournaments t order by created_at desc`;
export async function save(pool, t) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await persist(c, t);
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
