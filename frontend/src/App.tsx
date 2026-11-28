import { useEffect, useState } from "react";
import { GraduationCap, LogIn, Landmark } from "lucide-react";

type Dept = { id: number; code: string; name: string; description: string };
type News = { id: number; title: string; body: string; published_at: string };

export default function App() {
  const [depts, setDepts] = useState<Dept[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    Promise.all([fetch("/api/public/departments"), fetch("/api/public/announcements")])
      .then(async ([d, n]) => { if (!d.ok || !n.ok) throw new Error(); setDepts(await d.json()); setNews(await n.json()); })
      .catch(() => setError(true));
  }, []);
  return (
    <div className="min-h-screen bg-paper text-navy-900 font-sans">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a href="#top" className="flex items-center gap-2 font-display text-xl"><Landmark className="text-gold-400" /> Xian University</a>
          <nav className="hidden gap-6 text-sm md:flex">
            <a href="#programs" className="hover:text-gold-400">Programs</a>
            <a href="#news" className="hover:text-gold-400">News</a>
            <a href="#contact" className="hover:text-gold-400">Contact</a>
          </nav>
          <div className="flex gap-2 text-sm">
            <a href="#" className="flex items-center gap-1 rounded bg-gold-500 px-3 py-1.5 font-medium text-navy-900 hover:bg-gold-400"><LogIn size={14}/> Student portal</a>
          </div>
        </div>
      </header>
      <section id="top" className="bg-navy-800 text-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <p className="mb-3 flex items-center gap-2 text-gold-400"><GraduationCap /> Founded 1887</p>
          <h1 className="max-w-3xl font-display text-4xl leading-tight md:text-6xl">Learn where the river meets the city.</h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">Six departments, small classes, and faculty who know your name. Applications for the spring term are open.</p>
          <a href="#programs" className="mt-8 inline-block rounded bg-gold-500 px-5 py-2.5 font-medium text-navy-900 hover:bg-gold-400">Explore programs</a>
        </div>
      </section>
      <main className="mx-auto max-w-6xl px-6 py-14">
        {error && <p role="alert" className="mb-6 rounded border border-red-300 bg-red-50 p-3 text-red-800">Could not load university data. Check that the backend and database are running.</p>}
        <section id="programs">
          <h2 className="font-display text-3xl">Departments</h2>
          <ul className="mt-6 divide-y divide-navy-900/15 border-y border-navy-900/15">
            {depts.map(d => (
              <li key={d.id} className="grid gap-1 py-4 md:grid-cols-[14rem_1fr]">
                <span className="font-display text-lg">{d.name}</span><span className="text-navy-900/75">{d.description}</span>
              </li>))}
          </ul>
        </section>
        <section id="news" className="mt-16">
          <h2 className="font-display text-3xl">News and announcements</h2>
          <div className="mt-6 space-y-5">
            {news.map(n => (
              <article key={n.id} className="border-l-4 border-gold-500 pl-4">
                <h3 className="font-display text-xl">{n.title}</h3>
                <time className="text-sm text-navy-900/60">{new Date(n.published_at).toLocaleDateString()}</time>
                <p className="mt-1 text-navy-900/80">{n.body}</p>
              </article>))}
          </div>
        </section>
      </main>
      <footer id="contact" className="bg-navy-900 text-white/80">
        <div className="mx-auto max-w-6xl px-6 py-8 text-sm">Xian University · 1 College Row · admissions@xian.local (fictional)</div>
      </footer>
    </div>
  );
}
