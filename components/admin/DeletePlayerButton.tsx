"use client";

import { deletePlayerAction } from "@/lib/actions/players";

export function DeletePlayerButton({ playerId, name }: { playerId: string; name: string }) {
  return (
    <form
      action={deletePlayerAction}
      onSubmit={(e) => {
        if (!confirm(`Eliminare ${name}? L'operazione non è reversibile.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={playerId} />
      <button type="submit" className="tap text-sm text-loss hover:underline">
        Elimina
      </button>
    </form>
  );
}
