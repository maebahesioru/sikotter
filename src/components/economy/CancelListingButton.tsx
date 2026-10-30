"use client";

import type { FormEvent } from "react";
import { useActionState } from "react";
import { cancelListingAction } from "@/app/actions/economy";
import type { EconomyActionResult } from "@/app/actions/economy";
import { FormMessage, SubmitButton } from "@/components/economy/FormParts";

const initial: EconomyActionResult = {};

export function CancelListingButton({ saleId, handle }: { saleId: string; handle: string }) {
  const [state, formAction] = useActionState(cancelListingAction, initial);

  function confirmCancel(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("@" + handle + " の出品を取り消します。よろしいですか？")) event.preventDefault();
  }

  return (
    <form action={formAction} onSubmit={confirmCancel} className="flex shrink-0 flex-col items-end gap-1">
      <input type="hidden" name="saleId" value={saleId} />
      <SubmitButton variant="outline">取り消す</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
