import type { OS } from "@/content/types";
import { NavBar, StatusBar } from "@/features/phone";
import { ChatScreen } from "./screens/ChatScreen";
import { ConversationList, NewConversation } from "./screens/ListScreens";
import type { MessagesState } from "./state";
import "./messages.css";

/**
 * Draws the Messages replica (prototype MSG.render): Google Messages style on
 * Android, Messages style on iPhone. Everything sits in one .msgph box –
 * messages.css is scoped to it, so other houses are never affected.
 */
export function MessagesPhone({ s, os }: { s: MessagesState; os: OS }) {
  const android = os === "android";
  return (
    <div className="msgph">
      <div className="ph" style={{ background: android ? "#f8f9fe" : "#fff" }}>
        <StatusBar os={os} />
        {s.scr === "list" ? (
          <ConversationList s={s} os={os} />
        ) : s.scr === "new" ? (
          <NewConversation os={os} />
        ) : (
          <ChatScreen s={s} os={os} />
        )}
        <NavBar os={os} />
      </div>
    </div>
  );
}
