import type { Expense } from "./types";

function formatAmount(amount: number){
    return new Intl.NumberFormat("fr-FR", {
        style: "currency",
        currency: "EUR",
    }).format(amount / 100);
}

export default function TripSidebar({
    expenses,
    loading,
    onOpenMessages,
    onOpenTodos,
}: {
    expenses: Expense[];
    loading: boolean;
    onOpenMessages: () => void;
    onOpenTodos: () => void;
}){
    return (
        <aside className="space-y-4">
            <details className="rounded-xs border border-primary bg-surface">
                <summary className="cursor-pointer px-4 py-3 font-bold">Budget</summary>
                <div className="overflow-x-auto border-t border-primary/30 p-3">
                    {loading ? (
                        <p>Chargement du budget…</p>
                    ) : expenses.length === 0 ? (
                        <p>Aucune dépense enregistrée.</p>
                    ) : (
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-primary/30">
                                    <th className="py-2 pr-2">Dépense</th>
                                    <th className="py-2 pr-2">Catégorie</th>
                                    <th className="py-2 text-right">Montant</th>
                                </tr>
                            </thead>
                            <tbody>
                                {expenses.map(expense => (
                                    <tr key={expense.idBudget} className="border-b border-primary/10 last:border-0">
                                        <td className="py-2 pr-2">{expense.libelle}</td>
                                        <td className="py-2 pr-2">{expense.categorie}</td>
                                        <td className="py-2 text-right">{formatAmount(expense.montant)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </details>

            <button
                type="button"
                onClick={onOpenMessages}
                className="w-full rounded-xs border border-primary bg-surface px-4 py-3 text-left font-bold hover:bg-turquoise"
            >
                Messages
            </button>
            <button
                type="button"
                onClick={onOpenTodos}
                className="w-full rounded-xs border border-primary bg-surface px-4 py-3 text-left font-bold hover:bg-turquoise"
            >
                Tâches à faire
            </button>
        </aside>
    );
}
