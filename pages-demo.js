import init from "sql.js";
import wasm from "sql.js/dist/sql-wasm.wasm?url";
import { get, update, createStore } from "idb-keyval";
import schema from "./schema.sql?raw";
import { marketplace } from "./marketplace.mjs";

const engine = init({ locateFile: () => wasm });
const store = createStore("nearnest-pages-v1", "demo");
const live = new Map();
const session = "nearnest.demo.user";
let current;
try {
  current = sessionStorage.getItem(session);
} catch {}
const key = "marketplace";
let volatile,
  memoryOnly = false;
const ready = get(key, store).catch(() => {
  memoryOnly = true;
});

// Re-encode demo uploads locally. Nothing leaves the browser.
async function resize(src) {
  const bytes = Uint8Array.from(atob(src), (c) => c.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes]));
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/webp", 0.8).split(",")[1];
}

export async function demoApi(path, body) {
  const SQL = await engine;
  await ready;
  if (body?.op === "post")
    body.photos = await Promise.all(body.photos.map(resize));
  const uid = Number(current);
  let result;
  function transact(bytes) {
    const db = new SQL.Database(bytes);
    try {
      if (!bytes) db.exec(schema);
      db.run("PRAGMA foreign_keys=ON");
      function all(sql, ...args) {
        const statement = db.prepare(sql);
        try {
          statement.bind(args);
          const rows = [];
          while (statement.step()) rows.push(statement.getAsObject());
          return rows;
        } finally {
          statement.free();
        }
      }
      function run(sql, ...args) {
        db.run(sql, args);
        return all("SELECT last_insert_rowid() AS id")[0].id;
      }
      const app = marketplace({
        all,
        run,
        exec: (sql) => db.exec(sql),
        demo: true,
        live,
        photoUrl: (id) =>
          "data:image/webp;base64," +
          all("select src from photo where id=?", id)[0].src,
      });
      const me = all("select * from user where id=? and banned=0", uid)[0];
      if (path === "auth") {
        live.clear();
        if (body.logout) current = "out";
        else {
          app.check(
            all("select id from user where id=? and banned=0", body.account)
              .length,
            "Choose an active sample account.",
          );
          current = String(body.account);
        }
        try {
          sessionStorage.setItem(session, current);
        } catch {}
        result = {};
      } else if (path === "state") {
        if (me) me.point = app.current(uid);
        result = app.state(me);
        result.memoryOnly = memoryOnly;
        result.signedOut = current === "out";
        for (const l of result.listings || [])
          l.photos = l.photos.map((src) =>
            src.startsWith("/") ? import.meta.env.BASE_URL + src.slice(1) : src,
          );
      } else {
        result = app.action(me, body, uid);
      }
      if (path === "action" || !bytes) return db.export();
      return bytes;
    } finally {
      db.close();
    }
  }
  // IndexedDB serialises read-modify-write transactions across tabs.
  if (memoryOnly) volatile = transact(volatile);
  else if (path === "action") await update(key, transact, store);
  else {
    let bytes = await get(key, store);
    if (!bytes) {
      await update(key, (previous) => previous || transact(undefined), store);
      if (result) return result;
      bytes = await get(key, store);
    }
    transact(bytes);
  }
  return result;
}
