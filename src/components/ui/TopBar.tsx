import type { ReactNode } from "react";
import { BackButton } from "./BackButton";
import styles from "./TopBar.module.css";

type TopBarProps = {
  /** Page title (hidden on narrow phones to save space). */
  title: string;
  /**
   * Text in the exact middle of the bar, instead of the title, e.g. the current
   * lesson „Avaekraan › Õppetund 3 · Teavitused”. Shown on phones too.
   */
  center?: ReactNode;
  /** Extra buttons on the right, e.g. „Õppetunnid”. */
  children?: ReactNode;
};

/** Sticky bar at the top of every house page: back button + title. */
export function TopBar({ title, center, children }: TopBarProps) {
  if (center !== undefined) {
    // three columns: back button | middle text | buttons (see .centered in the CSS)
    return (
      <header className={`${styles.topbar} ${styles.centered}`}>
        <div className={styles.left}>
          <BackButton />
        </div>
        <div className={styles.center}>{center}</div>
        <div className={styles.right}>{children}</div>
      </header>
    );
  }
  return (
    <header className={styles.topbar}>
      <BackButton />
      <div className={styles.title}>{title}</div>
      {children}
    </header>
  );
}
