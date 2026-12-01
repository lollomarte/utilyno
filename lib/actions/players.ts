"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, requireAdmin } from "@/lib/supabase/server";
import type { Ruolo } from "@/lib/types";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const RUOLO_VALUES: Ruolo[] = ["difensore", "centrocampista", "attaccante"];

export async function savePlayer(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "") || null;
  const nome = String(formData.get("nome") ?? "").trim();
  const cognome = String(formData.get("cognome") ?? "").trim();
  const data_nascita = String(formData.get("data_nascita") ?? "") || null;
  const attivo = formData.get("attivo") === "on";
  const is_clown = formData.get("is_clown") === "on";
  const photo = formData.get("foto") as File | null;

  const ruoloRaw = String(formData.get("ruolo") ?? "");
  const ruolo: Ruolo | null = RUOLO_VALUES.includes(ruoloRaw as Ruolo) ? (ruoloRaw as Ruolo) : null;

  if (!nome || !cognome) {
    return { error: "Nome e cognome sono obbligatori." };
  }

  let foto_url = String(formData.get("foto_url_existing") ?? "") || null;

  if (photo && photo.size > 0) {
    if (!ALLOWED_PHOTO_TYPES.includes(photo.type)) {
      return { error: "Formato immagine non supportato. Usa JPEG, PNG, WEBP o GIF." };
    }

    if (photo.size > MAX_PHOTO_SIZE) {
      return { error: "La foto supera i 5MB consentiti. Scegli un file più leggero." };
    }

    const ext = photo.name.split(".").pop() || "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("player-photos")
      .upload(path, photo, { upsert: false, contentType: photo.type });

    if (uploadError) {
      return { error: `Errore upload foto: ${uploadError.message}` };
    }

    const { data: pub } = supabase.storage.from("player-photos").getPublicUrl(path);
    foto_url = pub.publicUrl;
  }

  const payload = { nome, cognome, data_nascita, attivo, foto_url, ruolo, is_clown };

  const { error } = id
    ? await supabase.from("players").update(payload).eq("id", id)
    : await supabase.from("players").insert(payload);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/giocatori");
  revalidatePath("/classifiche");
  revalidatePath("/");
  redirect("/admin/giocatori?toast=player-saved");
}

export async function toggleActiveAction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id"));
  const attivo = formData.get("attivo") === "true";

  const { error } = await supabase.from("players").update({ attivo: !attivo }).eq("id", id);
  if (error) throw error;

  revalidatePath("/admin/giocatori");
  revalidatePath("/classifiche");
}

// Eliminazione definitiva: solo per chi non ha mai giocato. Le presenze sono
// collegate "on delete cascade", quindi cancellare un giocatore con partite
// cambierebbe risultati e statistiche: per loro resta la disattivazione.
export async function deletePlayerAction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id"));

  const { count, error: countError } = await supabase
    .from("match_participants")
    .select("id", { count: "exact", head: true })
    .eq("player_id", id);
  if (countError) throw countError;
  if ((count ?? 0) > 0) redirect("/admin/giocatori?toast=player-has-matches");

  const { error } = await supabase.from("players").delete().eq("id", id);
  if (error) throw error;

  revalidatePath("/admin/giocatori");
  revalidatePath("/classifiche");
  revalidatePath("/mercato");
  revalidatePath("/");
  redirect("/admin/giocatori?toast=player-deleted");
}
