import Button from "../forms/auth/elements/Button";
import { getUserProfile } from "../../app/lib/session";

export default async function HomeHero(){
    const user = await getUserProfile()

    return(
        <section className="relative isolate flex min-h-[calc(100svh-3.5rem)] w-full items-center overflow-hidden bg-background px-6 pb-20 pt-10 sm:px-10 lg:px-16">
            <div className="relative z-10 w-full lg:w-[58%]">
                <h1 className="supertext m-0 text-[clamp(2.5rem,9vw,7.5rem)] leading-[0.95] ">
                    Voyage
                </h1>
                <p className="mt-5 max-w-lg text-sm text-white sm:text-base">
                    blablabla bleh bleh bleh blablabla bleh bleh blehblablabla bleh bleh blehblablabla bleh bleh bleh blablabla bleh bleh bleh.
                </p>
                <div className="mt-10 flex flex-wrap items-center gap-8 sm:gap-14">
                    <Button text="En savoir plus" lien="/auth" />
                    <Button text={user ? "Voir vos voyages" : "Connexion"} lien={user ? "/voyages" : "/auth"} variant="secondary" />
                </div>
            </div>
            <img src="/greenmountain-1.png" alt="" className="size-full absolute right-0 top-0 object-cover" />
            <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-0% to-background shadow-[0_-8px_24px_rgba(87,111,108,0.35)]"
            />
        </section>
    )
}