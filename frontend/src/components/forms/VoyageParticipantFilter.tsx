type VoyageParticipantFilterProps = {
    participants: string[]
    value: string
    onChange: (value: string) => void
}

export function VoyageParticipantFilter({
    participants,
    value,
    onChange,
}: VoyageParticipantFilterProps){
    return(
        <label className="block space-y-1 text-sm font-semibold text-text">
            Participant
            <select
                value={value}
                onChange={event => onChange(event.target.value)}
                className="h-10 w-full rounded border border-primary bg-background px-3 font-normal"
            >
                <option value="">Tous les participants</option>
                {participants.map(participant => (
                    <option key={participant} value={participant}>{participant}</option>
                ))}
            </select>
        </label>
    )
}
