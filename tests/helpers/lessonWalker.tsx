import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, vi } from "vitest";
import type { House, OS, Step } from "@/content/types";
import { LessonHouse, resolveText, type HouseModule } from "@/features/lessons";
import { LONG_PRESS_MS } from "@/features/lessons/gestures";

/* „Test robot” shared by the houses: plays a lesson from start to „Tubli!”
   through the real content and the real screens, like a person.
     LOE       → check the highlighted part exists, press „Edasi →”
     SINU KORD → a house-specific handler first (codes, typing, sliders …),
                otherwise tap / hold / swipe the highlighted element.
   A failure names the lesson, step and system. */

const INTERACTIVE = "[data-act],[data-long],[data-swipe],[data-slide]";

export const pointer = (type: string, el: Element, x: number, y: number) =>
  fireEvent(el, new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }));
export const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
export const phoneScreen = () => document.querySelector(".phscreen") as HTMLElement;

export const tap = (el: Element) => {
  pointer("pointerdown", el, 100, 300);
  pointer("pointerup", el, 100, 300);
};
export const hold = async (el: Element) => {
  pointer("pointerdown", el, 100, 300);
  await wait(LONG_PRESS_MS + 50);
  pointer("pointerup", el, 100, 300);
};
export const swipe = (el: Element, dir: string) => {
  const d = { up: [0, -400], down: [0, 400], left: [-200, 0], right: [200, 0], side: [-200, 0] }[dir] ?? [0, 0];
  pointer("pointerdown", el, 150, 300);
  pointer("pointermove", el, 150 + d[0] / 2, 300 + d[1] / 2);
  pointer("pointerup", el, 150 + d[0], 300 + d[1]);
};
/** Tap a keyboard key (data-k) or number pad key (data-d). */
export const key = (name: string) => {
  const k = phoneScreen().querySelector(`[data-k="${name}"]`) ?? phoneScreen().querySelector(`[data-d="${name}"]`);
  if (!k) throw new Error(`key ${name} not found`);
  tap(k);
};

export const untilOf = (step: Step) => ([] as string[]).concat(step.until ?? []);

/**
 * A house's own way to do some steps. Return true if the step was handled.
 * `ctx` lets a handler keep a finger down across two steps.
 */
export type StepHandler = (step: Step, os: OS, ctx: WalkContext) => boolean | Promise<boolean>;
export type WalkContext = { finger: HTMLElement | null };

/** Do a "SINU KORD" step the generic way: by what the highlighted element allows. */
async function genericStep(step: Step, os: OS) {
  const sel = resolveText(step.target, os);
  const targets = [...phoneScreen().querySelectorAll(sel)];
  if (!targets.length) throw new Error(`target "${sel}" not on screen`);
  const until = untilOf(step);
  const cands = targets
    .flatMap((t) => [t, ...t.querySelectorAll(INTERACTIVE)])
    .filter((e): e is HTMLElement => e.matches(INTERACTIVE));

  const longEl = cands.find((c) => until.includes(c.dataset.long ?? ""));
  if (longEl) return hold(longEl);
  const swipeOnly = cands.find(
    (c) => c.dataset.swipe && !c.dataset.act && (until.includes(c.dataset.swipeAct ?? "") || until.includes(c.dataset.swipeHold ?? "")),
  );
  if (swipeOnly) return swipe(swipeOnly, swipeOnly.dataset.swipe!);
  const tapEl = cands.find((c) => c.dataset.act);
  if (tapEl) return tap(tapEl);
  const anySwipe = cands.find((c) => c.dataset.swipe);
  if (anySwipe) return swipe(anySwipe, anySwipe.dataset.swipe!);
  throw new Error(`nothing to touch in "${sel}" for until=${until.join(",")}`);
}

/** Current step number "n/total" from the guide card, or null. */
const stepNo = () => {
  const m = screen.queryByTestId("step-card")?.textContent?.match(/(\d+)\/(\d+)/);
  return m ? Number(m[1]) : null;
};

/** Play one lesson of a house to the end. */
export async function walkLesson<S>(house: House, module: HouseModule<S>, lessonIndex: number, os: OS, handler?: StepHandler) {
  const lesson = house.lessons[lessonIndex];
  render(<LessonHouse house={house} module={module} os={os} />);
  fireEvent.click(screen.getByRole("button", { name: `${lessonIndex + 1}. ${lesson.title}` }));
  const steps = lesson.steps.filter((s) => !s.os || s.os === os);
  const ctx: WalkContext = { finger: null };

  for (const [i, step] of steps.entries()) {
    const where = `lesson ${lessonIndex + 1} „${lesson.title}”, step ${i + 1}/${steps.length} (${os})`;
    expect(stepNo(), `${where}: not on this step`).toBe(i + 1);
    try {
      if (step.type === "info") {
        if (step.target) {
          const sel = resolveText(step.target, os);
          expect(phoneScreen().querySelector(sel), `highlighted part "${sel}" missing`).not.toBeNull();
        }
        fireEvent.click(screen.getByRole("button", { name: "Edasi →" }));
      } else if (!(handler && (await handler(step, os, ctx)))) {
        await genericStep(step, os);
      }
    } catch (e) {
      throw new Error(`${where}: ${(e as Error).message}`);
    }
    await wait(1500); // engine delays, animations, Nutirobo typing
    if (i < steps.length - 1) expect(stepNo(), `${where}: did not move on`).toBe(i + 2);
  }
  expect(screen.getByText(/Tubli!|Peamised punktid/), `lesson ${lessonIndex + 1} (${os}) did not finish`).toBeInTheDocument();
}
