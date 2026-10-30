"use client";

import { useEffect, useRef } from "react";
import { markNotificationsRead } from "@/app/actions/post";

/** マウント後に一度だけ通知を既読化する（描画時の副作用を避けるための薄いラッパー）。 */
export function MarkNotificationsRead() {
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void markNotificationsRead().catch(() => undefined);
  }, []);

  return null;
}
