'use client'

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { useState } from 'react';

const NORMAL_COLOR = '#8EB2B2';
const ACTIVE_COLOR = '#576F6C';
const ROUTE_COLOR = '#EE7C4D';

function markerIcon(color: string){
    return L.divIcon({
        className: 'etape-map-pin',
        html: `<svg aria-hidden="true" width="28" height="38" viewBox="0 0 28 38">
            <path d="M14 1C6.82 1 1 6.82 1 14c0 9 13 23 13 23s13-14 13-23C27 6.82 21.18 1 14 1Z" fill="${color}" stroke="white" stroke-width="2"/>
            <circle cx="14" cy="14" r="4" fill="white"/>
        </svg>`,
        iconSize: [28, 38],
        iconAnchor: [14, 38],
        tooltipAnchor: [0, -34],
    });
}

export type Activite= {
    idActivite: number,
    labelActivite: string
}

export type Transport = {
    idTransport: number,
    labelTransport: string
}

export type Etape = {
    idEtape: number,
    labelEtape: string,
    dateArrivee: string | null,
    dateDepart: string | null,
    ordre: number,
    lat: number | null,
    lng: number | null,
    idVoyage?: number,
    idHebergement: number | null,
    transport?: Transport | null,
    activites: Activite[]
}
type VoyageMapProps = {
    etapes: Etape[];
    activeId: number | null;
    onSelect?: (id: number) => void;
    LocationSelect?: (lat: number, lng: number) => void;
};

type OsrmRouteResponse = {
    code: string;
    message?: string;
    routes?: {
        geometry: {
            type: 'LineString';
            coordinates: [number, number][];
        };
    }[];
};

export default function EtapesMap({ etapes, activeId, onSelect, LocationSelect }: VoyageMapProps) {
    const container = useRef<HTMLDivElement>(null);
    const mapRef = useRef<L.Map | null>(null);
    const layer = useRef<L.LayerGroup | null>(null);
    const markers = useRef(new Map<number, L.Marker>());
    const selectionMarker = useRef<L.Marker | null>(null);
    const [routeError, setRouteError] = useState('');
    const onSelectRef = useRef(onSelect);
    const onLocationSelectRef = useRef(LocationSelect)

    useEffect(() => {
        onSelectRef.current = onSelect;
        onLocationSelectRef.current = LocationSelect;
    }, [onSelect, LocationSelect]);

    useEffect(()=>{
        const map = L.map(container.current!).setView([47.51, 6.8], 13);
        mapRef.current = map;
        layer.current = L.layerGroup().addTo(map);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);
        map.on('click', (event) => {
            const onLocationSelect = onLocationSelectRef.current;
            if (!onLocationSelect) return;

            onLocationSelect(event.latlng.lat, event.latlng.lng);
            if (selectionMarker.current) layer.current?.removeLayer(selectionMarker.current);
            selectionMarker.current = L.marker(
                [event.latlng.lat, event.latlng.lng],
                { icon: markerIcon(ACTIVE_COLOR) }
            ).addTo(layer.current!);
        });
        
        return() => {
            map.remove();
            mapRef.current = null;
            layer.current = null;
            selectionMarker.current = null;
            onLocationSelectRef.current = undefined;
        };
    }, []);

    useEffect(()=>{
        const controller = new AbortController();
        const map = mapRef.current;
        const group = layer.current;
        if (!map || !group) return () => controller.abort();
        group.clearLayers();
        markers.current.clear();
        selectionMarker.current = null;

        const mapEtapes = etapes.filter(
            (etape): etape is Etape & { lat: number; lng: number } =>
                etape.lat !== null && etape.lng !== null
        );
        for (const d of mapEtapes) {
            const m = L.marker([d.lat, d.lng], { icon: markerIcon(NORMAL_COLOR) })
            .bindTooltip(d.labelEtape)
            .on('click', () => onSelectRef.current?.(d.idEtape))
            .addTo(group);
            markers.current.set(d.idEtape, m);
        }
        if (mapEtapes.length === 1) {
            const { lat, lng } = mapEtapes[0];
            map.setView([lat, lng], 16);
        } else if (mapEtapes.length > 1) {
            const pts: L.LatLngTuple[] = mapEtapes.map((d) => [d.lat, d.lng]);
            map.fitBounds(L.latLngBounds(pts), { padding: [32, 32], maxZoom: 16 });

            const coordinates = mapEtapes.map(({ lat, lng }) => `${lng},${lat}`).join(';');
            fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`, {
                signal: controller.signal,
            }).then(async response => {
                if (!response.ok) throw new Error(`OSRM a répondu avec le statut ${response.status}`);

                const result = await response.json() as OsrmRouteResponse;
                const route = result.routes?.[0];
                if (result.code !== 'Ok' || !route) {
                    throw new Error(result.message || 'Aucun itinéraire trouvé');
                }

                if (controller.signal.aborted || !layer.current) return;
                setRouteError('');
                const routeLayer = L.geoJSON(route.geometry, {
                    style: { color: ROUTE_COLOR, weight: 4, opacity: 0.85 },
                }).addTo(group);
                routeLayer.eachLayer(routeSegment => {
                    if (routeSegment instanceof L.Path) routeSegment.bringToBack();
                });
                map.fitBounds(routeLayer.getBounds(), { padding: [32, 32], maxZoom: 16 });
            }).catch(error => {
                if (!controller.signal.aborted) {
                    setRouteError(error instanceof Error ? error.message : 'Impossible de calculer le trajet OSRM');
                }
            });
        }

        return () => controller.abort();
    }, [etapes]);

    useEffect(() => {
        if (activeId === null) return;
        const m = markers.current.get(activeId);
        m?.setIcon(markerIcon(ACTIVE_COLOR));
        return () => { m?.setIcon(markerIcon(NORMAL_COLOR)); };
    }, [activeId, etapes]);

    return (
        <div className="relative h-full min-h-48 w-full rounded-sm">
            <div ref={container} className="h-full min-h-48 w-full rounded-sm" />
            {routeError && (
                <p role="alert" className="absolute left-2 top-2 z-[1000] rounded bg-white/90 p-2 text-sm text-red-800">
                    Trajet OSRM indisponible : {routeError}
                </p>
            )}
        </div>
    );
}