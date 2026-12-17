import { marketplace } from "./marketplace.mjs";
import express from "express";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { randomBytes, randomInt } from "node:crypto";
import sharp from "sharp";
const app = express(),
  demo = process.env.MODE !== "live",
  db = new DatabaseSync(
    process.env.TEST_DB || (demo ? "sandbox.db" : "pilot.db"),
  );
db.exec(readFileSync("schema.sql", "utf8"));
const all = (sql, ...args) => db.prepare(sql).all(...args),
  one = (...args) => all(...args)[0],
  run = (sql, ...args) => db.prepare(sql).run(...args).lastInsertRowid;
const live = new Map();
setInterval(() => {
  for (const [key, p] of live) if (p.until < Date.now()) live.delete(key);
}, 60000).unref();
const codes = new Map();
const { state, action, visible, check, current, publicText, num, places } =
  marketplace({
    all,
    run,
    demo,
    live,
    exec: (sql) => db.exec(sql),
    photoUrl: (id) => "/api/photo/" + id,
  });
app.use(express.json({ limit: "6mb" }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.headers["sec-fetch-site"] === "cross-site" ||
    (req.method === "POST" && !req.is("application/json"))
  )
    return res.sendStatus(403);
  const token =
    req.headers.cookie?.match(/(?:^|; )nest=([a-f0-9]+)/)?.[1] || "";
  req.me = one(
    "select user.* from session join user on uid=user.id where token=? and expires>unixepoch() and banned=0",
    token,
  );
  req.token = token;
  if (req.me) req.me.point = current(token);
  next();
});
function login(res, id) {
  let token = randomBytes(32).toString("hex");
  run("insert into session values(?,?,unixepoch()+604800)", token, id);
  res.cookie("nest", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: !demo,
    maxAge: 604800000,
  });
}
app.post("/api/auth", async (req, res) => {
  let { phone, code, name, place, account, logout } = req.body;
  if (logout || (demo && account)) live.delete(req.token);
  if (logout) {
    run("delete from session where token=?", req.token);
    return res.clearCookie("nest").json({});
  }
  if (demo && account) {
    check(
      one("select id from user where id=? and banned=0", num(account, 6, 1)),
      "Account suspended",
    );
    login(res, account);
    return res.json({});
  }
  check(/^[6-9]\d{9}$/.test(phone), "Enter a valid 10-digit mobile number.");
  let record = codes.get(phone);
  if (!code) {
    check(
      !record || Date.now() - record.time > 60000,
      "Please wait a minute before retrying.",
    );
    let otp = String(randomInt(100000, 1000000));
    codes.set(phone, { otp, time: Date.now(), tries: 0 });
    if (!demo) {
      check(
        process.env.SMS_URL?.startsWith("https://") && process.env.SMS_KEY,
        "SMS delivery is not configured.",
      );
      let r = await fetch(process.env.SMS_URL, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.SMS_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ to: "+91" + phone, otp }),
        signal: AbortSignal.timeout(8000),
      });
      check(r.ok, "SMS delivery failed.");
    }
    return res.json({ sent: true, otp: demo ? otp : null });
  }
  check(
    record &&
      Date.now() - record.time < 300000 &&
      ++record.tries <= 5 &&
      record.otp === code,
    "Incorrect or expired code.",
  );
  let u = one("select * from user where phone=?", phone);
  check(!u?.banned, "Account suspended.");
  if (!u && !name) return res.json({ register: true });
  if (!u) check(places.some((p) => p.id === place));
  let id =
    u?.id ||
    run(
      "insert into user(name,phone,place,admin) values(?,?,?,?)",
      publicText(name, 40),
      phone,
      place,
      +(!demo && phone === process.env.ADMIN_PHONE),
    );
  codes.delete(phone);
  login(res, id);
  res.json({});
});
app.get("/api/state", (req, res) => res.json(state(req.me)));
app.get("/api/photo/:id", (req, res) => {
  let p = one(
      "select listing.*,src from photo join listing on listing.id=item where photo.id=?",
      req.params.id,
    ),
    u = req.me;
  if (
    !p ||
    !u ||
    !(
      u.admin ||
      u.id === p.owner ||
      visible(u, p) ||
      one("select id from offer where item=? and uid=?", p.id, u.id)
    )
  )
    return res.sendStatus(404);
  res.type("webp").send(Buffer.from(p.src, "base64"));
});
app.post("/api/action", async (req, res) => {
  check(req.me, "Sign in again.");
  let b = req.body;
  if (b.op === "post") {
    check(Array.isArray(b.photos) && b.photos.length <= 3);
    b.photos = await Promise.all(
      b.photos.map(async (s) => {
        try {
          return (
            await sharp(Buffer.from(s, "base64"), {
              limitInputPixels: 25000000,
            })
              .rotate()
              .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
              .webp()
              .toBuffer()
          ).toString("base64");
        } catch {
          check(false, "Choose a smaller, valid image.");
        }
      }),
    );
  }
  const me = one("select * from user where id=? and banned=0", req.me.id);
  res.json(action(me, b, req.token));
});
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  if (err.cause !== "validation") console.error(err.message);
  res.status(400).json({
    error:
      err.cause === "validation"
        ? err.message
        : "Could not save. Check your input and upload size.",
  });
});
app.listen(Number(process.env.PORT || 4319), "127.0.0.1", () =>
  console.log("NearNest ready"),
);
