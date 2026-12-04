import { useEffect, useState } from "react";
import { SCREENS } from "./screens";
import { AnalyzerScreen } from "../features/analyzer/AnalyzerScreen";
import { GeneratorScreen } from "../features/generator/GeneratorScreen";
import { canUse3D } from "../utils/webgl";

const fromHash = () => SCREENS.find((s) => s.id === location.hash.slice(1))?.id ?? "analyzer";

export function App() {
  const [id, setId] = useState(fromHash);
  useEffect(() => { const f = () => setId(fromHash()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const screen = SCREENS.find((s) => s.id === id)!;
  return (
    <div className="shell">
      <header>
        <strong>Password Security Analyzer</strong>
        <nav aria-label="Screens">
          {SCREENS.map((s) => <a key={s.id} href={`#${s.id}`} aria-current={s.id === id ? "page" : undefined}>{s.title}</a>)}
        </nav>
      </header>
      <main>
        {id === "analyzer" ? <AnalyzerScreen /> : id === "improve" ? <GeneratorScreen /> : (
          <section><h1>{screen.title}</h1><p className="lead">{screen.blurb}</p>
            <p className="soon">Planned for Phase {screen.phase}. Not built yet.</p></section>)}
      </main>
      <footer>Educational project. {canUse3D() ? "3D enabled." : "2D mode."} Your password stays in this tab.</footer>
    </div>
  );
}
