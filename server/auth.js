import { recipients, allowed, allIds, rewardChoices } from "./fields.js";
import { ducks } from "../public/shared/avatar/ducks.js";
import { hats } from "../public/shared/avatar/hats.js";
import { badges } from "../public/shared/avatar/badges.js";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import {
  NICK_MIN,
  NICK_MAX,
  PIN_LIMIT,
  PIN_WINDOW,
} from "../public/shared/config.js";
const derive = promisify(scrypt);
const digest = (token) =>
  createHash("sha256")
    .update(typeof token === "string" ? token : "")
    .digest("hex");
export function profile(p) {
  const {
    id,
    nick,
    avatar,
    elo,
    wins,
    losses,
    field = "classic",
    unlocked_fields = [],
  } = p;
  return {
    id,
    nick,
    avatar,
    elo,
    wins,
    losses,
    field,
    unlocked_fields,
    reward: rewardChoices(p),
  };
}
export function normalize(value) {
  const nick = typeof value === "string" ? value.trim().normalize("NFC") : "";
  return [...nick].length >= NICK_MIN &&
    [...nick].length <= NICK_MAX &&
    !/[\p{C}]/u.test(nick)
    ? nick
    : null;
}
export function authRoutes(app, db) {
  const failures = new Map();
  async function applyAccess(p) {
    if (
      p &&
      recipients().includes(p.nick_lower) &&
      !allIds.every((id) => p.unlocked_fields?.includes(id))
    ) {
      await db.unlock(p);
      p.unlocked_fields = [...allIds];
    }
    return p;
  }
  const resolve = async (token) => applyAccess(await db.resolve(digest(token)));
  const bearer = (req) => req.get("authorization")?.replace(/^Bearer /, "");
  async function authenticated(req, res, next) {
    const p = await resolve(bearer(req));
    if (!p) return res.status(401).json({ error: "Zaloguj się ponownie" });
    req.player = p;
    next();
  }
  app.post("/claim-field", authenticated, async (req, res) => {
    const field = req.body?.field;
    if (!rewardChoices(req.player).includes(field))
      return res
        .status(403)
        .json({ error: "To boisko nie jest dostępne w nagrodzie." });
    const player = await db.claimField(req.player, field);
    if (!player)
      return res.status(409).json({ error: "Nagroda już odebrana." });
    res.json(profile(player));
  });
  app.post("/avatar", authenticated, async (req, res) => {
    const a = {};
    for (const [key, list] of Object.entries({
      duck: ducks,
      hat: hats,
      badge: badges,
    })) {
      const id = req.body?.[key];
      if (!Number.isInteger(id) || !list[id])
        return res.status(400).json({ error: "Niepoprawny awatar" });
      a[key] = id;
    }
    const field = req.body.field ?? req.player.field;
    if (!allowed(req.player, field))
      return res.status(403).json({ error: "Boisko zablokowane" });
    await db.avatar(req.player, a, field);
    res.json(a);
  });
  app.post("/training", async (req, res) => {
    const user = bearer(req) ? await resolve(bearer(req)) : null;
    res.json(await db.training(trainingKey(user?.id, req.body?.guest)));
  });
  app.get("/king-records", async (req, res) => {
    const rows = await db.kingRecords();
    const top = (key) =>
      kingLeaders(rows, key).map((r) => ({ nick: r.nick, value: r[key] }));
    res.json({ longest: top("longest"), speed: top("speed") });
  });
  app.get("/kings", async (req, res) =>
    res.json(await db.kings(req.query.best === "1")),
  );
  app.get("/king-history", authenticated, async (req, res) =>
    res.json(await db.kingHistory(req.player.id)),
  );
  app.get("/king-stats", authenticated, async (req, res) => {
    res.json(await db.kingStats(req.player.id));
  });
  app.get("/pairs", async (req, res) => res.json(await db.pairs()));
  app.get("/doubles", authenticated, async (req, res) =>
    res.json(await db.doubles(req.player.id)),
  );
  app.get("/double-stats", authenticated, async (req, res) =>
    res.json(doubleStats(await db.doubles(req.player.id), req.player.id)),
  );
  app.get("/ranking", async (req, res) => {
    const user = bearer(req) ? await resolve(bearer(req)) : null;
    res.json(await db.ranking(user?.id));
  });
  app.get("/statistics", authenticated, async (req, res) =>
    res.json(await db.statistics(req.player.id)),
  );
  app.get("/best", async (req, res) => res.json(await db.statistics()));
  app.get("/history", authenticated, async (req, res) =>
    res.json(await db.history(req.player.id)),
  );
  app.get("/me", authenticated, (req, res) => res.json(profile(req.player)));
  app.post("/logout", async (req, res) => {
    await db.logout(digest(bearer(req)));
    res.json({ ok: true });
  });
  for (const route of ["register", "login"])
    app.post("/" + route, async (req, res) => {
      const nick = normalize(req.body?.nick),
        pin = req.body?.pin;
      if (!nick || typeof pin !== "string" || !/^\d{4}$/.test(pin))
        return res
          .status(400)
          .json({ error: "Podaj nick (3–16 znaków) i 4 cyfry PIN-u" });
      const key = nick.toLowerCase();
      let p;
      if (route === "register") {
        const salt = randomBytes(16).toString("hex");
        const hash = await derive(pin, salt, 64);
        p = await db.register(nick, key, salt + ":" + hash.toString("hex"));
        if (!p) return res.status(409).json({ error: "Nick jest zajęty" });
      } else {
        p = await db.find(key);
        if (!p)
          return res.status(401).json({ error: "Niepoprawny nick lub PIN" });
        const now = Date.now();
        const attempts = (failures.get(key) || []).filter(
          (t) => t > now - PIN_WINDOW,
        );
        if (attempts.length >= PIN_LIMIT)
          return res
            .status(429)
            .json({ error: "Limit prób. Spróbuj za 10 minut." });
        // Reserve the attempt before scrypt so simultaneous requests also count.
        attempts.push(now);
        failures.set(key, attempts);
        const [salt, hash] = p.pin_hash.split(":");
        if (
          !timingSafeEqual(
            await derive(pin, salt, 64),
            Buffer.from(hash, "hex"),
          )
        )
          return res.status(401).json({ error: "Niepoprawny nick lub PIN" });
        failures.delete(key);
      }
      await applyAccess(p);
      const token = randomBytes(32).toString("hex");
      await db.session(digest(token), p);
      res.json({ token, player: profile(p) });
    });
  return { resolve, authenticated };
}
import { doubleStats } from "./pairs.js";
import { kingLeaders } from "./king-records.js";
import { trainingKey } from "./training.js";
