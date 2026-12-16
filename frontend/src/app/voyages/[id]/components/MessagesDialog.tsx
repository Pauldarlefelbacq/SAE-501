import type { FormEvent } from "react";
import type { Message } from "./types";

export default function MessagesDialog({
    messages,
    loading,
    text,
    busy,
    onTextChange,
    onSubmit,
}: {
    messages: Message[];
    loading: boolean;
    text: string;
    busy: boolean;
    onTextChange: (value: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}){
    return (
        <>
            <div className="min-h-32 flex-1 space-y-3 overflow-y-auto">
                {loading ? (
                    <p>Chargement des messages…</p>
                ) : messages.length === 0 ? (
                    <p>Aucun message pour le moment.</p>
                ) : messages.map(message => (
                    <article key={message.idMessage} className="rounded-xs bg-surface p-3">
                        <p className="font-bold">{message.nomUser}</p>
                        <p className="whitespace-pre-wrap">{message.contenu}</p>
                        <time className="mt-1 block text-xs" dateTime={message.dateEnvoi}>
                            {message.dateEnvoi}
                        </time>
                    </article>
                ))}
            </div>
            <form onSubmit={onSubmit} className="mt-4 flex gap-2">
                <input
                    value={text}
                    onChange={event => onTextChange(event.target.value)}
                    aria-label="Votre message"
                    placeholder="Écrire un message…"
                    className="min-w-0 flex-1 rounded-xs border border-primary bg-white px-3 py-2"
                />
                <button disabled={busy} className="rounded-xs bg-accent px-4 py-2 font-bold text-background disabled:opacity-60">
                    Envoyer
                </button>
            </form>
        </>
    );
}
