import { notFound } from "next/navigation";
import { createServiceClient as admin } from "@/lib/supabase/service";
import { getEligiblePlayers } from "@/lib/pdo/players";
import { CATEGORIES, CLOSES_AT, CLOSES_LABEL, EDITION, type Picks } from "@/lib/pdo/config";
import { selfToThird } from "@/lib/pdo/self";
import VoteForm from "./VoteForm";
import "../pdo.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pippi Awards", robots: { index: false, follow: false } };

type Params = { token: string };

export default async function Page({ params }: { params: Promise<Params> | Params }) {
  const { token } = await params;
  const db = admin();

  const { data: voter } = await db
    .from("pdo_voters")
    .select("id, player_id")
    .eq("token", token)
    .eq("edition", EDITION)
    .maybeSingle();
  if (!voter) notFound();

  const players = await getEligiblePlayers();
  const me = players.find((p) => p.id === voter.player_id);

  const { data: ballot } = await db.from("pdo_ballots").select("picks").eq("voter_id", voter.id).maybeSingle();
  const initial: Picks = {};
  for (const c of CATEGORIES) initial[c.key] = selfToThird((ballot?.picks as Picks | undefined)?.[c.key] ?? [], voter.player_id);

  const closed = !!CLOSES_AT && Date.now() > new Date(CLOSES_AT).getTime();

  return (
    <div className="pdo">
      <VoteForm
        token={token}
        voterName={me?.first ?? ""}
        selfId={voter.player_id}
        players={players}
        initial={initial}
        alreadyVoted={!!ballot}
        closed={closed}
        deadline={CLOSES_AT ? CLOSES_LABEL : null}
        categories={CATEGORIES}
        edition={EDITION}
      />
    </div>
  );
}
