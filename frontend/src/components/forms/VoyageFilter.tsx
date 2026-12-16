'use client'

import { useMemo, useState } from "react"
import { VoyageCard, type Voyage } from "../Cards/VoyageCard"
import { ListVoyages } from "../Lists/ListVoyages"
import { VoyageDateFilter } from "./VoyageDateFilter"
import { VoyageParticipantFilter } from "./VoyageParticipantFilter"
import { VoyageSearch } from "./VoyageSearch"

function normalize(value: string){
    return value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export function VoyageFilter({ voyages }: { voyages: Voyage[] }){
    const [search, setSearch] = useState('')
    const [fromDate, setFromDate] = useState('')
    const [toDate, setToDate] = useState('')
    const [participant, setParticipant] = useState('')

    const participants = useMemo(
        () => Array.from(new Set(voyages.flatMap(voyage => voyage.participants)))
            .sort((a, b) => a.localeCompare(b, 'fr')),
        [voyages]
    )

    const filteredVoyages = voyages.filter(voyage => {
        const searchMatches = normalize(voyage.titre).includes(normalize(search))
        const participantMatches = !participant || voyage.participants.includes(participant)

        const start = voyage.dateDebut?.slice(0, 10)
        const end = voyage.dateFin?.slice(0, 10)
        const hasDate = Boolean(start || end)
        const dateMatches = (!fromDate && !toDate) || (
            hasDate &&
            (!fromDate || (end ?? start!) >= fromDate) &&
            (!toDate || (start ?? end!) <= toDate)
        )

        return searchMatches && participantMatches && dateMatches
    })

    const hasFilters = Boolean(search || fromDate || toDate || participant)

    function resetFilters(){
        setSearch('')
        setFromDate('')
        setToDate('')
        setParticipant('')
    }

    return(
        <section className="space-y-8">
            <div className="grid gap-4 rounded-md bg-surface p-4 md:grid-cols-2 lg:grid-cols-[minmax(14rem,1fr)_auto_auto_auto] lg:items-end">
                <VoyageSearch value={search} onChange={setSearch} />
                <VoyageDateFilter
                    fromDate={fromDate}
                    toDate={toDate}
                    onFromDateChange={setFromDate}
                    onToDateChange={setToDate}
                />
                <VoyageParticipantFilter
                    participants={participants}
                    value={participant}
                    onChange={setParticipant}
                />
                {hasFilters && (
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="h-10 rounded border border-primary px-4 text-text hover:bg-background"
                    >
                        Effacer
                    </button>
                )}
            </div>
            <p className="text-sm text-text" aria-live="polite">
                {filteredVoyages.length} voyage{filteredVoyages.length === 1 ? '' : 's'}
            </p>
            <ListVoyages
                voyages={filteredVoyages}
                emptyMessage={hasFilters
                    ? 'Aucun voyage ne correspond à ces filtres'
                    : 'Vous ne participez à aucun voyage'}
            />
        </section>
    )
}