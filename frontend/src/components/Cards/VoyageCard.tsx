import Link from "next/link"
import { EtapeMap } from "../Map/EtapeMap"
import type { Etape } from "../Map/EtapeMapView"

export type Voyage= {
    idVoyage: number,
    titre: string,
    dateDebut: string | null,
    dateFin: string | null,
    participants: string[],
    lastEtape: Etape,
}

function formatDate(value: string | null){
    if (!value) return 'Date à définir'

    const date = new Date(`${value.slice(0, 10)}T00:00:00`)
    if (Number.isNaN(date.getTime())) return value

    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    }).format(date)
}

export function VoyageCard({ voyageData, index = 0 }: { voyageData: Voyage; index?: number }){
    const alternate = index % 2 === 1
    const participants = voyageData.participants.slice(0, 2)

    return(
        <article className={`grid w-[min(90vw,39rem)] grid-cols-1 overflow-hidden rounded-md border-4 md:w-full md:grid-cols-[37%_63%] ${alternate ? 'border-surface bg-surface' : 'border-accent bg-accent'}`}>
            <EtapeMap etapes={[voyageData.lastEtape]} activeId={voyageData.idVoyage} />
            <div className={`order-2 flex min-h-40 flex-col p-4 text-text md:min-h-64 md:p-4 ${alternate ? 'md:order-2' : 'md:order-1'}`}>
                <h2 className="text-center font-climate text-2xl tracking-wide text-background! md:text-left">
                    {voyageData.titre}
                </h2>
                <div className="mt-2">
                    <p className="font-semibold">Participants</p>
                    <ul className="flex flex-wrap gap-x-2 text-white md:flex-col md:gap-0">
                        {participants.map((participant, participantIndex) => (
                            <li
                                key={`${voyageData.idVoyage}-${participantIndex}`}
                                className="before:mx-2 before:content-['·'] first:before:hidden md:before:hidden"
                            >
                                {participant}
                            </li>
                        ))}
                        {voyageData.participants.length > participants.length && (
                            <li
                                aria-label={`${voyageData.participants.length - participants.length} autres participants`}
                                className="before:mx-2 before:content-['·'] md:before:hidden"
                            >
                                …
                            </li>
                        )}
                    </ul>
                </div>
                <Link href={`/voyages/${voyageData.idVoyage}`} className="mt-auto navlink relative w-fit text-background">Voir plus d'infos</Link>
                <p className="mt-auto pt-5 text-sm font-semibold">
                    {formatDate(voyageData.dateDebut)} - {formatDate(voyageData.dateFin)}
                </p>
            </div>
        </article>
    )
}