// Shared next/font instances used across the app.
import { Fraunces } from "next/font/google";

// Display face for dashboard / lesson headings (Chalk look).
export const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});
