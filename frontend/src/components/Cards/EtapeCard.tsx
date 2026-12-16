import type { Etape } from "../Map/EtapeMapView";

function formatDate(value: string | null){
    if (!value) return "Date à définir";

    const date = new Date(`${value.slice(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat("fr-FR", {
        minute: '2-digit',
        hour: '2-digit',
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
}

export default function EtapeCard({ etape }: { etape: Etape }){
    return(
        <article className="w-full rounded-xs border border-primary bg-surface p-4 text-text">
            <header className="mb-4 border-b border-primary/30 pb-3">
                <p className="text-sm font-bold uppercase tracking-widest text-primary">
                    Étape {etape.ordre}
                </p>
                <h2 className="mt-1 text-xl tracking-wide text-background">
                    {etape.labelEtape}
                </h2>
            </header>

            <span className="text-sm text-textcolor">
                <p>
                    Arrivée le {formatDate(etape.dateArrivee)}
                </p>
                <p>Départ le {formatDate(etape.dateDepart)}</p>
            </span>

            <section className="mt-4" aria-labelledby={`etape-${etape.idEtape}-transport`}>
                <h3 id={`etape-${etape.idEtape}-transport`} className="font-bold">
                    Transport
                </h3>
                <p className="mt-1 text-sm">
                    {etape.transport?.labelTransport ?? "Aucun transport prévu."}
                </p>
            </section>

            <section className="mt-4" aria-labelledby={`etape-${etape.idEtape}-activites`}>
                <h3 id={`etape-${etape.idEtape}-activites`} className="font-bold">
                    Activités
                </h3>
                {etape.activites.length > 0 ? (
                    <ul className="mt-1 list-inside list-disc">
                        {etape.activites.map(activite => (
                            <li key={activite.idActivite}>{activite.labelActivite}</li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-1 text-sm">Aucune activité prévue.</p>
                )}
            </section>
        </article>
    )
}