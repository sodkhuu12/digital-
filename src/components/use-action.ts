"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/app/actions/ops";
import { useToast } from "./toast";

/** Server action дуудаж, pending/алдаа/амжилтын мэдэгдлийг удирдана */
export function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const toast = useToast();
  const exec = <T,>(fn: () => Promise<Result<T>>, onOk?: (data: T | undefined) => void, success?: string) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (r.ok) {
        onOk?.(r.data);
        if (success) toast(success);
      } else {
        setError(r.error);
        toast(r.error, "error");
      }
    });
  return { pending, error, setError, exec };
}
