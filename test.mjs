import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const child = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, MODE: "demo", TEST_DB: ":memory:", PORT: 4332 },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await once(child.stdout, "data");
  const url = "http://127.0.0.1:4332/api/",
    cookies = {};
  async function call(id, op, args = {}, expected = 200) {
    const path = op === "login" ? "auth" : op ? "action" : "state";
    const res = await fetch(url + path, {
      headers: {
        cookie: cookies[id] || "",
        "content-type": "application/json",
      },
      method: op ? "POST" : "GET",
      body: op ? JSON.stringify({ op, ...args }) : undefined,
    });
    const result = await res.json();
    assert.equal(res.status, expected, op + " " + JSON.stringify(result.error));
    if (op === "login")
      cookies[id] = res.headers.get("set-cookie").split(";")[0];
    return result;
  }
  for (let account = 1; account <= 6; account++)
    await call(account, "login", { account });
  const item = (
    await call(1, "post", {
      kind: "Task",
      title: "Moving boxes",
      description: "Five boxes",
      photos: [],
      slots: 1,
      timing: "Today",
      price: 200,
    })
  ).item;
  let args = { item, note: "I can help", price: 200 };
  await call(5, "apply", args, 400);
  await call(2, "apply", args);
  await call(2, "apply", args, 400);
  await call(3, "apply", args);
  await call(4, "select", { item, deal: 1 }, 400);
  let results = await Promise.allSettled(
    [1, 2].map((deal) => call(1, "select", { item, deal })),
  );
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  let state = await call(1),
    selected = state.offers.filter((x) => x.status === "Selected");
  assert.equal(selected.length, 1);
  assert.equal(state.offers.filter((x) => x.status === "Declined").length, 1);
  let deal = selected[0].id,
    uid = selected[0].uid;
  await call(uid, "message", { item, deal, body: "Hello" });
  assert.equal((await call(1)).messages.length, 1);
  assert.equal((await call(4)).messages.length, 0);
  await call(4, "apply", args, 400);
  await call(uid, "withdraw", { item, deal });
  await call(1, "reopen", { item });
  await call(4, "apply", args);
  await call(1, "select", { item, deal: 3 });
  await call(1, "start", { item });
  await call(1, "finish", { item });
  await call(1, "finish", { item }, 400);
  for (let id of [1, 4])
    await call(id, "review", { item, deal: 3, stars: 5, body: "Great" });
  assert.equal((await call(4)).payments[0].fee, 20);
  for (let id of [1, 3]) await call(id, "apply", { ...args, item: 4 });
  await call(2, "select", { item: 4, deal: 4 });
  await call(2, "start", { item: 4 }, 400);
  await call(2, "select", { item: 4, deal: 5 });
  await call(2, "start", { item: 4 });
  await call(1, "apply", { ...args, item: 2, units: 2 });
  for (let op of ["select", "start", "finish", "reopen"])
    await call(3, op, { item: 2, deal: 6 });
  assert.equal((await call(3)).payments[0].amount, 200);
  assert.deepEqual((await call(3)).payouts, {
    minimumRupees: 50,
    availableRupees: 0,
  });
  const coords = { lat: 12.9716, lng: 77.5946 };
  await call(1, "locate", { uid: 1, lat: 91, lng: 0 }, 400);
  await call(1, "locate", { uid: 1, ...coords });
  const task = {
    kind: "Task",
    useLive: true,
    areaLabel: "Central Bengaluru",
    title: "Carry books",
    description: "Two cartons",
    timing: "Morning",
    photos: [],
    slots: 1,
    price: 250,
    starts: Math.floor(Date.now() / 1000) + 86400,
  };
  await call(1, "post", { ...task, starts: 1 }, 400);
  const city = (await call(1, "post", task)).item;
  assert(!(await call(3)).listings.some((x) => x.id === city));
  await call(3, "locate", { uid: 3, ...coords });
  const nearby = await call(3),
    job = nearby.listings.find((x) => x.id === city);
  assert(
    job.near && job.starts === task.starts && job.areaLabel === task.areaLabel,
  );
  assert(!("point" in nearby.me || "lat" in job || "lng" in job));
  await call(3, "apply", { ...args, item: city });
  await call(3, "locate", { uid: 3, off: true });
  assert.equal((await call(3)).me.live, false);
  assert(!(await call(3)).listings.find((x) => x.id === city).near);
  assert.equal(
    (await call(4)).payments
      .filter((p) => p.payee === 4)
      .reduce((n, p) => n + p.amount - p.fee, 0),
    180,
  );
  console.log(
    "Passed live discovery, coordinate privacy, scheduling, location reset and earnings.",
  );
  console.log(
    "Passed location, authorization, competing selections, cancellation, reopening, chat privacy, completion, ratings, fees, multiple helpers and rental return.",
  );
} finally {
  child.kill();
}
