import { useId, type ReactNode, type Ref } from "react";

type Acknowledgement =
  | { acknowledgement: string; acknowledged: boolean; onAcknowledge: (checked: boolean) => void }
  | { acknowledgement?: never; acknowledged?: never; onAcknowledge?: never };

export type BackupReview = {
  label: ReactNode;
  created: ReactNode;
  summary: ReactNode;
  warning: ReactNode;
} & Acknowledgement;

export type BackupPanelProps = {
  busy?: boolean;
  instructions: ReactNode;
  fileLabel: string;
  accept?: string;
  onPrepare: () => void;
  onChoose: (file: File) => void;
  download?: { href: string; filename: string } | null;
  review?: BackupReview | null;
  onConfirm: () => void;
  onCancel: () => void;
  reviewRef?: Ref<HTMLHeadingElement>;
  fileRef?: Ref<HTMLInputElement>;
  downloadRef?: Ref<HTMLAnchorElement>;
  children?: ReactNode;
};

/** A controlled file picker and review screen for standalone recovery pages.
 * The host owns validation, download lifetime, focus changes and the decision to restore.
 * Pending actions stay mounted and focusable so a failed operation can be retried in place. */
export function BackupPanel({
  busy = false,
  instructions,
  fileLabel,
  accept = ".blipit",
  onPrepare,
  onChoose,
  download,
  review,
  onConfirm,
  onCancel,
  reviewRef,
  fileRef,
  downloadRef,
  children,
}: BackupPanelProps) {
  const title = useId();
  const blocked = busy || (review?.acknowledgement !== undefined && !review.acknowledged);
  return (
    <section className="blipit-backup" aria-labelledby={title} aria-busy={busy}>
      {review ? (
        <>
          <h2 id={title} ref={reviewRef} tabIndex={-1}>
            Check your backup
          </h2>
          <p>{review.label}</p>
          <p>{review.created}</p>
          <p>{review.summary}</p>
          <p>{review.warning}</p>
          {review.acknowledgement !== undefined && (
            <label className="backup-acknowledgement">
              <input
                type="checkbox"
                checked={review.acknowledged}
                aria-disabled={busy}
                onChange={(e) => {
                  if (!busy) review.onAcknowledge(e.currentTarget.checked);
                }}
              />
              {review.acknowledgement}
            </label>
          )}
          <button
            type="button"
            className="backup-primary"
            aria-disabled={blocked}
            onClick={blocked ? undefined : onConfirm}
          >
            Use this copy
          </button>
          <button type="button" aria-disabled={busy} onClick={busy ? undefined : onCancel}>
            Cancel
          </button>
        </>
      ) : (
        <>
          <h2 id={title}>Use a backup file</h2>
          <p>{instructions}</p>
          <button type="button" aria-disabled={busy} onClick={busy ? undefined : onPrepare}>
            Prepare backup
          </button>
          {download && (
            <a
              className="backup-primary"
              ref={downloadRef}
              download={download.filename}
              href={download.href}
            >
              Download backup
            </a>
          )}
          <label>
            {fileLabel}
            <input
              type="file"
              ref={fileRef}
              accept={accept}
              aria-disabled={busy}
              onClick={(e) => {
                if (busy) e.preventDefault();
              }}
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                // Allow retrying the same file after cancellation or a failed validation.
                e.currentTarget.value = "";
                if (file && !busy) onChoose(file);
              }}
            />
          </label>
          {children}
        </>
      )}
    </section>
  );
}
