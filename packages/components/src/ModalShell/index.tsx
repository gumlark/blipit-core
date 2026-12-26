import * as React from "react";

import Icon from "../Icon/index.js";

import {
  ModalBody,
  ModalCloseButton,
  ModalDialog,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "./styles.js";

export interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  open?: boolean;
  className?: string;
}

const ModalShell: React.FunctionComponent<ModalShellProps> = ({
  title,
  onClose,
  children,
  footer,
  open = false,
  className,
}) => {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      // The host can remove inert and mount a replacement dialog in this commit.
      queueMicrotask(() => {
        if (
          opener instanceof HTMLElement &&
          opener.isConnected &&
          document.activeElement === document.body &&
          !opener.closest("[inert]")
        )
          opener.focus({ preventScroll: true });
      });
    };
  }, [open]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };

    dialog.addEventListener("cancel", handleCancel);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
    };
  }, [onClose]);

  return (
    <ModalDialog ref={dialogRef} className={className} aria-labelledby={titleId}>
      <ModalHeader>
        <ModalTitle id={titleId}>{title}</ModalTitle>
        <ModalCloseButton type="button" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </ModalCloseButton>
      </ModalHeader>
      <ModalBody>{children}</ModalBody>
      {footer !== undefined && <ModalFooter>{footer}</ModalFooter>}
    </ModalDialog>
  );
};

export default ModalShell;
