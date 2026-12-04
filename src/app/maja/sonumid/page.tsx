"use client";

import { messages } from "@/content";
import { LessonHouse } from "@/features/lessons";
import { messagesModule } from "@/features/messages";
import { RequireOs, useOs } from "@/features/os";

/** The Messages house: 11 lessons on the Messages replica. */
export default function MessagesHousePage() {
  return (
    <RequireOs>
      <MessagesHouse />
    </RequireOs>
  );
}

function MessagesHouse() {
  const { os } = useOs();
  return <LessonHouse house={messages} module={messagesModule} os={os!} />;
}
