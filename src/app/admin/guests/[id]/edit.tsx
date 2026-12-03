"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { GuestForm } from "../client";
import { Modal } from "@/components/ui";
import { useT } from "@/components/prefs";

export function GuestEdit({ id, initial }: { id: string; initial: Parameters<typeof GuestForm>[0]["initial"] }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn-ghost" onClick={() => setOpen(true)}>{t("Засах")}</button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("Зочин")}>
        {open && <GuestForm id={id} initial={initial} onDone={() => { setOpen(false); router.refresh(); }} />}
      </Modal>
    </>
  );
}
