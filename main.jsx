import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Heart,
  MapPin,
  ChevronDown,
  Compass,
  MessageCircle,
  Plus,
  Bell,
  Search,
  ArrowRight,
  SlidersHorizontal,
  Clock3,
  X,
  UserRound,
  Bookmark,
  ChevronRight,
  Star,
  CheckCircle2,
  Wallet,
  LocateFixed,
  Gift,
  Drill,
  BriefcaseBusiness,
  Navigation,
  ArrowUpDown,
  Send,
  Menu,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
const kinds = ["All", "Task", "Rental", "Free"],
  labels = ["All", "Tasks", "Rent & Borrow", "Free Sharing"],
  icons = [null, BriefcaseBusiness, Drill, Gift];
const money = (n) => (n ? "₹" + n.toLocaleString("en-IN") : "Free");
const age = (t) => {
  let m = Math.floor((Date.now() / 1000 - t) / 60);
  return m < 1
    ? "Just now"
    : m < 60
      ? m + " min ago"
      : m < 1440
        ? Math.floor(m / 60) + " hr ago"
        : Math.floor(m / 1440) + "d ago";
};
const names = [
  "Aarav Shah",
  "Priya Mehta",
  "Rohan Desai",
  "Neha Patel",
  "Kabir Jain",
  "Pilot Admin",
];
const read = (f) =>
  new Promise((ok, no) => {
    let r = new FileReader();
    r.onload = () => ok(r.result.split(",")[1]);
    r.onerror = no;
    r.readAsDataURL(f);
  });
const pages = import.meta.env.MODE === "pages";
const asset = (name) => import.meta.env.BASE_URL + name;
async function api(path, body) {
  if (pages) return (await import("./pages-demo.js")).demoApi(path, body);
  let r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  let result = await r.json();
  if (!r.ok) throw Error(result.error);
  return result;
}
function Field({
  label,
  name,
  value = "",
  options,
  area = false,
  type = "text",
  optional = false,
  ...rest
}) {
  let Tag = options ? "select" : area ? "textarea" : "input";
  return (
    <label>
      {label}
      <Tag
        name={name}
        defaultValue={value}
        required={!optional}
        type={type}
        {...rest}
      >
        {options?.map((o) =>
          Array.isArray(o) ? (
            <option value={o[0]} key={o[0]}>
              {o[1]}
            </option>
          ) : (
            <option key={o}>{o}</option>
          ),
        )}
      </Tag>
    </label>
  );
}
const rupees = (n) => "\u20b9" + n.toLocaleString("en-IN");
const when = (x) =>
  x.starts
    ? new Date(x.starts * 1000).toLocaleString("en-IN", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : x.timing;
function App() {
  const [d, data] = state(),
    [page, go] = state("Home"),
    [modal, show] = state(""),
    [kind, filter] = state("All"),
    [q, search] = state(""),
    [sort, order] = state("Newest"),
    [limit, setLimit] = state(""),
    [saved, only] = state(false),
    [post, setPost] = state("Task"),
    [item, pick] = state(),
    [deal, choose] = state(),
    [person, who] = state(),
    [error, fail] = state(""),
    [busy, lock] = state(false),
    [phone, mobile] = state(""),
    [auth, stage] = state({}),
    [area, locality] = state(),
    [tab, switchTab] = state("My requests");
  const [finding, locating] = state(false),
    [work, setWork] = state(false);
  const request = useRef(0);
  effect(() => {
    request.current++;
    locating(false);
  }, [d?.me?.id]);
  async function locate(auto = false) {
    const n = ++request.current;
    if (!auto) locating(true);
    try {
      if (!navigator.geolocation)
        throw Error(
          "Location needs a supported browser on HTTPS or localhost.",
        );
      const { coords } = await new Promise((ok, no) =>
        navigator.geolocation.getCurrentPosition(ok, no, {
          enableHighAccuracy: true,
          maximumAge: 30000,
          timeout: 12000,
        }),
      );
      if (n !== request.current) return;
      const round = (v) => Math.round(v * 200) / 200;
      await api("action", {
        op: "locate",
        uid: d.me.id,
        lat: round(coords.latitude),
        lng: round(coords.longitude),
      });
      await refresh();
      if (!auto) {
        show("");
        fail("");
        order(work ? "Soonest" : "Nearest");
      }
    } catch (e) {
      if (n === request.current)
        fail(
          e.code === 1
            ? "Allow location access in browser settings or use a society."
            : e.code
              ? "Location unavailable. Check device location and try again."
              : e.message,
        );
    } finally {
      if (n === request.current) locating(false);
    }
  }
  effect(() => {
    if (!d?.me?.live) return;
    const t = setInterval(() => {
      if (!document.hidden && !finding) locate(true);
    }, 60000);
    return () => clearInterval(t);
  }, [d?.me?.live, d?.me?.id, finding]);
  function stopLive() {
    request.current++;
    locating(false);
    send("locate", { uid: d.me.id, off: true }, "");
  }
  let rev = useRef(0),
    dialog = useRef(),
    bottom = useRef();
  async function refresh(first = false) {
    let n = ++rev.current,
      r = await api("state");
    if (
      first &&
      r.demo &&
      !r.me &&
      (pages ? !r.signedOut : !localStorage.signedOut)
    ) {
      await api("auth", { account: 1 });
      r = await api("state");
    }
    if (n === rev.current) data(r);
  }
  effect(() => {
    refresh(true).catch((e) => fail(e.message));
    let t = setInterval(
      () => {
        if (!document.hidden) refresh().catch(() => {});
      },
      pages ? 60000 : 3500,
    );
    const onFocus = () => refresh().catch((e) => fail(e.message));
    if (pages) window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  effect(() => {
    fail("");
    if (modal) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [modal]);
  effect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [modal, d?.messages?.length]);
  function nav(p) {
    go(p);
    setWork(false);
    show("");
    search("");
    filter("All");
    only(false);
    order("Newest");
    setLimit("");
    window.scrollTo(0, 0);
  }
  async function send(op, args = {}, next) {
    if (busy) return;
    lock(true);
    fail("");
    try {
      if (op === "post") {
        args.useLive = !!args.areaLabel;
        if (args.starts) args.starts = new Date(args.starts).getTime() / 1000;
        else delete args.starts;
        if (args.kind === "Task" && !args.timing) args.timing = "Flexible";
        let files = args.photos.filter((f) => f.size);
        if (files.length > 3 || files.reduce((s, f) => s + f.size, 0) > 4200000)
          throw Error("Use up to 3 photos, 4 MB total.");
        args.photos = await Promise.all(files.map(read));
      }
      let r = await api(op === "auth" ? "auth" : "action", { op, ...args });
      if (op === "auth") {
        if (r.sent || r.register) {
          stage({ ...auth, ...r });
          mobile(args.phone);
          return;
        }
        if (!pages) localStorage.signedOut = "yes";
        stage({});
        mobile("");
        nav("Home");
      }
      await refresh();
      if (typeof next === "function") next(r);
      else if (next !== undefined) show(next);
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  function submit(fn, reset = false) {
    return (e) => {
      e.preventDefault();
      let f = new FormData(e.currentTarget),
        v = Object.fromEntries(f);
      for (let k of [
        "price",
        "units",
        "slots",
        "deposit",
        "radius",
        "place",
        "stars",
        "fee",
      ])
        if (k in v) v[k] = Number(v[k]);
      fn(v, f);
      if (reset) e.currentTarget.reset();
    };
  }
  const msg = error && (
    <p role="alert" className="error">
      {error}
    </p>
  );
  if (!d)
    return (
      <main className="login" role="status">
        {msg ? (
          <>
            {msg}
            <button
              className="primary"
              onClick={() => window.location.reload()}
            >
              Reload NearNest
            </button>
          </>
        ) : (
          "Loading NearNest…"
        )}
      </main>
    );
  const { me, places, categories } = d,
    place = (id) => places.find((p) => p.id === id),
    locations = places.map((p) => [p.id, p.locality + " · " + p.name]);
  const accounts = d.demo && (
    <section>
      <h3>Try a sample account</h3>
      <div className="wrap">
        {names.map((n, i) => (
          <button
            key={n}
            className="chip"
            onClick={() => send("auth", { account: i + 1 })}
          >
            {n}
          </button>
        ))}
      </div>
    </section>
  );
  const logo = (
    <button
      className="logo"
      aria-label="NearNest home"
      onClick={() => nav("Home")}
    >
      <svg width="39" height="42" viewBox="0 0 40 42">
        <path
          fill="currentColor"
          d="M2 19Q2 15 5 13L16 4Q20 1 24 4L35 13Q38 15 38 19V33Q38 39 32 39H8Q2 39 2 33Z"
        />
        <Heart
          x="10"
          y="14"
          width="20"
          height="20"
          fill="white"
          stroke="white"
        />
      </svg>
      NearNest
    </button>
  );
  if (!me)
    return (
      <main className="login">
        {logo}
        <img className="rounded-2xl" src={asset("1-0.webp")} />
        <h2>Welcome to NearNest</h2>
        <p>Your Neighbourhood. Your People. Your Opportunities.</p>
        {pages ? (
          <p>Choose a sample account. Demo data stays in this browser.</p>
        ) : (
          <form onSubmit={submit((v) => send("auth", v))}>
            <Field
              name="phone"
              label="Mobile number (+91)"
              type="tel"
              pattern="[6-9][0-9]{9}"
              readOnly={auth.sent}
              value={phone}
            />
            {auth.sent && (
              <Field
                label={
                  "One-time code" +
                  (auth.otp ? " · Local code " + auth.otp : "")
                }
                name="code"
                pattern="[0-9]{6}"
              />
            )}
            {auth.register && (
              <>
                <Field name="name" label="Your name" />
                <Field name="place" label="Society" options={locations} />
              </>
            )}
            <button className="primary" disabled={busy}>
              {auth.register
                ? "Create account"
                : auth.sent
                  ? "Verify code"
                  : "Send code"}
            </button>
          </form>
        )}
        {auth.sent && <button onClick={() => stage({})}>Start again</button>}
        {msg}
        {accounts}
      </main>
    );
  const {
      users,
      listings,
      offers,
      notifications,
      reviews,
      messages,
      payments,
    } = d,
    id = me.id,
    user = (i) => users.find((u) => u.id === i) || { name: "Resident" },
    loc = place(me.place),
    get = (i) => listings.find((l) => l.id === i),
    l = get(item),
    a = offers.find((o) => o.id === deal),
    own = l?.owner === id;
  const isSaved = (i) => d.saved.some((s) => s.item === i),
    mine = (o) => o.uid === id,
    open = (x) =>
      ["Open", "Reopened", "Applications received"].includes(x.status);
  function details(i) {
    pick(i);
    show("Listing");
  }
  function profile(i) {
    who(i);
    show("Resident");
  }
  function create(k) {
    setPost(k);
    show("Post");
  }
  function chat(o) {
    choose(o.id);
    pick(o.item);
    show("Chat");
  }
  const related = offers.filter((o) => o.item === item),
    active = related.find(
      (o) => mine(o) && ["Pending", "Selected"].includes(o.status),
    );
  const act = (op, args = {}, next) => send(op, { item, ...args }, next);
  const avatar = (i) => (
    <span className="avatar">
      {user(i)
        .name.split(" ")
        .map((s) => s[0])
        .join("")
        .slice(0, 2)}
    </span>
  );
  function resident(i) {
    let u = user(i),
      rs = reviews.filter((r) => r.target === i);
    return (
      <button className="row text-left" onClick={() => profile(i)}>
        {avatar(i)}
        <div>
          <strong>
            {u.name}{" "}
            {u.verified === "Verified" && (
              <CheckCircle2 className="inline active" size={15} />
            )}
          </strong>
          <small>
            {rs.length
              ? "★ " +
                (rs.reduce((s, r) => s + r.stars, 0) / rs.length).toFixed(1) +
                " · " +
                rs.length +
                " reviews"
              : "New neighbour"}
          </small>
        </div>
      </button>
    );
  }
  const price = (x) => money(x.price) + (x.price && x.unit ? "/" + x.unit : "");
  const distance = (x) =>
    x.distance == null
      ? "Distance unavailable"
      : x.distance
        ? x.distance < 1
          ? Math.round(x.distance * 1000) + " m"
          : x.distance + " km"
        : x.areaLabel || me.live
          ? "Nearby"
          : "Same society";
  function card(x) {
    let i = kinds.indexOf(x.kind),
      Icon = icons[i];
    return (
      <article key={x.id}>
        <button className="w-full text-left" onClick={() => details(x.id)}>
          <div className="pic">
            {x.photos.length ? (
              <img src={x.photos[0]} alt="" />
            ) : (
              <img
                className="fallback"
                src={asset("2-" + i + ".webp")}
                alt=""
              />
            )}
            <span className={"badge b" + i}>
              <Icon size={14} />
              {["", "Task", "For Rent", "Free"][i]}
            </span>
          </div>
          <div className="caption">
            <div className="flex justify-between gap-2 items-start">
              <h3>{x.title}</h3>
              <strong className="price">{price(x)}</strong>
            </div>
            <small className="row">
              <MapPin size={15} />
              {x.areaLabel || place(x.place).name} · {distance(x)}
            </small>
            <small className="row">
              <Clock3 size={14} />
              {x.kind === "Task" ? when(x) : age(x.created)}
            </small>
          </div>
        </button>
        <button
          className={"save " + (isSaved(x.id) ? "active" : "")}
          aria-label={isSaved(x.id) ? "Unsave" : "Save"}
          onClick={() => send("save", { item: x.id, undo: isSaved(x.id) })}
        >
          <Bookmark size={18} fill={isSaved(x.id) ? "currentColor" : "none"} />
        </button>
      </article>
    );
  }
  let list = listings.filter(
    (x) =>
      x.near &&
      (!work ||
        (x.owner !== id &&
          x.kind === "Task" &&
          !offers.some(
            (o) =>
              o.item === x.id &&
              mine(o) &&
              ["Pending", "Selected"].includes(o.status),
          ))) &&
      (kind === "All" || kind === x.kind) &&
      (!saved || isSaved(x.id)) &&
      (!limit || x.price <= Number(limit)) &&
      [x.title, x.description, x.kind, x.areaLabel || place(x.place).name]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (sort !== "Newest")
    list.sort((a, b) =>
      sort === "Soonest"
        ? (a.starts ?? Infinity) - (b.starts ?? Infinity)
        : sort === "Nearest"
          ? a.distance - b.distance
          : sort === "Highest price"
            ? b.price - a.price
            : a.price - b.price,
    );
  const home = page === "Home",
    navigation = ["Home", "Explore", "Post", "Messages", "Profile"];
  const actions = ["Find Help", "Earn Money", "Rent & Borrow", "Free Sharing"];
  const sections = [
    "My requests",
    "My applications",
    "My bookings",
    "Wallet",
    "Reviews",
    "Help & support",
    ...(me.admin ? ["Admin"] : []),
  ];
  const chats = offers.filter(
    (o) =>
      ["Selected", "Completed"].includes(o.status) ||
      messages.some((m) => m.room === o.id),
  );
  const report = (target, key) => {
    who(target);
    pick(key);
    show("Report");
  };
  const reviewList = (i) =>
    reviews
      .filter((r) => r.target === i)
      .map((r) => (
        <section key={r.deal}>
          <b>{"★".repeat(r.stars)}</b>
          <p>{r.body}</p>
        </section>
      ));
  function row(x, note, key = x.id) {
    return (
      <button key={key} className="line" onClick={() => details(x.id)}>
        <div>
          {x.title}
          <small>{note}</small>
        </div>
        <ChevronRight />
      </button>
    );
  }
  const empty = (t) => <div className="empty">{t}</div>;
  const ledger = (rows) =>
    rows.length
      ? rows.map((p) => (
          <div className="line" key={p.deal}>
            #{p.deal} · {new Date(p.created * 1000).toLocaleDateString("en-IN")}
            <span>
              {money(p.amount)} · ₹{p.fee} fee
            </span>
          </div>
        ))
      : empty("No completed paid transactions yet.");
  const earned = payments
    .filter((p) => p.payee === id)
    .sort((a, b) => b.created - a.created);
  const gross = earned.reduce((s, p) => s + p.amount, 0),
    fees = earned.reduce((s, p) => s + p.fee, 0),
    net = gross - fees;
  const pending = offers.filter(
    (o) =>
      o.status === "Selected" &&
      o.price > 0 &&
      (get(o.item).kind === "Task" ? mine(o) : get(o.item).owner === id),
  );
  const wallet = (
    <div className="wallet">
      <div className="balance">
        <div className="row">
          <Wallet size={21} />
          Estimated net earnings
        </div>
        <strong>{rupees(net)}</strong>
        <div className="row justify-between">
          <div>
            Gross earnings<b>{rupees(gross)}</b>
          </div>
          <div>
            Estimated fees<b>{rupees(fees)}</b>
          </div>
        </div>
      </div>
      <div className="line">
        Minimum withdrawal <strong>{rupees(d.payouts.minimumRupees)}</strong>
      </div>
      <p>
        Withdrawals aren’t available yet. Payments for completed tasks and
        rentals go directly to you, so they don’t count towards this minimum.
      </p>
      {pending.length > 0 && (
        <>
          <h3>Upcoming earnings</h3>
          {pending.map((o) =>
            row(
              get(o.item),
              rupees(o.price) + " before fees / " + when(get(o.item)),
              o.id,
            ),
          )}
        </>
      )}
      <h3>Earnings history</h3>
      {earned.length
        ? earned.map((p) => {
            const x = get(offers.find((o) => o.id === p.deal)?.item);
            return (
              <button
                key={p.deal}
                className="line"
                onClick={() => details(x.id)}
              >
                <div>
                  {x.title}
                  <small>
                    {new Date(p.created * 1000).toLocaleDateString("en-IN")} /{" "}
                    {rupees(p.amount)} less {rupees(p.fee)} fee
                  </small>
                </div>
                <strong className="active">{rupees(p.amount - p.fee)}</strong>
              </button>
            );
          })
        : empty("Finish a paid task or rental to see earnings here.")}
      <button
        className="primary mt-5"
        onClick={() => {
          nav("Explore");
          filter("Task");
          setWork(true);
          order("Soonest");
        }}
      >
        Find nearby work <ArrowRight size={17} />
      </button>
    </div>
  );
  return (
    <>
      <header>
        <div className="shell bar">
          {logo}
          <button
            className="location row"
            onClick={() => {
              locality(loc.locality);
              show("Location");
            }}
          >
            <MapPin size={19} />
            {me.live ? "Live location" : loc.locality}
            <ChevronDown size={16} />
          </button>
          <nav>
            {navigation.map((n, i) => {
              let Icon = [House, Compass, Plus, MessageCircle, UserRound][i];
              return (
                <button
                  className={(page === n ? "active " : "") + "nav" + i}
                  key={n}
                  onClick={() => (i === 2 ? create("Task") : nav(n))}
                >
                  <Icon size={20} />
                  {n}
                </button>
              );
            })}
          </nav>
          <button className="primary desktop" onClick={() => create("Task")}>
            <Plus size={20} /> Post
          </button>
          <button
            className="walletLink row"
            title="Earnings wallet"
            aria-label={"Wallet, estimated net earnings " + rupees(net)}
            onClick={() => show("Wallet")}
          >
            <Wallet size={18} />
            {rupees(net)}
          </button>
          <button
            className="bell"
            aria-label="Notifications"
            onClick={() => {
              show("Notifications");
              send("read");
            }}
          >
            <Bell size={22} />
            {notifications.some((n) => !n.seen) && <i />}
          </button>
          <button
            className="row desktop"
            aria-label="Profile"
            onClick={() => nav("Profile")}
          >
            {avatar(id)}
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      <main className="shell">
        {pages && (
          <div className="demoNote">
            <strong>Interactive demo</strong> ·{" "}
            {d.memoryOnly
              ? "Changes last until reload."
              : "Changes stay in this browser."}{" "}
            <button onClick={() => show("Demo accounts")}>
              Switch account
            </button>
          </div>
        )}
        {!modal && msg}
        {(home || page === "Explore") && (
          <>
            <div className={home ? "hero" : "explore"}>
              <h1>
                {home ? (
                  <>
                    Hello, {me.name.split(" ")[0]}! <span>👋</span>
                  </>
                ) : (
                  "Explore nearby"
                )}
              </h1>
              {home && <p>What do you need in your neighbourhood today?</p>}
              <form
                className="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("feed")
                    .scrollIntoView({ behavior: "smooth" });
                }}
              >
                <Search size={21} />
                <input
                  aria-label="Search listings"
                  placeholder="Search tasks, items, and more"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
                {q && (
                  <button type="button" onClick={() => search("")}>
                    <X size={18} />
                  </button>
                )}
                <button aria-label="Search">
                  <ArrowRight size={20} />
                </button>
              </form>
            </div>
            {home && (
              <div className="actions">
                {actions.map((name, i) => (
                  <button
                    key={name}
                    onClick={() => {
                      if (!i) return create("Task");
                      nav("Explore");
                      filter(kinds[i]);
                      if (i === 1) {
                        setWork(true);
                        order("Soonest");
                      }
                    }}
                  >
                    <div>
                      <h3>{name}</h3>
                      <small>
                        {
                          [
                            "Post a task",
                            "Find local tasks",
                            "Explore items",
                            "Give or get items",
                          ][i]
                        }
                      </small>
                      <ArrowRight size={19} />
                    </div>
                    <img src={asset("2-" + i + ".webp")} />
                  </button>
                ))}
              </div>
            )}
            <section id="feed">
              <div className="row justify-between">
                <h2>{work ? "Available work" : "Nearby listings"}</h2>
                <button
                  className="row active font-semibold"
                  onClick={() => {
                    locality(loc.locality);
                    show("Location");
                  }}
                >
                  <Navigation size={16} />
                  Within {me.radius} km
                  <ChevronDown size={15} />
                </button>
              </div>
              {!home && (
                <div className="workbar wrap">
                  <button
                    className="chip active"
                    onClick={() => {
                      locality(loc.locality);
                      show("Location");
                    }}
                  >
                    <LocateFixed size={17} />
                    {me.live ? "Live location" : "Use my location"}
                  </button>
                  <button
                    className={"chip " + (work ? "on" : "")}
                    onClick={() => {
                      filter("Task");
                      setWork(true);
                      order("Soonest");
                    }}
                  >
                    Upcoming work
                  </button>
                  {work && (
                    <small>
                      {sort === "Soonest"
                        ? "Scheduled jobs first, then flexible work"
                        : "Showing jobs you can apply for"}
                    </small>
                  )}
                </div>
              )}
              <div className="filters">
                <div className="row">
                  {labels.map((s, i) => (
                    <button
                      key={s}
                      className={"chip " + (kind === kinds[i] ? "on" : "")}
                      onClick={() => {
                        filter(kinds[i]);
                        setWork(false);
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <button
                  className={
                    "chip row " +
                    (saved || limit || sort !== "Newest" ? "active" : "")
                  }
                  onClick={() => show("Filters")}
                >
                  <SlidersHorizontal size={16} />
                  Filters
                </button>
              </div>
              {list.length ? (
                <div className="cards">{list.map(card)}</div>
              ) : (
                empty(
                  <>
                    No nearby matches. Try a larger radius or another location.{" "}
                    <button className="active" onClick={() => nav(page)}>
                      Clear filters
                    </button>
                  </>,
                )
              )}
            </section>
          </>
        )}
        {page === "Messages" && (
          <div className="panel">
            <h2>Messages</h2>
            {chats.length
              ? chats.map((o) => (
                  <button key={o.id} className="line" onClick={() => chat(o)}>
                    <div>
                      {user(mine(o) ? get(o.item).owner : o.uid).name} ·{" "}
                      {get(o.item).title}
                      <small>
                        {messages.filter((m) => m.room === o.id).at(-1)?.body ||
                          o.status}
                      </small>
                    </div>
                    <ChevronRight />
                  </button>
                ))
              : empty("Private chats appear once an applicant is selected.")}
          </div>
        )}

        {page === "Profile" && (
          <div className="panel">
            <div className="row justify-between">
              {resident(id)}
              <button
                className="chip"
                onClick={() => {
                  locality(loc.locality);
                  show("Edit profile");
                }}
              >
                Edit profile
              </button>
            </div>
            <p>
              {loc.name} · {loc.locality} · {user(id).verified || "Unverified"}
            </p>
            {!user(id).verified && (
              <button className="active" onClick={() => send("verify")}>
                Request society verification
              </button>
            )}
            <div className="wrap my-5">
              {sections.map((s) => (
                <button
                  key={s}
                  className={"chip " + (s === tab ? "on" : "")}
                  onClick={() => switchTab(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            <h2>{tab}</h2>
            {tab === "My requests" &&
              (listings.some((x) => x.owner === id)
                ? listings
                    .filter((x) => x.owner === id)
                    .map((x) =>
                      row(
                        x,
                        x.status +
                          " · " +
                          offers.filter(
                            (o) => o.item === x.id && o.status === "Pending",
                          ).length +
                          " pending",
                      ),
                    )
                : empty("Your posts will appear here."))}
            {["My applications", "My bookings"].includes(tab) &&
              (() => {
                let rows = offers.filter((o) =>
                  tab === "My applications"
                    ? mine(o) && get(o.item).kind === "Task"
                    : get(o.item).kind !== "Task" ||
                      ["Selected", "Completed"].includes(o.status),
                );
                return rows.length
                  ? rows.map((o) =>
                      row(
                        get(o.item),
                        o.status +
                          " · " +
                          money(o.price) +
                          " · " +
                          user(o.uid).name,
                        o.id,
                      ),
                    )
                  : empty("Nothing here yet.");
              })()}
            {tab === "Wallet" && wallet}
            {tab === "Reviews" &&
              (reviews.some((r) => r.target === id)
                ? reviewList(id)
                : empty("Reviews appear after completed work."))}
            {tab === "Help & support" && (
              <>
                <p>
                  Posting is free. Settle directly after checking work or
                  handover. Fees shown are estimates. Agree deposit returns and
                  cancellation terms in chat before meeting. NearNest holds no
                  funds and cannot issue refunds. Request a refund from the
                  other party and report unresolved disputes here.
                </p>
                <button className="chip" onClick={() => report(null, null)}>
                  Contact support
                </button>
                {d.reports.map((r) => (
                  <p key={r.id}>
                    {r.status} · {r.body}
                  </p>
                ))}
                {d.blocks.map((b) => (
                  <button
                    className="chip"
                    key={b.target}
                    onClick={() =>
                      send("block", { target: b.target, undo: true })
                    }
                  >
                    Unblock {user(b.target).name} #{b.target}
                  </button>
                ))}
              </>
            )}
            {tab === "Admin" && me.admin && (
              <>
                <p>
                  {users.length} accounts ·{" "}
                  {new Set(offers.map((o) => o.uid)).size} applicants ·{" "}
                  {listings.filter((x) => x.status === "Completed").length}{" "}
                  completed listings
                </p>
                <h3>Accounts</h3>
                {users
                  .filter((u) => u.id !== id)
                  .map((u) => (
                    <div className="line" key={u.id}>
                      {u.name} #{u.id}{" "}
                      {u.verified === "Pending" && (
                        <button
                          className="chip"
                          onClick={() => send("approve", { target: u.id })}
                        >
                          Verify
                        </button>
                      )}
                      <button
                        className="chip"
                        onClick={() => send("ban", { target: u.id })}
                      >
                        {u.banned ? "Restore" : "Suspend"}
                      </button>
                    </div>
                  ))}
                <h3>Reports</h3>
                {d.reports.map((r) => (
                  <section key={r.id}>
                    #{r.uid} · {r.body} · {r.status}{" "}
                    {r.target && "about #" + r.target}
                    {r.item && (
                      <button className="chip" onClick={() => details(r.item)}>
                        Listing
                      </button>
                    )}
                    {r.status === "Open" && (
                      <form
                        onSubmit={submit((v) =>
                          send("resolve", { report: r.id, ...v }),
                        )}
                      >
                        <Field name="body" label="Response" />
                        <button className="primary">Resolve</button>
                      </form>
                    )}
                  </section>
                ))}
                <h3>Categories</h3>
                {categories.map((c) => (
                  <form
                    className="line"
                    key={c.kind}
                    onSubmit={submit((v) =>
                      send("category", { ...v, kind: c.kind }),
                    )}
                  >
                    <Field
                      label={c.kind + " fee %"}
                      name="fee"
                      type="number"
                      min="0"
                      max="30"
                      readOnly={c.kind === "Free"}
                      value={c.fee}
                    />
                    <label>
                      Allow posts
                      <input
                        type="checkbox"
                        name="enabled"
                        defaultChecked={c.enabled}
                      />
                    </label>
                    <button className="chip">Save</button>
                  </form>
                ))}
                <h3>Transactions</h3>
                {ledger(payments)}
                <h3>Listings</h3>
                {listings.map((x) => row(x, x.status))}
              </>
            )}
            <section>
              <button
                className="chip"
                onClick={() => {
                  nav("Explore");
                  only(true);
                }}
              >
                Saved listings
              </button>{" "}
              <button
                className="chip"
                onClick={() => send("auth", { logout: true })}
              >
                Sign out
              </button>
            </section>
            {accounts}
          </div>
        )}
        <footer>
          NearNest · Your Neighbourhood. Your People. Your Opportunities.
          {d.demo && <div>Local pilot · Sample accounts and listings</div>}
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => show("")}
        onClick={(e) => {
          if (e.target === dialog.current) show("");
        }}
      >
        <div className="sheet" key={modal}>
          <div className="row justify-between mb-4">
            <h2>{modal === "Listing" ? l?.kind + " details" : modal}</h2>
            <button
              className="chip"
              aria-label="Close"
              onClick={() => show("")}
            >
              <X size={18} />
            </button>
          </div>
          {modal === "Demo accounts" && accounts}
          {modal === "Wallet" && wallet}
          {modal === "Location" && (
            <section className="geo">
              <button
                className="primary"
                disabled={finding || busy}
                onClick={() => locate()}
              >
                <LocateFixed size={18} />
                {finding
                  ? "Finding you..."
                  : me.live
                    ? "Refresh location"
                    : "Use my live location"}
              </button>
              <p>
                Find work anywhere. Your browser rounds your location before
                sharing it with NearNest. It updates every minute while open and
                expires after 15 minutes without updates.
              </p>
              {me.live && (
                <button className="chip" onClick={stopLive}>
                  Stop live location
                </button>
              )}
            </section>
          )}
          {["Location", "Edit profile"].includes(modal) && (
            <form
              onSubmit={submit((v) => send("profile", { ...me, ...v }, ""))}
            >
              {modal === "Edit profile" && (
                <>
                  <Field name="name" label="Name" value={me.name} />
                  <Field
                    name="bio"
                    label="About you and your skills"
                    area
                    optional
                    value={me.bio}
                  />
                </>
              )}
              <label>
                Locality
                <select value={area} onChange={(e) => locality(e.target.value)}>
                  {[...new Set(places.map((p) => p.locality))].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <Field
                key={area}
                name="place"
                label="Society"
                options={locations.filter((x) => place(x[0]).locality === area)}
                value={me.place}
              />
              <Field
                name="radius"
                label="Show listings within"
                options={[1, 1.5, 2, 5, 10, 25].map((v) => [v, v + " km"])}
                value={me.radius}
              />
              <p>
                {me.live
                  ? "Live location overrides your saved society until stopped."
                  : "Distances use approximate society centres."}{" "}
                Changing society clears verification.
              </p>
              <button className="primary">Save changes</button>
            </form>
          )}
          {modal === "Filters" && (
            <form
              onSubmit={submit((v) => {
                order(v.sort);
                setLimit(v.max);
                only(!!v.saved);
                show("");
              })}
            >
              <Field
                name="sort"
                label="Sort by"
                options={[
                  "Newest",
                  "Soonest",
                  "Nearest",
                  "Highest price",
                  "Lowest price",
                ]}
                value={sort}
              />
              <Field
                name="max"
                type="number"
                min="0"
                optional
                label="Maximum price (₹)"
                value={limit}
              />
              <label className="row">
                <input type="checkbox" name="saved" defaultChecked={saved} />
                Saved only
              </label>
              <button className="primary">Apply filters</button>
              <button
                type="button"
                onClick={() => {
                  order("Newest");
                  setLimit("");
                  only(false);
                  show("");
                }}
              >
                Reset filters
              </button>
            </form>
          )}
          {modal === "Post" && (
            <>
              <div className="wrap">
                {kinds.slice(1).map((k, i) => (
                  <button
                    key={k}
                    className={"chip " + (post === k ? "on" : "")}
                    onClick={() => setPost(k)}
                  >
                    {labels[i + 1]}
                  </button>
                ))}
              </div>
              {categories.find((c) => c.kind === post)?.enabled ? (
                <form
                  key={post}
                  onSubmit={submit((v, f) =>
                    send(
                      "post",
                      { ...v, photos: f.getAll("photos"), kind: post },
                      (r) => details(r.item),
                    ),
                  )}
                >
                  <p>
                    {me.live
                      ? "Posting near your live location"
                      : loc.name + " / " + loc.locality}{" "}
                    / Free to post
                  </p>
                  {me.live && (
                    <Field
                      name="areaLabel"
                      label="Public neighbourhood and city"
                      placeholder="Area only, no exact address"
                      maxLength={55}
                    />
                  )}
                  <Field
                    name="title"
                    label={post === "Task" ? "Task title" : "Item name"}
                    maxLength={75}
                  />
                  <Field
                    area
                    name="description"
                    label="Description"
                    placeholder="Leave out phone numbers and flat details"
                  />
                  <Field
                    name="photos"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    optional
                    label="Photos · up to 3, 4 MB total"
                  />
                  {post === "Task" && (
                    <Field
                      type="datetime-local"
                      name="starts"
                      optional
                      label="Scheduled start (optional, local time)"
                    />
                  )}
                  <Field
                    optional={post === "Task"}
                    name="timing"
                    label={
                      post === "Task"
                        ? "Time preferences (optional)"
                        : "Availability"
                    }
                  />
                  {post === "Task" ? (
                    <Field
                      name="slots"
                      type="number"
                      min="1"
                      max="10"
                      value={1}
                      label="Helpers needed"
                    />
                  ) : (
                    <Field
                      area
                      name="details"
                      label="Condition and pickup / return instructions"
                    />
                  )}
                  {post !== "Free" && (
                    <Field
                      name="price"
                      type="number"
                      min="0"
                      label={
                        post === "Task"
                          ? "Budget per helper (₹)"
                          : "Rental rate (₹) · 0 to lend for free"
                      }
                    />
                  )}
                  {post === "Rental" && (
                    <>
                      <Field
                        name="unit"
                        label="Rate per"
                        options={["day", "hour"]}
                      />
                      <Field
                        name="deposit"
                        label="Refundable deposit (₹)"
                        type="number"
                        min="0"
                        value={0}
                      />
                    </>
                  )}
                  <button className="primary" disabled={busy}>
                    {busy ? "Publishing…" : "Publish listing"}
                  </button>
                </form>
              ) : (
                <p>Posting in this category is paused.</p>
              )}
            </>
          )}
          {modal === "Notifications" &&
            (notifications.length
              ? notifications.map((n) => (
                  <button
                    className="line"
                    key={n.id}
                    onClick={() =>
                      get(n.item) ? details(n.item) : nav("Profile")
                    }
                  >
                    {n.body}
                    <small>{age(n.created)}</small>
                  </button>
                ))
              : empty("No updates yet."))}
          {modal === "Listing" &&
            (!l ? (
              empty("This listing is no longer available.")
            ) : (
              <>
                <div className="flex overflow-auto">
                  {l.photos.map((src) => (
                    <img
                      className="rounded-xl max-h-60 w-full shrink-0 object-cover"
                      key={src}
                      src={src}
                    />
                  ))}
                </div>
                <section>
                  <h2>{l.title}</h2>
                  <h3 className="active">
                    {price(l)} {l.slots > 1 && "per helper"} · {l.status}
                  </h3>
                  <p>
                    {l.areaLabel || place(l.place).name} · {distance(l)} ·{" "}
                    {when(l)}
                    {l.starts && l.timing !== "Flexible"
                      ? " / " + l.timing
                      : ""}
                  </p>
                  <p>{l.description}</p>
                  <p>
                    {l.details} {l.deposit > 0 && "· Deposit ₹" + l.deposit}
                  </p>
                  {l.slots > 1 && (
                    <p>
                      {related.filter((o) => o.status === "Selected").length} of{" "}
                      {l.slots} selected
                    </p>
                  )}
                  {resident(l.owner)}
                </section>
                {!own && !active && l.near && (
                  <button
                    className="primary w-full"
                    onClick={() => show("Apply")}
                  >
                    {l.kind === "Task"
                      ? "Apply"
                      : l.kind === "Rental"
                        ? "Request booking"
                        : "Request item"}
                  </button>
                )}
                {related.map((o) => (
                  <section key={o.id} className="deal">
                    {own && resident(o.uid)}
                    <h3>
                      {o.status} · {money(o.price)}
                    </h3>
                    <p>{o.note}</p>
                    <div className="wrap">
                      {own && open(l) && o.status === "Pending" && (
                        <>
                          <button
                            className="primary"
                            onClick={() => act("select", { deal: o.id })}
                          >
                            {l.kind === "Task" ? "Select helper" : "Approve"}
                          </button>
                          <button
                            className="chip"
                            onClick={() => act("reject", { deal: o.id })}
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {["Selected", "Completed"].includes(o.status) && (
                        <button className="chip" onClick={() => chat(o)}>
                          Chat
                        </button>
                      )}
                      {!own && ["Selected", "Pending"].includes(o.status) && (
                        <button
                          className="chip"
                          onClick={() => act("withdraw", { deal: o.id })}
                        >
                          Cancel{" "}
                          {o.status === "Pending" ? "application" : "booking"}
                        </button>
                      )}
                      {o.status === "Completed" &&
                        !reviews.some(
                          (r) => r.deal === o.id && r.uid === id,
                        ) && (
                          <button
                            className="primary"
                            onClick={() => {
                              choose(o.id);
                              show("Review");
                            }}
                          >
                            Leave review
                          </button>
                        )}
                    </div>
                  </section>
                ))}
                <div className="wrap mt-4">
                  {own && l.status === "Assigned" && (
                    <button className="primary" onClick={() => act("start")}>
                      {l.kind === "Task" ? "Start task" : "Start handover"}
                    </button>
                  )}
                  {own && l.status === "In progress" && (
                    <button className="primary" onClick={() => act("finish")}>
                      {l.kind === "Rental"
                        ? "Confirm return"
                        : "Confirm completion"}
                    </button>
                  )}
                  {own &&
                    (l.status === "Paused" ||
                      (l.status === "Completed" && l.kind === "Rental")) && (
                      <button className="primary" onClick={() => act("reopen")}>
                        Reopen listing
                      </button>
                    )}
                  {(own || me.admin) &&
                    !["Cancelled", "Completed"].includes(l.status) && (
                      <button
                        className="chip"
                        onClick={() => show("Cancel listing")}
                      >
                        Cancel listing
                      </button>
                    )}
                  {!own && (
                    <button
                      className="chip"
                      onClick={() => report(l.owner, item)}
                    >
                      Report listing
                    </button>
                  )}
                </div>
                {(own || related.length > 0) && (
                  <details className="mt-4">
                    <summary>Activity history</summary>
                    {d.history
                      .filter((h) => h.item === item)
                      .map((h) => (
                        <small key={h.id}>
                          {h.event} · {age(h.created)}
                        </small>
                      ))}
                  </details>
                )}
              </>
            ))}
          {modal === "Cancel listing" && (
            <button
              className="primary"
              onClick={() => act("cancel", {}, "Listing")}
            >
              Confirm cancellation for everyone
            </button>
          )}
          {modal === "Apply" && l && (
            <form onSubmit={submit((v) => act("apply", v, "Listing"))}>
              <h3>
                {l.title} · {price(l)}
              </h3>
              <Field name="note" area label="Message and preferred time" />
              {l.kind === "Task" && (
                <Field
                  name="price"
                  label="Proposed price (₹)"
                  type="number"
                  min="0"
                  value={l.price}
                />
              )}
              {l.kind === "Rental" && (
                <Field
                  name="units"
                  label={"Number of " + l.unit + "s"}
                  min="1"
                  max="60"
                  type="number"
                  value={1}
                />
              )}
              <p>
                Settle directly. Estimated platform fee on earnings is{" "}
                {categories.find((c) => c.kind === l.kind).fee}%.
              </p>
              <button className="primary">Send request</button>
            </form>
          )}
          {modal === "Chat" && a && (
            <>
              <button className="active" onClick={() => details(item)}>
                {l.title} · {l.status}
              </button>
              <section>{resident(own ? a.uid : l.owner)}</section>
              <div className="thread">
                {messages
                  .filter((m) => m.room === deal)
                  .map((m) => (
                    <div key={m.id} className={mine(m) ? "mine" : ""}>
                      {m.body}
                      <small>{age(m.created)}</small>
                    </div>
                  ))}
                <span ref={bottom} />
              </div>
              {a.status === "Selected" && (
                <form
                  className="row"
                  onSubmit={submit((v) => act("message", { deal, ...v }), true)}
                >
                  <input name="body" placeholder="Write a message" required />
                  <button className="primary" disabled={busy} aria-label="Send">
                    <Send size={18} />
                  </button>
                </form>
              )}
            </>
          )}
          {modal === "Review" && (
            <form
              onSubmit={submit((v) => act("review", { deal, ...v }, "Listing"))}
            >
              <Field name="stars" label="Rating" options={[5, 4, 3, 2, 1]} />
              <Field area name="body" label="Review" />
              <button className="primary">Submit review</button>
            </form>
          )}
          {modal === "Resident" && (
            <>
              {resident(person)}
              <p>{user(person).bio}</p>
              <p>
                {user(person).verified === "Verified"
                  ? "Society verified"
                  : "Society not verified"}
              </p>
              {reviewList(person)}
              {person !== id && (
                <div className="wrap">
                  <button className="chip" onClick={() => report(person, item)}>
                    Report or dispute
                  </button>
                  <button
                    className="chip"
                    onClick={() => send("block", { target: person }, "")}
                  >
                    Block resident
                  </button>
                </div>
              )}
            </>
          )}
          {modal === "Report" && (
            <form
              onSubmit={submit((v) =>
                act("report", { ...v, target: person }, "Report received"),
              )}
            >
              <Field name="body" label="How can we help?" area />
              <button className="primary">Send to support</button>
            </form>
          )}
          {modal === "Report received" && (
            <p>Track your report in Profile under Help & support.</p>
          )}
          {msg}
        </div>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
