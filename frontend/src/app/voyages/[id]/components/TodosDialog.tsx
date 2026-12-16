import type { FormEvent } from "react";
import type { Todo } from "./types";

export default function TodosDialog({
    todos,
    loading,
    text,
    busy,
    busyTodoId,
    onTextChange,
    onSubmit,
    onToggleTodo,
}: {
    todos: Todo[];
    loading: boolean;
    text: string;
    busy: boolean;
    busyTodoId: number | null;
    onTextChange: (value: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onToggleTodo: (todo: Todo) => void;
}){
    return (
        <>
            <div className="min-h-32 flex-1 space-y-2 overflow-y-auto">
                {loading ? (
                    <p>Chargement des tâches…</p>
                ) : todos.length === 0 ? (
                    <p>Aucune tâche pour le moment.</p>
                ) : todos.map(todo => (
                    <label key={todo.idTodo} className="flex items-start gap-3 rounded-xs bg-surface p-3">
                        <input
                            type="checkbox"
                            checked={todo.done === 1}
                            disabled={busyTodoId === todo.idTodo}
                            onChange={() => onToggleTodo(todo)}
                            className="mt-1 accent-primary"
                        />
                        <span className={todo.done === 1 ? "flex-1 line-through opacity-60" : "flex-1"}>
                            {todo.text}
                            <span className="block text-xs">Ajoutée par {todo.nomUser}</span>
                        </span>
                    </label>
                ))}
            </div>
            <form onSubmit={onSubmit} className="mt-4 flex gap-2">
                <input
                    value={text}
                    onChange={event => onTextChange(event.target.value)}
                    aria-label="Nouvelle tâche"
                    placeholder="Ajouter une tâche…"
                    className="min-w-0 flex-1 rounded-xs border border-primary bg-white px-3 py-2"
                />
                <button disabled={busy} className="rounded-xs bg-accent px-4 py-2 font-bold text-background disabled:opacity-60">
                    Ajouter
                </button>
            </form>
        </>
    );
}
