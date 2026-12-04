import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { SCREEN_LOCK, SIM_PIN, home } from "@/content/lessons/home";
import { homeModule } from "@/features/home";
import { key, phoneScreen, pointer, untilOf, walkLesson, type StepHandler } from "../helpers/lessonWalker";

/* Plays every Home screen lesson from start to „Tubli!” on Android and iPhone
   (shared robot in tests/helpers/lessonWalker.tsx). Home's own cases: */
const homeSteps: StepHandler = (step, os) => {
  const until = untilOf(step);
  // typing a code on the number pad
  if (until.includes("simOk")) return [...SIM_PIN, "ok"].forEach(key), true;
  if (until.includes("passOk")) return [...SCREEN_LOCK, ...(os === "android" ? ["ok"] : [])].forEach(key), true;
  // typing a word in the app search
  if (step.check?.kind === "searchQuery") return [...String(step.check.value)].forEach((ch) => key(`ch:${ch}`)), true;
  // dragging the brightness bar
  if (step.check?.kind === "brightnessChanged") {
    const bar = phoneScreen().querySelector<HTMLElement>("[data-slide]")!;
    vi.spyOn(bar, "getBoundingClientRect").mockReturnValue({ left: 0, right: 200, top: 0, bottom: 200, width: 200, height: 200 } as DOMRect);
    pointer("pointerdown", bar, 130, 70);
    pointer("pointermove", bar, 20, 180);
    pointer("pointerup", bar, 20, 180);
    return true;
  }
  return false;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe.each(["android", "ios"] as const)("all Home screen lessons can be finished on %s", (os) => {
  it.each(home.lessons.map((l, i) => [i + 1, l.title, i] as const))("lesson %i: %s", async (_n, _title, i) => {
    await walkLesson(home, homeModule, i, os, homeSteps);
  });
});
