import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { OS } from "@/content/types";
import {
  BackIcon,
  BlockIcon,
  ChatIcon,
  CopyIcon,
  DotsIcon,
  ImageIcon,
  InfoIcon,
  Keyboard,
  MicIcon,
  PersonIcon,
  PhoneCallIcon,
  PinIcon,
  PlayIcon,
  PlusIcon,
  SendIcon,
  SendIosIcon,
  SmileIcon,
  StopIcon,
  TrashIcon,
  WaveIcon,
  appGlyph,
  t,
} from "@/features/phone";
import { recTime, type MessagesState } from "../state";
import { ConfirmDialog } from "./Dialogs";
import { Avatar, Linkified, Wave } from "./parts";

/* Chat view (prototype chat()). Lessons 2–11. */

const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const BARS = [6, 12, 18, 10, 16, 8, 14, 20, 9, 13, 7, 15];

export function ChatScreen({ s, os }: { s: MessagesState; os: OS }) {
  const android = os === "android";
  const id = s.c ?? "";
  const c = s.convs[id];
  const threadRef = useRef<HTMLDivElement>(null);
  const count = c?.msgs.length ?? 0;

  // like a real phone: the newest message is always in view (new message,
  // Nutirobo typing, keyboard opening or closing)
  useLayoutEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, s.typing, s.kb, s.rec, s.attach]);

  if (!c) return null;
  const lastIn = c.msgs.map((m) => m.d).lastIndexOf("in");
  const Send = android ? SendIcon : SendIosIcon;

  /* ---------- top bar ---------- */
  const head = android ? (
    <div className="chathead">
      <button type="button" className="ib" data-act="back" aria-label="Tagasi">
        <BackIcon />
      </button>
      <Avatar id={id} name={c.n} />
      <div className="nm">{c.n}</div>
      <button type="button" className="ib" aria-label="Helista">
        <PhoneCallIcon />
      </button>
      <button type="button" className="ib more-btn" data-act="chatMenu" aria-label="Rohkem">
        <DotsIcon />
      </button>
    </div>
  ) : (
    <div className="chathead">
      <button type="button" className="ib backi" data-act="back" aria-label="Back">
        <BackIcon />
      </button>
      <div className="nm chat-head-name" data-act="chatMenu">
        <Avatar id={id} name={c.n} />
        <span>{c.n} ›</span>
      </div>
    </div>
  );

  /* ---------- messages ---------- */
  const thread = (
    <div className="thread" ref={threadRef}>
      <div className="tsep">{t(os, "Täna", "Today")}</div>
      {c.msgs.map((m, i) =>
        m.voice ? (
          <div key={i} className={`bub ${m.d} voice`}>
            <PlayIcon />
            <Wave bars={BARS} />
            <span className="vdur">{m.dur}</span>
          </div>
        ) : (
          <div
            key={i}
            className={`bub ${m.d}${m.r ? " hasr" : ""}`}
            {...(i === lastIn ? { "data-long": "longMsg", "data-last-in": "1" } : {})}
          >
            <Linkified text={m.t ?? ""} />
            {m.r && <span className="react">{m.r}</span>}
          </div>
        ),
      )}
      {s.typing && (
        <div className="typing" aria-label="kirjutab">
          <i />
          <i />
          <i />
        </div>
      )}
      {c.blocked && (
        <div className="tsep blockednote">
          <BlockIcon /> {t(os, "Oled selle numbri blokeerinud", "You blocked this number")}
        </div>
      )}
    </div>
  );

  /* ---------- bottom: text field, or the voice recording bar ---------- */
  let bottom = null;
  if (!c.blocked && s.rec) {
    bottom =
      s.rec.state === "rec" ? (
        <div className="recbar rec-bar">
          <button type="button" className="del" data-act="recDel" aria-label={t(os, "Kustuta", "Delete")}>
            <TrashIcon />
          </button>
          <div className="rec">
            <span className="dotr" />
            {recTime(s.rec.t)} · {t(os, "Salvestan…", "Recording…")}
          </div>
          <button type="button" className="stop rec-stop" data-act="recStop" aria-label={t(os, "Lõpeta", "Stop")}>
            <StopIcon />
          </button>
        </div>
      ) : (
        <div className="recbar rec-bar">
          <button type="button" className="del rec-del" data-act="recDel" aria-label={t(os, "Kustuta", "Delete")}>
            <TrashIcon />
          </button>
          <div className="rec done rec-play">
            <PlayIcon />
            <Wave bars={BARS.slice(0, 9)} />
            {recTime(s.rec.t)}
          </div>
          <button type="button" className="sendb send" data-act="send" aria-label={t(os, "Saada", "Send")}>
            <Send />
          </button>
        </div>
      );
  } else if (!c.blocked) {
    const has = s.input.length > 0;
    bottom = (
      <div className="composer">
        <button type="button" className="plus" data-act="attach" aria-label={t(os, "Manused", "Attachments")}>
          <PlusIcon />
        </button>
        <div className="cinput composer-input" data-act="focus">
          <span className="tx">
            {/* the grey hint disappears as soon as the keyboard is open */}
            {has ? s.input : !s.kb && <span className="placeholder">{t(os, "Tekstsõnum", "Text Message")}</span>}
            {s.kb && <span className="caret" />}
          </span>
          {android && (
            <span className="emo emoji-btn" data-act="emojiOpen" aria-label="Emotikonid">
              <SmileIcon />
            </span>
          )}
          {!android && has && (
            <span className="sendb send" data-act="send" aria-label="Send">
              <SendIosIcon />
            </span>
          )}
        </div>
        {android &&
          (has ? (
            <button type="button" className="sendb send" data-act="send" aria-label="Saada">
              <SendIcon />
            </button>
          ) : (
            <button type="button" className="sendb mic" data-act="recStart" aria-label="Häälsõnum">
              <MicIcon />
            </button>
          ))}
        {!android && !has && (
          <span className="sendb mic" aria-hidden="true">
            <MicIcon />
          </span>
        )}
      </div>
    );
  }

  /* ---------- „+” attachments ---------- */
  const attachments: [string, string, ReactNode, string][] = android
    ? [
        ["gallery", "Galerii", <ImageIcon key="g" />, "#f4b400"],
        ["contact", "Kontakt", <PersonIcon key="c" />, "#1e8e3e"],
        ["location", "Asukoht", <PinIcon key="l" />, "#d93025"],
      ]
    : [
        ["camera", "Camera", appGlyph(os, "camera"), "#8e8e93"],
        ["gallery", "Photos", <ImageIcon key="g" />, "#ff9500"],
        ["audio", "Audio", <WaveIcon key="a" />, "#ff2d55"],
        ["location", "Location", <PinIcon key="l" />, "#34c759"],
        ["contact", "Contact", <PersonIcon key="c" />, "#8e8e93"],
      ];

  return (
    <div className={`msgapp${android ? "" : " white"}`}>
      {head}
      {thread}
      {bottom}
      {s.attach && (
        <div className="attach">
          {attachments.map(([k, name, icon, colour]) => (
            <button type="button" key={k} className="att" data-att={k} {...(k === "audio" ? { "data-act": "audio" } : {})}>
              <span className="ic" style={{ background: colour }}>
                {icon}
              </span>
              {name}
            </button>
          ))}
        </div>
      )}
      {s.kb && !s.rec && !c.blocked && <Keyboard state={s.K} />}

      {/* holding a message: reactions + Copy / Reply / Delete */}
      {s.ctx === "msg" && (
        <>
          <div className="dim" data-act="closeAll" />
          <div className="reactbar">
            {REACTIONS.map((e) => (
              <button type="button" key={e} data-act="react" data-e={e}>
                {e}
              </button>
            ))}
          </div>
          <div className="ctx msgctx">
            <button type="button" data-ctx="copy" data-act="copy">
              <CopyIcon />
              {t(os, "Kopeeri", "Copy")}
            </button>
            <button type="button">
              <ChatIcon />
              {t(os, "Vasta", "Reply")}
            </button>
            <button type="button">
              <TrashIcon />
              {t(os, "Kustuta", "Delete")}
            </button>
          </div>
        </>
      )}

      {/* Android ⋮ menu */}
      {s.menu && (
        <>
          <div className="clear" data-act="closeAll" />
          <div className="menu">
            <button type="button">Üksikasjad</button>
            <button type="button">Otsi</button>
            <button type="button" data-menu="block" data-act="blockAsk">
              Blokeeri ja teata rämpspostist
            </button>
          </div>
        </>
      )}

      {/* iPhone contact sheet */}
      {s.sheet && (
        <>
          <div className="dim" data-act="closeAll" />
          <div className="sheet">
            <div className="sheettop">
              <Avatar id={id} name={c.n} />
              <div className="sheetname">{c.n}</div>
            </div>
            <button type="button">
              <PhoneCallIcon />
              Call
            </button>
            <button type="button">
              <InfoIcon />
              Info
            </button>
            <button type="button" className="red" data-menu="block" data-act="blockAsk">
              <BlockIcon />
              Block this Caller
            </button>
          </div>
        </>
      )}

      {s.toast && <div className="toast">{s.toast}</div>}

      {s.dlg === "block" && (
        <ConfirmDialog
          os={os}
          title={t(os, "Kas blokeerida number?", "Block Contact?")}
          text={t(
            os,
            "Sa ei saa enam sellelt numbrilt kõnesid ega sõnumeid.",
            "You will not receive phone calls, messages, or FaceTime from people on the block list.",
          )}
          checkbox="Teata rämpspostist"
          confirm={t(os, "Blokeeri", "Block Contact")}
          confirmClass="confirm-block"
          confirmAct="confirmBlock"
          red={!android}
        />
      )}
    </div>
  );
}
