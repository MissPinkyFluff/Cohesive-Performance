import { useState, useEffect, useMemo } from "react";

/* ============================ DATA ============================ */

const CARDS = [
  { id: "starlit", name: "The Starlit Sister", glyph: "✶", rarity: "common", color: "#f5d990", fortune: "You are allowed to want things and still not buy them." },
  { id: "moon", name: "The Waiting Moon", glyph: "☾", rarity: "common", color: "#8ff5f5", fortune: "What you don't buy today, you'll barely remember tomorrow." },
  { id: "cart", name: "The Hollow Cart", glyph: "◌", rarity: "common", color: "#b388ff", fortune: "An empty cart is a full pocket." },
  { id: "comet", name: "The Comet's Tail", glyph: "☄", rarity: "rare", color: "#ff8fc7", fortune: "Desire passes like a comet. Let it streak by." },
  { id: "orbit", name: "The Patient Orbit", glyph: "◐", rarity: "common", color: "#8ff5f5", fortune: "Slow orbits gather the most light." },
  { id: "void", name: "The Void Mirror", glyph: "◈", rarity: "rare", color: "#b388ff", fortune: "The thing you crave is a reflection, not a need." },
  { id: "thread", name: "The Golden Thread", glyph: "⟡", rarity: "common", color: "#f5d990", fortune: "Every dollar kept is a thread back to your future." },
  { id: "wheel", name: "The Ninefold Wheel", glyph: "❂", rarity: "rare", color: "#f5d990", fortune: "The wheel turns. You are not where you were." },
  { id: "ledger", name: "The Quiet Ledger", glyph: "▦", rarity: "common", color: "#b388ff", fortune: "Numbers are just stars waiting to be counted." },
  { id: "smoke", name: "The Sister of Smoke", glyph: "∿", rarity: "common", color: "#c9a3ff", fortune: "Cravings are smoke. Watch them rise and vanish." },
  { id: "lantern", name: "The Lantern Keeper", glyph: "✦", rarity: "common", color: "#f5d990", fortune: "You light the way by choosing what matters." },
  { id: "tide", name: "The Cosmic Tide", glyph: "≈", rarity: "common", color: "#8ff5f5", fortune: "Resist the pull. The tide always returns." },
  { id: "coin", name: "The Feathered Coin", glyph: "◉", rarity: "common", color: "#f5d990", fortune: "Light purse, light heart." },
  { id: "twins", name: "The Mirror Twins", glyph: "⧉", rarity: "rare", color: "#8ff5f5", fortune: "Need and want wear the same face. Look closer." },
  { id: "eclipse", name: "The Eclipse", glyph: "◑", rarity: "rare", color: "#b388ff", fortune: "Sometimes the best purchase is the one you shadow out." },
  { id: "constellation", name: "The Constellation", glyph: "✺", rarity: "common", color: "#8ff5f5", fortune: "Small choices connect into something vast." },
  { id: "ember", name: "The Ember Witch", glyph: "✷", rarity: "common", color: "#ff8fc7", fortune: "Your willpower is a slow, warm fire." },
  { id: "threshold", name: "The Threshold", glyph: "⬡", rarity: "rare", color: "#f5d990", fortune: "You stood at the cart and walked away. That's power." },
  { id: "vault", name: "The Stardust Vault", glyph: "❉", rarity: "rare", color: "#8ff5f5", fortune: "What you save becomes what you can someday spend freely." },
  { id: "deck", name: "The Whispering Deck", glyph: "✴", rarity: "rare", color: "#c9a3ff", fortune: "The deck remembers every day you chose yourself." },
  { id: "aurora", name: "The Aurora", glyph: "☼", rarity: "rare", color: "#ff8fc7", fortune: "Joy doesn't ship in a box." },
  { id: "homecoming", name: "The Homecoming", glyph: "✧", rarity: "legendary", color: "#ffe9a8", fortune: "The Sisterhood waited. You kept your fortune, and it kept you." },
];

const STORY = [
  { day: 1, text: "You were cast from the Sisterhood for trading your fortunes away for trinkets. The cosmic wheel sits dark before you. Draw, and begin again." },
  { day: 3, text: "Three turns of the wheel. The first sparks return to your fingertips. Madame Stardust whispers from the dark: \"You remember restraint. Good.\"" },
  { day: 7, text: "A week unbought. The wheel hums awake. Your familiar — a smoke-cat named Ledger — uncurls and pads back to your side." },
  { day: 14, text: "Two weeks. In a far constellation, the Sisters have noticed your discipline. A letter arrives, sealed with cooling starlight." },
  { day: 21, text: "Twenty-one turns. The trinket-hunger that exiled you has quieted to a whisper. You are becoming someone the wheel trusts." },
  { day: 30, text: "A full moon-cycle kept. The gates of the Sisterhood shimmer open before you. Welcome home, Sister. You were always worth more than the cart." },
];

const STORAGE_KEY = "cosmic-wheel-v1";

const defaultState = () => ({
  lastCheckIn: null,
  noBuyStreak: 0,
  longestStreak: 0,
  totalDays: 0,
  pot: 0,
  consecutiveWait: 0,
  starlightSaved: 0,
  cards: {},
  todayCard: null,
  dailyBase: 40,
  cravingsResisted: 0,
  stardust: 0,
  ownedCos: { skin_starlight: true, robe_midnight: true, hair_waves: true, hat_none: true, aura_none: true, acc_none: true },
  equipped: { skin: "skin_starlight", robe: "robe_midnight", hair: "hair_waves", hat: "hat_none", aura: "aura_none", acc: "acc_none" },
  lastRecapWeek: null,
  history: [],
});

const todayStr = () => new Date().toLocaleDateString("en-CA");

function pickCard(streak, owned) {
  if (streak >= 30 && !owned["homecoming"]) return "homecoming";
  const uncollected = CARDS.filter((c) => c.id !== "homecoming" && !owned[c.id]);
  const pool = uncollected.length ? uncollected : CARDS.filter((c) => c.id !== "homecoming");
  const weight = (c) => {
    if (c.rarity === "legendary") return 0;
    if (c.rarity === "rare") return 2 + streak * 0.6;
    return 10;
  };
  const total = pool.reduce((s, c) => s + weight(c), 0);
  let r = Math.random() * total;
  for (const c of pool) {
    r -= weight(c);
    if (r <= 0) return c.id;
  }
  return pool[0].id;
}

const cardById = (id) => CARDS.find((c) => c.id === id);

const sundayKey = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - x.getDay());
  return x.toLocaleDateString("en-CA");
};

/* ============================ TIME OF DAY ============================ */

function getTimeOfDay(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

const TIME_THEMES = {
  dawn: {
    name: "Dawn",
    glyph: "✶",
    sky: "radial-gradient(120% 80% at 50% 0%, #ffb27a 0%, #b388ff 42%, #170a36 100%)",
    accent: "#ffcf9e",
    starDim: 0.35,
    greeting: "The sky blushes gold. A soft hour to begin again.",
  },
  day: {
    name: "Daylight",
    glyph: "☉",
    sky: "radial-gradient(120% 80% at 50% 0%, #6a8fd6 0%, #4a2f8f 45%, #170a36 100%)",
    accent: "#8ff5f5",
    starDim: 0.15,
    greeting: "The wheel rests quietly beneath the daylit sky.",
  },
  dusk: {
    name: "Dusk",
    glyph: "✦",
    sky: "radial-gradient(120% 80% at 50% 0%, #ff8fc7 0%, #6a4fae 45%, #170a36 100%)",
    accent: "#ff8fc7",
    starDim: 0.6,
    greeting: "Dusk gathers its violet hush. The cards begin to stir.",
  },
  night: {
    name: "Night",
    glyph: "☾",
    sky: "radial-gradient(120% 80% at 50% 0%, #2a1654 0%, #170a36 45%, #0a0420 100%)",
    accent: "#c9a3ff",
    starDim: 1,
    greeting: "Night wraps the Sisterhood in starlight. The wheel is wide awake.",
  },
};

/* ============================ APP ============================ */

export default function CosmicWheel() {
  const [state, setState] = useState(null);
  const [tab, setTab] = useState("ritual");
  const [phase, setPhase] = useState("idle"); // idle | ask | amount | draw | reveal | done
  const [flipped, setFlipped] = useState(false);
  const [drawnId, setDrawnId] = useState(null);
  const [boughtToday, setBoughtToday] = useState(false);
  const [amount, setAmount] = useState("");
  const [burst, setBurst] = useState(false);
  const [panicOpen, setPanicOpen] = useState(false);
  const [recap, setRecap] = useState(null);
  const [unlockCelebrate, setUnlockCelebrate] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const timeOfDay = getTimeOfDay(now);
  const theme = TIME_THEMES[timeOfDay];

  const celebrateParticles = useMemo(
    () =>
      Array.from({ length: 24 }, () => ({
        tx: (Math.random() - 0.5) * 320,
        ty: (Math.random() - 0.5) * 360,
        d: Math.random() * 0.15,
        c: ["#f5d990", "#ff8fc7", "#8ff5f5", "#b388ff"][Math.floor(Math.random() * 4)],
      })),
    [unlockCelebrate]
  );

  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, () => ({
        x: Math.random() * 100,
        y: Math.random() * 100,
        s: Math.random() * 2 + 1,
        d: Math.random() * 4,
        o: Math.random() * 0.6 + 0.2,
      })),
    []
  );

  // load
  useEffect(() => {
    (async () => {
      let loaded = defaultState();
      try {
        if (typeof window !== "undefined" && window.storage) {
          const res = await window.storage.get(STORAGE_KEY);
          if (res && res.value) {
            const saved = JSON.parse(res.value);
            const base = defaultState();
            loaded = {
              ...base,
              ...saved,
              ownedCos: { ...base.ownedCos, ...(saved.ownedCos || {}) },
              equipped: { ...base.equipped, ...(saved.equipped || {}) },
            };
          }
        }
      } catch (e) {
        /* first run / no key */
      }
      setState(loaded);
      if (loaded.lastCheckIn === todayStr()) {
        setPhase("done");
        setDrawnId(loaded.todayCard);
      }
    })();
  }, []);

  const persist = async (next) => {
    setState(next);
    try {
      if (typeof window !== "undefined" && window.storage) {
        await window.storage.set(STORAGE_KEY, JSON.stringify(next));
      }
    } catch (e) {
      /* ignore */
    }
  };

  if (!state) {
    return (
      <div className="cw-root cw-center">
        <style>{CSS}</style>
        <div className="cw-loading">✶ consulting the wheel ✶</div>
      </div>
    );
  }

  const alreadyToday = state.lastCheckIn === todayStr();
  const storyUnlocked = STORY.filter((s) => state.longestStreak >= s.day || (s.day === 1 && state.totalDays >= 1));
  const collectedCount = Object.keys(state.cards).length;
  const recapAvailable = state.totalDays >= 3 && state.lastRecapWeek !== sundayKey();

  /* -------- actions -------- */
  const beginRitual = () => setPhase("ask");

  const chooseResisted = () => {
    setBoughtToday(false);
    setPhase("draw");
  };
  const chooseBought = () => {
    setBoughtToday(true);
    setPhase("amount");
  };

  const confirmAmount = () => setPhase("draw");

  const doDraw = () => {
    const id = pickCard(state.noBuyStreak, state.cards);
    setDrawnId(id);
    setBurst(true);
    setTimeout(() => setFlipped(true), 120);
    setTimeout(() => setBurst(false), 900);

    // compute next state
    const spent = boughtToday ? Math.max(0, parseFloat(amount) || 30) : 0;
    const next = { ...state, cards: { ...state.cards } };
    next.cards[id] = (next.cards[id] || 0) + 1;
    next.totalDays += 1;
    next.lastCheckIn = todayStr();
    next.todayCard = id;

    if (boughtToday) {
      next.pot = Math.max(0, state.pot - spent);
      next.consecutiveWait = 0;
      next.noBuyStreak = 0;
    } else {
      next.consecutiveWait = state.consecutiveWait + 1;
      const interest = next.consecutiveWait * 5;
      const add = state.dailyBase + interest;
      next.pot = state.pot + add;
      next.starlightSaved = state.starlightSaved + add;
      next.noBuyStreak = state.noBuyStreak + 1;
      next.longestStreak = Math.max(state.longestStreak, next.noBuyStreak);
    }
    next.stardust = (state.stardust || 0) + (boughtToday ? 3 : 10);
    next.history = [
      { date: todayStr(), bought: boughtToday, amount: spent, cardId: id },
      ...state.history,
    ].slice(0, 60);

    setTimeout(() => {
      persist(next);
      setPhase("reveal");
    }, 950);
  };

  const finishReveal = () => {
    setPhase("done");
    setFlipped(false);
  };

  const setBase = (delta) => {
    const v = Math.min(80, Math.max(20, state.dailyBase + delta));
    persist({ ...state, dailyBase: v });
  };

  const resistCraving = () => {
    persist({
      ...state,
      cravingsResisted: (state.cravingsResisted || 0) + 1,
      stardust: (state.stardust || 0) + 5,
    });
  };

  const unlockCos = (item) => {
    if ((state.stardust || 0) < item.cost) return;
    persist({
      ...state,
      stardust: state.stardust - item.cost,
      ownedCos: { ...state.ownedCos, [item.id]: true },
      equipped: { ...state.equipped, [item.cat]: item.id },
    });
    setUnlockCelebrate(item);
    setTimeout(() => setUnlockCelebrate((cur) => (cur && cur.id === item.id ? null : cur)), 2800);
  };

  const equipCos = (item) => {
    persist({ ...state, equipped: { ...state.equipped, [item.cat]: item.id } });
  };

  const openRecap = () => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    const cutoffStr = cutoff.toLocaleDateString("en-CA");
    const recent = state.history.filter((h) => h.date >= cutoffStr);
    const noBuyDays = recent.filter((h) => !h.bought).length;
    const banked = noBuyDays * state.dailyBase;
    const bonusId = pickCard(state.noBuyStreak + 6, state.cards);
    const next = { ...state, cards: { ...state.cards } };
    next.cards[bonusId] = (next.cards[bonusId] || 0) + 1;
    next.stardust = (state.stardust || 0) + 25;
    next.lastRecapWeek = sundayKey();
    persist(next);
    setRecap({ noBuyDays, banked, bonusId });
  };

  /* -------- derived display -------- */
  const drawn = drawnId ? cardById(drawnId) : null;
  const projectedYear = Math.round((state.starlightSaved / Math.max(1, state.totalDays)) * 365);

  return (
    <div className="cw-root" style={{ background: theme.sky, "--time-accent": theme.accent }}>
      <style>{CSS}</style>

      {/* starfield + wheel bg */}
      <div className="cw-bg">
        {stars.map((s, i) => (
          <span
            key={i}
            className="cw-star"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.s,
              height: s.s,
              opacity: s.o * theme.starDim,
              animationDelay: `${s.d}s`,
            }}
          />
        ))}
        <div className="cw-wheel-bg">
          <Wheel />
        </div>
      </div>

      <div className="cw-content">
        <header className="cw-header">
          <p className="cw-eyebrow">The Cosmic Wheel</p>
          <h1 className="cw-title">Sisterhood of the Unbought</h1>
          <div className="cw-time-pill">
            <span className="cw-time-glyph">{theme.glyph}</span>
            <span>{theme.name}</span>
          </div>
          <p className="cw-time-greeting">{theme.greeting}</p>
        </header>

        <div className="cw-stardust-pill">✦ {state.stardust || 0} Stardust</div>

        {/* ---------------- RITUAL TAB ---------------- */}
        {tab === "ritual" && (
          <div className="cw-fade">
            {recapAvailable && (
              <button className="cw-recap-banner" onClick={openRecap}>
                <span className="cw-recap-glyph">☉</span>
                <span>
                  <strong>Your Sunday Reading awaits</strong>
                  <br />
                  Tap for your weekly tally + a bonus card
                </span>
              </button>
            )}
            {/* Pot orb */}
            <div className="cw-orb-wrap">
              <div className="cw-orb">
                <div className="cw-orb-glow" />
                <div className="cw-orb-inner">
                  <span className="cw-orb-label">Starlight Banked</span>
                  <span className="cw-orb-value">${state.pot}</span>
                  <span className="cw-orb-sub">
                    {state.consecutiveWait > 0
                      ? `+$${state.dailyBase + state.consecutiveWait * 5} if you wait today`
                      : `+$${state.dailyBase} waiting tomorrow`}
                  </span>
                </div>
              </div>
            </div>

            <div className="cw-chips">
              <Chip label="No-Buy Streak" value={`${state.noBuyStreak}🔥`} />
              <Chip label="Cards" value={`${collectedCount}/22`} />
              <Chip label="Longest" value={`${state.longestStreak}d`} />
            </div>

            {/* phases */}
            {phase === "idle" && !alreadyToday && (
              <div className="cw-panel cw-center-col">
                <p className="cw-prompt">The wheel awaits today's turn.</p>
                <button className="cw-btn cw-btn-gold" onClick={beginRitual}>
                  ✶ Begin Today's Ritual ✶
                </button>
              </div>
            )}

            {phase === "ask" && (
              <div className="cw-panel cw-center-col cw-fade">
                <p className="cw-prompt">Did the cart tempt you today?</p>
                <button className="cw-btn cw-btn-cyan" onClick={chooseResisted}>
                  ☾ I resisted — nothing bought
                </button>
                <button className="cw-btn cw-btn-soft" onClick={chooseBought}>
                  ◌ I bought something (that's okay)
                </button>
              </div>
            )}

            {phase === "amount" && (
              <div className="cw-panel cw-center-col cw-fade">
                <p className="cw-prompt">No shame here. How much did the trinket cost?</p>
                <div className="cw-amount-row">
                  <span className="cw-dollar">$</span>
                  <input
                    className="cw-input"
                    inputMode="decimal"
                    placeholder="30"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
                <button className="cw-btn cw-btn-soft" onClick={confirmAmount}>
                  Draw my card anyway →
                </button>
                <p className="cw-fine">You still showed up. The wheel honors honesty.</p>
              </div>
            )}

            {phase === "draw" && (
              <div className="cw-panel cw-center-col cw-fade">
                <p className="cw-prompt">Tap the deck to draw your fortune.</p>
                <div className="cw-deck-tap" onClick={doDraw}>
                  <div className="cw-card cw-card-back">
                    <span className="cw-card-back-glyph">✦</span>
                  </div>
                  {burst &&
                    Array.from({ length: 14 }).map((_, i) => (
                      <span
                        key={i}
                        className="cw-particle"
                        style={{
                          "--tx": `${(Math.random() - 0.5) * 220}px`,
                          "--ty": `${(Math.random() - 0.5) * 260}px`,
                          animationDelay: `${Math.random() * 0.1}s`,
                        }}
                      />
                    ))}
                </div>
              </div>
            )}

            {(phase === "reveal" || (phase === "done" && drawn)) && drawn && (
              <div className="cw-panel cw-center-col cw-fade">
                {phase === "done" && (
                  <p className="cw-today-tag">Today's card · return tomorrow for the next turn</p>
                )}
                <div className={`cw-card-flip ${flipped || phase === "done" ? "flipped" : ""}`}>
                  <div className="cw-card-inner">
                    <div className="cw-card-face cw-card-back">
                      <span className="cw-card-back-glyph">✦</span>
                    </div>
                    <div
                      className="cw-card-face cw-card-front"
                      style={{ "--accent": drawn.color }}
                    >
                      <div className="cw-card-corner tl">✧</div>
                      <div className="cw-card-corner br">✧</div>
                      <span className="cw-card-rarity">{drawn.rarity}</span>
                      <span className="cw-card-glyph">{drawn.glyph}</span>
                      <span className="cw-card-name">{drawn.name}</span>
                      <span className="cw-card-fortune">"{drawn.fortune}"</span>
                    </div>
                  </div>
                </div>

                {phase === "reveal" && (
                  <>
                    {boughtToday ? (
                      <p className="cw-result cw-result-soft">
                        The wheel turns gently. Every sister stumbles — tomorrow the count begins anew, and that is perfectly alright. 🌙
                      </p>
                    ) : (
                      <p className="cw-result cw-result-good">
                        +${state.dailyBase + state.consecutiveWait * 5} banked · streak {state.noBuyStreak}🔥
                      </p>
                    )}
                    <button className="cw-btn cw-btn-gold" onClick={finishReveal}>
                      Seal the ritual ✦
                    </button>
                  </>
                )}

                {phase === "done" && (
                  <p className="cw-fine">The next turn unlocks at midnight. Rest, Sister.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ---------------- DECK TAB ---------------- */}
        {tab === "deck" && (
          <div className="cw-fade">
            <p className="cw-section-label">Your Deck · {collectedCount} of 22</p>
            <div className="cw-grid">
              {CARDS.map((c) => {
                const owned = state.cards[c.id];
                return (
                  <div
                    key={c.id}
                    className={`cw-mini ${owned ? "owned" : "locked"}`}
                    style={owned ? { "--accent": c.color } : {}}
                  >
                    <span className="cw-mini-glyph">{owned ? c.glyph : "?"}</span>
                    <span className="cw-mini-name">{owned ? c.name : "Undrawn"}</span>
                    {owned > 1 && <span className="cw-mini-count">×{owned}</span>}
                    {owned && <span className="cw-mini-rarity">{c.rarity}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ---------------- PATH TAB ---------------- */}
        {tab === "path" && (
          <div className="cw-fade">
            <p className="cw-section-label">Your Path Home</p>

            <div className="cw-stats-row">
              <Stat big value={`$${state.starlightSaved}`} label="Total banked" />
              <Stat big value={`$${projectedYear || 0}`} label="On pace / year" />
            </div>

            <div className="cw-stats-row">
              <Stat big value={`${state.cravingsResisted || 0}✋`} label="Cravings resisted" />
              <Stat big value={`${state.totalDays}`} label="Days played" />
            </div>

            {/* daily base setting */}
            <div className="cw-setting">
              <span className="cw-setting-label">Daily limit you bank when you wait</span>
              <div className="cw-stepper">
                <button onClick={() => setBase(-10)} className="cw-step">−</button>
                <span className="cw-step-val">${state.dailyBase}</span>
                <button onClick={() => setBase(10)} className="cw-step">＋</button>
              </div>
            </div>

            <p className="cw-section-label" style={{ marginTop: 22 }}>The Story</p>
            <div className="cw-story">
              {STORY.map((s) => {
                const open = state.longestStreak >= s.day || (s.day === 1 && state.totalDays >= 1);
                return (
                  <div key={s.day} className={`cw-beat ${open ? "open" : "closed"}`}>
                    <div className="cw-beat-day">Day {s.day}</div>
                    <p className="cw-beat-text">{open ? s.text : "✦ sealed until day " + s.day + " ✦"}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "vanity" && (
          <div className="cw-fade">
            <div className="cw-avatar-stage">
              <Avatar equipped={state.equipped} />
            </div>
            <p className="cw-vanity-tagline">Spend Stardust, not dollars — dress your Sister.</p>
            {["skin", "hair", "hat", "robe", "aura", "acc"].map((catKey) => (
              <div key={catKey} className="cw-shop-cat">
                <p className="cw-section-label">{CAT_LABELS[catKey]}</p>
                <div className="cw-shop-grid">
                  {COSMETICS.filter((c) => c.cat === catKey).map((item) => {
                    const owned = state.ownedCos[item.id];
                    const equipped = state.equipped[catKey] === item.id;
                    const afford = (state.stardust || 0) >= item.cost;
                    return (
                      <div
                        key={item.id}
                        className={`cw-shop-item ${equipped ? "equipped" : ""} ${
                          owned ? "owned" : afford ? "afford" : "locked"
                        }`}
                        style={{ "--accent": item.color }}
                        onClick={() => (owned ? equipCos(item) : afford ? unlockCos(item) : null)}
                      >
                        <div className="cw-shop-preview">
                          <Avatar equipped={{ ...DEFAULT_EQUIP, [catKey]: item.id }} mini />
                        </div>
                        <span className="cw-shop-name">{item.name}</span>
                        {equipped ? (
                          <span className="cw-shop-tag eq">Equipped</span>
                        ) : owned ? (
                          <span className="cw-shop-tag own">Equip</span>
                        ) : (
                          <span className={`cw-shop-tag ${afford ? "buy" : "lock"}`}>✦ {item.cost}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* bottom nav */}
      <nav className="cw-nav">
        <NavBtn active={tab === "ritual"} onClick={() => setTab("ritual")} glyph="☉" label="Ritual" />
        <NavBtn active={tab === "deck"} onClick={() => setTab("deck")} glyph="✶" label="Deck" />
        <NavBtn active={tab === "vanity"} onClick={() => setTab("vanity")} glyph="❖" label="Vanity" />
        <NavBtn active={tab === "path"} onClick={() => setTab("path")} glyph="❂" label="Path" />
      </nav>

      {phase !== "draw" && phase !== "reveal" && (
        <button className="cw-panic-fab" onClick={() => setPanicOpen(true)}>
          <span className="cw-panic-fab-glyph">✋</span>
          <span className="cw-panic-fab-label">Craving?</span>
        </button>
      )}

      <PanicModal
        open={panicOpen}
        onClose={() => setPanicOpen(false)}
        onResisted={resistCraving}
      />

      {recap && (
        <div className="cw-panic-overlay" onClick={() => setRecap(null)}>
          <div className="cw-recap-card cw-fade" onClick={(e) => e.stopPropagation()}>
            <p className="cw-eyebrow">Sunday Reading</p>
            <p className="cw-panic-title">Your Week, Tallied</p>
            <div className="cw-recap-stats">
              <div>
                <strong>{recap.noBuyDays}</strong>
                <span>no-buy days</span>
              </div>
              <div>
                <strong>≈${recap.banked}</strong>
                <span>banked</span>
              </div>
              <div>
                <strong>+25✦</strong>
                <span>stardust</span>
              </div>
            </div>
            {(() => {
              const c = cardById(recap.bonusId);
              return (
                <div className="cw-recap-card-mini" style={{ "--accent": c.color }}>
                  <span className="cw-mini-glyph">{c.glyph}</span>
                  <span className="cw-mini-name">{c.name}</span>
                  <span className="cw-mini-rarity">bonus · {c.rarity}</span>
                </div>
              );
            })()}
            <button className="cw-btn cw-btn-gold" onClick={() => setRecap(null)}>
              Receive the blessing ✦
            </button>
          </div>
        </div>
      )}

      {unlockCelebrate && (
        <div className="cw-celebrate" onClick={() => setUnlockCelebrate(null)}>
          <div className="cw-celebrate-inner">
            {celebrateParticles.map((p, i) => (
              <span
                key={i}
                className="cw-celebrate-particle"
                style={{
                  "--tx": `${p.tx}px`,
                  "--ty": `${p.ty}px`,
                  background: p.c,
                  boxShadow: `0 0 8px ${p.c}`,
                  animationDelay: `${p.d}s`,
                }}
              />
            ))}
            <p className="cw-celebrate-tag">✦ Unlocked ✦</p>
            <div className="cw-celebrate-avatar">
              <Avatar equipped={{ ...DEFAULT_EQUIP, [unlockCelebrate.cat]: unlockCelebrate.id }} />
            </div>
            <p className="cw-celebrate-name">{unlockCelebrate.name}</p>
            <p className="cw-celebrate-sub">added to your wardrobe · now equipped</p>
            <button className="cw-btn cw-btn-gold" onClick={() => setUnlockCelebrate(null)}>
              Wear it ✦
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================ SUBCOMPONENTS ============================ */

function Chip({ label, value }) {
  return (
    <div className="cw-chip">
      <span className="cw-chip-val">{value}</span>
      <span className="cw-chip-label">{label}</span>
    </div>
  );
}

function Stat({ value, label, big }) {
  return (
    <div className={`cw-stat ${big ? "big" : ""}`}>
      <span className="cw-stat-val">{value}</span>
      <span className="cw-stat-label">{label}</span>
    </div>
  );
}

function NavBtn({ active, onClick, glyph, label }) {
  return (
    <button className={`cw-navbtn ${active ? "active" : ""}`} onClick={onClick}>
      <span className="cw-navbtn-glyph">{glyph}</span>
      <span className="cw-navbtn-label">{label}</span>
    </button>
  );
}

function PanicModal({ open, onClose, onResisted }) {
  const whispers = [
    "Will you remember this item in a week?",
    "The wanting will fade. It always does.",
    "You already have enough, Sister.",
    "Add it to a list. Decide tomorrow instead.",
    "This is smoke. Watch it rise and vanish.",
    "Your future self is reaching back, asking you to wait.",
    "Nothing in that cart is leaving. But the urge will.",
  ];
  const [sec, setSec] = useState(60);
  const [wi, setWi] = useState(0);
  const [mode, setMode] = useState("wait");

  useEffect(() => {
    if (!open) return;
    setSec(60);
    setWi(0);
    setMode("wait");
    const t = setInterval(() => setSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    const w = setInterval(() => setWi((i) => (i + 1) % whispers.length), 4500);
    return () => {
      clearInterval(t);
      clearInterval(w);
    };
  }, [open]);

  if (!open) return null;

  const close = () => {
    setMode("wait");
    onClose();
  };
  const passed = () => {
    onResisted();
    setMode("passed");
  };

  return (
    <div className="cw-panic-overlay">
      <div className="cw-panic-card cw-fade">
        {mode === "wait" && (
          <>
            <p className="cw-panic-title">Breathe, Sister.</p>
            <div className="cw-breathe">
              <span>☾</span>
            </div>
            <p className="cw-panic-bank">breathe in as it grows · out as it shrinks</p>
            <p className="cw-panic-timer">{sec > 0 ? `${sec}s` : "✦"}</p>
            <p className="cw-whisper">"{whispers[wi]}"</p>
            <div className="cw-panic-btns">
              <button className="cw-btn cw-btn-cyan" onClick={passed}>
                The urge passed ✨
              </button>
              <button className="cw-btn cw-btn-soft" onClick={() => setMode("soft")}>
                I still want it
              </button>
            </div>
          </>
        )}
        {mode === "passed" && (
          <>
            <div className="cw-breathe big">
              <span>✦</span>
            </div>
            <p className="cw-panic-title">The smoke clears.</p>
            <p className="cw-whisper">
              You let it pass. That is the whole magic — one more craving resisted, logged on your Path.
            </p>
            <button className="cw-btn cw-btn-gold" onClick={close}>
              Return to the wheel
            </button>
          </>
        )}
        {mode === "soft" && (
          <>
            <div className="cw-breathe big">
              <span>☾</span>
            </div>
            <p className="cw-panic-title">That's okay.</p>
            <p className="cw-panic-soft">
              Be gentle with yourself. If you do buy it, just log it in tonight's ritual — no shame,
              no broken magic. The wheel keeps turning either way.
            </p>
            <button className="cw-btn cw-btn-soft" onClick={close}>
              Close
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const DEFAULT_EQUIP = { skin: "skin_starlight", robe: "robe_midnight", hair: "hair_waves", hat: "hat_none", aura: "aura_none", acc: "acc_none" };
const CAT_LABELS = { skin: "Skin Tones", hair: "Hairstyles", hat: "Hats & Crowns", robe: "Robes", aura: "Auras", acc: "Charms & Familiars" };

const SKIN_COLORS = {
  skin_starlight: "#e3d2f0",
  skin_dawn: "#f0c9a0",
  skin_dusk: "#caa0d8",
  skin_cosmic: "#9badf0",
  skin_ember: "#e8a98a",
};

const AURA_GRADIENT_IDS = {
  aura_rose: "g_aura_rose",
  aura_cyan: "g_aura_cyan",
  aura_gold: "g_aura_gold",
  aura_prism: "g_aura_prism",
};

const COSMETICS = [
  { id: "skin_starlight", cat: "skin", name: "Starlight", cost: 0, rarity: "starter", color: "#e3d2f0" },
  { id: "skin_dawn", cat: "skin", name: "Dawnlight", cost: 30, rarity: "common", color: "#f0c9a0" },
  { id: "skin_dusk", cat: "skin", name: "Duskrose", cost: 30, rarity: "common", color: "#caa0d8" },
  { id: "skin_cosmic", cat: "skin", name: "Cosmic Violet", cost: 70, rarity: "rare", color: "#9badf0" },
  { id: "skin_ember", cat: "skin", name: "Ember Glow", cost: 70, rarity: "rare", color: "#e8a98a" },

  { id: "hair_waves", cat: "hair", name: "Loose Waves", cost: 0, rarity: "starter", color: "#b388ff" },
  { id: "hair_braids", cat: "hair", name: "Celestial Braids", cost: 50, rarity: "common", color: "#8ff5f5" },
  { id: "hair_bun", cat: "hair", name: "Star Bun", cost: 50, rarity: "common", color: "#f5d990" },
  { id: "hair_comet", cat: "hair", name: "Comet Tails", cost: 90, rarity: "rare", color: "#ff8fc7" },
  { id: "hair_aurora", cat: "hair", name: "Aurora Curls", cost: 120, rarity: "rare", color: "#8ff5f5" },

  { id: "hat_none", cat: "hat", name: "Bare", cost: 0, rarity: "starter", color: "#b388ff" },
  { id: "hat_witch", cat: "hat", name: "Witch's Point", cost: 60, rarity: "common", color: "#f5d990" },
  { id: "hat_crescent", cat: "hat", name: "Crescent Crown", cost: 90, rarity: "rare", color: "#f5d990" },
  { id: "hat_veil", cat: "hat", name: "Starlit Veil", cost: 90, rarity: "rare", color: "#b388ff" },
  { id: "hat_halo", cat: "hat", name: "Golden Halo", cost: 150, rarity: "legendary", color: "#ffe9a8" },

  { id: "robe_midnight", cat: "robe", name: "Midnight", cost: 0, rarity: "starter", color: "#6a4fae" },
  { id: "robe_rose", cat: "robe", name: "Rose Nebula", cost: 40, rarity: "common", color: "#ff8fc7" },
  { id: "robe_cyan", cat: "robe", name: "Cyan Tide", cost: 40, rarity: "common", color: "#8ff5f5" },
  { id: "robe_gold", cat: "robe", name: "Golden Dawn", cost: 80, rarity: "rare", color: "#f5d990" },
  { id: "robe_void", cat: "robe", name: "The Void", cost: 80, rarity: "rare", color: "#b388ff" },
  { id: "robe_aurora", cat: "robe", name: "Aurora Veil", cost: 160, rarity: "legendary", color: "#8ff5f5" },

  { id: "aura_none", cat: "aura", name: "None", cost: 0, rarity: "starter", color: "#b388ff" },
  { id: "aura_rose", cat: "aura", name: "Rose Halo", cost: 60, rarity: "common", color: "#ff8fc7" },
  { id: "aura_cyan", cat: "aura", name: "Tidal Glow", cost: 60, rarity: "common", color: "#8ff5f5" },
  { id: "aura_gold", cat: "aura", name: "Gilded Aura", cost: 100, rarity: "rare", color: "#f5d990" },
  { id: "aura_prism", cat: "aura", name: "Prism Bloom", cost: 180, rarity: "legendary", color: "#c9a3ff" },

  { id: "acc_none", cat: "acc", name: "None", cost: 0, rarity: "starter", color: "#b388ff" },
  { id: "acc_earrings", cat: "acc", name: "Star Earrings", cost: 40, rarity: "common", color: "#f5d990" },
  { id: "acc_freckles", cat: "acc", name: "Constellation Freckles", cost: 40, rarity: "common", color: "#f5d990" },
  { id: "acc_cat", cat: "acc", name: "Ledger the Smoke-Cat", cost: 70, rarity: "rare", color: "#8ff5f5" },
  { id: "acc_orb", cat: "acc", name: "Floating Orb", cost: 110, rarity: "rare", color: "#8ff5f5" },
  { id: "acc_wings", cat: "acc", name: "Starlit Wings", cost: 170, rarity: "legendary", color: "#c9a3ff" },
];

function renderHairBack(id, color) {
  if (id === "hair_comet") {
    return (
      <g fill={color}>
        <path d="M100 62 Q150 66 146 118 Q156 184 126 214 L116 150 Q132 110 126 86 Q100 66 74 86 Q68 110 84 150 L74 214 Q44 184 54 118 Q50 66 100 62 Z" />
        <circle cx="126" cy="210" r="2.4" fill="#fff" />
        <circle cx="74" cy="210" r="2.4" fill="#fff" />
      </g>
    );
  }
  if (id === "hair_bun") {
    return (
      <path
        d="M100 64 Q142 68 140 116 Q142 150 118 164 L116 140 Q128 108 122 88 Q100 68 78 88 Q72 108 84 140 L82 164 Q58 150 60 116 Q58 68 100 64 Z"
        fill={color}
      />
    );
  }
  return (
    <path
      d="M100 60 Q150 64 146 120 Q150 162 120 176 L120 150 Q134 110 128 86 Q100 64 72 86 Q66 110 80 150 L80 176 Q50 162 54 120 Q50 64 100 60 Z"
      fill={color}
    />
  );
}

function renderHairFront(id, color) {
  const bangs = <path d="M68 82 Q100 68 132 82 Q124 95 100 92 Q76 95 68 82 Z" fill={color} />;
  if (id === "hair_braids") {
    return (
      <g>
        {bangs}
        <g fill={color}>
          {[150, 160, 170, 180].map((y, i) => (
            <circle key={"l" + i} cx="74" cy={y} r="7" />
          ))}
          {[150, 160, 170, 180].map((y, i) => (
            <circle key={"r" + i} cx="126" cy={y} r="7" />
          ))}
        </g>
      </g>
    );
  }
  if (id === "hair_bun") {
    return (
      <g>
        {bangs}
        <circle cx="100" cy="56" r="16" fill={color} />
        <circle cx="100" cy="56" r="16" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="2" />
      </g>
    );
  }
  return bangs;
}

function renderHat(id) {
  if (id === "hat_witch") {
    return (
      <g>
        <ellipse cx="100" cy="72" rx="52" ry="12" fill="#1f1240" />
        <path d="M100 4 L128 72 L72 72 Z" fill="#2a1654" stroke="#b388ff" strokeWidth="1.5" />
        <path d="M72 68 Q100 78 128 68 L126 72 Q100 82 74 72 Z" fill="#f5d990" />
        <circle cx="100" cy="38" r="4" fill="#f5d990" />
      </g>
    );
  }
  if (id === "hat_crescent") {
    return <path d="M78 56 A26 26 0 1 0 122 56 A20 20 0 1 1 78 56 Z" fill="#f5d990" />;
  }
  if (id === "hat_veil") {
    return (
      <g>
        <path d="M64 70 Q100 38 136 70 Q150 150 100 168 Q50 150 64 70 Z" fill="#b388ff" opacity="0.22" />
        <path d="M64 70 Q100 38 136 70" fill="none" stroke="#c9a3ff" strokeWidth="2" />
        <circle cx="100" cy="48" r="3" fill="#f5d990" />
      </g>
    );
  }
  return null;
}

function Avatar({ equipped, mini }) {
  const e = { ...DEFAULT_EQUIP, ...equipped };
  const skin = SKIN_COLORS[e.skin] || SKIN_COLORS.skin_starlight;
  const auraGradientId = AURA_GRADIENT_IDS[e.aura];
  const robeFill =
    {
      robe_midnight: "#2e1a5e",
      robe_rose: "url(#g_rose)",
      robe_cyan: "#2a6d8c",
      robe_gold: "url(#g_gold)",
      robe_void: "#0c0820",
      robe_aurora: "url(#g_aurora)",
    }[e.robe] || "#2e1a5e";
  const hairColor =
    {
      hair_waves: "#2c1d44",
      hair_braids: "#3a2350",
      hair_bun: "#2c1d44",
      hair_comet: "url(#g_comet)",
      hair_aurora: "url(#g_aurora)",
    }[e.hair] || "#2c1d44";

  return (
    <svg viewBox="0 0 200 220" className={`cw-avatar ${mini ? "mini" : ""}`}>
      <defs>
        <linearGradient id="g_rose" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8fc7" />
          <stop offset="1" stopColor="#8a2c66" />
        </linearGradient>
        <linearGradient id="g_gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f5d990" />
          <stop offset="1" stopColor="#c08a2a" />
        </linearGradient>
        <linearGradient id="g_aurora" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8ff5f5" />
          <stop offset=".5" stopColor="#b388ff" />
          <stop offset="1" stopColor="#ff8fc7" />
        </linearGradient>
        <linearGradient id="g_comet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b388ff" />
          <stop offset="1" stopColor="#ff8fc7" />
        </linearGradient>
        <radialGradient id="g_orb">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".5" stopColor="#8ff5f5" />
          <stop offset="1" stopColor="#2a6d8c" />
        </radialGradient>
        <radialGradient id="g_aura_rose" cx="50%" cy="46%" r="55%">
          <stop offset="0" stopColor="#ff8fc7" stopOpacity=".6" />
          <stop offset="1" stopColor="#ff8fc7" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g_aura_cyan" cx="50%" cy="46%" r="55%">
          <stop offset="0" stopColor="#8ff5f5" stopOpacity=".6" />
          <stop offset="1" stopColor="#8ff5f5" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g_aura_gold" cx="50%" cy="46%" r="55%">
          <stop offset="0" stopColor="#f5d990" stopOpacity=".6" />
          <stop offset="1" stopColor="#f5d990" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g_aura_prism" cx="50%" cy="46%" r="58%">
          <stop offset="0" stopColor="#ff8fc7" stopOpacity=".55" />
          <stop offset=".4" stopColor="#b388ff" stopOpacity=".4" />
          <stop offset=".7" stopColor="#8ff5f5" stopOpacity=".3" />
          <stop offset="1" stopColor="#f5d990" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="g_wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8ff5f5" />
          <stop offset=".5" stopColor="#c9a3ff" />
          <stop offset="1" stopColor="#ff8fc7" />
        </linearGradient>
      </defs>

      {auraGradientId && (
        <ellipse cx="100" cy="118" rx="98" ry="112" fill={`url(#${auraGradientId})`} />
      )}

      {e.acc === "acc_wings" && (
        <g opacity="0.92">
          <path d="M44 172 Q4 122 26 78 Q60 110 64 172 Z" fill="url(#g_wing)" opacity="0.85" />
          <path d="M156 172 Q196 122 174 78 Q140 110 136 172 Z" fill="url(#g_wing)" opacity="0.85" />
        </g>
      )}

      {e.hat === "hat_halo" && (
        <ellipse cx="100" cy="56" rx="46" ry="14" fill="none" stroke="#f5d990" strokeWidth="4" opacity="0.9" />
      )}
      {e.acc === "acc_orb" && <circle cx="168" cy="92" r="13" fill="url(#g_orb)" />}

      {renderHairBack(e.hair, hairColor)}

      <path
        d="M40 220 Q42 150 72 138 L72 150 Q100 168 128 150 L128 138 Q158 150 160 220 Z"
        fill={robeFill}
        stroke="rgba(255,255,255,.15)"
        strokeWidth="1.5"
      />
      <circle cx="100" cy="158" r="5" fill="#f5d990" />
      <rect x="92" y="128" width="16" height="20" rx="6" fill={skin} />
      <circle cx="100" cy="100" r="34" fill={skin} />

      <ellipse cx="88" cy="100" rx="3" ry="4" fill="#3a2a50" />
      <ellipse cx="112" cy="100" rx="3" ry="4" fill="#3a2a50" />
      <path d="M92 113 Q100 119 108 113" fill="none" stroke="#a06a8a" strokeWidth="2" strokeLinecap="round" />
      <circle cx="83" cy="108" r="4" fill="#ff9ec7" opacity=".35" />
      <circle cx="117" cy="108" r="4" fill="#ff9ec7" opacity=".35" />

      {e.acc === "acc_freckles" && (
        <g fill="#f5d990">
          <circle cx="90" cy="106" r="1.3" />
          <circle cx="96" cy="110" r="1.3" />
          <circle cx="104" cy="110" r="1.3" />
          <circle cx="110" cy="106" r="1.3" />
          <circle cx="100" cy="113" r="1.3" />
        </g>
      )}

      {renderHairFront(e.hair, hairColor)}
      {renderHat(e.hat)}

      {e.acc === "acc_earrings" && (
        <g fill="#f5d990">
          <path d="M68 120 l3 5 -3 5 -3 -5 z" />
          <path d="M132 120 l3 5 -3 5 -3 -5 z" />
        </g>
      )}

      {e.acc === "acc_cat" && (
        <g>
          <ellipse cx="150" cy="202" rx="18" ry="12" fill="#1a1030" />
          <circle cx="150" cy="188" r="9" fill="#1a1030" />
          <path d="M143 182 l-2 -7 5 4 z" fill="#1a1030" />
          <path d="M157 182 l2 -7 -5 4 z" fill="#1a1030" />
          <circle cx="147" cy="188" r="1.6" fill="#8ff5f5" />
          <circle cx="153" cy="188" r="1.6" fill="#8ff5f5" />
          <path d="M168 202 q10 -4 6 -14" fill="none" stroke="#1a1030" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function Wheel() {
  const spokes = Array.from({ length: 12 });
  return (
    <svg viewBox="0 0 200 200" className="cw-wheel-svg">
      <circle cx="100" cy="100" r="92" fill="none" stroke="#6a4fae" strokeWidth="0.6" />
      <circle cx="100" cy="100" r="70" fill="none" stroke="#8f6fd6" strokeWidth="0.5" />
      <circle cx="100" cy="100" r="46" fill="none" stroke="#b388ff" strokeWidth="0.4" />
      {spokes.map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={100 + Math.cos(a) * 46}
            y1={100 + Math.sin(a) * 46}
            x2={100 + Math.cos(a) * 92}
            y2={100 + Math.sin(a) * 92}
            stroke="#7a5cc0"
            strokeWidth="0.4"
          />
        );
      })}
      {spokes.map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <text
            key={"g" + i}
            x={100 + Math.cos(a) * 80}
            y={100 + Math.sin(a) * 80}
            fontSize="6"
            fill="#c9a3ff"
            textAnchor="middle"
            dominantBaseline="middle"
          >
            ✦
          </text>
        );
      })}
    </svg>
  );
}

/* ============================ STYLES ============================ */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@400;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,500&display=swap');

* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }

.cw-root {
  position: relative;
  min-height: 100vh;
  max-width: 480px;
  margin: 0 auto;
  background: radial-gradient(120% 80% at 50% 0%, #2a1654 0%, #170a36 45%, #0a0420 100%);
  color: #efe7ff;
  font-family: 'Cormorant Garamond', serif;
  overflow: hidden;
  padding-bottom: 86px;
  transition: background 2.5s ease;
}
.cw-center { display:flex; align-items:center; justify-content:center; min-height: 100vh; }
.cw-loading { font-family:'Cinzel Decorative'; color:#f5d990; letter-spacing:2px; }

/* background */
.cw-bg { position: fixed; inset: 0; max-width:480px; margin:0 auto; pointer-events:none; z-index:0; }
.cw-star { position:absolute; background:#fff; border-radius:50%; animation: cw-tw 4s infinite ease-in-out; box-shadow:0 0 4px #fff; transition: opacity 1.8s ease; }
@keyframes cw-tw { 0%,100%{opacity:.2;} 50%{opacity:1;} }
.cw-wheel-bg { position:absolute; top:-60px; left:50%; width:520px; height:520px; transform:translateX(-50%); opacity:.16; animation: cw-spin 120s linear infinite; }
.cw-wheel-svg { width:100%; height:100%; }
@keyframes cw-spin { from{transform:translateX(-50%) rotate(0);} to{transform:translateX(-50%) rotate(360deg);} }

.cw-content { position:relative; z-index:1; padding: 26px 20px 0; }
.cw-fade { animation: cw-in .5s ease both; }
@keyframes cw-in { from{opacity:0; transform:translateY(8px);} to{opacity:1; transform:none;} }

/* header */
.cw-header { text-align:center; margin-bottom: 18px; }
.cw-eyebrow { font-family:'Cinzel Decorative'; font-size:11px; letter-spacing:4px; color:#c9a3ff; text-transform:uppercase; margin:0 0 4px; }
.cw-title { font-family:'Cinzel Decorative'; font-weight:700; font-size:24px; margin:0; color:#f5d990; text-shadow:0 0 18px rgba(245,217,144,.35); line-height:1.15; }
.cw-time-pill { display:flex; align-items:center; justify-content:center; gap:7px; width:fit-content; margin: 12px auto 6px; padding:5px 16px; border-radius:999px; background:rgba(255,255,255,.05); border:1px solid var(--time-accent, rgba(201,163,255,.4)); color: var(--time-accent, #c9a3ff); font-family:'Cinzel Decorative'; font-size:12px; letter-spacing:2px; text-transform:uppercase; text-shadow: 0 0 10px currentColor; transition: color 1.8s ease, border-color 1.8s ease; }
.cw-time-glyph { font-size:15px; text-shadow: 0 0 12px currentColor; }
.cw-time-greeting { text-align:center; font-style:italic; color:#c9a3ff; font-size:14px; margin: 0 0 6px; }

/* orb */
.cw-orb-wrap { display:flex; justify-content:center; margin: 6px 0 18px; }
.cw-orb { position:relative; width:188px; height:188px; border-radius:50%; display:flex; align-items:center; justify-content:center;
  background: radial-gradient(circle at 38% 32%, #4a2f8f 0%, #2a1654 55%, #190b3a 100%);
  border:1px solid rgba(201,163,255,.4); box-shadow: inset 0 0 40px rgba(143,111,214,.5), 0 0 50px rgba(122,92,192,.35); }
.cw-orb-glow { position:absolute; inset:-6px; border-radius:50%; background: conic-gradient(from 0deg,#f5d990,#ff8fc7,#8ff5f5,#b388ff,#f5d990); filter: blur(14px); opacity:.45; animation: cw-spin 18s linear infinite; z-index:-1; }
.cw-orb-inner { text-align:center; }
.cw-orb-label { display:block; font-size:12px; letter-spacing:2px; color:#c9a3ff; text-transform:uppercase; }
.cw-orb-value { display:block; font-family:'Cinzel Decorative'; font-weight:700; font-size:44px; color:#fff; text-shadow:0 0 20px rgba(255,255,255,.4); margin:2px 0; }
.cw-orb-sub { display:block; font-size:14px; color:#8ff5f5; font-style:italic; }

/* chips */
.cw-chips { display:flex; gap:8px; margin-bottom:16px; }
.cw-chip { flex:1; background:rgba(60,38,110,.45); border:1px solid rgba(179,136,255,.25); border-radius:14px; padding:10px 6px; text-align:center; backdrop-filter: blur(6px); }
.cw-chip-val { display:block; font-family:'Cinzel Decorative'; font-size:18px; color:#f5d990; }
.cw-chip-label { display:block; font-size:11px; letter-spacing:1px; color:#c9a3ff; text-transform:uppercase; margin-top:2px; }

/* panel */
.cw-panel { background:rgba(40,24,78,.55); border:1px solid rgba(179,136,255,.22); border-radius:20px; padding:22px 18px; margin-bottom:14px; backdrop-filter: blur(8px); }
.cw-center-col { display:flex; flex-direction:column; align-items:center; gap:14px; }
.cw-prompt { font-size:19px; text-align:center; color:#efe7ff; margin:0; }
.cw-fine { font-size:13px; color:#a98fd6; font-style:italic; text-align:center; margin:4px 0 0; }
.cw-today-tag { font-size:12px; letter-spacing:1px; color:#8ff5f5; text-transform:uppercase; margin:0; }

/* buttons */
.cw-btn { width:100%; border:none; border-radius:14px; padding:15px; font-family:'Cinzel Decorative'; font-size:15px; cursor:pointer; transition: transform .12s ease, box-shadow .2s; letter-spacing:1px; }
.cw-btn:active { transform: scale(.96); }
.cw-btn-gold { background:linear-gradient(135deg,#f5d990,#e8b84b); color:#3a2410; box-shadow:0 0 24px rgba(245,217,144,.4); }
.cw-btn-cyan { background:linear-gradient(135deg,#8ff5f5,#4ec9d6); color:#0a3038; box-shadow:0 0 20px rgba(143,245,245,.3); }
.cw-btn-soft { background:rgba(179,136,255,.18); color:#d9c7ff; border:1px solid rgba(179,136,255,.4); }

/* amount input */
.cw-amount-row { display:flex; align-items:center; gap:6px; background:rgba(20,10,46,.6); border:1px solid rgba(179,136,255,.3); border-radius:12px; padding:8px 14px; }
.cw-dollar { font-family:'Cinzel Decorative'; font-size:24px; color:#f5d990; }
.cw-input { background:transparent; border:none; outline:none; color:#fff; font-family:'Cinzel Decorative'; font-size:26px; width:90px; text-align:center; }

/* deck draw */
.cw-deck-tap { position:relative; cursor:pointer; padding:10px; }
.cw-card-back { background:linear-gradient(150deg,#3a2470,#1f1046); border:1.5px solid #b388ff; box-shadow:0 0 30px rgba(179,136,255,.4); display:flex; align-items:center; justify-content:center; }
.cw-card-back-glyph { font-size:64px; color:#f5d990; text-shadow:0 0 20px rgba(245,217,144,.6); animation: cw-pulse 2.4s ease-in-out infinite; }
@keyframes cw-pulse { 0%,100%{opacity:.7; transform:scale(1);} 50%{opacity:1; transform:scale(1.06);} }
.cw-deck-tap:active { transform:scale(.97); }

/* particles */
.cw-particle { position:absolute; top:50%; left:50%; width:6px; height:6px; border-radius:50%; background:#f5d990; box-shadow:0 0 8px #f5d990; animation: cw-burst .9s ease-out forwards; }
@keyframes cw-burst { from{ transform: translate(-50%,-50%) translate(0,0); opacity:1; } to{ transform: translate(-50%,-50%) translate(var(--tx),var(--ty)); opacity:0; } }

/* card flip */
.cw-card-flip { width:200px; height:300px; perspective:1200px; }
.cw-card, .cw-card-face, .cw-card-flip .cw-card-inner { width:200px; height:300px; border-radius:18px; }
.cw-card-inner { position:relative; transform-style:preserve-3d; transition: transform .85s cubic-bezier(.4,.1,.2,1); }
.cw-card-flip.flipped .cw-card-inner { transform: rotateY(180deg); }
.cw-card-face { position:absolute; inset:0; backface-visibility:hidden; -webkit-backface-visibility:hidden; display:flex; flex-direction:column; align-items:center; justify-content:center; }
.cw-card-flip .cw-card-back { transform: rotateY(0deg); }
.cw-card-front { transform: rotateY(180deg); padding:20px; text-align:center; gap:10px;
  background:radial-gradient(circle at 50% 28%, #2e1a5e, #160a36);
  border:2px solid var(--accent); box-shadow:0 0 34px var(--accent), inset 0 0 30px rgba(0,0,0,.5); }
.cw-card-corner { position:absolute; font-size:16px; color:var(--accent); }
.cw-card-corner.tl { top:10px; left:12px; } .cw-card-corner.br { bottom:10px; right:12px; }
.cw-card-rarity { font-family:'Cinzel Decorative'; font-size:10px; letter-spacing:2px; text-transform:uppercase; color:var(--accent); }
.cw-card-glyph { font-size:72px; color:var(--accent); text-shadow:0 0 24px var(--accent); line-height:1; }
.cw-card-name { font-family:'Cinzel Decorative'; font-size:17px; color:#fff; }
.cw-card-fortune { font-size:15px; font-style:italic; color:#e6d9ff; line-height:1.35; padding:0 4px; }

.cw-result { text-align:center; font-size:16px; margin:4px 0 0; }
.cw-result-good { color:#8ff5f5; font-family:'Cinzel Decorative'; }
.cw-result-soft { color:#d9c7ff; font-style:italic; line-height:1.4; }

/* deck grid */
.cw-section-label { font-family:'Cinzel Decorative'; font-size:13px; letter-spacing:2px; color:#c9a3ff; text-transform:uppercase; text-align:center; margin: 4px 0 14px; }
.cw-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
.cw-mini { position:relative; aspect-ratio:3/4; border-radius:12px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; padding:6px; text-align:center; }
.cw-mini.owned { background:radial-gradient(circle at 50% 30%, #2e1a5e, #160a36); border:1.5px solid var(--accent); box-shadow:0 0 14px var(--accent); }
.cw-mini.locked { background:rgba(30,18,60,.4); border:1px dashed rgba(143,111,160,.4); }
.cw-mini-glyph { font-size:30px; color:var(--accent,#5a4a80); text-shadow:0 0 10px var(--accent); }
.cw-mini.locked .cw-mini-glyph { color:#5a4a80; text-shadow:none; }
.cw-mini-name { font-size:11px; color:#d9c7ff; line-height:1.1; }
.cw-mini.locked .cw-mini-name { color:#6a5a90; }
.cw-mini-rarity { font-size:8px; letter-spacing:1px; text-transform:uppercase; color:var(--accent); }
.cw-mini-count { position:absolute; top:5px; right:7px; font-size:11px; color:#f5d990; }

/* path / stats */
.cw-stats-row { display:flex; gap:10px; margin-bottom:16px; }
.cw-stat { flex:1; background:rgba(40,24,78,.5); border:1px solid rgba(179,136,255,.22); border-radius:16px; padding:16px 10px; text-align:center; }
.cw-stat-val { display:block; font-family:'Cinzel Decorative'; font-size:26px; color:#f5d990; }
.cw-stat-label { display:block; font-size:12px; color:#c9a3ff; margin-top:3px; letter-spacing:1px; }

.cw-setting { display:flex; align-items:center; justify-content:space-between; background:rgba(40,24,78,.5); border:1px solid rgba(179,136,255,.22); border-radius:16px; padding:14px 16px; }
.cw-setting-label { font-size:14px; color:#d9c7ff; max-width:150px; }
.cw-stepper { display:flex; align-items:center; gap:10px; }
.cw-step { width:34px; height:34px; border-radius:50%; border:1px solid rgba(245,217,144,.5); background:rgba(245,217,144,.1); color:#f5d990; font-size:20px; cursor:pointer; }
.cw-step:active { transform:scale(.9); }
.cw-step-val { font-family:'Cinzel Decorative'; font-size:20px; color:#fff; min-width:46px; text-align:center; }

.cw-story { display:flex; flex-direction:column; gap:10px; }
.cw-beat { border-radius:14px; padding:14px 16px; border-left:3px solid; }
.cw-beat.open { background:rgba(46,26,94,.55); border-color:#f5d990; }
.cw-beat.closed { background:rgba(26,16,52,.4); border-color:#3a2a60; }
.cw-beat-day { font-family:'Cinzel Decorative'; font-size:12px; letter-spacing:2px; text-transform:uppercase; color:#c9a3ff; margin-bottom:5px; }
.cw-beat-text { margin:0; font-size:15px; line-height:1.45; color:#e6d9ff; }
.cw-beat.closed .cw-beat-text { color:#6a5a90; font-style:italic; }

/* nav */
.cw-nav { position:fixed; bottom:0; left:50%; transform:translateX(-50%); width:100%; max-width:480px; display:flex; background:rgba(16,8,38,.92); border-top:1px solid rgba(179,136,255,.25); backdrop-filter:blur(10px); z-index:5; }
.cw-navbtn { flex:1; background:none; border:none; padding:12px 0 16px; display:flex; flex-direction:column; align-items:center; gap:3px; cursor:pointer; color:#7a6aa0; }
.cw-navbtn.active { color:#f5d990; }
.cw-navbtn-glyph { font-size:22px; text-shadow:0 0 10px currentColor; }
.cw-navbtn-label { font-family:'Cinzel Decorative'; font-size:11px; letter-spacing:1px; }

/* panic button + modal */
.cw-panic-fab { position:fixed; bottom:100px; right:16px; z-index:6; display:flex; flex-direction:column; align-items:center; justify-content:center; width:74px; height:74px; border-radius:50%; border:1px solid rgba(255,143,199,.6); background:radial-gradient(circle at 40% 35%, #ff8fc7, #b13a7a); color:#fff; cursor:pointer; animation: cw-fabpulse 3s ease-in-out infinite; }
@keyframes cw-fabpulse { 0%,100%{ box-shadow:0 0 18px rgba(255,143,199,.5);} 50%{ box-shadow:0 0 32px rgba(255,143,199,.9);} }
.cw-panic-fab:active { transform:scale(.92); }
.cw-panic-fab-glyph { font-size:24px; line-height:1; }
.cw-panic-fab-label { font-family:'Cinzel Decorative'; font-size:9px; letter-spacing:1px; margin-top:2px; }

.cw-panic-overlay { position:fixed; inset:0; z-index:50; max-width:480px; margin:0 auto; background:radial-gradient(circle at 50% 40%, rgba(42,22,84,.97), rgba(8,4,22,.99)); display:flex; align-items:center; justify-content:center; padding:28px; }
.cw-panic-card { text-align:center; display:flex; flex-direction:column; align-items:center; gap:16px; max-width:340px; width:100%; }
.cw-panic-title { font-family:'Cinzel Decorative'; font-size:26px; color:#f5d990; margin:0; text-shadow:0 0 18px rgba(245,217,144,.4); }
.cw-breathe { width:150px; height:150px; border-radius:50%; display:flex; align-items:center; justify-content:center; background:radial-gradient(circle at 40% 35%, #5de8e8, #2a1654); border:1px solid rgba(143,245,245,.5); box-shadow:0 0 40px rgba(143,245,245,.4); animation: cw-breathe 8s ease-in-out infinite; }
.cw-breathe span { font-size:54px; color:#fff; text-shadow:0 0 20px #fff; }
.cw-breathe.big { animation:none; background:radial-gradient(circle at 40% 35%, #f5d990, #b13a7a); box-shadow:0 0 50px rgba(245,217,144,.6); }
@keyframes cw-breathe { 0%,100%{ transform:scale(.8);} 50%{ transform:scale(1.12);} }
.cw-panic-timer { font-family:'Cinzel Decorative'; font-size:34px; color:#8ff5f5; margin:0; }
.cw-panic-bank { font-size:13px; color:#c9a3ff; margin:0; letter-spacing:.5px; }
.cw-panic-soft { font-size:17px; font-style:italic; color:#d9c7ff; line-height:1.5; margin:0; }

/* stardust pill */
.cw-stardust-pill { display:block; width:fit-content; margin:0 auto 16px; padding:6px 16px; border-radius:999px; background:rgba(245,217,144,.12); border:1px solid rgba(245,217,144,.4); color:#f5d990; font-family:'Cinzel Decorative'; font-size:14px; letter-spacing:1px; }

/* sunday reading banner */
.cw-recap-banner { display:flex; align-items:center; gap:12px; width:100%; text-align:left; margin-bottom:14px; padding:14px 16px; border-radius:16px; border:1px solid rgba(245,217,144,.5); background:linear-gradient(135deg, rgba(245,217,144,.2), rgba(255,143,199,.12)); color:#efe7ff; cursor:pointer; animation: cw-fabpulse 3s ease-in-out infinite; }
.cw-recap-banner strong { color:#f5d990; font-family:'Cinzel Decorative'; font-size:15px; }
.cw-recap-glyph { font-size:30px; color:#f5d990; flex-shrink:0; }

/* avatar + vanity */
.cw-avatar-stage { display:flex; justify-content:center; margin-bottom:8px; }
.cw-avatar { width:200px; height:220px; filter: drop-shadow(0 0 24px rgba(179,136,255,.4)); }
.cw-avatar.mini { width:100%; height:100%; filter:none; }
.cw-vanity-tagline { text-align:center; font-style:italic; color:#c9a3ff; font-size:15px; margin:0 0 18px; }
.cw-shop-cat { margin-bottom:18px; }
.cw-shop-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
.cw-shop-item { border-radius:14px; padding:8px 6px 10px; display:flex; flex-direction:column; align-items:center; gap:5px; cursor:pointer; border:1px solid rgba(179,136,255,.25); background:rgba(40,24,78,.5); transition: transform .12s; }
.cw-shop-item:active { transform:scale(.95); }
.cw-shop-item.equipped { border-color:var(--accent); box-shadow:0 0 16px var(--accent); }
.cw-shop-item.locked { opacity:.65; }
.cw-shop-preview { width:74px; height:84px; border-radius:10px; overflow:hidden; background:radial-gradient(circle at 50% 30%, #2a1654, #140a30); display:flex; align-items:center; justify-content:center; }
.cw-shop-name { font-size:11px; color:#e6d9ff; text-align:center; line-height:1.15; min-height:26px; display:flex; align-items:center; }
.cw-shop-tag { font-family:'Cinzel Decorative'; font-size:11px; padding:3px 9px; border-radius:999px; }
.cw-shop-tag.eq { color:#0a3038; background:#8ff5f5; }
.cw-shop-tag.own { color:#f5d990; border:1px solid rgba(245,217,144,.5); }
.cw-shop-tag.buy { color:#3a2410; background:#f5d990; }
.cw-shop-tag.lock { color:#9a86c0; border:1px solid rgba(154,134,192,.4); }

/* recap modal */
.cw-recap-card { text-align:center; display:flex; flex-direction:column; align-items:center; gap:16px; max-width:340px; width:100%; }
.cw-recap-stats { display:flex; gap:10px; width:100%; }
.cw-recap-stats > div { flex:1; background:rgba(40,24,78,.6); border:1px solid rgba(179,136,255,.3); border-radius:14px; padding:12px 6px; display:flex; flex-direction:column; }
.cw-recap-stats strong { font-family:'Cinzel Decorative'; font-size:19px; color:#f5d990; }
.cw-recap-stats span { font-size:11px; color:#c9a3ff; margin-top:3px; }
.cw-recap-card-mini { width:120px; aspect-ratio:3/4; border-radius:12px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; background:radial-gradient(circle at 50% 30%, #2e1a5e, #160a36); border:1.5px solid var(--accent); box-shadow:0 0 16px var(--accent); }

/* unlock celebration */
.cw-celebrate { position:fixed; inset:0; z-index:60; max-width:480px; margin:0 auto; background:radial-gradient(circle at 50% 44%, rgba(46,26,94,.96), rgba(8,4,22,.98)); display:flex; align-items:center; justify-content:center; padding:28px; animation: cw-in .35s ease both; }
.cw-celebrate-inner { position:relative; display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center; }
.cw-celebrate-particle { position:absolute; top:42%; left:50%; width:8px; height:8px; border-radius:50%; animation: cw-celebrate-burst 1.4s ease-out forwards; }
@keyframes cw-celebrate-burst { 0%{ transform:translate(-50%,-50%) translate(0,0) scale(1.2); opacity:1; } 100%{ transform:translate(-50%,-50%) translate(var(--tx),var(--ty)) scale(0); opacity:0; } }
.cw-celebrate-tag { font-family:'Cinzel Decorative'; font-size:14px; letter-spacing:4px; color:#f5d990; text-transform:uppercase; margin:0; animation: cw-pop .5s ease both; }
.cw-celebrate-avatar { width:170px; height:188px; animation: cw-pop .6s ease both; }
.cw-celebrate-avatar .cw-avatar { width:170px; height:188px; }
.cw-celebrate-name { font-family:'Cinzel Decorative'; font-size:24px; color:#fff; margin:0; text-shadow:0 0 18px rgba(245,217,144,.5); }
.cw-celebrate-sub { font-size:14px; color:#8ff5f5; font-style:italic; margin:0 0 4px; }
@keyframes cw-pop { 0%{ transform:scale(.6); opacity:0; } 60%{ transform:scale(1.08); } 100%{ transform:scale(1); opacity:1; } }
`;
