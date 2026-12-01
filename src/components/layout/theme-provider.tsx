"use client";

// O next-themes usa Context, que só existe em Client Components. Este arquivo
// é a "ponte" para usar o provider dentro do layout (Server Component).
export { ThemeProvider } from "next-themes";
