import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, BarChart3, ArrowRight, FolderKanban, Cpu, Zap, Clock } from "lucide-react";
import { LayoutShell } from "../components/LayoutShell";
import { CorrosionButton, CorrosionInput } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { Project } from "../types/domain";
import { EmptyState, SkeletonCard, SuccessToast } from "../components/ui-states";
import { useFormStates } from "../components/ui-states/useFormStates";

/* ─── Mock Projects ─── */
const MOCK_PROJECTS: Project[] = [
  { id: "p-demo-1", user_id: "demo", name: "Mumbai Coastal Bridge Assessment", created_at: "2026-06-28T10:30:00Z", updated_at: "2026-06-28T10:30:00Z" },
  { id: "p-demo-2", user_id: "demo", name: "Pune Metro Line 3 Corrosion Study", created_at: "2026-06-25T14:00:00Z", updated_at: "2026-06-25T14:00:00Z" },
  { id: "p-demo-3", user_id: "demo", name: "Chennai Port Infrastructure Audit", created_at: "2026-06-20T09:00:00Z", updated_at: "2026-06-20T09:00:00Z" },
  { id: "p-demo-4", user_id: "demo", name: "Delhi-Jaipur Highway Overpass Review", created_at: "2026-06-15T11:00:00Z", updated_at: "2026-06-15T11:00:00Z" },
];

export default function ProjectsPage() {
  const { run, loading, error } = useApi();
  const [projects, setProjects] = useState<Project[]>([]);
  const [hasToken, setHasToken] = useState(false);
  const [useMockData, setUseMockData] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const form = useFormStates({
    initialValues: { name: "" },
    validate: (vals) => {
      const errs: Record<string, string> = {};
      if (!(vals.name as string)?.trim()) errs.name = "Project name is required";
      else if ((vals.name as string).length < 3) errs.name = "Name must be at least 3 characters";
      return errs;
    },
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasToken(Boolean(window.localStorage.getItem("pcm_token")));
    }
    void loadProjects();
  }, []);

  async function loadProjects() {
    try {
      const data = await run<Project[]>("/projects");
      setProjects(data);
      setUseMockData(false);
    } catch {
      setProjects(MOCK_PROJECTS);
      setUseMockData(true);
    }
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.validate()) return;
    const projectName = form.values.name as string;
    setSubmitting(true);
    try {
      const created = await run<Project>("/projects", {
        method: "POST", body: JSON.stringify({ name: projectName }),
      });
      setProjects((prev) => [created, ...prev]);
      form.reset();
      setSuccessMessage("Project created successfully");
      setShowSuccess(true);
      setTimeout(() => { setShowSuccess(false); }, 3000);
    } catch {
      const mockProject: Project = {
        id: `p-${Date.now()}`, user_id: "demo", name: projectName, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      };
      setProjects((prev) => [mockProject, ...prev]);
      form.reset();
      setSuccessMessage("Project created (offline mode)");
      setShowSuccess(true);
      setTimeout(() => { setShowSuccess(false); }, 3000);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LayoutShell
      title="Project Workspace"
      subtitle="Persist simulation scenarios into projects and maintain engineering context over time."
    >
      <div className="space-y-6">
        {/* Demo notice */}
        {useMockData && (
          <motion.div initial={{ opacity: 0, y: -8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="glass-md px-5 py-3 flex items-center gap-3 border-accent/15">
            <Zap className="w-4 h-4 text-accent shrink-0" />
            <p className="type-body-sm text-secondary">
              <span className="text-accent font-semibold">Demo Data</span> — {projects.length} projects loaded. <Link href="/auth/login" className="text-accent hover:text-accent/80 ml-1 font-medium">Sign in</Link> to manage your projects.
            </p>
          </motion.div>
        )}

        {/* Create Project */}
        <div className="glass-telemetry p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
              <Plus className="w-4 h-4 text-accent" />
            </div>
            <div>
              <h3 className="type-h5 !mb-0">Create Project</h3>
              <p className="type-small text-tertiary font-mono mt-0.5">Start a new engineering intelligence project</p>
            </div>
          </div>
          <form className="grid gap-3 md:grid-cols-[1fr_auto]" onSubmit={(event) => void createProject(event)}>
            <CorrosionInput label="Project name" value={form.values.name as string || ""} onChange={(val) => form.setValue("name", val)} placeholder="Enter project name" />
            <CorrosionButton variant="cathode" size="md" glow type="submit" disabled={submitting || !form.values.name}>
              {submitting ? "Creating..." : "Create Project"}
            </CorrosionButton>
          </form>
          {error && <p className="mt-3 type-body-sm text-red-300/80">{error}</p>}
          {form.errors.name && <p className="mt-2 type-body-sm text-red-300/80">{form.errors.name}</p>}
        </div>

        {/* Projects List */}
        <div className="glass-illuminated p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue/10 border border-blue/20">
                <FolderKanban className="w-4 h-4 text-blue" />
              </div>
              <div>
                <h3 className="type-h5 !mb-0">Your Projects</h3>
                <p className="type-small text-tertiary font-mono mt-0.5">{projects.length} active projects</p>
              </div>
            </div>
          </div>

          {loading && projects.length === 0 ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <SkeletonCard key={i} lines={2} />)}
            </div>
          ) : projects.length === 0 ? (
            <EmptyState
              illustration="projects"
              title="No Projects Yet"
              description={hasToken ? "Create your first engineering project to get started with simulation tracking and corrosion assessments." : "Sign in to create projects and track your corrosion assessments."}
              primaryAction={hasToken ? undefined : { label: "Sign In", onClick: () => window.location.href = "/auth/login" }}
              secondaryAction={hasToken ? undefined : { label: "Learn More", onClick: () => window.location.href = "/about" }}
            />
          ) : (
            <div className="space-y-2">
              {projects.map((project, i) => (
                <motion.div key={project.id} initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ delay: i * 0.04 }}>
                  <Link href={`/projects/${project.id}`}
                    className="group flex items-center gap-4 p-4 rounded-xl border border-white/[0.04] bg-white/[0.02] hover:border-accent/20 hover:bg-accent/[0.03] transition-all">
                    <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-accent/10 border border-accent/20 shrink-0">
                      <FolderKanban className="w-4 h-4 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="type-body-sm font-semibold text-primary/85 group-hover:text-accent transition-colors truncate">{project.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Clock className="w-3 h-3 text-white/20" />
                        <span className="type-small text-tertiary font-mono">ID: {project.id} · {new Date(project.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-accent transition-colors" />
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Info panel */}
        <div className="data-surface p-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-3.5 h-3.5 text-accent" />
            <p className="type-small text-tertiary">Projects provide context for simulation scenarios, material selections, and generated reports. Each project maintains its own engineering timeline.</p>
          </div>
        </div>
      </div>
      <SuccessToast show={showSuccess} title="Project Created" message={successMessage} onDismiss={() => setShowSuccess(false)} />
    </LayoutShell>
  );
}
