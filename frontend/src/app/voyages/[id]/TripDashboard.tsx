"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Etape } from "@/src/components/Map/EtapeMapView";
import InviteDialog from "./components/InviteDialog";
import MessagesDialog from "./components/MessagesDialog";
import TodosDialog from "./components/TodosDialog";
import TripDialog from "./components/TripDialog";
import TripSidebar from "./components/TripSidebar";
import TripStagesPanel from "./components/TripStagesPanel";
import type { Expense, Member, Message, Todo, TripModalType, VoyageDetails } from "./components/types";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T>{
    const response = await fetch(path, {
        ...init,
        cache: "no-store",
        credentials: "same-origin",
        headers: {
            ...(init?.body ? { "Content-Type": "application/json" } : {}),
            ...init?.headers,
        },
    });

    if (!response.ok) {
        const contentType = response.headers.get("content-type") ?? "";
        const message = contentType.includes("application/json")
            ? (await response.json() as { error?: string }).error
            : await response.text();
        throw new Error(message || `La requête a échoué (${response.status})`);
    }

    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
}

export default function TripDashboard({ voyage }: { voyage: VoyageDetails }){
    const [etapes, setEtapes] = useState(voyage.etapes);
    const newEtapeOrdre = Math.max(0, ...etapes.map(etape => etape.ordre)) + 1;
    const etapesSansPosition = etapes.filter(etape => etape.lat === null || etape.lng === null).length;
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [todos, setTodos] = useState<Todo[]>([]);
    const [members, setMembers] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [modal, setModal] = useState<TripModalType>(null);
    const [selectedEtapeId, setSelectedEtapeId] = useState<number | null>(null);
    const [showAddEtape, setShowAddEtape] = useState(false);
    const [newEtapeLocation, setNewEtapeLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [messageText, setMessageText] = useState("");
    const [todoText, setTodoText] = useState("");
    const [newEtapeLabel, setNewEtapeLabel] = useState("");
    const [newEtapeTransport, setNewEtapeTransport] = useState("");
    const [newEtapeDateArrivee, setNewEtapeDateArrivee] = useState("");
    const [newEtapeDateDepart, setNewEtapeDateDepart] = useState("");
    const [busy, setBusy] = useState(false);
    const [busyTodoId, setBusyTodoId] = useState<number | null>(null);
    const [copied, setCopied] = useState(false);
    const [inviteLink, setInviteLink] = useState("");

    useEffect(() => {
        let cancelled = false;
        const base = `/api/voyages/${voyage.idVoyage}`;

        Promise.all([
            requestJson<Expense[]>(`${base}/expenses`),
            requestJson<Message[]>(`${base}/messages`),
            requestJson<Todo[]>(`${base}/todos`),
            requestJson<Member[]>(`${base}/members`),
        ]).then(([nextExpenses, nextMessages, nextTodos, nextMembers]) => {
            if (cancelled) return;
            setExpenses(nextExpenses);
            setMessages(nextMessages);
            setTodos(nextTodos);
            setMembers(nextMembers);
        }).catch((loadError: unknown) => {
            if (!cancelled) {
                setError(loadError instanceof Error ? loadError.message : "Impossible de charger les données du voyage.");
            }
        }).finally(() => {
            if (!cancelled) setLoading(false);
        });

        return () => {
            cancelled = true;
        };
    }, [voyage.idVoyage]);

    const handleMapLocation = useCallback((lat: number, lng: number) => {
        setNewEtapeLocation({ lat, lng });
    }, []);

    async function handleSendMessage(event: FormEvent<HTMLFormElement>){
        event.preventDefault();
        const contenu = messageText.trim();
        if (!contenu) return;

        setBusy(true);
        setError("");
        try {
            const message = await requestJson<Message>(`/api/voyages/${voyage.idVoyage}/messages`, {
                method: "POST",
                body: JSON.stringify({ contenu }),
            });
            setMessages(current => [...current, message]);
            setMessageText("");
        } catch (sendError) {
            setError(sendError instanceof Error ? sendError.message : "Impossible d'envoyer le message.");
        } finally {
            setBusy(false);
        }
    }

    async function handleAddTodo(event: FormEvent<HTMLFormElement>){
        event.preventDefault();
        const text = todoText.trim();
        if (!text) return;

        setBusy(true);
        setError("");
        try {
            const todo = await requestJson<Todo>(`/api/voyages/${voyage.idVoyage}/todos`, {
                method: "POST",
                body: JSON.stringify({ text }),
            });
            setTodos(current => [...current, todo]);
            setTodoText("");
        } catch (todoError) {
            setError(todoError instanceof Error ? todoError.message : "Impossible d'ajouter la tâche.");
        } finally {
            setBusy(false);
        }
    }

    async function handleToggleTodo(todo: Todo){
        setBusyTodoId(todo.idTodo);
        setError("");
        try {
            const updated = await requestJson<Todo>(
                `/api/voyages/${voyage.idVoyage}/todos/${todo.idTodo}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ done: todo.done !== 1 }),
                }
            );
            setTodos(current => current.map(item => item.idTodo === updated.idTodo ? updated : item));
        } catch (todoError) {
            setError(todoError instanceof Error ? todoError.message : "Impossible de modifier la tâche.");
        } finally {
            setBusyTodoId(null);
        }
    }

    async function handleAddEtape(event: FormEvent<HTMLFormElement>){
        event.preventDefault();
        const labelEtape = newEtapeLabel.trim();
        if (!labelEtape) return;

        setBusy(true);
        setError("");
        try {
            const created = await requestJson<Omit<Etape, "activites">>(
                `/api/voyages/${voyage.idVoyage}/steps`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        labelEtape,
                        labelTransport: newEtapeTransport.trim() || null,
                        dateArrivee: newEtapeDateArrivee || null,
                        dateDepart: newEtapeDateDepart || null,
                        lat: newEtapeLocation?.lat ?? null,
                        lng: newEtapeLocation?.lng ?? null,
                    }),
                }
            );
            const etape: Etape = { ...created, activites: [] };
            setEtapes(current => [...current, etape].sort((a, b) => a.ordre - b.ordre));
            setSelectedEtapeId(etape.idEtape);
            setNewEtapeLabel("");
            setNewEtapeTransport("");
            setNewEtapeDateArrivee("");
            setNewEtapeDateDepart("");
            setNewEtapeLocation(null);
            setShowAddEtape(false);
        } catch (etapeError) {
            setError(etapeError instanceof Error ? etapeError.message : "Impossible d'ajouter l'étape.");
        } finally {
            setBusy(false);
        }
    }

    async function handleReorderEtapes(reordered: Etape[]){
        const previousEtapes = etapes;
        setEtapes(reordered);
        setBusy(true);
        setError("");

        try {
            await Promise.all(reordered.map(etape =>
                requestJson<void>(`/api/steps/${etape.idEtape}`, {
                    method: "PATCH",
                    body: JSON.stringify({ ordre: etape.ordre }),
                })
            ));
        } catch (reorderError) {
            const message = reorderError instanceof Error
                ? reorderError.message
                : "Impossible de réordonner les étapes.";
            try {
                const currentVoyage = await requestJson<VoyageDetails>(`/api/voyages/${voyage.idVoyage}`);
                setEtapes(currentVoyage.etapes);
                setError(message);
            } catch {
                setEtapes(previousEtapes);
                setError(`${message} Impossible de recharger les étapes après l’erreur.`);
            }
        } finally {
            setBusy(false);
        }
    }

    async function handleCopyLink(){
        setError("");
        setCopied(false);
        try {
            const { token } = await requestJson<{ token: string }>(
                `/api/voyages/${voyage.idVoyage}/share-link`,
                { method: "POST" }
            );
            const link = `${window.location.origin}/invite/${token}`;
            setInviteLink(link);
            await navigator.clipboard.writeText(link);
            setCopied(true);
        } catch (copyError) {
            setError(copyError instanceof Error ? copyError.message : "Impossible de copier le lien.");
        }
    }

    async function handleOpenInvite(){
        setModal("invite");
        setCopied(false);
        setError("");
        try {
            setMembers(await requestJson<Member[]>(`/api/voyages/${voyage.idVoyage}/members`));
        } catch (loadError) {
            setError(loadError instanceof Error ? loadError.message : "Impossible de charger les participants.");
        }
    }

    const modalTitle = modal === "messages"
        ? "Messages du voyage"
        : modal === "todos"
            ? "Tâches à faire"
            : "Inviter des participants";

    return (
        <main className="mx-auto w-full max-w-screen-2xl p-4 text-text md:p-6">
            <header className="mb-6 flex items-start justify-between gap-4">
                <h1 className="text-2xl">{voyage.titre}</h1>
                <button
                    type="button"
                    onClick={() => void handleOpenInvite()}
                    className="shrink-0 rounded-xs bg-accent px-4 py-2 font-bold text-background hover:brightness-95"
                >
                    Inviter
                </button>
            </header>

            {error && (
                <p role="alert" className="mb-4 rounded-xs border border-red-700 bg-red-50 p-3 text-red-800">
                    {error}
                </p>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <TripSidebar
                    expenses={expenses}
                    loading={loading}
                    onOpenMessages={() => setModal("messages")}
                    onOpenTodos={() => setModal("todos")}
                />
                <TripStagesPanel
                    etapes={etapes}
                    etapesSansPosition={etapesSansPosition}
                    selectedEtapeId={selectedEtapeId}
                    showAddEtape={showAddEtape}
                    newEtapeLocation={newEtapeLocation}
                    newEtapeLabel={newEtapeLabel}
                    newEtapeOrdre={newEtapeOrdre}
                    newEtapeTransport={newEtapeTransport}
                    newEtapeDateArrivee={newEtapeDateArrivee}
                    newEtapeDateDepart={newEtapeDateDepart}
                    busy={busy}
                    onSelectEtape={setSelectedEtapeId}
                    onReorderEtapes={handleReorderEtapes}
                    onMapLocation={handleMapLocation}
                    onToggleAddEtape={() => {
                        setShowAddEtape(current => !current);
                        setError("");
                    }}
                    onNewEtapeLabelChange={setNewEtapeLabel}
                    onNewEtapeTransportChange={setNewEtapeTransport}
                    onNewEtapeDateArriveeChange={setNewEtapeDateArrivee}
                    onNewEtapeDateDepartChange={setNewEtapeDateDepart}
                    onAddEtape={handleAddEtape}
                />
            </div>

            {modal && (
                <TripDialog
                    title={modalTitle}
                    error={error}
                    onClose={() => setModal(null)}
                >
                    {modal === "messages" && (
                        <MessagesDialog
                            messages={messages}
                            loading={loading}
                            text={messageText}
                            busy={busy}
                            onTextChange={setMessageText}
                            onSubmit={handleSendMessage}
                        />
                    )}
                    {modal === "todos" && (
                        <TodosDialog
                            todos={todos}
                            loading={loading}
                            text={todoText}
                            busy={busy}
                            busyTodoId={busyTodoId}
                            onTextChange={setTodoText}
                            onSubmit={handleAddTodo}
                            onToggleTodo={todo => void handleToggleTodo(todo)}
                        />
                    )}
                    {modal === "invite" && (
                        <InviteDialog
                            members={members}
                            loading={loading}
                            canInvite={voyage.canInvite}
                            copied={copied}
                            inviteLink={inviteLink}
                            onCopyLink={() => void handleCopyLink()}
                        />
                    )}
                </TripDialog>
            )}
        </main>
    );
}
