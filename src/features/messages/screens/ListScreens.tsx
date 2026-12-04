import type { OS } from "@/content/types";
import { BackIcon, CheckIcon, PencilIcon, SearchIcon, TrashIcon, XIcon, t } from "@/features/phone";
import { CONTACTS, type MessagesState } from "../state";
import { ConfirmDialog } from "./Dialogs";
import { Avatar } from "./parts";

/* Conversation list and new conversation (prototype list, newChat). Lessons 1, 2, 10. */

/** iPhone shows English day names for older messages. */
const IOS_TIME: Record<string, string> = { eile: "Yesterday", esmasp: "Monday", nüüd: "now" };

export function ConversationList({ s, os }: { s: MessagesState; os: OS }) {
  const android = os === "android";
  const lastText = (id: string) => {
    const m = s.convs[id].msgs.at(-1);
    return m ? (m.voice ? t(os, "Häälsõnum", "Audio Message") : (m.t ?? "")) : "";
  };

  const head = android ? (
    s.sel ? (
      <div className="mhead selhead">
        <button type="button" data-act="unsel" aria-label="Tühista valik">
          <XIcon />
        </button>
        <div className="ttl">1 valitud</div>
        <button type="button" className="del-btn" data-act="delAsk" aria-label="Kustuta">
          <TrashIcon />
        </button>
      </div>
    ) : (
      <div className="mhead">
        <div className="ttl">Sõnumid</div>
        <button type="button" aria-label="Otsi">
          <SearchIcon />
        </button>
        <div className="av me">S</div>
      </div>
    )
  ) : (
    <>
      <div className="mhead iostop">
        <span className="iosedit-link">Edit</span>
        <button type="button" className="compose" data-act="compose" aria-label="New Message">
          <PencilIcon />
        </button>
      </div>
      <div className="mhead big">
        <div className="ttl">Messages</div>
      </div>
      <div className="msearch">
        <SearchIcon />
        Search
      </div>
    </>
  );

  return (
    <div className="msgapp">
      {head}
      <div className="clist">
        {s.order
          .filter((id) => s.convs[id])
          .map((id) => {
            const c = s.convs[id];
            return (
              <button
                type="button"
                key={id}
                className={`conv${c.unread ? " unread" : ""}${s.sel === id ? " sel" : ""}`}
                data-c={id}
                data-act="openConv"
                data-long="longConv"
              >
                {!android && c.unread && <span className="udot" />}
                <Avatar id={id} name={c.n} />
                <div className="cm">
                  <div className="cn">
                    <span>{c.n}</span>
                    <span className="tm">{android ? c.tm : (IOS_TIME[c.tm] ?? c.tm)}</span>
                  </div>
                  <div className="cp">{lastText(id)}</div>
                </div>
                {android && c.unread && <span className="udot" />}
              </button>
            );
          })}
      </div>

      {android && !s.sel && (
        <button type="button" className="fab compose" data-act="compose">
          <PencilIcon />
          Alusta vestlust
        </button>
      )}

      {/* iPhone: holding a conversation opens a small menu */}
      {!android && s.ctx?.startsWith("conv:") && (
        <>
          <div className="dim" data-act="closeAll" />
          <div className="ctx convctx">
            <button type="button">
              <CheckIcon />
              Mark as Read
            </button>
            <button type="button" className="del-btn red" data-act="delAsk">
              <TrashIcon />
              Delete
            </button>
          </div>
        </>
      )}

      {s.dlg === "del" && (
        <ConfirmDialog
          os={os}
          title={t(os, "Kas kustutada see vestlus?", "Delete Conversation?")}
          text={t(os, "Seda ei saa hiljem tagasi võtta.", "This conversation will be deleted from this device.")}
          confirm={t(os, "Kustuta", "Delete")}
          confirmClass="confirm-del"
          confirmAct="confirmDel"
          red
        />
      )}
    </div>
  );
}

export function NewConversation({ os }: { os: OS }) {
  const android = os === "android";
  return (
    <div className="msgapp white">
      {android ? (
        <div className="mhead">
          <button type="button" data-act="back" aria-label="Tagasi">
            <BackIcon />
          </button>
          <div className="ttl">Uus vestlus</div>
        </div>
      ) : (
        <div className="mhead">
          <div className="ttl newttl">New Message</div>
          <span className="ioslink" data-act="back">
            Cancel
          </span>
        </div>
      )}
      <div className="newto to-field">
        <b>{t(os, "Kellele:", "To:")}</b>
        <span className="tf">{t(os, "Nimi või telefoninumber", "")}</span>
      </div>
      <div className="clabel">{t(os, "Kõik kontaktid", "Contacts")}</div>
      {CONTACTS.map((c) => (
        <button type="button" key={c.id} className="contact" data-act="pickContact" data-contact={c.id}>
          <Avatar id={c.id} name={c.n} />
          <span>{c.n}</span>
        </button>
      ))}
    </div>
  );
}
