import type { Metadata } from "next";
import Link from "next/link";
import "../lab.css";

// Scaffolding: the routes to human figures, for the owner to compare. Delete once the route is settled.
export const metadata: Metadata = { title: "Bodhi: figure options" };

const ROUTES = [
  {
    name: "A. Our own sculpted figurines", tag: "Recommended, in progress",
    text: "Painted clay figurines, sculpted in code, all in one style. Priya is built and is in the opening scene. Indian clothes and faces are ours to shape (saree, kurta, bindi, braid). Small files, no licence to worry about, and nobody else has them. Less realistic than a rigged human.",
    link: ["/lab/cabin/people", "Open Priya"] as const,
  },
  {
    name: "B. Microsoft Rocketbox people", tag: "Free to use (MIT licence), no account",
    text: "Realistic rigged humans with real motion: walking, sitting down at a table, talking. Faces are mostly European, there is no saree or kurta, and the look is that of a 2010s video game, which sits oddly in a drawn room. Skin, eyes and hair can be recoloured.",
    image: "/lab/figures/rocketbox.jpg",
  },
  {
    name: "C. Ready-made people from Sketchfab", tag: "Needs your Sketchfab login; credit line required",
    text: "Numbers 10 to 14 are one stylised office set, light files, but not Indian and with no motion of their own. Numbers 1 to 7 look Indian and realistic, but they are heavy (10 to 25 MB each) and their licence labels may not hold, so the makers would have to be asked first. These are the makers' pictures, not our renders.",
    image: "/lab/figures/sketchfab.jpg",
  },
  {
    name: "D. Custom people generated from concept art", tag: "Spends your Higgsfield credits; not tried",
    text: "The only other way to an exact Indian cast with a saree. A model is generated from a drawing and then given a skeleton. Expect soft hands and cloth that bends badly; faces are the weak point when the camera is close.",
  },
];

export default function Figures() {
  return (
    <main className="lab">
      <header><h1>Four routes to the people</h1></header>
      <p>You asked for figurative models and for open-source rigs to compare. These are what can be used legally on a public site, checked on 25 December 2026. Ready Player Me has shut down, and Mixamo and Reallusion do not allow their files to be served from a website.</p>
      {ROUTES.map((r) => (
        <section key={r.name}>
          <div className="lab-head"><h2>{r.name}</h2><p><b>{r.tag}.</b> {r.text}</p></div>
          {r.link && <ul className="lab-links"><li><Link href={r.link[0]}>{r.link[1]}</Link></li></ul>}
          {/* eslint-disable-next-line @next/next/no-img-element -- a plain contact sheet on a scaffolding page */}
          {r.image && <img src={r.image} alt="" style={{ width: "100%", marginTop: 16, borderRadius: 6, border: "1px solid var(--b-line)" }} />}
        </section>
      ))}
    </main>
  );
}
