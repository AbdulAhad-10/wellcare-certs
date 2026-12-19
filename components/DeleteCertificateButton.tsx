"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

export default function DeleteCertificateButton({
  certId,
  name,
  stretch = false,
}: {
  certId: string;
  name: string;
  /** Fill an equal share of the row (mobile cards). */
  stretch?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const close = useCallback(() => {
    if (deleting) return;
    setOpen(false);
    setError("");
  }, [deleting]);

  async function handleDelete() {
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/certificates/${certId}`, { method: "DELETE" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to delete certificate.");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-3 rounded-lg text-xs font-semibold transition-colors ${
          stretch ? "flex-1 justify-center py-2" : "py-1.5"
        }`}
      >
        <TrashIcon className="w-3.5 h-3.5" />
        Delete
      </button>

      {open && (
        <ConfirmDeleteModal
          certId={certId}
          name={name}
          deleting={deleting}
          error={error}
          onCancel={close}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}

function ConfirmDeleteModal({
  certId,
  name,
  deleting,
  error,
  onCancel,
  onConfirm,
}: {
  certId: string;
  name: string;
  deleting: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Focus the safe option, close on Escape, and stop the page scrolling behind.
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onCancel]);

  // Portal to <body> so the table's overflow/stacking can't clip the dialog.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px] animate-[fadeIn_120ms_ease-out]"
      onMouseDown={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-[popIn_150ms_ease-out]"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <TrashIcon className="w-5 h-5 text-red-600" />
            </div>
            <div className="min-w-0">
              <h2 id="delete-title" className="text-base font-semibold text-slate-800">
                Delete this certificate?
              </h2>
              <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5">
                <p className="font-mono text-sm font-semibold text-blue-700">{certId}</p>
                <p className="text-sm text-slate-700 break-words">{name}</p>
              </div>
              <ul id="delete-desc" className="mt-3 space-y-1.5 text-sm text-slate-500">
                <li className="flex gap-2">
                  <span className="text-slate-300">•</span>
                  Its QR code and verification link will show &ldquo;Certificate Revoked&rdquo;.
                </li>
                <li className="flex gap-2">
                  <span className="text-slate-300">•</span>
                  The ID will never be issued again.
                </li>
                <li className="flex gap-2">
                  <span className="text-slate-300">•</span>
                  <span className="font-medium text-slate-600">This cannot be undone.</span>
                </li>
              </ul>
            </div>
          </div>

          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5 rounded-lg">
              {error}
            </div>
          )}
        </div>

        {/* Phones: full-width stacked buttons, Delete on top. */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3 px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-100">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-lg text-sm font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-700 shadow-sm transition-colors disabled:opacity-60"
          >
            {deleting && (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            )}
            {deleting ? "Deleting…" : "Delete Certificate"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );
}
