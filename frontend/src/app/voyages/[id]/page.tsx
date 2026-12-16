import { Suspense } from "react";
import { apiGet } from "../../lib/api/client";
import { Etape } from "@/src/components/Map/EtapeMapView";
import { ListEtapes } from "@/src/components/Lists/ListEtapes";
export type VoyageDetails = {
    idVoyage: number,
    titre: string,
    dateDebut: string,
    dateFin: string,
    participants: [string],
    etapes: [Etape]
}

//Todo changer le type voyage actuel en voyageS (ou voyageList jsp) et refaire un type voyage
export default async function VoyagePage({ params }: { params: { id: string } }){
    const { id } = await params;
    const voyage = await apiGet<VoyageDetails>(`/voyages/${id}`)
    return(
        <main>
            <Suspense>
                <h1>{voyage.titre}</h1>
                <ListEtapes etapes={voyage.etapes} />
            </Suspense>
        </main>
    )
}