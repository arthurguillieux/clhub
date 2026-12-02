/**
 * The sign-in mail: a button for whoever reads it where they'll use the club, and a six-digit code
 * for whoever opened the club from an icon on their home screen — on an iPhone, the button opens
 * Safari, which has its own memory, and the icon would never be signed in. Typing the code in the
 * icon signs the icon in. The club's colours, inline styles like the others.
 */
export function MagicLinkEmail({ url, code }: { url: string; code: string | null }) {
  return (
    <div style={{ fontFamily: "Helvetica, Arial, sans-serif", backgroundColor: "#f5f4f8", padding: "32px" }}>
      <div style={{ maxWidth: "480px", margin: "0 auto", backgroundColor: "#ffffff", borderRadius: "10px", overflow: "hidden", border: "1px solid #e6e5ee" }}>
        <div style={{ backgroundColor: "#08080d", padding: "20px 24px" }}>
          <span style={{ color: "#f1f1f7", fontSize: "18px", fontWeight: 800 }}>
            LE CL<span style={{ color: "#39ffb0" }}>HUB</span>
          </span>
        </div>
        <div style={{ padding: "24px" }}>
          <p style={{ fontSize: "18px", color: "#16151d", fontWeight: 700, margin: "0 0 16px" }}>Te voilà presque dans le club.</p>
          <a href={url} style={{ display: "inline-block", backgroundColor: "#00855a", color: "#ffffff", textDecoration: "none", padding: "11px 20px", borderRadius: "8px", fontSize: "15px", fontWeight: 700 }}>
            Me connecter au club
          </a>
          {code && (
            <>
              <p style={{ fontSize: "14px", color: "#4a4958", lineHeight: 1.5, margin: "24px 0 8px" }}>
                Tu as ouvert le CLHUB depuis une icône sur ton écran d&apos;accueil ? Tape plutôt ce code là où tu as demandé à te connecter :
              </p>
              <p style={{ fontSize: "32px", fontWeight: 800, letterSpacing: "0.3em", color: "#16151d", margin: "0", fontFamily: "Menlo, Consolas, monospace" }}>{code}</p>
            </>
          )}
          <p style={{ fontSize: "13px", color: "#8a8998", lineHeight: 1.5, marginTop: "24px" }}>
            Le lien et le code marchent 15 minutes, une seule fois. Si tu n&apos;as rien demandé, ignore ce mail.
          </p>
        </div>
      </div>
    </div>
  );
}
