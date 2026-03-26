// app/(protected)/Projects/page.tsx
import { redirect } from "next/navigation";

export default function ProjectsPage() {
    redirect("/Projects/dashboard");
}