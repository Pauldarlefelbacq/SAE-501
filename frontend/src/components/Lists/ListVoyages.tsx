'use client'

import { VoyageCard, type Voyage } from "../Cards/VoyageCard";

export function ListVoyages({
    voyages,
    emptyMessage = 'Vous ne participez à aucun voyage',
}: {
    voyages: Voyage[]
    emptyMessage?: string
}){
    return(
        <div className="flex flex-col items-center gap-10 md:gap-20">
            {voyages.length === 0 ? (
                <p>{emptyMessage}</p>
            ) : (
                voyages.map((voyage, index) => (
                    <VoyageCard
                        key={voyage.idVoyage}
                        voyageData={voyage}
                        index={index}
                    />
                ))
            )}
        </div>
    )
}