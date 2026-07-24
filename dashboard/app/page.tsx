import { redirect } from "next/navigation";

// Root now serves the marketing site — the old operator dashboard was removed.
export default function Home() {
  redirect("/site");
}
