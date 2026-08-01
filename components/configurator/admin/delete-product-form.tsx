"use client";

import { useActionState, useState } from "react";
import { deleteProduct, type AdminActionState } from "@/app/configurator/admin/actions";
import { Input } from "@/components/ui/input";
import { dangerButtonClasses, ErrorBanner } from "./ui";

const initialState: AdminActionState = { ok: false };

export function DeleteProductForm({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const [state, formAction, pending] = useActionState(deleteProduct, initialState);
  const [confirmText, setConfirmText] = useState("");
  const armed = confirmText === "DELETE";

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />
      <p className="text-sm text-muted-foreground">
        Deleting <span className="font-medium text-foreground">{productName}</span>{" "}
        also removes its offers. This cannot be undone. Type{" "}
        <span className="font-mono text-foreground">DELETE</span> to confirm.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Input
          name="confirm"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
          className="w-40"
          aria-label="Type DELETE to confirm"
        />
        <button
          type="submit"
          disabled={!armed || pending}
          className={dangerButtonClasses}
        >
          {pending ? "Deleting…" : "Delete product"}
        </button>
      </div>
      {state.error && <ErrorBanner>{state.error}</ErrorBanner>}
    </form>
  );
}
