import type { DragEvent, FormEvent } from "react";
import EtapeCard from "@/src/components/Cards/EtapeCard";
import Button from "@/src/components/forms/auth/elements/Button";
import { EtapeMap } from "@/src/components/Map/EtapeMap";
import type { Etape } from "@/src/components/Map/EtapeMapView";

type TripStagesPanelProps = {
    etapes: Etape[];
    etapesSansPosition: number;
    selectedEtapeId: number | null;
    showAddEtape: boolean;
    newEtapeLocation: { lat: number; lng: number } | null;
    newEtapeLabel: string;
    newEtapeOrdre: number;
    newEtapeTransport: string;
    newEtapeDateArrivee: string;
    newEtapeDateDepart: string;
    busy: boolean;
    onSelectEtape: (id: number) => void;
    onReorderEtapes: (etapes: Etape[]) => void;
    onMapLocation: (lat: number, lng: number) => void;
    onToggleAddEtape: () => void;
    onNewEtapeLabelChange: (value: string) => void;
    onNewEtapeTransportChange: (value: string) => void;
    onNewEtapeDateArriveeChange: (value: string) => void;
    onNewEtapeDateDepartChange: (value: string) => void;
    onAddEtape: (event: FormEvent<HTMLFormElement>) => void;
};

export default function TripStagesPanel({
    etapes,
    etapesSansPosition,
    selectedEtapeId,
    showAddEtape,
    newEtapeLocation,
    newEtapeLabel,
    newEtapeOrdre,
    newEtapeTransport,
    newEtapeDateArrivee,
    newEtapeDateDepart,
    busy,
    onSelectEtape,
    onReorderEtapes,
    onMapLocation,
    onToggleAddEtape,
    onNewEtapeLabelChange,
    onNewEtapeTransportChange,
    onNewEtapeDateArriveeChange,
    onNewEtapeDateDepartChange,
    onAddEtape,
}: TripStagesPanelProps){
    function handleDrop(event: DragEvent<HTMLDetailsElement>, targetId: number){
        event.preventDefault();
        if (busy) return;

        const draggedId = Number(event.dataTransfer.getData("text/plain"));
        const fromIndex = etapes.findIndex(etape => etape.idEtape === draggedId);
        const toIndex = etapes.findIndex(etape => etape.idEtape === targetId);
        if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return;

        const reordered = [...etapes];
        const [movedEtape] = reordered.splice(fromIndex, 1);
        reordered.splice(toIndex, 0, movedEtape);
        onReorderEtapes(reordered.map((etape, index) => ({ ...etape, ordre: index + 1 })));
    }

    return (
        <section className="min-w-0 space-y-4">
            <div className="h-[55vh] min-h-72 overflow-hidden rounded-xs border border-primary bg-white">
                <EtapeMap
                    etapes={etapes}
                    activeId={selectedEtapeId}
                    onSelect={onSelectEtape}
                    LocationSelect={showAddEtape ? onMapLocation : undefined}
                />
            </div>
            {etapesSansPosition > 0 && (
                <p className="text-sm">
                    {etapesSansPosition} étape{etapesSansPosition > 1 ? "s" : ""} sans position ne figure{etapesSansPosition > 1 ? "nt" : ""} pas sur la carte.
                </p>
            )}

            <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl">Étapes</h2>
                <Button
                    type="button"
                    onClick={onToggleAddEtape}
                    text={showAddEtape ? "Annuler" : "Ajouter une étape"}
                />
            </div>

            {showAddEtape && (
                <form onSubmit={onAddEtape} className="grid gap-3 rounded-xs border border-primary bg-surface p-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 sm:col-span-2">
                        Nom de l’étape
                        <input
                            required
                            value={newEtapeLabel}
                            onChange={event => onNewEtapeLabelChange(event.target.value)}
                            className="rounded-xs border border-primary bg-background px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        Ordre
                        <input
                            type="number"
                            min={1}
                            value={newEtapeOrdre}
                            readOnly
                            className="rounded-xs border border-primary bg-background px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        Type de transport
                        <input
                            value={newEtapeTransport}
                            onChange={event => onNewEtapeTransportChange(event.target.value)}
                            placeholder="Ex. train, voiture, bus"
                            className="rounded-xs border border-primary bg-background px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        Date d’arrivée
                        <input
                            type="date"
                            value={newEtapeDateArrivee}
                            onChange={event => onNewEtapeDateArriveeChange(event.target.value)}
                            className="rounded-xs border border-primary bg-background px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        Date de départ
                        <input
                            type="date"
                            value={newEtapeDateDepart}
                            onChange={event => onNewEtapeDateDepartChange(event.target.value)}
                            className="rounded-xs border border-primary bg-background px-3 py-2"
                        />
                    </label>
                    <p className="text-sm sm:col-span-2">
                        {newEtapeLocation
                            ? `Position sélectionnée : ${newEtapeLocation.lat.toFixed(5)}, ${newEtapeLocation.lng.toFixed(5)}`
                            : "Cliquez sur la carte pour choisir la position (facultatif)."}
                    </p>
                    <span className="sm:col-span-2">
                        <Button
                            type="submit"
                            disabled={busy}
                            variant="primary"
                            text={busy ? "Ajout…" : "Enregistrer l’étape"}
                        />
                    </span>
                </form>
            )}

            <div className="space-y-3">
                {etapes.length === 0 ? (
                    <p>Aucune étape pour le moment.</p>
                ) : (
                    etapes.map(etape => (
                        <details
                            key={etape.idEtape}
                            className="rounded-xs border border-primary bg-background"
                            onDragOver={event => {
                                if (!busy) {
                                    event.preventDefault();
                                    event.dataTransfer.dropEffect = "move";
                                }
                            }}
                            onDrop={event => handleDrop(event, etape.idEtape)}
                            onToggle={event => {
                                if (event.currentTarget.open) onSelectEtape(etape.idEtape);
                            }}
                        >
                            <summary className="cursor-pointer px-4 py-3 font-bold">
                                <span
                                    draggable={!busy}
                                    aria-label={`Déplacer l’étape ${etape.ordre}`}
                                    title="Glisser pour réordonner"
                                    onDragStart={event => {
                                        event.stopPropagation();
                                        event.dataTransfer.setData("text/plain", String(etape.idEtape));
                                        event.dataTransfer.effectAllowed = "move";
                                    }}
                                    className="mr-2 inline-block cursor-grab select-none text-primary active:cursor-grabbing"
                                >
                                    ⠿
                                </span>
                                {etape.ordre}. {etape.labelEtape}
                            </summary>
                            <div className="border-t border-primary/20 p-3">
                                <EtapeCard etape={etape} />
                            </div>
                        </details>
                    ))
                )}
            </div>
        </section>
    );
}
