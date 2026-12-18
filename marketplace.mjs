export function marketplace({ all, run, exec, demo, live, photoUrl }) {
  const one = (...args) => all(...args)[0];
  const places = all(
    "select society.*,locality.name as locality from society join locality on locality.id=area",
  );
  // Illustrative Andheri offsets relative to Lokhandwala
  function current(token) {
    const point = live.get(token);
    return point?.until > Date.now() ? point : null;
  }
  function society(id) {
    const p = places.find((x) => x.id === id);
    if (p?.x == null) return null;
    return { lat: 19.143 + p.y / 111.2, lng: 72.824 + p.x / 105 };
  }
  function distance(p, q) {
    if (!p || !q) return Infinity;
    const rad = Math.PI / 180;
    const h =
      Math.sin(((p.lat - q.lat) * rad) / 2) ** 2 +
      Math.cos(p.lat * rad) *
        Math.cos(q.lat * rad) *
        Math.sin(((p.lng - q.lng) * rad) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
  }
  function locationOf(l) {
    return (
      one("select * from listing_area where item=?", l.id) || society(l.place)
    );
  }
  function range(u, l) {
    return distance(u.point || society(u.place), locationOf(l));
  }
  function notify(uid, item, body) {
    run(
      "insert into notification(uid,item,body) values(?,?,?)",
      uid,
      item,
      body,
    );
  }
  if (demo && !one("select id from user")) {
    exec("begin");
    [
      "Aarav Shah",
      "Priya Mehta",
      "Rohan Desai",
      "Neha Patel",
      "Kabir Jain",
      "Pilot Admin",
    ].forEach((name, i) => {
      run(
        "insert into user(name,place,admin) values(?,?,?)",
        name,
        i === 4 ? 6 : (i % 4) + 1,
        +!!(i === 5),
      );
      run("insert into verification values(?,'Verified',unixepoch())", i + 1);
    });
    [
      [
        "Car wash needed",
        150,
        "Today, 5 pm",
        "Looking for someone to wash the outside of my car. I have a bucket and supplies.",
      ],
      [
        "Cordless drill machine",
        100,
        "Weekends",
        "18V cordless drill with charger and bit set.",
      ],
      [
        "Children’s storybooks",
        0,
        "This evening",
        "A set of ten illustrated books for young readers.",
      ],
      [
        "Help moving boxes",
        600,
        "Saturday morning",
        "Two people to help move boxes between buildings.",
      ],
      [
        "Walk my golden retriever",
        200,
        "Tomorrow, 8 am",
        "Take Bruno on a 30-minute walk around the garden.",
      ],
      [
        "City bicycle",
        120,
        "Afternoons",
        "Comfortable bicycle with basket and lock.",
      ],
      [
        "Pick up groceries",
        80,
        "Tonight",
        "Collect a prepaid order from the neighbourhood store.",
      ],
      [
        "Money plant with pot",
        0,
        "Any morning",
        "Healthy indoor plant in a painted ceramic planter.",
      ],
      ["Folding ladder", 50, "All week", "Lightweight four-step ladder."],
    ].forEach(([title, price, time, desc], i) => {
      let owner = i === 6 ? 5 : 2 + (i % 3),
        kind = !price ? "Free" : [1, 5, 8].includes(i) ? "Rental" : "Task";
      let id = run(
        "insert into listing(owner,kind,title,description,price,timing,place,slots,details,deposit,unit,created) values(?,?,?,?,?,?,?,?,?,?,?,unixepoch()-?)",
        owner,
        kind,
        title,
        desc,
        price,
        time,
        i === 6 ? 7 : [2, 3, 4, 5, 2, 3, 7, 4, 5][i],
        i === 3 ? 2 : 1,
        kind === "Task" ? "" : "Good condition · Meet at the society gate",
        kind === "Rental" ? 300 : 0,
        kind === "Rental" ? "day" : "",
        300 + i * 420,
      );
      run("insert into photo(item,src) values(?,?)", id, "/3-" + i + ".webp");
    });
    notify(1, 1, "A new car wash task is available nearby.");
    exec("commit");
  }
  const check = (
    ok,
    msg = "This action is unavailable. Refresh and try again.",
  ) => {
    if (!ok) throw new Error(msg, { cause: "validation" });
  };
  function clean(s, n = 600) {
    check(
      typeof s === "string" && s.trim() && s.length <= n,
      "Check the length of each field.",
    );
    return s.trim();
  }
  function publicText(s, n) {
    s = clean(s, n);
    check(
      !/\d(?:[\s.-]*\d){9}|\b(flat|apt|unit|room)\s*#?\s*\w?[- ]?\d/i.test(s),
      "Remove phone and flat numbers.",
    );
    return s;
  }
  function num(v, max = 100000, min = 0) {
    check(
      Number.isInteger(v) && v >= min && v <= max,
      "Invalid amount or count.",
    );
    return v;
  }
  const open = ["Open", "Applications received", "Reopened"];
  const blocked = (a, b) =>
    one(
      "select 1 from block where (uid=? and target=?) or (uid=? and target=?)",
      a,
      b,
      b,
      a,
    );
  function inside(fn) {
    exec("begin immediate");
    try {
      let result = fn();
      exec("commit");
      return result;
    } catch (e) {
      exec("rollback");
      throw e;
    }
  }
  function visible(u, l) {
    return (
      open.includes(l.status) &&
      range(u, l) <= u.radius &&
      !one(
        "select item from schedule where item=? and starts<unixepoch()",
        l.id,
      ) &&
      !blocked(u.id, l.owner) &&
      !one("select id from user where id=? and banned=1", l.owner)
    );
  }
  function state(u) {
    let base = {
      demo,
      places: places.map(({ x, y, ...p }) => p),
      categories: all("select * from category"),
    };
    if (!u) return base;
    let id = u.id,
      offers = all(
        "select offer.* from offer join listing on item=listing.id where owner=? or uid=?",
        id,
        id,
      );
    let listings = all("select * from listing order by created desc,id desc")
      .filter(
        (l) =>
          u.admin ||
          l.owner === id ||
          offers.some((a) => a.item === l.id) ||
          visible(u, l),
      )
      .map((l) => ({
        ...l,
        near: visible(u, l),
        distance: Math.round(range(u, l) * 10) / 10,
        areaLabel: locationOf(l)?.label,
        starts: one("select starts from schedule where item=?", l.id)?.starts,
        photos: all(
          'select id,src like "/%" as seeded from photo where item=?'.replace(
            '"/%"',
            "'/%'",
          ),
          l.id,
        ).map((p) =>
          p.seeded
            ? one("select src from photo where id=?", p.id).src
            : photoUrl(p.id),
        ),
      }));
    let ids = new Set([
      id,
      ...listings.map((l) => l.owner),
      ...offers.map((a) => a.uid),
    ]);
    let users = all(
      "select id,name,bio,banned,verification.status as verified from user left join verification on uid=id",
    ).filter((x) => u.admin || ids.has(x.id));
    let mine = (table) =>
      all("select * from " + table + " where uid=? order by rowid desc", id);
    return {
      ...base,
      me: { ...u, phone: undefined, point: undefined, live: !!u.point },
      // Direct settlements never accrue a platform payout balance.
      payouts: { minimumRupees: 50, availableRupees: 0 },
      users,
      listings,
      offers,
      reviews: all("select * from review")
        .filter((r) => ids.has(r.target))
        .map((r) => ({ ...r, uid: r.uid === id ? id : null })),
      messages: all(
        "select message.* from message join offer on room=offer.id join listing on item=listing.id where owner=? or offer.uid=? order by message.id",
        id,
        id,
      ),
      notifications: mine("notification"),
      saved: mine("saved"),
      blocks: mine("block"),
      payments: all(
        "select * from payment where payer=? or payee=? or ?",
        id,
        id,
        u.admin,
      ),
      reports: u.admin ? all("select * from report") : mine("report"),
      history: all("select * from history").filter(
        (h) =>
          offers.some((a) => a.item === h.item) ||
          listings.some((l) => l.id === h.item && l.owner === id),
      ),
    };
  }
  function action(me, b, token) {
    check(me, "Sign in again.");

    if (b.op === "locate") {
      check(me.id === b.uid, "Account changed. Try again.");
      if (b.off) live.delete(token);
      else {
        check(
          Number.isFinite(b.lat) &&
            Math.abs(b.lat) <= 90 &&
            Number.isFinite(b.lng) &&
            Math.abs(b.lng) <= 180,
          "Invalid location.",
        );
        live.set(token, {
          uid: me.id,
          lat: Math.round(b.lat * 200) / 200,
          lng: Math.round(b.lng * 200) / 200,
          until: Date.now() + 900000,
        });
      }
      return {};
    }
    return inside(() => act({ ...me, point: current(token) }, b)) || {};
  }
  function act(u, b) {
    check(u);
    const { op, item, target, deal, kind } = b,
      id = u.id;
    if (op === "profile") {
      check(
        places.some((p) => p.id === b.place) &&
          [1, 1.5, 2, 5, 10, 25].includes(b.radius),
      );
      if (u.place !== b.place) run("delete from verification where uid=?", id);
      run(
        "update user set name=?,bio=?,place=?,radius=? where id=?",
        publicText(b.name, 40),
        b.bio ? publicText(b.bio, 300) : "",
        b.place,
        b.radius,
        id,
      );
      return;
    }
    if (op === "verify") {
      check(u.place !== 99, "Select a society first.");
      run(
        "insert or ignore into verification(uid,status) values(?,'Pending')",
        id,
      );
      return;
    }
    if (op === "read") {
      run("update notification set seen=1 where uid=?", id);
      return;
    }
    if (op === "block") {
      check(target !== id && one("select id from user where id=?", target));
      run(
        b.undo
          ? "delete from block where uid=? and target=?"
          : "insert or ignore into block values(?,?)",
        id,
        target,
      );
      return;
    }
    if (op === "report") {
      run(
        "insert into report(uid,target,item,body) values(?,?,?,?)",
        id,
        target || null,
        item || null,
        clean(b.body),
      );
      return;
    }
    if (u.admin) {
      if (op === "resolve") {
        let r = one("select * from report where id=?", b.report);
        check(r);
        run("update report set status='Resolved' where id=?", r.id);
        notify(r.uid, null, "Support resolved your report. " + clean(b.body));
        return;
      }
      if (op === "ban") {
        check(target !== id);
        run("update user set banned=1-banned where id=?", target);
        run("delete from session where uid=?", target);
        return;
      }
      if (op === "approve") {
        run(
          "update verification set status='Verified' where uid=? and status='Pending'",
          target,
        );
        return;
      }
      if (op === "category") {
        run(
          "update category set fee=?,enabled=? where kind=?",
          kind === "Free" ? 0 : num(b.fee, 30),
          +!!b.enabled,
          kind,
        );
        return;
      }
    }
    if (op === "post") {
      check(one("select kind from category where kind=? and enabled=1", kind));
      let title = publicText(b.title, 75),
        description = publicText(b.description),
        details = kind === "Task" ? "" : publicText(b.details),
        timing = publicText(b.timing, 90);
      check(
        !/electrician|electrical|repair|wiring|gas fitting|medical|\bgun\b/i.test(
          title + " " + description + " " + details,
        ) &&
          !(
            kind === "Rental" &&
            /\b(car|scooter|motorbike|motorcycle|vehicle|scooty|bike)\b/i.test(
              title + " " + description + " " + details,
            )
          ),
        "This activity is outside the pilot.",
      );
      const point = b.useLive ? u.point : society(u.place);
      check(point, "Update your location or select a society before posting.");
      let key = run(
        "insert into listing(owner,kind,title,description,price,timing,place,slots,details,deposit,unit) values(?,?,?,?,?,?,?,?,?,?,?)",
        id,
        kind,
        title,
        description,
        kind === "Free" ? 0 : num(b.price),
        timing,
        b.useLive ? 99 : u.place,
        kind === "Task" ? num(b.slots, 10, 1) : 1,
        details,
        kind === "Rental" ? num(b.deposit) : 0,
        kind === "Rental" ? (b.unit === "hour" ? "hour" : "day") : "",
      );
      if (b.useLive)
        run(
          "insert into listing_area values(?,?,?,?)",
          key,
          point.lat,
          point.lng,
          publicText(b.areaLabel, 55),
        );
      if (kind === "Task" && b.starts != null) {
        check(
          Number.isSafeInteger(b.starts) &&
            b.starts > Date.now() / 1000 &&
            b.starts < Date.now() / 1000 + 366 * 86400,
          "Choose a future time within a year.",
        );
        run("insert into schedule values(?,?)", key, b.starts);
      }
      for (let src of b.photos)
        run("insert into photo(item,src) values(?,?)", key, src);
      for (let n of all("select * from user where banned=0 and id<>?", id))
        if (
          (distance(society(n.place), point) <= n.radius ||
            [...live.values()].some(
              (p) =>
                p.uid === n.id &&
                p.until > Date.now() &&
                distance(p, point) <= n.radius,
            )) &&
          !blocked(id, n.id)
        )
          notify(n.id, key, "New nearby listing · " + title);
      return { item: key };
    }
    let l = one("select * from listing where id=?", item);
    check(l);
    let own = l.owner === id,
      available = open.includes(l.status),
      selected = all(
        "select * from offer where item=? and status='Selected'",
        item,
      );
    const log = (event) =>
      run(
        "insert into history(item,actor,event) values(?,?,?)",
        item,
        id,
        event,
      );
    const set = (status) => {
      run("update listing set status=? where id=?", status, item);
      log(status);
    };
    const closePending = (msg) => {
      for (let a of all(
        "select * from offer where item=? and status='Pending'",
        item,
      )) {
        run("update offer set status='Declined' where id=?", a.id);
        notify(a.uid, item, msg + " · " + l.title);
      }
    };
    if (op === "save") {
      check(own || visible(u, l) || b.undo);
      run(
        b.undo
          ? "delete from saved where uid=? and item=?"
          : "insert or ignore into saved values(?,?)",
        id,
        item,
      );
      return;
    }
    if (op === "apply") {
      check(
        !own &&
          visible(u, l) &&
          !one(
            "select id from offer where item=? and uid=? and status in ('Pending','Selected')",
            item,
            id,
          ),
      );
      let price =
        l.kind === "Task"
          ? num(b.price)
          : l.price * (l.kind === "Rental" ? num(b.units, 60, 1) : 1);
      run(
        "insert into offer(item,uid,note,price) values(?,?,?,?)",
        item,
        id,
        (l.kind === "Rental" ? b.units + " " + l.unit + "(s) · " : "") +
          clean(b.note),
        price,
      );
      set("Applications received");
      notify(l.owner, item, u.name + " sent a request · " + l.title);
      return;
    }
    if (op === "cancel") {
      check((own || u.admin) && !["Completed", "Cancelled"].includes(l.status));
      closePending("Listing closed");
      for (let a of selected) {
        run("update offer set status='Cancelled' where id=?", a.id);
        notify(a.uid, item, "Cancelled · " + l.title);
      }
      set("Cancelled");
      return;
    }
    if (op === "reopen") {
      check(
        own &&
          (l.status === "Paused" ||
            (l.status === "Completed" && l.kind === "Rental")),
      );
      set("Reopened");
      return;
    }
    if (op === "start") {
      check(own && l.status === "Assigned");
      set("In progress");
      for (let a of selected) notify(a.uid, item, "In progress · " + l.title);
      return;
    }
    if (op === "finish") {
      check(own && l.status === "In progress" && selected.length === l.slots);
      for (let a of selected) {
        run("update offer set status='Completed' where id=?", a.id);
        let fee = one("select fee from category where kind=?", l.kind).fee;
        if (a.price)
          run(
            "insert into payment(deal,payer,payee,amount,fee) values(?,?,?,?,?)",
            a.id,
            l.kind === "Task" ? id : a.uid,
            l.kind === "Task" ? a.uid : id,
            a.price,
            Math.round((a.price * fee) / 100),
          );
        notify(a.uid, item, "Completed · Leave a review for " + l.title);
      }
      set("Completed");
      return;
    }
    let a = one("select * from offer where id=? and item=?", deal, item);
    check(a && (own || a.uid === id));
    let other = own ? a.uid : l.owner;
    const change = (s) => run("update offer set status=? where id=?", s, deal);
    if (op === "withdraw") {
      check(!own && ["Pending", "Selected"].includes(a.status));
      change("Cancelled");
      notify(other, item, u.name + " cancelled · " + l.title);
      if (a.status === "Selected") set("Paused");
      else if (
        l.status === "Applications received" &&
        !one("select id from offer where item=? and status='Pending'", item)
      )
        set("Open");
      return;
    }
    check(!blocked(id, other), "Messaging and new interactions are blocked.");
    if (op === "message") {
      check(a.status === "Selected");
      run(
        "insert into message(room,uid,body) values(?,?,?)",
        deal,
        id,
        clean(b.body),
      );
      notify(other, item, "Message from " + u.name + " · " + l.title);
      return;
    }
    if (op === "review") {
      check(
        a.status === "Completed" &&
          !one("select uid from review where uid=? and deal=?", id, deal),
      );
      run(
        "insert into review(deal,uid,target,stars,body) values(?,?,?,?,?)",
        deal,
        id,
        other,
        num(b.stars, 5, 1),
        publicText(b.body),
      );
      notify(other, item, "New review · " + l.title);
      return;
    }
    check(own && available && a.status === "Pending");
    if (op === "reject") {
      change("Declined");
      notify(other, item, "Offer declined · " + l.title);
      if (!one("select id from offer where item=? and status='Pending'", item))
        set("Open");
      return;
    }
    check(
      op === "select" &&
        selected.length < l.slots &&
        one("select id from user where id=? and banned=0", other),
    );
    change("Selected");
    run("insert into chat values(?)", deal);
    log("Selected helper");
    notify(other, item, "You were selected · " + l.title);
    if (selected.length + 1 === l.slots) {
      set("Assigned");
      closePending("Another neighbour was selected");
    }
  }
  return { state, action, visible, check, current, publicText, num, places };
}
