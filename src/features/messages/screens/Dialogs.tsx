import type { OS } from "@/content/types";
import { t } from "@/features/phone";

/* Confirm dialog (prototype dialog()): Android a rounded card with buttons on
   the right, iPhone a centred alert with two buttons side by side. */

type ConfirmDialogProps = {
  os: OS;
  title: string;
  text: string;
  /** Android only: a ticked checkbox line, e.g. „Teata rämpspostist” */
  checkbox?: string;
  confirm: string;
  /** class the lesson points at, e.g. "confirm-del" */
  confirmClass: string;
  confirmAct: string;
  red?: boolean;
};

export function ConfirmDialog(p: ConfirmDialogProps) {
  return (
    <div className="dialog">
      <div className="dbox" role="alertdialog" aria-label={p.title}>
        <div className="dt">{p.title}</div>
        <div className="dd">{p.text}</div>
        {p.checkbox && p.os === "android" && (
          <div className="chk">
            <i>✓</i>
            {p.checkbox}
          </div>
        )}
        <div className="da">
          <button type="button" data-act="cancelDlg">
            {t(p.os, "Tühista", "Cancel")}
          </button>
          <button type="button" className={`${p.confirmClass}${p.red ? " red" : ""}`} data-act={p.confirmAct}>
            {p.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
