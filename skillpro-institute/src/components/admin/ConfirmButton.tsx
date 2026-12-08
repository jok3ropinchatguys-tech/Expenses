"use client";

import { startTransition, useRef, type ReactNode } from "react";

/** Destructive action behind an accessible confirmation dialog (native <dialog>). */
export function ConfirmButton({
  action,
  fields,
  label,
  title,
  message,
  confirmLabel = "Delete",
  small = true,
}: {
  action: (fd: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  label: ReactNode;
  title: string;
  message: string;
  confirmLabel?: string;
  small?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={`btn btn-danger ${small ? "btn-sm" : ""}`} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog ref={ref} aria-labelledby="confirm-title" className="m-auto w-[min(28rem,92vw)] border border-navy bg-white p-0 backdrop:bg-navy/50">
        <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(); for (const [k, v] of Object.entries(fields)) fd.set(k, v); ref.current?.close(); startTransition(() => { void action(fd); }); }} className="p-6">
          <h2 id="confirm-title" className="!text-xl">{title}</h2>
          <p className="mt-3">{message}</p>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => ref.current?.close()} autoFocus>Cancel</button>
            <button type="submit" className="btn btn-danger btn-sm">{confirmLabel}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
