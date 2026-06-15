import ResumeUpload from "@/components/ResumeUpload";

const features = [
  {
    title: "Instant parsing",
    description: "Extract text from any PDF resume in seconds.",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>
    ),
  },
  {
    title: "Smart matching",
    description: "Understand how your experience aligns with a role.",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    ),
  },
  {
    title: "Private & secure",
    description: "Your resume is processed securely, never stored.",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-14 sm:py-20">
      <div className="mb-12 text-center">
        <div className="badge mb-6">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          AI-powered resume analysis
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
          See how well you{" "}
          <span className="gradient-text">fit the job</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
          Upload your resume and get instant insight into how your skills and
          experience match any role you&apos;re targeting.
        </p>
      </div>

      <div className="mb-14 grid gap-4 sm:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="rounded-xl border border-border bg-white p-4 shadow-[var(--shadow-card)]"
          >
            <div className="feature-icon mb-3">{feature.icon}</div>
            <h3 className="text-sm font-semibold text-foreground">
              {feature.title}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {feature.description}
            </p>
          </div>
        ))}
      </div>

      <div className="card-elevated p-6 sm:p-8">
        <div className="mb-6 border-b border-border pb-6">
          <h2 className="text-lg font-semibold text-foreground">
            Upload your resume
          </h2>
          <p className="mt-1 text-sm text-muted">
            Drop a PDF below to extract and preview your resume text.
          </p>
        </div>
        <ResumeUpload />
      </div>
    </div>
  );
}
