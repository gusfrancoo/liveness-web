import React, { ReactNode } from "react";

export function AuthLayout({
    children
}: {
    children: ReactNode
}) {

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4">
            {children}
        </main>
    );
}