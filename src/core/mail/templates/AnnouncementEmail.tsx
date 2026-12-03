/**
 * A word from the club to all its members (a new module, a club evening): the club's colours, the
 * text in short paragraphs, one button, and how to stop receiving them. Inline styles, like the others.
 */
export function AnnouncementEmail({ heading, body, link, cta, settingsLink, image = null }: { heading: string; body: string; link: string | null; cta: string | null; settingsLink: string; image?: string | null }) {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <div style={{ fontFamily: "Helvetica, Arial, sans-serif", backgroundColor: "#f5f4f8", padding: "32px" }}>
      <div style={{ maxWidth: "520px", margin: "0 auto", backgroundColor: "#ffffff", borderRadius: "10px", overflow: "hidden", border: "1px solid #e6e5ee" }}>
        <div style={{ backgroundColor: "#08080d", padding: "20px 24px" }}>
          <span style={{ color: "#f1f1f7", fontSize: "18px", fontWeight: 800 }}>
            LE CL<span style={{ color: "#39ffb0" }}>HUB</span>
          </span>
        </div>
        <div style={{ padding: "24px" }}>
          <p style={{ fontSize: "20px", color: "#16151d", fontWeight: 700, margin: "0 0 14px" }}>{heading}</p>
          {image && (
            // eslint-disable-next-line @next/next/no-img-element -- a mail: a plain <img>, its address absolute
            <img src={image} alt="" width="472" style={{ display: "block", width: "100%", maxWidth: "472px", height: "auto", borderRadius: "8px", border: "1px solid #e6e5ee", margin: "0 0 16px" }} />
          )}
          {paragraphs.map((p, i) => (
            <p key={i} style={{ fontSize: "15px", color: "#4a4958", lineHeight: 1.55, margin: "0 0 12px", whiteSpace: "pre-line" }}>
              {p}
            </p>
          ))}
          {link && cta && (
            <a href={link} style={{ display: "inline-block", marginTop: "8px", backgroundColor: "#00855a", color: "#ffffff", padding: "11px 18px", borderRadius: "8px", textDecoration: "none", fontSize: "15px", fontWeight: 700 }}>
              {cta}
            </a>
          )}
        </div>
        <div style={{ padding: "14px 24px", borderTop: "1px solid #e6e5ee", fontSize: "12px", color: "#8a8998", lineHeight: 1.5 }}>
          Tu reçois ce mail parce que tu es membre du CLHUB. Pour ne plus recevoir les annonces du club :{" "}
          <a href={settingsLink} style={{ color: "#8a8998" }}>
            Paramètres › Notifications
          </a>
          .
        </div>
      </div>
    </div>
  );
}
