import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NUTIROBO_REPLIES } from "@/content/lessons/messages";
import type { OS } from "@/content/types";
import { TOAST_MS, initialMessages, messagesModule, type MessagesState } from "@/features/messages";

const act = (s: MessagesState, action: string, data: Record<string, string> = {}, os: OS = "android") =>
  messagesModule.act(s, action, data, os);
const draw = (s: MessagesState, os: OS) => render(<div className={`phone ${os}`}>{messagesModule.render(s, os)}</div>).container;
const setup = (name: string, os: OS = "android") => messagesModule.setup!(initialMessages(os), name, os);
const parts = (c: HTMLElement, sels: string[]) => sels.forEach((sel) => expect(c.querySelector(sel), sel).not.toBeNull());

describe("conversation list and new conversation (lessons 1–2)", () => {
  it("unread = bold + dot, times, compose button (Android)", () => {
    const c = draw(initialMessages("android"), "android");
    parts(c, [".clist", "[data-c=nutirobo].unread .udot", "[data-c=mari] .tm", ".compose"]);
    expect(c.querySelector("[data-c=mari]")).not.toHaveClass("unread");
    expect(screen.getByText("Alusta vestlust")).toBeInTheDocument();
  });

  it("iPhone texts in English: Messages, Edit, Yesterday, Monday", () => {
    draw(initialMessages("ios"), "ios");
    for (const text of ["Messages", "Edit", "Yesterday", "Monday"]) expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("compose → contacts → picking Tiina opens a new chat at the top of the list", () => {
    const fresh = act(initialMessages("android"), "compose").state;
    parts(draw(fresh, "android"), [".to-field", ".contact", "[data-contact=tiina]"]);
    const chat = act(fresh, "pickContact", { contact: "tiina" }).state;
    expect(chat.scr).toBe("chat");
    expect(chat.c).toBe("tiina");
    expect(chat.order[0]).toBe("tiina");
  });

  it("opening a conversation marks it read", () => {
    const s = act(initialMessages("android"), "openConv", { c: "nutirobo" }).state;
    expect(s.convs.nutirobo.unread).toBe(false);
  });
});

describe("typing and sending (lessons 3–4)", () => {
  it("focus opens the keyboard; Shift / ⌫ / 123 are lesson events; check „input”", () => {
    let s = act(setup("chat:mari"), "focus").state;
    expect(messagesModule.keyboardOpen!(s)).toBe(true);
    expect(act(s, "key", { k: "shift" }).event).toBe("shift");
    for (const k of ["shift", "ch:T", "ch:e", "ch:r", "ch:e"]) s = act(s, "key", { k }).state;
    expect(messagesModule.check!(s, { kind: "input", value: "Tere" }, "android")).toBe(true);
    expect(act(s, "key", { k: "bksp" }).event).toBe("bksp");
    expect(act(s, "key", { k: "mode123" }).event).toBe("mode123");
  });

  it("õ by holding o and sliding (keyLong → accentHover → accentRelease)", () => {
    let s = act(setup("chat:mari"), "focus").state;
    s = act(s, "keyLong", { base: "o" }).state;
    s = act(s, "accentHover", { letter: "õ" }).state;
    s = act(s, "accentRelease").state;
    expect(s.input).toBe("õ");
  });

  it("sending adds the message and empties the field (event sent)", () => {
    let s = act(setup("chat:mari"), "focus").state;
    for (const ch of "Hei") s = act(s, "key", { k: `ch:${ch}` }).state;
    const r = act(s, "send");
    expect(r.event).toBe("sent");
    expect(r.state.input).toBe("");
    expect(r.state.convs.mari.msgs.at(-1)).toEqual({ d: "out", t: "Hei" });
  });

  it("Android shows the send arrow only when there is text, otherwise the mic", () => {
    const empty = draw(setup("chat:mari"), "android");
    parts(empty, [".chathead", ".composer", ".composer-input", ".sendb.mic", ".plus", ".emoji-btn"]);
    expect(empty.querySelector(".send")).toBeNull();
  });

  it("the grey hint „Tekstsõnum” disappears when the text field is tapped", () => {
    draw(setup("chat:mari"), "android");
    expect(screen.getByText("Tekstsõnum")).toBeInTheDocument();
    const focused = act(setup("chat:mari"), "focus").state;
    const c = draw(focused, "android");
    expect(c.querySelector(".composer-input .placeholder")).toBeNull();
    expect(c.querySelector(".composer-input .caret")).not.toBeNull();
  });

  it("links in messages are blue", () => {
    expect(draw(setup("chat:spam"), "android").querySelector(".bub.in .link")).toHaveTextContent("pakk-ee.info/k7");
  });

  it("Nutirobo: empty chat, then botSay types and sends the reply later", () => {
    const empty = setup("chat:nutirobo:empty");
    expect(empty.convs.nutirobo.msgs).toEqual([]);
    const r = messagesModule.enter!(empty, "botSay:1", "android");
    expect(r.state.typing).toBe(true);
    const later = r.effects![0].apply(r.state);
    expect(later.typing).toBe(false);
    expect(later.convs.nutirobo.msgs.at(-1)).toEqual({ d: "in", t: NUTIROBO_REPLIES[1] });
  });
});

describe("voice message, emojis, attachments (lessons 5–8)", () => {
  it("Android mic → recording with a counter → stop → send (voice bubble)", () => {
    const rec = act(setup("chat:mari"), "recStart");
    expect(rec.state.rec).toEqual({ state: "rec", t: 0 });
    const ticked = rec.effects![0].apply(rec.state);
    expect(ticked.rec!.t).toBe(1);
    parts(draw(ticked, "android"), [".rec", ".rec-stop"]);
    const stopped = act(ticked, "recStop").state;
    parts(draw(stopped, "android"), [".rec-play", ".rec-del", ".rec-bar .send"]);
    const sent = act(stopped, "send");
    expect(sent.event).toBe("sent");
    expect(sent.state.convs.mari.msgs.at(-1)).toMatchObject({ voice: true, dur: "0:01" });
    parts(draw(sent.state, "android"), [".bub.voice"]);
  });

  it("iPhone: + → Audio starts recording (event recStart)", () => {
    const open = act(setup("chat:mari", "ios"), "attach", {}, "ios");
    expect(open.event).toBe("attachOpen");
    parts(draw(open.state, "ios"), ["[data-att=audio]", "[data-att=camera]", "[data-att=gallery]", "[data-att=contact]", "[data-att=location]"]);
    expect(act(open.state, "audio", {}, "ios").event).toBe("recStart");
  });

  it("emoji: Android smiley in the field, iPhone emoji key; picking adds it", () => {
    expect(act(setup("chat:mari"), "emojiOpen").state.K.mode).toBe("emoji");
    const ios = setup("chat:mari:kb", "ios");
    expect(draw(ios, "ios").querySelector("[data-k=emoji]")).not.toBeNull();
    expect(act(ios, "key", { k: "emoji" }, "ios").event).toBe("emojiOpen");
    expect(act(ios, "emojiPick", { e: "👍" }, "ios").state.input).toBe("👍");
  });

  it("enter attachOpen opens the + menu", () => {
    expect(messagesModule.enter!(setup("chat:mari"), "attachOpen", "android").state.attach).toBe(true);
  });
});

describe("holding a message: reactions and copy (lessons 7, 9)", () => {
  it("the last incoming message can be held; reaction shows on it", () => {
    const s = setup("chat:mari");
    expect(draw(s, "android").querySelector("[data-last-in]")).toHaveAttribute("data-long", "longMsg");
    const menu = act(s, "longMsg").state;
    parts(draw(menu, "android"), [".reactbar", "[data-ctx=copy]"]);
    const reacted = act(menu, "react", { e: "👍" }).state;
    expect(reacted.convs.mari.msgs[0].r).toBe("👍");
    parts(draw(reacted, "android"), [".bub.in.hasr"]);
  });

  it("Copy shows a message that disappears later", () => {
    const r = act(act(setup("chat:kood"), "longMsg").state, "copy", {}, "ios");
    expect(r.state.toast).toBe("Copied");
    const e = r.effects![0];
    expect("after" in e && e.after).toBe(TOAST_MS);
    expect(e.apply(r.state).toast).toBe("");
  });
});

describe("delete and block (lessons 10–11)", () => {
  it("Android: hold → selected → trash → confirm → deleted", () => {
    const sel = act(initialMessages("android"), "longConv", { c: "jaan" }).state;
    parts(draw(sel, "android"), [".del-btn"]);
    const ask = act(sel, "delAsk").state;
    parts(draw(ask, "android"), [".confirm-del"]);
    const r = act(ask, "confirmDel");
    expect(r.event).toBe("deleted");
    expect(r.state.convs.jaan).toBeUndefined();
    expect(r.state.order).not.toContain("jaan");
  });

  it("iPhone: hold → menu with Delete → „Delete Conversation?”", () => {
    const ctx = act(initialMessages("ios"), "longConv", { c: "jaan" }, "ios").state;
    expect(ctx.ctx).toBe("conv:jaan");
    const ask = act(ctx, "delAsk", {}, "ios").state;
    draw(ask, "ios");
    expect(screen.getByText("Delete Conversation?")).toBeInTheDocument();
    expect(act(ask, "confirmDel", {}, "ios").state.convs.jaan).toBeUndefined();
  });

  it("Android ⋮ menu / iPhone contact sheet → block → confirm (event blocked)", () => {
    const menu = act(setup("chat:spam"), "chatMenu").state;
    parts(draw(menu, "android"), [".more-btn", "[data-menu=block]"]);
    const sheet = act(setup("chat:spam", "ios"), "chatMenu", {}, "ios").state;
    expect(sheet.sheet).toBe(true);
    draw(sheet, "ios");
    expect(screen.getByText("Block this Caller")).toBeInTheDocument();
    const ask = act(menu, "blockAsk").state;
    parts(draw(ask, "android"), [".confirm-block"]);
    const r = act(ask, "confirmBlock");
    expect(r.event).toBe("blocked");
    expect(r.state.convs.spam.blocked).toBe(true);
    draw(r.state, "android");
    expect(screen.getByText("Oled selle numbri blokeerinud")).toBeInTheDocument();
  });
});
