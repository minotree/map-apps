import { useEffect, useId, useRef, useState } from "react";
import { LOCATION_INFORMATION_NOTICE } from "@map-apps/park-core";

/** 플랫폼 저장소·권한·SDK 없이 모든 호스트에서 동일하게 제공한다. */
export function LocationNotice({ initiallyOpen = false, onConfirm }: { initiallyOpen?: boolean; onConfirm?: () => void }) {
  const [open, setOpen] = useState(initiallyOpen);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const textId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
    if (!open && element?.open) element.close();
    return () => { if (element?.open) element.close(); };
  }, [open]);
  return <>
    <button type="button" className="information-button" onClick={() => setOpen(true)}>위치정보 안내</button>
    <dialog ref={dialog} className="information-dialog" aria-labelledby={titleId} aria-describedby={textId}
      onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}
      onCancel={() => setOpen(false)}>
      <h2 id={titleId}>시설 위치정보 안내</h2>
      <p id={textId}>{LOCATION_INFORMATION_NOTICE}</p>
      <button type="button" className="information-button" onClick={() => { onConfirm?.(); setOpen(false); }} autoFocus>확인</button>
    </dialog>
  </>;
}
