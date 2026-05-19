"use client";

import { motion } from "framer-motion";
import { Activity, Brain, FilePlus2, FolderKanban, Home, LogOut, Plus, Send, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { api, getStoredUser } from "../lib/api";

type Project = {
  id: string;
  name: string;
  description: string;
  status: string;
  documents: { id: string; title: string; summary: string | null }[];
};

type AuditEvent = {
  id?: string;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor?: { name: string; email: string } | null;
};

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "http://localhost:4000";

export function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [activity, setActivity] = useState<AuditEvent[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const user = getStoredUser();

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId) ?? projects[0],
    [projects, selectedProjectId]
  );

  useEffect(() => {
    const token = localStorage.getItem("lb_token");
    if (!user) {
      router.push("/");
      return;
    }

    Promise.all([api<Project[]>("/projects"), api<AuditEvent[]>("/activity")]).then(
      ([projectData, eventData]) => {
        setProjects(projectData);
        setSelectedProjectId(projectData[0]?.id ?? "");
        setActivity(eventData);
      }
    );

    const socket = io(WS_URL, { withCredentials: true });
    socket.on("activity:new", (event: AuditEvent) => {
      setActivity((current) => [event, ...current].slice(0, 25));
    });

    return () => {
      socket.disconnect();
    };
  }, [router]);

  async function createProject(formData: FormData) {
    const project = await api<Project>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: formData.get("name"),
        description: formData.get("description")
      })
    });
    setProjects((current) => [project, ...current]);
    setSelectedProjectId(project.id);
  }

  async function addDocument(formData: FormData) {
    if (!selectedProject) return;
    const document = await api<Project["documents"][number]>(`/projects/${selectedProject.id}/documents`, {
      method: "POST",
      body: JSON.stringify({
        title: formData.get("title"),
        body: formData.get("body")
      })
    });
    setProjects((current) =>
      current.map((project) =>
        project.id === selectedProject.id
          ? { ...project, documents: [document, ...(project.documents ?? [])] }
          : project
      )
    );
  }

  async function askAi(formData: FormData) {
    if (!selectedProject) return;
    setLoading(true);
    setAnswer("");
    try {
      const result = await api<{ message: { content: string } }>("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          projectId: selectedProject.id,
          prompt: formData.get("prompt")
        })
      });
      setAnswer(result.message.content);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    api("/auth/logout", { method: "POST" }).catch(() => undefined);
    localStorage.removeItem("lb_user");
    router.push("/");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <span>Lumenboard</span>
        </div>
        <nav className="nav">
          <a className="nav-item active" href="#overview">
            <Home size={18} /> Overview
          </a>
          <a className="nav-item" href="#projects">
            <FolderKanban size={18} /> Projects
          </a>
          <a className="nav-item" href="#ai">
            <Brain size={18} /> AI
          </a>
        </nav>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="title">
            <h1>Knowledge command center</h1>
            <p>Track active projects, turn documents into usable context, and ask AI questions against the team’s verified workspace memory.</p>
          </div>
          <button className="button secondary" onClick={logout} title="Sign out">
            <LogOut size={18} /> {user?.name ?? "Sign out"}
          </button>
        </header>

        <section className="metric-row" id="overview">
          <div className="metric">
            <span className="muted">Projects</span>
            <strong>{projects.length}</strong>
          </div>
          <div className="metric">
            <span className="muted">Documents</span>
            <strong>{projects.reduce((sum, project) => sum + project.documents.length, 0)}</strong>
          </div>
          <div className="metric">
            <span className="muted">Realtime events</span>
            <strong>{activity.length}</strong>
          </div>
        </section>

        <div className="grid">
          <section className="panel" id="projects">
            <div className="section-head">
              <h2>Projects</h2>
              <span className="muted">Tenant-scoped workspace data</span>
            </div>
            <div className="cards">
              {projects.map((project, index) => (
                <motion.button
                  key={project.id}
                  className="card"
                  style={{ textAlign: "left" }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  onClick={() => setSelectedProjectId(project.id)}
                >
                  <h3>{project.name}</h3>
                  <p>{project.description || "No description yet."}</p>
                  <span className="muted">{project.documents.length} documents</span>
                </motion.button>
              ))}
            </div>
            <form action={createProject} className="form" style={{ marginTop: 18 }}>
              <div className="field">
                <label htmlFor="project-name">New project</label>
                <input id="project-name" name="name" placeholder="Enterprise onboarding" required />
              </div>
              <div className="field">
                <label htmlFor="project-description">Description</label>
                <input id="project-description" name="description" placeholder="What this project is trying to clarify" />
              </div>
              <button className="button">
                <Plus size={18} /> Create project
              </button>
            </form>
          </section>

          <aside className="panel">
            <div className="section-head">
              <h2>Live activity</h2>
              <Activity size={18} />
            </div>
            <ul className="activity">
              {activity.map((event, index) => (
                <li key={`${event.id ?? event.action}-${index}`}>
                  <strong>{event.action.replaceAll("_", " ").toLowerCase()}</strong>
                  <div className="muted">{new Date(event.createdAt).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          </aside>
        </div>

        <div className="grid" style={{ marginTop: 20 }}>
          <section className="panel">
            <div className="section-head">
              <h2>{selectedProject?.name ?? "Project"} documents</h2>
              <FilePlus2 size={18} />
            </div>
            <form action={addDocument} className="form">
              <div className="field">
                <label htmlFor="doc-title">Title</label>
                <input id="doc-title" name="title" required />
              </div>
              <div className="field">
                <label htmlFor="doc-body">Body</label>
                <textarea id="doc-body" name="body" required />
              </div>
              <button className="button">
                <FilePlus2 size={18} /> Add document
              </button>
            </form>
          </section>

          <section className="panel" id="ai">
            <div className="section-head">
              <h2>Ask AI</h2>
              <Brain size={18} />
            </div>
            <form action={askAi} className="chat">
              <div className="field">
                <label htmlFor="prompt">Question</label>
                <textarea id="prompt" name="prompt" placeholder="What should the team prioritize next?" required />
              </div>
              <button className="button" disabled={loading}>
                <Send size={18} /> {loading ? "Thinking..." : "Ask workspace AI"}
              </button>
              <div className="answer">{answer || "AI answers will appear here."}</div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
