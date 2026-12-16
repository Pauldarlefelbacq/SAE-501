import { apiGet } from "../../lib/api/client";
import TripDashboard from "./TripDashboard";
import type { VoyageDetails } from "./components/types";

export default async function VoyagePage({ params }: { params: Promise<{ id: string }> }){
    const { id } = await params;
    const voyage = await apiGet<VoyageDetails>(`/voyages/${id}`);
    return <TripDashboard voyage={voyage} />;
}
