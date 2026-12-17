import type { Metadata } from "next";
import { ProjectList } from "@/components/projects/ProjectList";
import { TopBar } from "@/components/projects/TopBar";

export const metadata: Metadata = { title: "Projects | LaTeX Collab" };

export default function ProjectsPage() {
  return (
    <>
      <TopBar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <ProjectList />
      </main>
    </>
  );
}
