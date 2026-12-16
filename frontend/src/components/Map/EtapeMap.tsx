'use client'

import dynamic from "next/dynamic";

export const EtapeMap = dynamic(
    () => import('./EtapeMapView'),
    { ssr: false },
)