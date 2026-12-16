type VoyageDateFilterProps = {
    fromDate: string
    toDate: string
    onFromDateChange: (value: string) => void
    onToDateChange: (value: string) => void
}

export function VoyageDateFilter({
    fromDate,
    toDate,
    onFromDateChange,
    onToDateChange,
}: VoyageDateFilterProps){
    return(
        <fieldset className="grid grid-cols-2 gap-2">
            <legend className="col-span-2 mb-1 text-sm font-semibold text-text">Période</legend>
            <label className="block space-y-1 text-xs text-text">
                Du
                <input
                    type="date"
                    value={fromDate}
                    max={toDate || undefined}
                    onChange={event => onFromDateChange(event.target.value)}
                    className="h-10 w-full rounded border border-primary bg-background px-2 text-sm"
                />
            </label>
            <label className="block space-y-1 text-xs text-text">
                Au
                <input
                    type="date"
                    value={toDate}
                    min={fromDate || undefined}
                    onChange={event => onToDateChange(event.target.value)}
                    className="h-10 w-full rounded border border-primary bg-background px-2 text-sm"
                />
            </label>
        </fieldset>
    )
}
