export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">LaTeX Collab</h1>
      <p className="max-w-prose text-lg text-muted">
        Write LaTeX together, preview the PDF in your browser, and send it to
        your supervisor for review.
      </p>
    </main>
  );
}
