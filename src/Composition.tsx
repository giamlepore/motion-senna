import { AbsoluteFill, Composition, interpolate, spring, useCurrentFrame, useVideoConfig, Sequence } from "remotion";

type Props = {};

// ── Typewriter Intro ──
const TYPE_LINE = "Uma nova forma de trabalhar";
const TYPE_START = 20;
const TYPE_CPS = 2; // chars per frame
const TYPE_DURATION = Math.ceil(TYPE_LINE.length / TYPE_CPS); // ~15 frames
const TYPE_END = TYPE_START + TYPE_DURATION;
const TYPE_HOLD = 25; // hold after typing
const INTRO_TOTAL = TYPE_END + TYPE_HOLD; // ~60 frames

// ── Main Composition ──
export const MyComposition = () => {
  return (
    <Composition
      id="SkipSendMessage"
      component={MainSequence}
      durationInFrames={INTRO_TOTAL + 320}
      fps={30}
      width={1280}
      height={720}
      defaultProps={{}}
    />
  );
};

const MainSequence: React.FC = () => {
  return (
    <>
      {/* Typewriter intro: 0 → INTRO_TOTAL */}
      <IntroTypewriter />
      {/* Existing motion: shifted by INTRO_TOTAL */}
      <Sequence from={INTRO_TOTAL} durationInFrames={320}>
        <SkipSendMessage />
      </Sequence>
    </>
  );
};

// ── Intro Typewriter ──
const IntroTypewriter: React.FC = () => {
  const frame = useCurrentFrame();
  const elapsed = Math.max(0, frame - TYPE_START);
  const charCount = Math.min(Math.floor(elapsed * TYPE_CPS), TYPE_LINE.length);
  const isTyping = frame >= TYPE_START && charCount < TYPE_LINE.length;
  const showCursor = isTyping && Math.floor(frame / 15) % 2 === 0;
  const fadeOut = interpolate(frame, [TYPE_END + 10, TYPE_END + TYPE_HOLD], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (frame >= INTRO_TOTAL) return null;

  return (
    <AbsoluteFill style={{
      backgroundColor: "#fafaf8",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
    }}>
      <div style={{ opacity: fadeOut, textAlign: "center" }}>
        {frame >= TYPE_START && (
          <span style={{
            fontFamily: '"Geist", "Inter", system-ui, sans-serif',
            fontSize: 64,
            fontWeight: 700,
            color: "#1b1b19",
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
          }}>
            {TYPE_LINE.slice(0, charCount)}
            {showCursor && (
              <span style={{ color: "#9ca3af", fontWeight: 400 }}>|</span>
            )}
          </span>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ── Design tokens (exatos do main.css do seucaranguejo) ──
const T = {
  bg: "#fafaf8", fg: "#1b1b19", card: "#ffffff",
  secondary: "#f2f2f0", muted: "#f4f4f2", mutedFg: "#6d6d6c",
  accent: "#efefec", border: "#e6e6e2", primary: "#1b1b19",
  primaryFg: "#fafaf8", userBubble: "#ececea", composer: "#ffffff",
  success: "#3f9d63", destructive: "#d64545",
};

const SIDEBAR_W = 246;
const F = `"Geist", "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif`;
const M = `"Geist Mono", ui-monospace, "SF Mono", monospace`;

const MSG = "Crie uma automação que busque os últimos e-mails do dia, transforme em tarefas no meu calendário e convide quem seria necessário para tomar a decisão";

// ── TIMELINE (frames) ──
//   0-15   Blank home + greeting
//  15-85   Typing prompt
//  85-95   Hover + click send
//  95-105  Blank home fades out completely, then switch to chat
// 105-115  User bubble appears
// 115-125  WorkingIndicator
// 125-155  Tool #1: gmail_search
// 155-185  Tool #2: gcalendar_create_events
// 185-215  Tool #3: gcalendar_send_invites
// 215-230  StepGroup collapses, TextBlock appears
// 230-255  TextBlock continues + TurnActions
// 255-320  Idle

const SkipSendMessage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // ── TYPING ──
  const typingStart = 15;
  const charsPerFrame = MSG.length / 65;
  const tc = Math.floor(Math.max(0, (frame - typingStart) * charsPerFrame));
  const typedText = MSG.slice(0, Math.min(tc, MSG.length));
  const cursor = frame >= typingStart && frame < 90 && Math.floor(frame / 7) % 2 === 0;

  // ── STATE TRANSITION (blank home → chat) ──
  const blankHome = frame < 100;

  // ── SEND BUTTON ──
  const sendP = spring({ frame: frame - 84, fps, config: { damping: 14, stiffness: 220 }, durationInFrames: 14 });
  const sendSc = 1 - sendP * 0.12;
  const sendBg = frame >= 84 && !blankHome && frame < 96 ? "#3d3d3a" : frame >= 72 && !blankHome ? "#2a2a27" : T.primary;
  const blankOpacity = interpolate(frame, [90, 100], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const chatOpacity = interpolate(frame, [100, 110], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleBarO = interpolate(frame, [100, 106], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const composerO = interpolate(frame, [108, 115], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // ── ZOOM ──
  //   0-15   : scale 1 (idle greeting)
  //  15-85   : zoom in while typing → 1.12
  //  85-100  : zoom further on send click → 1.22
  // 100-125  : zoom out to chat/tools → 1
  const zoom = interpolate(frame,
    [0, 15, 85, 100, 125],
    [1, 1, 1.12, 1.22, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ── TOOL VISIBILITY ──
  const t1v = frame >= 125;
  const t2v = frame >= 155;
  const t3v = frame >= 185;
  const t1Running = t1v && frame < 155;
  const t2Running = t2v && frame < 185;
  const t3Running = t3v && frame < 215;
  const toolIn = (start: number) =>
    spring({ frame: frame - start, fps, config: { damping: 20, stiffness: 170 }, durationInFrames: 8 });

  // ── TEXT RESPONSE ──
  const resp =
    'Tudo pronto! Criei a automação **"Daily Email → Calendar Tasks"** com três etapas:\n\n' +
    "1. **Busca de e-mails** — lê os últimos e-mails do dia via Gmail\n" +
    "2. **Criação de tarefas** — transforma cada e-mail em evento no Google Calendar com o resumo e link\n" +
    "3. **Convites** — adiciona os participantes sugeridos com base nos remetentes e no contexto da mensagem\n\n" +
    "A automação vai rodar todo dia útil às 18h. Quer ajustar o horário ou adicionar algum filtro?";
  const respStart = 215;
  const respCharsPerFrame = resp.length / 40;
  const sc = Math.floor(Math.max(0, (frame - respStart) * respCharsPerFrame));
  const streamed = resp.slice(0, Math.min(sc, resp.length));
  const streaming = sc < resp.length;
  const respO = interpolate(frame, [215, 220], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const actionsO = interpolate(frame, [240, 245], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: T.bg, fontFamily: F }}>
      <RealSidebar />
      {/* Zoom container — zooms the main content while keeping sidebar fixed */}
      <div style={{
        position: "absolute",
        left: SIDEBAR_W, top: 0, right: 0, bottom: 0,
        overflow: "hidden",
      }}>
        <div style={{
          position: "absolute",
          left: 0, top: 0, right: 0, bottom: 0,
          transform: `scale(${zoom})`,
          transformOrigin: "center center",
          display: "flex", flexDirection: "column",
        }}>

        {/* ═══ BLANK HOME (0-100) ═══ */}
        <div style={{
          position: "absolute", inset: 0,
          display: blankHome ? "flex" : "none",
          flexDirection: "column", alignItems: "center", justifyContent: "center",
          padding: 32, opacity: blankOpacity,
          pointerEvents: blankHome ? "auto" : "none",
        }}>
          <h1 style={{ textAlign: "center", fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em", color: T.fg, margin: 0 }}>
            De volta ao trabalho, Giampaolo 👋
          </h1>
          <div style={{ marginTop: 28, width: "100%", maxWidth: 680 }}>
            <ComposerCard typedText={typedText} cursorVisible={cursor} showPlaceholder={frame < typingStart} sendBg={sendBg} sendScale={sendSc} />
          </div>
          {frame < 87 && (
            <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 4, fontSize: "11.5px", color: T.mutedFg }}>
              Também disponível no <span style={{ fontWeight: 500, color: T.fg }}>WhatsApp</span> e <span style={{ fontWeight: 500, color: T.fg }}>Telegram</span>
              <MoveRightIcon />
            </div>
          )}
        </div>

        {/* ═══ CHAT STATE (100+) ═══ */}
        <div style={{
          position: "absolute", inset: 0,
          display: blankHome ? "none" : "flex",
          flexDirection: "column", opacity: chatOpacity,
          pointerEvents: blankHome ? "none" : "auto",
        }}>
          {/* Title bar */}
          <div style={{ height: 48, display: "flex", alignItems: "center", padding: "0 24px", flexShrink: 0, opacity: titleBarO }}>
            <span style={{ fontSize: 14, fontWeight: 500, color: T.fg, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              Nova conversa
            </span>
          </div>

          {/* Transcript */}
          <div style={{ flex: 1, overflow: "hidden", padding: "28px 24px 8px" }}>
            <div style={{ margin: "0 auto", width: "100%", maxWidth: 720, display: "flex", flexDirection: "column", gap: 18 }}>

              {/* User bubble */}
              {frame >= 105 && (
                <UserBubble text={MSG} appearFrame={frame} startFrame={105} />
              )}

              {/* WorkingIndicator */}
              {frame >= 115 && frame < 125 && <WorkingInd />}

              {/* StepGroup: Tools */}
              {(t1v) && (
                <div style={{ opacity: toolIn(125) }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <ToolCardEl icon="📧" name="gmail_search" label="Buscando e-mails do dia" labelDone="E-mails encontrados" running={t1Running} elapsed={t1Running ? Math.floor((frame - 125) / 30 * 3) : 4} args={t1Running ? null : '{"query":"newer_than:1d","results":12}'} />
                    {t2v && <ToolCardEl icon="📅" name="gcalendar_create_events" label="Criando tarefas no calendário" labelDone="12 eventos criados" running={t2Running} elapsed={t2Running ? Math.floor((frame - 155) / 30 * 4) : 6} args={t2Running ? null : '{"events":12,"calendar":"primary"}'} />}
                    {t3v && <ToolCardEl icon="👥" name="gcalendar_send_invites" label="Convidando participantes" labelDone="8 convites enviados" running={t3Running} elapsed={t3Running ? Math.floor((frame - 185) / 30 * 5) : 7} args={t3Running ? null : '{"attendees":8,"status":"accepted"}'} />}
                  </div>
                </div>
              )}

              {/* Collapsed StepGroup */}
              {frame >= 215 && (
                <CollapsedSteps frame={frame} startFrame={215} />
              )}

              {/* TextBlock response */}
              {frame >= 215 && (
                <div style={{ opacity: respO }}>
                  <div style={{
                    fontSize: "13.5px", lineHeight: 1.65, color: T.fg, opacity: 0.85,
                    overflowWrap: "anywhere", minWidth: 0, whiteSpace: "pre-wrap",
                  }}>
                    {renderMarkdownInline(streamed)}
                    {streaming && <BlinkingCursor />}
                  </div>
                </div>
              )}

              {/* TurnActions */}
              {frame >= 240 && (
                <TurnActionsC frame={frame} startFrame={240} />
              )}

            </div>
          </div>

          {/* Bottom composer */}
          <div style={{ padding: "8px 24px 24px", flexShrink: 0, opacity: composerO }}>
            <div style={{ margin: "0 auto", width: "100%", maxWidth: 720 }}>
              <ComposerCard typedText="" cursorVisible={false} showPlaceholder={true} sendBg={T.primary} sendScale={1} />
            </div>
          </div>
        </div>
      </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Helper: render bold markdown inline ──
function renderMarkdownInline(text: string) {
  const parts = text.split("**");
  return parts.map((part, i) =>
    i % 2 === 1
      ? <strong key={i} style={{ fontWeight: 600 }}>{part}</strong>
      : <span key={i}>{part}</span>
  );
}

function BlinkingCursor() {
  return (
    <span style={{ display: "inline-block", width: 6, height: 14, backgroundColor: T.fg, verticalAlign: "middle", marginLeft: 1, opacity: 0.6 }} />
  );
}

// ── Composer Card ──
function ComposerCard({ typedText, cursorVisible, showPlaceholder, sendBg, sendScale }: {
  typedText: string; cursorVisible: boolean; showPlaceholder: boolean;
  sendBg: string; sendScale: number;
}) {
  return (
    <div style={{
      width: "100%", borderRadius: 16, backgroundColor: T.composer,
      border: `1px solid ${T.border}`, padding: "13px 13px 9px",
      boxShadow: "0 5px 16px -10px rgba(0,0,0,0.28), 0 1px 3px -1px rgba(0,0,0,0.08)",
    }}>
      <div style={{ position: "relative", padding: "0 4px 4px", minHeight: 27, fontSize: 15, lineHeight: 1.375, color: T.fg }}>
        {typedText.length > 0 ? (
          <span>{typedText}{cursorVisible && <span style={{ display: "inline-block", width: 1.5, height: 17, backgroundColor: T.fg, verticalAlign: "text-bottom", marginLeft: 0.5, opacity: 0.75 }} />}</span>
        ) : showPlaceholder ? <span style={{ color: T.mutedFg }}>Envie uma mensagem…</span> : null}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg }}><PlusIcon /></div>
        <div style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: sendBg, display: "flex", alignItems: "center", justifyContent: "center", color: T.primaryFg, transform: `scale(${sendScale})` }}><ArrowUpIcon /></div>
      </div>
    </div>
  );
}

// ── UserBubble ──
function UserBubble({ text, appearFrame, startFrame }: { text: string; appearFrame: number; startFrame: number }) {
  const o = interpolate(appearFrame, [startFrame, startFrame + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const y = interpolate(appearFrame, [startFrame, startFrame + 10], [10, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ display: "flex", justifyContent: "flex-end", opacity: o, transform: `translateY(${y}px)` }}>
      <div style={{
        maxWidth: "80%", minWidth: 0, borderRadius: 14, backgroundColor: T.userBubble,
        padding: "9px 13px", fontSize: "13.5px", lineHeight: 1.5, color: T.fg,
        opacity: 0.85, whiteSpace: "pre-wrap", overflowWrap: "anywhere",
      }}>
        {text}
      </div>
    </div>
  );
}

// ── WorkingIndicator ──
function WorkingInd() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0" }}>
      <div style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M7 12.5L10.5 16L17 9.5" stroke={T.primaryFg} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </div>
      <span style={{ fontSize: 14, color: T.mutedFg }}>Analisando…</span>
    </div>
  );
}

// ── ToolCard ──
function ToolCardEl({ icon, name, label, labelDone, running, elapsed, args }: {
  icon: string; name: string; label: string; labelDone: string;
  running: boolean; elapsed: number; args: string | null;
}) {
  return (
    <div style={{
      margin: "0", borderRadius: 6,
      backgroundColor: "rgba(244,244,242,0.55)",
      padding: "6px 8px", fontSize: 12,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 11, opacity: 0.7 }}>{icon}</span>
        <span style={{ color: T.fg, opacity: 0.7 }}>
          {running ? label : labelDone}
        </span>
        <code style={{ fontSize: 10, color: T.fg, opacity: 0.35, fontFamily: M }}>{name}</code>
        {running && elapsed > 0 && <span style={{ fontSize: 10, color: T.fg, opacity: 0.35 }}>{elapsed}s</span>}
        <span style={{ marginLeft: "auto", display: "flex", alignItems: "center" }}>
          {running ? (
            <span style={{ width: 12, height: 12, borderRadius: "50%", border: "2px solid rgba(27,27,25,0.2)", borderTopColor: "rgba(27,27,25,0.6)", display: "inline-block" }} />
          ) : (
            <CheckIconSmall />
          )}
        </span>
      </div>
      {!running && args && (
        <div style={{ marginTop: 4, padding: "4px 6px", borderRadius: 4, backgroundColor: T.muted, fontSize: 11, fontFamily: M, color: T.fg, opacity: 0.55, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {args}
        </div>
      )}
    </div>
  );
}

// ── Collapsed StepGroup ──
function CollapsedSteps({ frame, startFrame }: { frame: number; startFrame: number }) {
  const o = interpolate(frame, [startFrame, startFrame + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ opacity: o }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 0", fontSize: 12, color: T.mutedFg }}>
        <span>3 etapas concluídas</span>
        <ChevronDownIcon />
      </div>
    </div>
  );
}

// ── TurnActions ──
function TurnActionsC({ frame, startFrame }: { frame: number; startFrame: number }) {
  const o = interpolate(frame, [startFrame, startFrame + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, paddingTop: 4, opacity: o }}>
      <div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg }}><ThumbsUpIcon /></div>
      <div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg }}><ThumbsDownIcon /></div>
      <div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg }}><CopyIcon /></div>
      <span style={{ marginLeft: 6, fontSize: 10, fontFamily: M, color: T.mutedFg, opacity: 0.6, textTransform: "uppercase", letterSpacing: "0.08em" }}>
        ↑ 4.2K · ↓ 1.8K tokens
      </span>
    </div>
  );
}

// ── Sidebar ──
const NAV = [{ l: "Artefatos", i: Fd }, { l: "Skills", i: Sp }, { l: "Conectores", i: Lk }, { l: "Automações", i: Cl }, { l: "Memória", i: Ly }];
const SESS = [
  "Quantos usuários fizer...", "Veja se o funil marketi...", "Remotion está instalado",
  "Listar pacotes no Picoclaw", "Webhook duplicando ree...", "Ferramentas do MCP GitH...",
  "Comparação de preço GL...", "Extrair design system Lov...", "Ferramentas do MCP do S...",
  "Uso da CLI do PostHog", "Acesso ao MCP do Skip",
];

function RealSidebar() {
  return (
    <div style={{
      position: "absolute", left: 0, top: 0, bottom: 0, width: SIDEBAR_W,
      backgroundColor: T.secondary, borderRight: `1px solid ${T.border}`,
      display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: F,
    }}>
      <div style={{ padding: "14px 16px 10px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px 0 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <SkipLogo />
            <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.02em", color: T.fg }}>Skip</span>
          </div>
          <CollapseIcon />
        </div>
        <div style={{ marginTop: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, fontSize: 14, color: T.fg }}><PlusIconSm /><span>Novo chat</span></div>
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div style={{ padding: "0 8px" }}>
          {NAV.map(n => <div key={n.l} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 12px", borderRadius: 8, fontSize: 14, color: T.fg, opacity: 0.8 }}><n.i /><span>{n.l}</span></div>)}
        </div>
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "8px 8px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 12px" }}>
            <span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em" }}>Conversas</span>
            <SearchIcon />
          </div>
          <div style={{ flex: 1, overflow: "hidden" }}>
            {SESS.map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", borderRadius: 6, fontSize: 13, color: T.mutedFg, overflow: "hidden" }}>
                <MsgIcon />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ borderTop: `1px solid ${T.border}`, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: T.fg }}>
        <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", backgroundColor: T.success }} />
        <span style={{ fontWeight: 500, opacity: 0.9 }}>Cledisvaldo</span>
        <span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, marginLeft: "auto" }}>ATIVO</span>
      </div>
    </div>
  );
}

// ── Icons ──
function SkipLogo() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill={T.primary}/><path d="M7 12.5L10.5 16L17 9.5" stroke={T.primaryFg} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function CollapseIcon() { return <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={T.mutedFg} strokeWidth="1.5" strokeLinecap="round"><path d="M5 4L2 8l3 4"/><path d="M9 4l3 4-3 4"/></svg>; }
function PlusIconSm() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={T.fg} strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>; }
function PlusIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>; }
function ArrowUpIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>; }
function MoveRightIcon() { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>; }
function SearchIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={T.mutedFg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>; }
function CheckIconSmall() { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={T.success} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7"><path d="M20 6 9 17l-5-5"/></svg>; }
function ChevronDownIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 9 6 6 6-6"/></svg>; }
function ThumbsUpIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"/></svg>; }
function ThumbsDownIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22h0a3.13 3.13 0 0 1-3-3.88Z"/></svg>; }
function CopyIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>; }
function MsgIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={T.mutedFg} strokeWidth="2" strokeLinecap="round" opacity="0.6"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>; }
function Fd() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>; }
function Sp() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>; }
function Lk() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>; }
function Cl() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>; }
function Ly() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m12 2-9 5 9 5 9-5-9-5Z"/><path d="m12 18-9-5 9-5 9 5-9 5Z"/><path d="m12 14-9-5 9-5 9 5-9 5Z"/></svg>; }
