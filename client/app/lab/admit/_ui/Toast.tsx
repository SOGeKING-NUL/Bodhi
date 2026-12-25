"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Cross } from "./Icons";

export interface ToastProps { open: boolean; onClose: () => void; children: ReactNode; /** ms before it leaves by itself; 0 keeps it */ duration?: number }

/** A notice slip at the bottom left, above the lab switcher. It stays in the page while closed, so it can leave the way it came and is announced when it arrives. */
export function Toast({ open, onClose, children, duration = 6000 }: ToastProps) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    if (!open || !duration) return;
    const timer = setTimeout(() => close.current(), duration);
    return () => clearTimeout(timer);
  }, [open, duration]);
  return (
    <div className="toast" role="status" hidden={!open}>
      <span>{children}</span>
      <button type="button" className="toast__close" aria-label="Dismiss" onClick={onClose}><Cross ink="current" size={16} /></button>
    </div>
  );
}
