export default function AppFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-white">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <p className="text-center text-sm text-muted">
          &copy; {new Date().getFullYear()} JobFit — Match your resume to the
          right role.
        </p>
      </div>
    </footer>
  );
}
