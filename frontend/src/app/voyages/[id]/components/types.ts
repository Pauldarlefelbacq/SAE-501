import type { Etape } from "@/src/components/Map/EtapeMapView";

export type VoyageDetails = {
    idVoyage: number;
    titre: string;
    dateDebut: string | null;
    dateFin: string | null;
    participants: string[];
    etapes: Etape[];
    canInvite: boolean;
};

export type Expense = {
    idBudget: number;
    categorie: string;
    libelle: string;
    montant: number;
    estCommun: number;
};

export type Message = {
    idMessage: number;
    contenu: string;
    dateEnvoi: string;
    nomUser: string;
};

export type Todo = {
    idTodo: number;
    text: string;
    done: number;
    idUser: number;
    nomUser: string;
};

export type Member = {
    idUser: number;
    nomUser: string;
    isOwner: number;
};

export type TripModalType = "messages" | "todos" | "invite" | null;
