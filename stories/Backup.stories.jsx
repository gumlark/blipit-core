import { useEffect, useRef, useState } from "react";
import { BackupPanel as Panel } from "@gumlark/blipit-components/game/BackupPanel/index";
import "@gumlark/blipit-components/backup.css";
import { decodeFile, encodeFile, extension, maxFileBytes } from "@gumlark/blipit-saves";
import { Example } from "./Example";

export default { title: "Game/Backup" };

// Keep example files separate from real game backups.
const stamp = { game: "storybook", kind: "progress", schemaVersion: 1 };
const sample = { team: "Harbor", day: 3 };

export const BackupPanel = {
  render: function Demo() {
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState("");
    const [url, setUrl] = useState("");
    const [copy, setCopy] = useState(null);
    const [accepted, setAccepted] = useState(false);
    const file = useRef(null);
    const link = useRef(null);
    const heading = useRef(null);
    useEffect(() => {
      if (!url) return;
      link.current?.focus();
      return () => URL.revokeObjectURL(url);
    }, [url]);
    useEffect(() => {
      if (copy) heading.current?.focus();
    }, [copy]);

    async function run(action) {
      setBusy(true);
      setStatus("Checking the sample…");
      try {
        await action();
      } catch (error) {
        setStatus(error.message);
      } finally {
        setBusy(false);
      }
    }
    function prepare() {
      return run(async () => {
        const bytes = await encodeFile({ ...stamp, data: sample });
        setUrl(URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" })));
        setStatus("Download the sample and choose the same file below.");
      });
    }
    function choose(picked) {
      return run(async () => {
        if (picked.size > maxFileBytes) throw new Error("This file is too large.");
        const result = await decodeFile(await picked.arrayBuffer(), stamp);
        if (result.data?.team !== sample.team || result.data?.day !== sample.day)
          throw new Error("Choose the sample from this page.");
        setCopy(result);
        setAccepted(false);
        setStatus("Review the sample before continuing.");
      });
    }
    function finish(confirmed) {
      setCopy(null);
      setStatus(confirmed ? "Sample confirmed. No game data changed." : "Nothing changed.");
      requestAnimationFrame(() => file.current?.focus());
    }
    return (
      <Example
        name="BackupPanel"
        title="Review a backup"
        from="components/game/BackupPanel/index"
        description="Prepare and download a sample .blipit file, then open it here to try review and cancellation. The sample stays separate from every game."
        code={
          'import { BackupPanel } from "@gumlark/blipit-components/game/BackupPanel/index";\nimport "@gumlark/blipit-components/backup.css";\n<BackupPanel busy={busy} instructions={instructions} fileLabel="Open a backup (.blipit)"\n  onPrepare={prepare} download={download} onChoose={choose} review={review}\n  onConfirm={restore} onCancel={cancel} fileRef={file} downloadRef={link} reviewRef={heading} />'
        }
        note="Validate the game, file type and data before review. Keep backups private. The host controls confirmation, storage, focus and rollback."
      >
        <p role="status">{status}</p>
        <Panel
          busy={busy}
          instructions="Use the example file from this page."
          fileLabel="Open a sample backup (.blipit)"
          accept={extension}
          onPrepare={prepare}
          onChoose={choose}
          download={url ? { href: url, filename: "BlipIt-Example" + extension } : null}
          review={
            copy
              ? {
                  label: "Example · Full progress",
                  created: new Date(copy.created).toLocaleString(),
                  summary: copy.data.team + " · Day " + copy.data.day,
                  warning: "Only open a backup you trust.",
                  acknowledgement: "I have checked the sample.",
                  acknowledged: accepted,
                  onAcknowledge: setAccepted,
                }
              : null
          }
          onConfirm={() => finish(true)}
          onCancel={() => finish(false)}
          fileRef={file}
          reviewRef={heading}
          downloadRef={link}
        />
      </Example>
    );
  },
};
