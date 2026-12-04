import { NUTIROBO_REPLIES } from "@/content/lessons/messages";
import type { OS } from "@/content/types";
import type { ActData, ActResult, Effect, HouseModule } from "@/features/lessons";
import { keyboardAction, t } from "@/features/phone";
import { MessagesPhone } from "./MessagesPhone";
import {
  CONTACTS,
  initialMessages,
  openChat,
  recTime,
  withConv,
  type MessagesState,
} from "./state";

/* The Messages house for the lesson engine (prototype MSG.act).
   Event names match src/content/lessons/messages.ts. */

type R = ActResult<MessagesState>;
const done = (state: MessagesState, event?: string, effects?: Effect<MessagesState>[]): R => ({ state, event, effects });

/** Nutirobo starts typing and sends its reply a moment later. */
const NUTIROBO_DELAY = 1100;
/** How long the „Copied” message stays (ms). */
export const TOAST_MS = 2600;

/** Keys whose name is also a lesson event (e.g. until: "shift"). */
const KEY_EVENTS = new Set(["shift", "bksp", "mode123"]);

function act(s: MessagesState, action: string, data: ActData, os: OS): R {
  // keyboard: keys, Shift, õ ä ö ü (hold + slide), emojis
  if (action === "key" && data.k === "enter") return done(s); // Enter does nothing in a text message
  const k = keyboardAction(action, data, s.input, s.K);
  if (k) {
    const next = { ...s, input: k.text, K: k.state };
    if (action === "key" && data.k === "emoji") return done(next, "emojiOpen");
    return done(next, action === "key" && KEY_EVENTS.has(data.k ?? "") ? data.k : undefined);
  }

  switch (action) {
    case "openConv":
      return done(openChat(s, data.c ?? ""));
    case "back":
      return done({ ...s, scr: "list", kb: false, attach: false, rec: null });
    case "compose":
      return done({ ...s, scr: "new" });
    case "pickContact": {
      const id = data.contact ?? "";
      const contact = CONTACTS.find((c) => c.id === id);
      let next = s;
      if (!s.convs[id] && contact) {
        next = withConv(s, id, { n: contact.n, tm: "nüüd", unread: false, msgs: [] });
        next = { ...next, order: [id, ...next.order] };
      }
      return done(openChat(next, id));
    }
    case "focus":
      return done({ ...s, kb: true, attach: false, K: s.K.mode === "emoji" ? { ...s.K, mode: "abc" } : s.K });
    case "emojiOpen":
      return done({ ...s, kb: true, K: { ...s.K, mode: "emoji" } });
    case "send":
      return send(s);
    case "recStart":
    case "audio":
      return startRecording(s, action === "audio" ? "recStart" : undefined);
    case "recStop":
      return done({ ...s, rec: s.rec ? { ...s.rec, state: "done" } : null });
    case "recDel":
      return done({ ...s, rec: null });
    case "attach":
      return done({ ...s, attach: !s.attach, kb: false }, "attachOpen");
    case "longMsg":
      return done({ ...s, ctx: "msg", kb: false });
    case "react":
      return done(reactToLast(s, data.e ?? ""));
    case "copy":
      return done({ ...s, ctx: null, toast: t(os, "Kood on kopeeritud", "Copied") }, undefined, [
        { after: TOAST_MS, apply: (x) => ({ ...x, toast: "" }) },
      ]);
    case "longConv": {
      const id = data.c ?? "";
      return done(os === "android" ? { ...s, sel: id } : { ...s, ctx: `conv:${id}` });
    }
    case "unsel":
      return done({ ...s, sel: null });
    case "delAsk":
      return done({ ...s, dlg: "del" });
    case "confirmDel": {
      const id = s.sel ?? (s.ctx?.startsWith("conv:") ? s.ctx.slice(5) : "");
      const convs = { ...s.convs };
      delete convs[id];
      return done({ ...s, convs, order: s.order.filter((x) => x !== id), dlg: null, sel: null, ctx: null }, "deleted");
    }
    case "cancelDlg":
      return done({ ...s, dlg: null });
    case "chatMenu":
      return done(os === "android" ? { ...s, menu: true } : { ...s, sheet: true });
    case "blockAsk":
      return done({ ...s, menu: false, sheet: false, dlg: "block" });
    case "confirmBlock": {
      const c = s.c ?? "";
      return done({ ...withConv(s, c, { ...s.convs[c], blocked: true }), dlg: null, kb: false }, "blocked");
    }
    case "closeAll":
      return done({ ...s, ctx: null, menu: false, sheet: false });
    default:
      return done(s);
  }
}

/** Send the typed text, or the recorded voice message. */
function send(s: MessagesState): R {
  const id = s.c;
  if (!id) return done(s);
  const conv = s.convs[id];
  if (s.rec?.state === "done") {
    const msgs = [...conv.msgs, { d: "out" as const, voice: true, dur: recTime(s.rec.t) }];
    return done({ ...withConv(s, id, { ...conv, msgs }), rec: null }, "sent");
  }
  const text = s.input.trim();
  if (!text) return done(s);
  const msgs = [...conv.msgs, { d: "out" as const, t: text }];
  return done({ ...withConv(s, id, { ...conv, msgs }), input: "", K: { ...s.K, mode: "abc", shift: false } }, "sent");
}

/** Recording starts; the engine counts the seconds (and stops when the step changes). */
function startRecording(s: MessagesState, event?: string): R {
  const tick: Effect<MessagesState> = {
    every: 1000,
    apply: (x) => (x.rec?.state === "rec" ? { ...x, rec: { ...x.rec, t: Math.min(59, x.rec.t + 1) } } : x),
  };
  return done({ ...s, kb: false, attach: false, rec: { state: "rec", t: 0 } }, event, [tick]);
}

/** Put a reaction on the last incoming message. */
function reactToLast(s: MessagesState, emoji: string): MessagesState {
  const id = s.c;
  if (!id) return s;
  const conv = s.convs[id];
  const i = conv.msgs.map((m) => m.d).lastIndexOf("in");
  if (i < 0) return { ...s, ctx: null };
  const msgs = conv.msgs.map((m, j) => (j === i ? { ...m, r: emoji } : m));
  return { ...withConv(s, id, { ...conv, msgs }), ctx: null };
}

export const messagesModule: HouseModule<MessagesState> = {
  initial: (os) => initialMessages(os),

  setup(s, name) {
    if (name === "chat:nutirobo:empty") {
      return openChat(withConv(s, "nutirobo", { ...s.convs.nutirobo, msgs: [] }), "nutirobo");
    }
    if (name === "chat:mari:kb") return { ...openChat(s, "mari"), kb: true };
    if (name.startsWith("chat:")) return openChat(s, name.slice(5));
    return s;
  },

  enter(s, name) {
    if (name === "attachOpen") return { state: { ...s, attach: true } };
    // „botSay:1” – Nutirobo types for a moment, then sends reply number 1
    if (name.startsWith("botSay:")) {
      const reply = NUTIROBO_REPLIES[Number(name.slice(7))];
      if (!reply) return { state: s };
      return {
        state: { ...s, typing: true },
        effects: [
          {
            after: NUTIROBO_DELAY,
            apply: (x) => {
              const conv = x.convs.nutirobo;
              return { ...withConv(x, "nutirobo", { ...conv, msgs: [...conv.msgs, { d: "in", t: reply }] }), typing: false };
            },
          },
        ],
      };
    }
    return { state: s };
  },

  act,

  check(s, c) {
    if (c.kind === "input") return s.input === String(c.value);
    return false;
  },

  keyboardOpen: (s) => s.kb && s.scr === "chat",

  render: (s, os) => <MessagesPhone s={s} os={os} />,
};
