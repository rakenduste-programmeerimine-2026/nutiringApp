import { initialKeyboard, type KeyboardState } from "@/features/phone";
import type { OS } from "@/content/types";

/* State of the Messages replica (prototype object M).
   Never changed in place – the module always returns a new object. */

export type Message = {
  d: "in" | "out";
  t?: string;
  /** voice message instead of text */
  voice?: boolean;
  dur?: string;
  /** reaction shown on the message, e.g. "👍" */
  r?: string;
};

export type Conversation = {
  n: string; // name or number
  tm: string; // time of the last message ("10:20", "eile", "esmasp", "nüüd")
  unread: boolean;
  msgs: Message[];
  blocked?: boolean;
};

export type MessagesState = {
  scr: "list" | "new" | "chat";
  /** open conversation id */
  c: string | null;
  input: string;
  /** keyboard open */
  kb: boolean;
  K: KeyboardState;
  /** voice recording in progress / recorded */
  rec: null | { state: "rec" | "done"; t: number };
  attach: boolean;
  /** Android: conversation selected by holding it */
  sel: string | null;
  /** long-press menu: on a message, or (iPhone) on a conversation "conv:<id>" */
  ctx: null | "msg" | `conv:${string}`;
  dlg: null | "del" | "block";
  /** Android ⋮ menu in the chat */
  menu: boolean;
  /** iPhone contact sheet in the chat */
  sheet: boolean;
  toast: string;
  /** Nutirobo is typing … */
  typing: boolean;
  order: string[];
  convs: Record<string, Conversation>;
};

export const CONTACTS = [
  { id: "jaan", n: "Jaan Kask" },
  { id: "mari", n: "Mari Tamm" },
  { id: "peeter", n: "Peeter Saar" },
  { id: "tiina", n: "Tiina Lepp" },
];

export const initialMessages = (os: OS): MessagesState => ({
  scr: "list",
  c: null,
  input: "",
  kb: false,
  // iPhone keyboard has an emoji key; Android has the smiley in the text field
  K: initialKeyboard(os === "ios"),
  rec: null,
  attach: false,
  sel: null,
  ctx: null,
  dlg: null,
  menu: false,
  sheet: false,
  toast: "",
  typing: false,
  order: ["nutirobo", "spam", "kood", "mari", "jaan"],
  convs: {
    nutirobo: { n: "Nutirobo", tm: "10:20", unread: true, msgs: [{ d: "in", t: "Tere! Kuidas läheb?" }] },
    spam: {
      n: "+44 7700 900123",
      tm: "8:15",
      unread: true,
      msgs: [{ d: "in", t: "Teie pakk ootab kättetoimetamist. Kinnitage aadress 24 tunni jooksul: pakk-ee.info/k7" }],
    },
    kood: { n: "e-Pood", tm: "9:41", unread: false, msgs: [{ d: "in", t: "Sinu kinnituskood on 482913. Ära jaga seda koodi kellegagi." }] },
    mari: {
      n: "Mari Tamm",
      tm: "eile",
      unread: false,
      msgs: [
        { d: "in", t: "Kas tuled pühapäeval lõunale?" },
        { d: "out", t: "Jah, tulen hea meelega!" },
      ],
    },
    jaan: { n: "Jaan Kask", tm: "esmasp", unread: false, msgs: [{ d: "in", t: "Aitäh abi eest!" }] },
  },
});

/** Open a conversation (marks it read). */
export const openChat = (s: MessagesState, id: string): MessagesState => ({
  ...s,
  scr: "chat",
  c: id,
  convs: { ...s.convs, [id]: { ...s.convs[id], unread: false } },
});

/** Replace one conversation. */
export const withConv = (s: MessagesState, id: string, conv: Conversation): MessagesState => ({
  ...s,
  convs: { ...s.convs, [id]: conv },
});

/** "0:07" */
export const recTime = (t: number) => `0:${String(t).padStart(2, "0")}`;
