import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { messages } from "@/content/lessons/messages";
import { resolveText } from "@/features/lessons";
import { LONG_PRESS_MS } from "@/features/lessons/gestures";
import { messagesModule } from "@/features/messages";
import { key, phoneScreen, pointer, tap, untilOf, wait, walkLesson, type StepHandler } from "../helpers/lessonWalker";

/* Plays every Messages lesson from start to „Tubli!” on Android and iPhone
   (shared robot in tests/helpers/lessonWalker.tsx). Messages' own cases: */

/** Type text on the replica keyboard, using Shift for capitals. */
const type = (text: string) => {
  for (const ch of text) {
    if (ch === " ") {
      key("space");
      continue;
    }
    if (!phoneScreen().querySelector(`[data-k="ch:${ch}"]`) && ch !== ch.toLowerCase()) key("shift");
    key(`ch:${ch}`);
  }
};

/** What is in the text field right now. */
const typed = () => phoneScreen().querySelector(".composer-input .tx")?.textContent ?? "";

const messagesSteps: StepHandler = async (step, os, ctx) => {
  const until = untilOf(step);

  // „Libista sõrm tähele õ”: the finger is still down from the previous step – slide and lift
  if (ctx.finger) {
    const letter = phoneScreen().querySelector(resolveText(step.target, os));
    if (!letter) throw new Error("accent popup not open");
    document.elementFromPoint = vi.fn(() => letter);
    pointer("pointermove", ctx.finger, 100, 240);
    pointer("pointerup", ctx.finger, 100, 240);
    ctx.finger = null;
    return true;
  }

  // „Hoia sõrme tähel o”: hold, and keep the finger down for the next step
  if (until.includes("keyLong")) {
    const o = phoneScreen().querySelector<HTMLElement>(resolveText(step.target, os));
    if (!o) throw new Error("letter key not found");
    pointer("pointerdown", o, 100, 300);
    await wait(LONG_PRESS_MS + 50);
    ctx.finger = o;
    return true;
  }

  // write a message and send it (or send the recorded voice message)
  if (until.includes("sent")) {
    if (resolveText(step.target, os).includes(".kb")) type("Tere");
    const send = phoneScreen().querySelector(".send");
    if (!send) throw new Error("send button not found");
    tap(send);
    return true;
  }

  // the text must become e.g. „Tere õhtust!” – type what is still missing
  if (step.check?.kind === "input") {
    const want = String(step.check.value);
    const now = typed();
    if (!want.startsWith(now)) throw new Error(`text is „${now}”, expected the start of „${want}”`);
    type(want.slice(now.length));
    return true;
  }
  return false;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe.each(["android", "ios"] as const)("all Messages lessons can be finished on %s", (os) => {
  it.each(messages.lessons.map((l, i) => [i + 1, l.title, i] as const))("lesson %i: %s", async (_n, _title, i) => {
    await walkLesson(messages, messagesModule, i, os, messagesSteps);
  });
});
