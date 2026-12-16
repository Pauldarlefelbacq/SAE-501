import type { Member } from "./types";

export default function InviteDialog({
    members,
    loading,
    canInvite,
    copied,
    inviteLink,
    onCopyLink,
}: {
    members: Member[];
    loading: boolean;
    canInvite: boolean;
    copied: boolean;
    inviteLink: string;
    onCopyLink: () => void;
}){
    return (
        <div className="space-y-4 overflow-y-auto">
            <h3 className="font-bold">Participants du voyage</h3>
            {loading ? (
                <p>Chargement des participants…</p>
            ) : members.length === 0 ? (
                <p>Aucun participant trouvé.</p>
            ) : (
                <ul className="divide-y divide-primary/20">
                    {members.map(member => (
                        <li key={member.idUser} className="flex justify-between gap-4 py-2">
                            <span>{member.nomUser}</span>
                            {member.isOwner === 1 && <span className="text-sm font-bold">Propriétaire</span>}
                        </li>
                    ))}
                </ul>
            )}
            {canInvite ? (
                <>
                    <p className="text-sm">
                        Toute personne disposant de ce lien pourra rejoindre le voyage après connexion.
                    </p>
                    <button
                        type="button"
                        onClick={onCopyLink}
                        className="w-full rounded-xs bg-accent px-4 py-2 font-bold text-background hover:brightness-95"
                    >
                        {copied ? "Lien d’invitation copié" : "Copier le lien d’invitation"}
                    </button>
                    {inviteLink && (
                        <input
                            readOnly
                            aria-label="Lien d’invitation"
                            value={inviteLink}
                            onFocus={event => event.currentTarget.select()}
                            className="w-full rounded-xs border border-primary bg-white px-3 py-2 text-sm"
                        />
                    )}
                </>
            ) : (
                <p className="text-sm">Seul le propriétaire du voyage peut créer un lien d’invitation.</p>
            )}
        </div>
    );
}
