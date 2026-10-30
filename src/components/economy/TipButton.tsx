"use client";

import { useActionState } from "react";
import { tipAction } from "@/app/actions/economy";
import type { EconomyActionResult } from "@/app/actions/economy";
import { FormMessage, SubmitButton } from "@/components/economy/FormParts";

const initial: EconomyActionResult = {};

/** ポストにチップを送るボタン。PostCard 側から差し込めるよう postId だけ受け取る。 */
export function TipButton({ postId }: { postId: string }) {
  const [state, formAction] = useActionState(tipAction, initial);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="postId" value={postId} />
      <input
        name="amount"
        type="number"
        inputMode="numeric"
        min={1}
        max={1000}
        step={1}
        defaultValue={10}
        className="input w-24"
        aria-label="チップの額（🪙）"
        required
      />
      <SubmitButton variant="outline">🪙 チップ</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
