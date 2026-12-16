import type { ReactNode } from "react";

export default function TripDialog({
    title,
    error,
    onClose,
    children,
}: {
    title: string;
    error: string;
    onClose: () => void;
    children: ReactNode;
}){
    return (
        <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4"
            onMouseDown={event => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="trip-modal-title"
                className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-xs border border-primary bg-background p-5 shadow-xl"
            >
                <header className="mb-4 flex items-center justify-between gap-4">
                    <h2 id="trip-modal-title" className="text-xl">{title}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fermer"
                        className="rounded-xs px-2 py-1 text-xl hover:bg-surface"
                    >
                        ×
                    </button>
                </header>

                {error && (
                    <p role="alert" className="mb-4 rounded-xs border border-red-700 bg-red-50 p-3 text-red-800">
                        {error}
                    </p>
                )}
                {children}
            </section>
        </div>
    );
}
