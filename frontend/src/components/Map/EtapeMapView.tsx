'use client'

import L, { layerGroup } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';

const NORMAL = { radius: 8, color: '#63d8f2', weight: 2 }
const ACTIVE = { radius: 12, color: '#eaf249', weight: 3 };
const SELECTED = { radius: 8, color: '#eaf249', weight: 2 };

export type Activite= {
    idActivite: number,
    labelActivite: string
}

export type Etape = {
    idEtape: number,
    labelEtape: string,
    dateArrivee: string,
    dateDepart: string,
    ordre: number,
    lat: number,
    lng: number,
    idVoyage: number,
    idHebergement: number,
    activites: Activite[]
}
type VoyageMapProps = {
    etapes: Etape[];
    activeId: number | null;
    onSelect?: (id: number) => void;
    LocationSelect?: (lat: number, lng: number) => void;
};

export default function EtapesMap({ etapes, activeId, onSelect, LocationSelect }: VoyageMapProps) {
    const container = useRef<HTMLDivElement>(null);
    const mapRef = useRef<L.Map | null>(null);
    const layer = useRef<L.LayerGroup | null>(null);
    const markers = useRef(new Map<number, L.CircleMarker>());
    const onSelectRef = useRef(onSelect);
    const onLocationSelectRef = useRef(LocationSelect)

    useEffect(() => {
        onSelectRef.current = onSelect;
        onLocationSelectRef.current = LocationSelect;
    }, []);

    useEffect(()=>{
        const map = L.map(container.current!).setView([47.51, 6.8], 13);
        mapRef.current = map;
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);
        if (onLocationSelectRef.current != undefined){
            layer.current = L.layerGroup().addTo(map);
            map.on('click', (event) => {
                onLocationSelectRef.current?.(event.latlng.lat, event.latlng.lng);
                const previous = markers.current.get(1)
                if (previous) layer.current?.removeLayer(previous)
                    
                const m = L.circleMarker([event.latlng.lat, event.latlng.lng], SELECTED)
                .addTo(layer.current!)
                markers.current.set(1,m);
            })
        }
        layer.current = L.layerGroup().addTo(map);
        
        return() => {
            map.remove();
            mapRef.current = null;
            layer.current = null;
            onLocationSelectRef.current = undefined;
        };
    }, []);

    useEffect(()=>{
        const map = mapRef.current;
        const group = layer.current;
        if (!map || !group) return;
        group.clearLayers();
        markers.current.clear();

        for (const d of etapes) {
            const m = L.circleMarker([d.lat, d.lng], NORMAL)
            .bindTooltip(d.labelEtape)
            .on('click', () => onSelectRef.current?.(d.idEtape))
            .addTo(group);
            markers.current.set(d.idEtape, m);
        }
        if (etapes.length === 1) {
            const { lat, lng } = etapes[0]; // probable problème futur
            map.setView([lat, lng], 16);
        } else if (etapes.length > 1) {
            const pts: L.LatLngTuple[] = etapes.map((d) => [d.lat, d.lng]);
            map.fitBounds(L.latLngBounds(pts), { padding: [32, 32], maxZoom: 16 });
        }
    }, [etapes]);

    useEffect(() => {
        if (activeId === null) return;
        const m = markers.current.get(activeId);
        m?.setStyle(ACTIVE).bringToFront();
        return () => { m?.setStyle(NORMAL); };
    }, [activeId, etapes]);

    return <div ref={container}
                className="h-full min-h-48 w-full rounded-sm" 
            />;
}