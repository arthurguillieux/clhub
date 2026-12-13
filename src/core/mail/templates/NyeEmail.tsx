export const NYE_KICKER = "LE CLHUB · nouvel an";
export const NYE_FOOTER = "Ce lien est le tien : il ouvre ta page sans mot de passe. Ne le transfère pas.";

const FONT = '"Bricolage Grotesque", "Segoe UI", Helvetica, Arial, sans-serif';

/** What only some of these mails have, or say in the organizers' words. An empty line isn't there. */
export interface NyeLook {
  kicker?: string;
  title?: string;
  when?: string;
  where?: string;
  footer?: string;
}

function Fact({ colour, tint, children }: { colour: string; tint: string; children: string }) {
  return (
    <p style={{ margin: "0 0 8px", padding: "11px 16px", borderRadius: "16px", border: `2px solid ${colour}`, backgroundColor: tint, color: "#f1f1f7", fontSize: "16px", fontWeight: 700, lineHeight: 1.4 }}>{children}</p>
  );
}

/**
 * A New Year's mail (the invitation, the request to pay, a reminder), in the party's neon looks: the
 * fireworks of the guests' page, what is to be read, one button to their personal page. Inline
 * styles and plain colours under the gradients, for the mail apps that know no better; the picture
 * is only decoration (`site`: where it is served from).
 */
export function NyeEmail({ heading, lines, amount, payment, link, cta, site = "", look = {} }: { heading: string; lines: string[]; amount?: string | null; payment?: string | null; link: string; cta: string; site?: string; look?: NyeLook }) {
  const { kicker = NYE_KICKER, title, when, where, footer = NYE_FOOTER } = look;
  return (
    <div style={{ fontFamily: FONT, backgroundColor: "#08080d", padding: "24px 12px" }}>
      <div style={{ maxWidth: "560px", margin: "0 auto", backgroundColor: "#121218", borderRadius: "26px", overflow: "hidden", border: "1px solid #5b2a78" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a mail: a plain <img>, its address absolute */}
        <img src={`${site}/mail/nouvel-an.png`} alt="" width="560" style={{ display: "block", width: "100%", height: "auto", border: 0, backgroundColor: "#1c0d2b" }} />
        <div style={{ padding: "10px 24px 0", textAlign: "center" }}>
          {kicker && <p style={{ margin: 0, color: "#ff3ec9", fontSize: "13px", fontWeight: 800, letterSpacing: "0.08em" }}>{kicker}</p>}
          {title && <p style={{ margin: "6px 0 0", color: "#ffffff", fontSize: "32px", fontWeight: 800, lineHeight: 1.1, textShadow: "0 0 12px #c04dff, 0 0 30px #ff3ec9" }}>{title}</p>}
        </div>
        <div style={{ height: "3px", lineHeight: "3px", fontSize: "1px", margin: "20px 24px 0", borderRadius: "3px", backgroundColor: "#ff3ec9", backgroundImage: "linear-gradient(90deg, #29e0ff, #c04dff, #ff3ec9, #ffcc29)" }}>&nbsp;</div>
        <div style={{ padding: "22px 24px 28px" }}>
          {heading && <p style={{ fontSize: "20px", color: "#ffffff", fontWeight: 800, lineHeight: 1.3, margin: "0 0 16px" }}>{heading}</p>}
          {when && (
            <Fact colour="#29e0ff" tint="#12262e">
              {when}
            </Fact>
          )}
          {where && (
            <Fact colour="#ff7a29" tint="#2a1a14">
              {where}
            </Fact>
          )}
          {(when || where) && lines.length > 0 && <div style={{ height: "10px", lineHeight: "10px", fontSize: "1px" }}>&nbsp;</div>}
          {lines.map((l, i) => (
            <p key={i} style={{ fontSize: "16px", color: "#d9d9e6", lineHeight: 1.55, margin: "0 0 12px", whiteSpace: "pre-wrap" }}>
              {l}
            </p>
          ))}
          {amount && (
            <div style={{ margin: "16px 0 4px", padding: "14px 18px", borderRadius: "18px", backgroundColor: "#292414", border: "2px solid #ffcc29" }}>
              <p style={{ fontSize: "13px", color: "#d9d9e6", margin: "0 0 4px" }}>Ta participation</p>
              <p style={{ fontSize: "28px", color: "#ffcc29", fontWeight: 800, margin: 0 }}>{amount}</p>
              {payment && <p style={{ fontSize: "15px", color: "#f1f1f7", lineHeight: 1.5, margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{payment}</p>}
            </div>
          )}
          <div style={{ textAlign: "center", padding: "14px 0 2px" }}>
            <a href={link} style={{ display: "inline-block", backgroundColor: "#39ffb0", color: "#08080d", padding: "15px 34px", borderRadius: "99px", textDecoration: "none", fontSize: "17px", fontWeight: 800, boxShadow: "0 0 22px #39ffb088" }}>
              {cta}
            </a>
          </div>
          {footer && <p style={{ fontSize: "13px", color: "#a1a1b8", lineHeight: 1.5, textAlign: "center", margin: "18px 0 0" }}>{footer}</p>}
        </div>
      </div>
    </div>
  );
}
