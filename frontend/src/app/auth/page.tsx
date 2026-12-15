'use client'

import { SignupForm } from "@/src/components/forms/auth/signupForm";
import { LoginForm } from "../../components/forms/auth/loginForm";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useRef, useState } from "react";

export default function LoginPage(){
    const viewportRef = useRef<HTMLElement>(null)
    const trackRef = useRef<HTMLDivElement>(null)
    const [showingSignup, setShowingSignup] = useState(false)

    useGSAP(() => {
        gsap.to(trackRef.current, {
            xPercent: showingSignup ? -50 : 0,
            duration: 0.5,
            ease: "power2.inOut",
            overwrite: "auto",
        })
    }, { scope: viewportRef, dependencies: [showingSignup] })

    return(
        <main ref={viewportRef} className="w-full max-h-svh overflow-hidden">
            <div ref={trackRef} className="flex w-[200%]">
                <div className="w-1/2 shrink-0">
                    <LoginForm onShowSignup={() => setShowingSignup(true)} />
                </div>
                <div className="w-1/2 shrink-0">
                    <SignupForm onShowLogin={() => setShowingSignup(false)} />
                </div>
            </div>
        </main>
    )
}