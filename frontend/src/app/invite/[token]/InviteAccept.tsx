"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function InviteAccept({ token }: { token: string }){
    const router = useRouter();
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function acceptInvite(){
        setSubmitting(true);
        setError("");
        try {
            const response = await fetch(`/api/share-links/${encodeURIComponent(token)}/accept`, {
                method: "POST",
                credentials: "same-origin",
                cache: "no-store",
            });
            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error("Connectez-vous, puis rouvrez ce lien pour rejoindre le voyage.");
                }
                const contentType = response.headers.get("content-type") ?? "";
                const message = contentType.includes("application/json")
                    ? (await response.json() as { error?: string }).error
                    : await response.text();
                throw new Error(message || `La requête a échoué (${response.status})`);
            }

            const result: { idVoyage: number } = await response.json();
            router.replace(`/voyages/${result.idVoyage}`);
            router.refresh();
        } catch (acceptError) {
            setError(acceptError instanceof Error ? acceptError.message : "Impossible d’accepter l’invitation.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-5 p-6 text-center text-text">
            <h1 className="text-2xl">Invitation au voyage</h1>
            <p>Rejoignez le voyage pour consulter ses étapes et participer à son organisation.</p>
            {error && <p role="alert" className="rounded-xs border border-red-700 bg-red-50 p-3 text-red-800">{error}</p>}
            <button
                type="button"
                onClick={() => void acceptInvite()}
                disabled={submitting}
                className="rounded-xs bg-accent px-5 py-3 font-bold text-background disabled:opacity-60"
            >
                {submitting ? "Connexion…" : "Rejoindre le voyage"}
            </button>
            <Link href="/auth/login" className="navlink relative">
                Se connecter
            </Link>
        </main>
    );
}
