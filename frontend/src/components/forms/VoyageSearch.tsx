type VoyageSearchProps = {
    value: string
    onChange: (value: string) => void
}

export function VoyageSearch({ value, onChange }: VoyageSearchProps){
    return(
        <label className="block space-y-1 text-sm font-semibold text-text">
            Rechercher un voyage
            <input
                type="search"
                value={value}
                onChange={event => onChange(event.target.value)}
                placeholder="Titre du voyage"
                className="h-10 w-full rounded border border-primary bg-background px-3 font-normal"
            />
        </label>
    )
}
