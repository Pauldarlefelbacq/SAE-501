'use client'

import EtapeCard from "../Cards/EtapeCard"
import type { Etape } from "../Map/EtapeMapView"

export function ListEtapes({
    etapes,
    emptyMessage = 'Vous ne participez à aucune étape',
}: {
    etapes: Etape[]
    emptyMessage?: string
}){
    return(
        <div className="flex flex-col items-center md:w-4/5 md:mx-auto gap-5 md:gap-5">
            {etapes.length === 0 ? (
                <p>{emptyMessage}</p>
            ) : (
                etapes.map((etape, i) => (
                    <EtapeCard
                        key={etape.idEtape}
                        etape={etape}
                    />
                ))
            )}
        </div>
    )
}