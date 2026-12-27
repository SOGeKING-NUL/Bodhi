"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/cabin/ui";
import { deleteResume, uploadResume, type Me } from "@/lib/api";

/* ponytail: a fixed wait, a little longer than the toast with its Undo stays. If toast() learns to say when it has gone, delete then instead. */
const UNDO_MS = 8000;
const NOT_READABLE = "That file is not a PDF or DOCX. Choose one of those, or carry on without a resume.";

/** The resume on the setup form. Removing it can be undone, so the server is only told once the chance to undo has passed, or when they leave the page. */
export function useResume(me: Me | null, onRead: (me: Me) => void) {
  const [reading, setReading] = useState(""); // the name of the file on its way
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState("");
  const waiting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const keep = () => { clearTimeout(waiting.current); waiting.current = undefined; };
  useEffect(() => () => { if (waiting.current) { keep(); deleteResume().catch(() => {}); } }, []);

  const erase = () => { deleteResume().catch((e: Error) => { setRemoved(false); setError(e.message); }); };

  const take = async (file: File) => {
    if (!/\.(pdf|docx)$/i.test(file.name)) return setError(NOT_READABLE);
    const doomed = waiting.current; // the one they removed: the new one replaces it, or it still has to go
    keep();
    setError("");
    setReading(file.name);
    try {
      onRead(await uploadResume(file));
      setRemoved(false);
    } catch (e) {
      setError((e as Error).message);
      if (doomed) erase();
    }
    setReading("");
  };

  const remove = () => {
    setError("");
    setRemoved(true);
    waiting.current = setTimeout(() => {
      waiting.current = undefined;
      erase();
    }, UNDO_MS);
    toast("Resume removed", { label: "Undo", run: () => { if (waiting.current) { keep(); setRemoved(false); } } });
  };

  return {
    fileName: reading || (removed ? undefined : me?.resume?.file_name),
    reading: reading !== "",
    error,
    /** False from the moment it is removed, whether or not the server has been told. */
    use: !removed,
    onFile: (file: File) => void take(file),
    onRemove: remove,
  };
}
