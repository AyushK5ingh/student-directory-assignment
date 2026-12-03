import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/lib/profile/public";

export const alt = "Buildemics student profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) notFound();
  const name = p.name;
  const headline = p.headline ?? "School students doing real research with PhD mentors";
  const meta = [p.grade ? `Grade ${p.grade}` : null, p.school].filter(Boolean).join(" · ");
  const skills = p.skills.slice(0, 5);
  const initials = name.split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#F1F5F6", padding: 56, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, background: "white", borderRadius: 32, overflow: "hidden" }}>
          <div style={{ height: 22, display: "flex", background: "linear-gradient(90deg, #BA8CEE, #5C1FD0, #2F1AA3)" }} />
          <div style={{ display: "flex", flex: 1, padding: "48px 56px", gap: 40, alignItems: "center" }}>
            <div style={{ width: 168, height: 168, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #BA8CEE, #2F1AA3)", color: "white", fontSize: 68, fontWeight: 700 }}>
              {initials}
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              {p.isResearcher && (
                <div style={{ display: "flex", alignSelf: "flex-start", background: "#5C1FD0", color: "white", fontSize: 22, fontWeight: 600, padding: "6px 16px", borderRadius: 999, marginBottom: 16 }}>
                  Buildemics Researcher
                </div>
              )}
              <div style={{ fontSize: 60, fontWeight: 700, color: "#252829", lineHeight: 1.1 }}>{name}</div>
              <div style={{ fontSize: 30, color: "#252829", opacity: 0.8, marginTop: 16, lineHeight: 1.3 }}>{headline.slice(0, 110)}</div>
              {meta && <div style={{ fontSize: 24, color: "#252829", opacity: 0.55, marginTop: 14 }}>{meta}</div>}
              <div style={{ display: "flex", gap: 10, marginTop: 24, flexWrap: "wrap" }}>
                {skills.map((s) => (
                  <div key={s} style={{ background: "#F4F2FF", color: "#2F1AA3", fontSize: 22, padding: "6px 16px", borderRadius: 999 }}>{s}</div>
                ))}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "0 56px 32px", fontSize: 22, color: "#5C1FD0", fontWeight: 600 }}>
            <span>Buildemics Student Directory</span>
            {p.isSample ? <span style={{ color: "#252829", opacity: 0.5 }}>Sample profile</span> : <span />}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
