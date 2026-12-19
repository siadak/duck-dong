import { create, registration } from "./registration.js";
import { standings } from "./engine.js";
import { post } from "../lobby.js";
export function tournaments(io, db, auth, rooms) {
  const ns = io.of("/cups"),
    cups = new Map(),
    online = new Map();
  let queue = Promise.resolve();
  function schedule(fn) {
    const result = queue.then(fn);
    queue = result.catch(() => {});
    return result;
  }
  async function restore() {
    for (const t of await db.cups()) cups.set(t.code, t);
  }
  let initialized = false;
  async function ensure() {
    if (!initialized) {
      await restore();
      initialized = true;
    }
  }
  function publish(t) {
    const players = t.players
      .filter((p) => !p.removed)
      .map((p) => ({ ...p, online: online.has(p.player_id) }));
    const groups = [...new Set(players.map((p) => p.group).filter(Boolean))]
      .sort()
      .map((group) => ({ group, rows: standings(t, group) }));
    ns.to("t:" + t.code).emit("cup", { ...t, players, groups });
  }
  async function save(t) {
    await db.saveCup(t);
    cups.set(t.code, t);
    publish(t);
  }
  ns.use(async (socket, next) => {
    try {
      const { session, mobile } = socket.handshake.auth;
      const user = session ? await auth.resolve(session) : null;
      socket.data.user = user && {
        id: user.id,
        nick: user.nick,
        avatar: user.avatar,
      };
      socket.data.mobile = !!mobile;
      await schedule(ensure);
      next();
    } catch {
      next(Error("Turnieje chwilowo niedostępne"));
    }
  });
  ns.on("connection", (socket) => {
    const p = socket.data.user;
    function presence(delta) {
      if (!p) return;
      const count = (online.get(p.id) || 0) + delta;
      if (count) online.set(p.id, count);
      else online.delete(p.id);
      for (const t of cups.values())
        if (t.players.some((q) => q.player_id === p.id)) publish(t);
    }
    presence(1);
    socket.on("disconnect", () => presence(-1));
    socket.on("cupAction", (data, reply) => {
      if (typeof reply !== "function") return;
      schedule(async () => {
        const { action, code, target } = data ?? {},
          now = Date.now();
        if (action === "list")
          return {
            list: [...cups.values()]
              .filter(
                (t) =>
                  t.status === "finished" ||
                  (p &&
                    (t.owner_id === p.id ||
                      t.players.some(
                        (q) => q.player_id === p.id && !q.removed,
                      ))),
              )
              .map(({ name, status, code, created_at }) => ({
                name,
                status,
                code,
                created_at,
              }))
              .sort((a, b) => b.created_at - a.created_at),
          };
        if (action === "create" && !socket.data.mobile) {
          let t = create(p, data, now);
          while (cups.has(t.code)) t = create(p, data, now);
          await save(t);
          return { code: t.code };
        }
        const t = cups.get(code);
        if (!t) throw Error("Nie znaleziono turnieju");
        if (action === "view") {
          socket.join("t:" + code);
          publish(t);
          return {};
        }
        if (socket.data.mobile || !p) throw Error("Zaloguj się na komputerze");
        const next = registration(t, p, action, target, now);
        if (action === "start") post(next, "Turniej rozpoczęty!");
        await save(next);
        return {};
      }).then(reply, (e) =>
        reply({ error: e.code ? "Nie udało się zapisać turnieju" : e.message }),
      );
    });
  });
}
