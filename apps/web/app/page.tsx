import { AuthForm } from "../components/AuthForm";

export default function HomePage() {
  return (
    <main className="auth-layout">
      <section className="auth-visual">
        <p style={{ margin: "0 0 14px", opacity: 0.86 }}>AI workspace intelligence</p>
        <h1>One command center for decisions, docs, and team memory.</h1>
      </section>
      <section className="auth-panel">
        <AuthForm />
      </section>
    </main>
  );
}
