import { useEffect, useId, useRef, useState } from "react";
import { LOCATION_INFORMATION_NOTICE } from "@map-apps/park-core";

function isOutside(dialog: HTMLDialogElement, x: number, y: number) {
  const { left, top, right, bottom } = dialog.getBoundingClientRect();
  return x < left || x >= right || y < top || y >= bottom;
}

/** 플랫폼 저장소·권한·SDK 없이 모든 호스트에서 동일하게 제공한다. */
export function LocationNotice({ initiallyOpen = false, onConfirm }: { initiallyOpen?: boolean; onConfirm?: () => void }) {
  const [open, setOpen] = useState(initiallyOpen);
  const dialog = useRef<HTMLDialogElement>(null);
  const backdropTap = useRef<{ x: number; y: number } | null>(null);
  const titleId = useId();
  const textId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
    if (!open && element?.open) element.close();
    return () => {
      backdropTap.current = null;
      if (element?.open) element.close();
    };
  }, [open]);
  return <>
    <button type="button" className="information-button" onClick={() => setOpen(true)}>위치정보 안내</button>
    <dialog ref={dialog} className="information-dialog" aria-labelledby={titleId} aria-describedby={textId}
      onPointerDown={event => {
        const { clientX: x, clientY: y } = event;
        backdropTap.current = event.isPrimary && event.button === 0 && event.target === event.currentTarget
          && isOutside(event.currentTarget, x, y) ? { x, y } : null;
      }}
      onPointerCancel={() => { backdropTap.current = null; }}
      onClick={event => {
        const start = backdropTap.current;
        backdropTap.current = null;
        const { clientX: x, clientY: y } = event;
        if (start && event.target === event.currentTarget && isOutside(event.currentTarget, x, y)
          && Math.hypot(x - start.x, y - start.y) <= 10) setOpen(false);
      }}
      onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}
      onCancel={() => setOpen(false)}>
      <h2 id={titleId}>시설 위치정보 안내</h2>
      <p id={textId}>{LOCATION_INFORMATION_NOTICE}</p>
      <button type="button" className="information-button" onClick={() => { onConfirm?.(); setOpen(false); }} autoFocus>확인</button>
    </dialog>
  </>;
}
