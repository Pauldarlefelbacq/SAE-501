import { redirect } from "next/navigation";
import { apiGet } from "../lib/api/client";
import { VoyageFilter } from "../../components/forms/VoyageFilter";
import type { Voyage } from "../../components/Cards/VoyageCard";

type SessionResponse = {
    user: { id: number; mail: string; nom: string } | null
}

export default async function VoyagePage(){
    const { user } = await apiGet<SessionResponse>('/auth/me')
    if (!user) redirect('/auth')

    const voyages = await apiGet<Voyage[]>('/voyages')

    return(
        <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-8">
            <h1 className="mb-10 text-center">Vos voyages</h1>
            <section>
                <VoyageFilter voyages={voyages} />
            </section>
        </main>
    )
}