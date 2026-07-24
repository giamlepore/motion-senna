import { AbsoluteFill, Composition, interpolate, spring, useCurrentFrame, useVideoConfig, Sequence } from "remotion";
import { z } from "zod";
import { createContext, useContext } from "react";

const PropsContext = createContext<Props>({ zoomLevel: 1.5, typewriterIntro: "Uma nova forma de trabalhar", typewriterRewrite: "Uma nova forma de conectar", chatPrompt: "Crie uma automação que busque os últimos e-mails do dia, transforme em tarefas no meu calendário e convide quem seria necessário para tomar a decisão" });
const PropsProvider = PropsContext.Provider;
function useProps(): Props { return useContext(PropsContext); }

const TYPE_LINE = "Uma nova forma de trabalhar";
const TYPE_START = 20;
const TYPE_CPS = 2;
const TYPE_DURATION = Math.ceil(TYPE_LINE.length / TYPE_CPS);
const TYPE_END = TYPE_START + TYPE_DURATION;
const TYPE_HOLD = 25;
const INTRO_TOTAL = TYPE_END + TYPE_HOLD;
const CHAT_START = INTRO_TOTAL;
const CHAT_LEN = 320;
const REWRITE_START = CHAT_START + CHAT_LEN;
const WORK_LEN2 = "trabalhar".length;
const CONNECT_LEN2 = "conectar".length;
const REWRITER_BS_START = 10;
const REWRITER_BS_SPEED = 1.5;
const REWRITER_BS_DUR = Math.ceil(WORK_LEN2 / REWRITER_BS_SPEED);
const REWRITER_GAP = 6;
const REWRITER_RETYPE_SPEED = 1.5;
const REWRITER_RETYPE_DUR = Math.ceil(CONNECT_LEN2 / REWRITER_RETYPE_SPEED);
const REWRITER_HOLD_AFTER = 35;
const REWRITE_END = REWRITE_START + REWRITER_BS_START + REWRITER_BS_DUR + REWRITER_GAP + REWRITER_RETYPE_DUR + REWRITER_HOLD_AFTER;
const CONNECTORS_LEN = 130;
const CONNECTORS_END = REWRITE_END + CONNECTORS_LEN;
const PAGE_LEN = 100;
const SKILLS_START = CONNECTORS_END;
const ARTIFACTS_START = SKILLS_START + PAGE_LEN;
const AUTOMATIONS_START = ARTIFACTS_START + PAGE_LEN;
const MEMORY_START = AUTOMATIONS_START + PAGE_LEN;
const CONNECTORS_TOTAL = MEMORY_START + PAGE_LEN;

const propsSchema = z.object({
  zoomLevel: z.number().min(1).max(2).default(1.5).describe("Nível máximo do zoom"),
  typewriterIntro: z.string().default("Uma nova forma de trabalhar").describe("Texto da primeira intro"),
  typewriterRewrite: z.string().default("Uma nova forma de conectar").describe("Texto base do rewriter"),
  chatPrompt: z.string().default("Crie uma automação que busque os últimos e-mails do dia, transforme em tarefas no meu calendário e convide quem seria necessário para tomar a decisão").describe("Prompt enviado no chat"),
});

type Props = z.infer<typeof propsSchema>;

export const MyComposition = () => (
  <Composition
    id="SkipSendMessage"
    component={MainSequence}
    durationInFrames={CONNECTORS_TOTAL}
    fps={30}
    width={1280}
    height={720}
    schema={propsSchema}
    defaultProps={{ zoomLevel: 1.5, typewriterIntro: "Uma nova forma de trabalhar", typewriterRewrite: "Uma nova forma de conectar", chatPrompt: "Crie uma automação que busque os últimos e-mails do dia, transforme em tarefas no meu calendário e convide quem seria necessário para tomar a decisão" }}
  />
);

const IntroTypewriter: React.FC = () => {
  const props = useProps();
  const frame = useCurrentFrame();
  const elapsed = Math.max(0, frame - TYPE_START);
  const line = props.typewriterIntro;
  const duration = Math.ceil(line.length / TYPE_CPS);
  const end = TYPE_START + duration;
  const charCount = Math.min(Math.floor(elapsed * TYPE_CPS), line.length);
  const isTyping = frame >= TYPE_START && charCount < line.length;
  const showCursor = isTyping && Math.floor(frame / 15) % 2 === 0;
  const fadeOut = interpolate(frame, [end + 10, end + TYPE_HOLD], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (frame >= INTRO_TOTAL) return null;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #fafaf8 0%, #f0f0eb 100%)", display: "flex", justifyContent: "center", alignItems: "center" }}>
      <div style={{ opacity: fadeOut, textAlign: "center", transform: `translateY(${interpolate(frame, [end + 10, end + TYPE_HOLD], [0, -30], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}>
        {frame >= TYPE_START && (
          <span style={{ fontFamily: '"Geist","Inter",system-ui,sans-serif', fontSize: 64, fontWeight: 700, color: "#1b1b19", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
            {line.slice(0, charCount)}
            {showCursor && <span style={{ color: "#9ca3af", fontWeight: 400 }}>|</span>}
          </span>
        )}
      </div>
    </AbsoluteFill>
  );
};

const RewriterTypewriter: React.FC = () => {
  const frame = useCurrentFrame();
  const bsIn = REWRITER_BS_START;
  const bsDur = REWRITER_BS_DUR;
  const retypeIn = bsIn + bsDur + REWRITER_GAP;
  const retypeDur = REWRITER_RETYPE_DUR;
  const holdAfter = REWRITER_HOLD_AFTER;
  const originalWord = "trabalhar";
  const newWord = "conectar";
  const base = "Uma nova forma de ";
  const isBackspacing = frame >= bsIn && frame < bsIn + bsDur;
  const bsProgress = isBackspacing ? Math.min(Math.floor((frame - bsIn) * 1.5), WORK_LEN2) : 0;
  const isRetyping = frame >= retypeIn && frame < retypeIn + retypeDur;
  const retypeProgress = isRetyping ? Math.min(Math.floor((frame - retypeIn) * 1.5), CONNECT_LEN2) : 0;
  const done = retypeProgress >= CONNECT_LEN2;
  let text: string;
  if (frame < bsIn) text = base + originalWord;
  else if (bsProgress < WORK_LEN2 && retypeProgress === 0) text = base + originalWord.slice(0, Math.max(0, WORK_LEN2 - bsProgress));
  else if (bsProgress >= WORK_LEN2 && !isRetyping && !done) text = base;
  else if (isRetyping || done) text = base + newWord.slice(0, Math.min(retypeProgress, CONNECT_LEN2));
  else text = base + newWord.slice(0, retypeProgress);
  const showCursor = !done || frame < retypeIn + retypeDur + 5;
  const cursorBlink = Math.floor(frame / 15) % 2 === 0;
  const fadeOut = done ? interpolate(frame, [retypeIn + retypeDur + holdAfter - 10, retypeIn + retypeDur + holdAfter], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  if (fadeOut <= 0) return null;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #fafaf8 0%, #f0f0eb 100%)", display: "flex", justifyContent: "center", alignItems: "center" }}>
      <div style={{ opacity: fadeOut, textAlign: "center" }}>
        <span style={{ fontFamily: '"Geist","Inter",system-ui,sans-serif', fontSize: 64, fontWeight: 700, color: "#1b1b19", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
          {text}
          {showCursor && cursorBlink && <span style={{ color: "#9ca3af", fontWeight: 400 }}>|</span>}
        </span>
      </div>
    </AbsoluteFill>
  );
};

const ConnectorsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sc = T;
  const card1 = interpolate(frame, [15, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const card2 = interpolate(frame, [24, 31], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const card3 = interpolate(frame, [33, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const clicking = frame >= 52 && frame < 61;
  const clickScale = clicking ? 1 - spring({ frame: frame - 52, fps: 30, config: { damping: 10, stiffness: 250 }, durationInFrames: 5 }) * 0.15 : 1;
  const connecting = frame >= 61 && frame < 82;
  const spinOpacity = connecting ? interpolate(frame, [61, 65], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const connected = frame >= 82;
  const badgeOpacity = connected ? interpolate(frame, [82, 87], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const checkAppear = connected ? spring({ frame: frame - 82, fps: 30, config: { damping: 10, stiffness: 200 }, durationInFrames: 8 }) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: sc.bg, fontFamily: F }}>
      {ConnectorsSidebar()}
      <div style={{ position: "absolute", left: SIDEBAR_W, top: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", opacity: fadeIn, transform: `scale(${interpolate(frame, [0, 10], [0.97, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})` }}>
        <div style={{ padding: "28px 40px 20px" }}>
          <h1 style={{ fontSize: 24, fontWeight: 600, color: sc.fg, margin: 0 }}>Conectores</h1>
          <p style={{ fontSize: 13, color: sc.mutedFg, marginTop: 4 }}>Dê ao agente acesso às suas ferramentas para buscar dados e executar ações.</p>
        </div>
        <div style={{ display: "flex", gap: 4, padding: "0 40px 16px", borderBottom: `1px solid ${sc.border}`, margin: "0 40px" }}>
          <div style={{ padding: "6px 14px", fontSize: 13, fontWeight: 500, borderRadius: 6, backgroundColor: sc.muted, color: sc.fg }}>Conectores</div>
          <div style={{ padding: "6px 14px", fontSize: 13, color: sc.mutedFg }}>Integrações</div>
        </div>
        <div style={{ flex: 1, overflow: "hidden", padding: "16px 40px" }}>
          <div style={{ opacity: card1, transform: `translateY(${interpolate(frame, [15, 22], [12, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`, borderRadius: 12, border: `1px solid ${sc.border}`, backgroundColor: sc.card, padding: "16px", display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
            <GitHubLogo />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: sc.fg }}>GitHub</span>
                <div style={{ opacity: badgeOpacity, padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 500, backgroundColor: sc.muted, color: sc.success }}>conectado</div>
                <div style={{ opacity: spinOpacity, padding: "2px 8px", borderRadius: 4, fontSize: 11, backgroundColor: sc.accent, color: sc.mutedFg, display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", border: "2px solid rgba(27,27,25,0.15)", borderTopColor: "rgba(27,27,25,0.5)", display: "inline-block" }} /> conectando…
                </div>
              </div>
              <p style={{ marginTop: 2, fontSize: 12, color: sc.mutedFg }}>Acesse repositórios, issues, PRs e ações do GitHub.</p>
            </div>
            <div style={{ flexShrink: 0, padding: "6px 14px", borderRadius: 8, fontSize: 13, fontWeight: 500, backgroundColor: connected ? "transparent" : clicking ? sc.fg : sc.primary, color: connected ? sc.mutedFg : clicking ? "#ffffff" : sc.primaryFg, border: connected ? `1px solid ${sc.border}` : "none", transform: `scale(${clickScale})`, position: "relative", overflow: "hidden" }}>
              {connected ? (<span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 24, height: 24, borderRadius: "50%", backgroundColor: sc.success, color: "#fff", transform: `scale(${checkAppear})`, opacity: checkAppear }}>✓</span>Conectado</span>) : connecting ? "Conectando…" : "Conectar"}
            </div>
          </div>
          <ConnectorCardSmall icon={CalendarLogo} label="Google Calendar" desc="Crie, leia e gerencie eventos da sua agenda." opacity={card2} y={interpolate(frame, [24, 31], [12, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
          <ConnectorCardSmall icon={SlackLogo} label="Slack" desc="Envie e leia mensagens em canais e DMs do Slack." opacity={card3} y={interpolate(frame, [33, 40], [12, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

function ConnectorCardSmall({ icon, label, desc, opacity, y }: { icon: () => JSX.Element; label: string; desc: string; opacity: number; y: number }) {
  return <div style={{ opacity, transform: `translateY(${y}px)`, borderRadius: 12, border: `1px solid ${T.border}`, backgroundColor: T.card, padding: "16px", display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
    {icon()}
    <div style={{ flex: 1 }}>
      <span style={{ fontSize: 14, fontWeight: 500, color: T.fg }}>{label}</span>
      <p style={{ marginTop: 2, fontSize: 12, color: T.mutedFg }}>{desc}</p>
    </div>
    <div style={{ flexShrink: 0, padding: "6px 14px", borderRadius: 8, fontSize: 13, fontWeight: 500, border: `1px solid ${T.border}`, color: T.fg }}>Conectar</div>
  </div>;
}

const T = { bg: "#fafaf8", fg: "#1b1b19", card: "#ffffff", secondary: "#f2f2f0", muted: "#f4f4f2", mutedFg: "#6d6d6c", accent: "#efefec", border: "#e6e6e2", primary: "#1b1b19", primaryFg: "#fafaf8", userBubble: "#ececea", composer: "#ffffff", success: "#3f9d63", destructive: "#d64545" };
const SIDEBAR_W = 246;
const F = '"Geist", "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif';
const M = '"Geist Mono", ui-monospace, "SF Mono", monospace';

const SkipSendMessage: React.FC = () => {
  const { zoomLevel, chatPrompt } = useProps();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const msg = chatPrompt;
  const typingStart = 15;
  const charsPerFrame = msg.length / 65;
  const tc = Math.floor(Math.max(0, (frame - typingStart) * charsPerFrame));
  const typedText = msg.slice(0, Math.min(tc, msg.length));
  const cursor = frame >= typingStart && frame < 90 && Math.floor(frame / 7) % 2 === 0;
  const blankHome = frame < 100;
  const sendP = spring({ frame: frame - 84, fps, config: { damping: 14, stiffness: 220 }, durationInFrames: 14 });
  const sendSc = 1 - sendP * 0.12;
  const sendBg = frame >= 84 && !blankHome && frame < 96 ? "#3d3d3a" : frame >= 72 && !blankHome ? "#2a2a27" : T.primary;
  const blankOpacity = interpolate(frame, [90, 100], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const chatOpacity = interpolate(frame, [100, 110], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleBarO = interpolate(frame, [100, 106], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const composerO = interpolate(frame, [108, 115], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoom = interpolate(frame, [0, 15, 25, 85, 98], [1, 1, zoomLevel, zoomLevel, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sidebarOpacity = interpolate(frame, [10, 20, 85, 95], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoomLeft = interpolate(frame, [10, 20, 85, 95], [SIDEBAR_W, 0, 0, SIDEBAR_W], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t1v = frame >= 125; const t2v = frame >= 155; const t3v = frame >= 185;
  const t1Running = t1v && frame < 155; const t2Running = t2v && frame < 185; const t3Running = t3v && frame < 215;
  const toolIn = (start: number) => spring({ frame: frame - start, fps, config: { damping: 20, stiffness: 170 }, durationInFrames: 8 });
  const resp = 'Tudo pronto! Criei a automação **"Daily Email → Calendar Tasks"** com três etapas:\n\n1. **Busca de e-mails** — lê os últimos e-mails do dia via Gmail\n2. **Criação de tarefas** — transforma cada e-mail em evento no Google Calendar com o resumo e link\n3. **Convites** — adiciona os participantes sugeridos com base nos remetentes e no contexto da mensagem\n\nA automação vai rodar todo dia útil às 18h. Quer ajustar o horário ou adicionar algum filtro?';
  const respStart = 215; const respCharsPerFrame = resp.length / 40;
  const sc = Math.floor(Math.max(0, (frame - respStart) * respCharsPerFrame));
  const streamed = resp.slice(0, Math.min(sc, resp.length));
  const streaming = sc < resp.length;
  const respO = interpolate(frame, [215, 220], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (<AbsoluteFill style={{ backgroundColor: T.bg, fontFamily: F }}><RealSidebar opacity={sidebarOpacity} /><div style={{ position: "absolute", left: zoomLeft, top: 0, right: 0, bottom: 0, overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, transform: `scale(${zoom})`, transformOrigin: "center center", display: "flex", flexDirection: "column" }}><div style={{ position: "absolute", inset: 0, display: blankHome ? "flex" : "none", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32, opacity: blankOpacity, pointerEvents: blankHome ? "auto" : "none" }}><h1 style={{ textAlign: "center", fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em", color: T.fg, margin: 0 }}>De volta ao trabalho, Giampaolo 👋</h1><div style={{ marginTop: 28, width: "100%", maxWidth: 680 }}><ComposerCard typedText={typedText} cursorVisible={cursor} showPlaceholder={frame < typingStart} sendBg={sendBg} sendScale={sendSc} /></div>{frame < 87 && <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 4, fontSize: "11.5px", color: T.mutedFg }}>Também disponível no <span style={{ fontWeight: 500, color: T.fg }}>WhatsApp</span> e <span style={{ fontWeight: 500, color: T.fg }}>Telegram</span><MoveRightIcon /></div>}</div><div style={{ position: "absolute", inset: 0, display: blankHome ? "none" : "flex", flexDirection: "column", opacity: chatOpacity, pointerEvents: blankHome ? "none" : "auto" }}><div style={{ height: 48, display: "flex", alignItems: "center", padding: "0 24px", flexShrink: 0, opacity: titleBarO }}><span style={{ fontSize: 14, fontWeight: 500, color: T.fg }}>Nova conversa</span></div><div style={{ flex: 1, overflow: "hidden", padding: "28px 24px 8px" }}><div style={{ margin: "0 auto", width: "100%", maxWidth: 720, display: "flex", flexDirection: "column", gap: 18 }}>{frame >= 105 && <UserBubble text={msg} appearFrame={frame} startFrame={105} />}{frame >= 115 && frame < 125 && <WorkingInd />}{t1v && <div style={{ opacity: toolIn(125) }}><div style={{ display: "flex", flexDirection: "column", gap: 4 }}><ToolCardEl icon="📧" name="gmail_search" label="Buscando e-mails do dia" labelDone="E-mails encontrados" running={t1Running} elapsed={t1Running ? Math.floor((frame - 125) / 30 * 3) : 4} args={t1Running ? null : '{"query":"newer_than:1d","results":12}'} />{t2v && <ToolCardEl icon="📅" name="gcalendar_create_events" label="Criando tarefas no calendário" labelDone="12 eventos criados" running={t2Running} elapsed={t2Running ? Math.floor((frame - 155) / 30 * 4) : 6} args={t2Running ? null : '{"events":12,"calendar":"primary"}'} />}{t3v && <ToolCardEl icon="👥" name="gcalendar_send_invites" label="Convidando participantes" labelDone="8 convites enviados" running={t3Running} elapsed={t3Running ? Math.floor((frame - 185) / 30 * 5) : 7} args={t3Running ? null : '{"attendees":8,"status":"accepted"}'} />}</div></div>}{frame >= 215 && <CollapsedSteps frame={frame} startFrame={215} />}{frame >= 215 && <div style={{ opacity: respO }}><div style={{ fontSize: "13.5px", lineHeight: 1.65, color: T.fg, opacity: 0.85, overflowWrap: "anywhere", minWidth: 0, whiteSpace: "pre-wrap" }}>{renderMarkdownInline(streamed)}{streaming && <BlinkingCursor />}</div></div>}{frame >= 240 && <TurnActionsC frame={frame} startFrame={240} />}</div></div><div style={{ padding: "8px 24px 24px", flexShrink: 0, opacity: composerO }}><div style={{ margin: "0 auto", width: "100%", maxWidth: 720 }}><ComposerCard typedText="" cursorVisible={false} showPlaceholder={true} sendBg={T.primary} sendScale={1} /></div></div></div></div></div></AbsoluteFill>);
};

function renderMarkdownInline(text: string) { const parts = text.split("**"); return parts.map((part, i) => i % 2 === 1 ? <strong key={i} style={{ fontWeight: 600 }}>{part}</strong> : <span key={i}>{part}</span>); }
function BlinkingCursor() { return <span style={{ display: "inline-block", width: 6, height: 14, backgroundColor: T.fg, verticalAlign: "middle", marginLeft: 1, opacity: 0.6 }} />; }
function ComposerCard({ typedText, cursorVisible, showPlaceholder, sendBg, sendScale }: { typedText: string; cursorVisible: boolean; showPlaceholder: boolean; sendBg: string; sendScale: number; }) { return <div style={{ width: "100%", borderRadius: 16, backgroundColor: T.composer, border: `1px solid ${T.border}`, padding: "13px 13px 9px", boxShadow: "0 5px 16px -10px rgba(0,0,0,0.28), 0 1px 3px -1px rgba(0,0,0,0.08)" }}><div style={{ position: "relative", padding: "0 4px 4px", minHeight: 27, fontSize: 15, lineHeight: 1.375, color: T.fg }}>{typedText.length > 0 ? <span>{typedText}{cursorVisible && <span style={{ display: "inline-block", width: 1.5, height: 17, backgroundColor: T.fg, verticalAlign: "text-bottom", marginLeft: 0.5, opacity: 0.75 }} />}</span> : showPlaceholder ? <span style={{ color: T.mutedFg }}>Envie uma mensagem…</span> : null}</div><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}><div style={{ width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg }}><PlusIcon /></div><div style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: sendBg, display: "flex", alignItems: "center", justifyContent: "center", color: T.primaryFg, transform: `scale(${sendScale})` }}><ArrowUpIcon /></div></div></div>; }
function UserBubble({ text, appearFrame, startFrame }: { text: string; appearFrame: number; startFrame: number }) { const o = interpolate(appearFrame, [startFrame, startFrame + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); const y = interpolate(appearFrame, [startFrame, startFrame + 10], [10, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); return <div style={{ display: "flex", justifyContent: "flex-end", opacity: o, transform: `translateY(${y}px)` }}><div style={{ maxWidth: "80%", minWidth: 0, borderRadius: 14, backgroundColor: T.userBubble, padding: "9px 13px", fontSize: "13.5px", lineHeight: 1.5, color: T.fg, opacity: 0.85, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{text}</div></div>; }
function WorkingInd() { return <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0" }}><div style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M7 12.5L10.5 16L17 9.5" stroke={T.primaryFg} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div><span style={{ fontSize: 14, color: T.mutedFg }}>Analisando…</span></div>; }
function ToolCardEl({ icon, name, label, labelDone, running, elapsed, args }: { icon: string; name: string; label: string; labelDone: string; running: boolean; elapsed: number; args: string | null; }) { return <div style={{ margin: "0", borderRadius: 6, backgroundColor: "rgba(244,244,242,0.55)", padding: "6px 8px", fontSize: 12 }}><div style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ fontSize: 11, opacity: 0.7 }}>{icon}</span><span style={{ color: T.fg, opacity: 0.7 }}>{running ? label : labelDone}</span><code style={{ fontSize: 10, color: T.fg, opacity: 0.35, fontFamily: M }}>{name}</code>{running && elapsed > 0 && <span style={{ fontSize: 10, color: T.fg, opacity: 0.35 }}>{elapsed}s</span>}<span style={{ marginLeft: "auto", display: "flex", alignItems: "center" }}>{running ? <span style={{ width: 12, height: 12, borderRadius: "50%", border: "2px solid rgba(27,27,25,0.2)", borderTopColor: "rgba(27,27,25,0.6)", display: "inline-block" }} /> : <CheckIconSmall />}</span></div>{!running && args && <div style={{ marginTop: 4, padding: "4px 6px", borderRadius: 4, backgroundColor: T.muted, fontSize: 11, fontFamily: M, color: T.fg, opacity: 0.55, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{args}</div>}</div>; }
function CollapsedSteps({ frame, startFrame }: { frame: number; startFrame: number }) { const o = interpolate(frame, [startFrame, startFrame + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); return <div style={{ opacity: o }}><div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 0", fontSize: 12, color: T.mutedFg }}><span>3 etapas concluídas</span><ChevronDownIcon /></div></div>; }
function TurnActionsC({ frame, startFrame }: { frame: number; startFrame: number }) { const o = interpolate(frame, [startFrame, startFrame + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); return <div style={{ display: "flex", alignItems: "center", gap: 4, paddingTop: 4, opacity: o }}><div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg }}><ThumbsUpIcon /></div><div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg }}><ThumbsDownIcon /></div><div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg }}><CopyIcon /></div><span style={{ marginLeft: 6, fontSize: 10, fontFamily: M, color: T.mutedFg, opacity: 0.6, textTransform: "uppercase", letterSpacing: "0.08em" }}>↑ 4.2K · ↓ 1.8K tokens</span></div>; }

const SESS = ["Quantos usuários fizer...", "Veja se o funil marketi...", "Remotion está instalado", "Listar pacotes no Picoclaw", "Webhook duplicando ree...", "Ferramentas do MCP GitH...", "Comparação de preço GL...", "Extrair design system Lov...", "Ferramentas do MCP do S...", "Uso da CLI do PostHog", "Acesso ao MCP do Skip"];

function RealSidebar({ opacity }: { opacity: number }) { return <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: SIDEBAR_W, backgroundColor: T.secondary, borderRight: `1px solid ${T.border}`, display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: F, opacity }}><div style={{ padding: "14px 16px 10px" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px 0 0" }}><div style={{ display: "flex", alignItems: "center", gap: 4 }}><SkipLogo /><span style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.02em", color: T.fg }}>Skip</span></div><CollapseIcon /></div><div style={{ marginTop: 8 }}><div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, fontSize: 14, color: T.fg }}><PlusIconSm /><span>Novo chat</span></div></div></div><div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}><div style={{ padding: "0 8px" }}>{[{ l: "Artefatos", i: Fd }, { l: "Skills", i: Sp }, { l: "Conectores", i: Lk }, { l: "Automações", i: Cl }, { l: "Memória", i: Ly }].map(n => <div key={n.l} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 12px", borderRadius: 8, fontSize: 14, color: T.fg, opacity: 0.8 }}><n.i /><span>{n.l}</span></div>)}</div><div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "8px 8px 0" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 12px" }}><span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em" }}>Conversas</span><SearchIcon /></div><div style={{ flex: 1, overflow: "hidden" }}>{SESS.map((s, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", borderRadius: 6, fontSize: 13, color: T.mutedFg, overflow: "hidden" }}><MsgIcon /><span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s}</span></div>)}</div></div></div><div style={{ borderTop: `1px solid ${T.border}`, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: T.fg }}><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", backgroundColor: T.success }} /><span style={{ fontWeight: 500, opacity: 0.9 }}>Cledisvaldo</span><span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, marginLeft: "auto" }}>ATIVO</span></div></div>; }

function ConnectorsSidebar() { return <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: SIDEBAR_W, backgroundColor: T.secondary, borderRight: `1px solid ${T.border}`, display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: F }}><div style={{ padding: "14px 16px 10px" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px 0 0" }}><div style={{ display: "flex", alignItems: "center", gap: 4 }}><SkipLogo /><span style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.02em", color: T.fg }}>Skip</span></div><CollapseIcon /></div><div style={{ marginTop: 8 }}><div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, fontSize: 14, color: T.fg }}><PlusIconSm /><span>Novo chat</span></div></div></div><div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}><div style={{ padding: "0 8px" }}>{[{ l: "Artefatos", i: Fd }, { l: "Skills", i: Sp }, { l: "Conectores", i: Lk }, { l: "Automações", i: Cl }, { l: "Memória", i: Ly }].map(n => <div key={n.l} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 12px", borderRadius: 8, fontSize: 14, color: T.fg, opacity: n.l === "Conectores" ? 1 : 0.7, backgroundColor: n.l === "Conectores" ? T.accent : "transparent", fontWeight: n.l === "Conectores" ? 500 : 400 }}><n.i /><span>{n.l}</span></div>)}</div><div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "8px 8px 0" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 12px" }}><span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em" }}>Conversas</span><SearchIcon /></div><div style={{ flex: 1, overflow: "hidden" }}>{SESS.map((s, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", borderRadius: 6, fontSize: 13, color: T.mutedFg, overflow: "hidden" }}><MsgIcon /><span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s}</span></div>)}</div></div></div><div style={{ borderTop: `1px solid ${T.border}`, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: T.fg }}><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", backgroundColor: T.success }} /><span style={{ fontWeight: 500, opacity: 0.9 }}>Cledisvaldo</span><span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, marginLeft: "auto" }}>ATIVO</span></div></div>; }

function PageSidebar(activeLabel: string) { return <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: SIDEBAR_W, backgroundColor: T.secondary, borderRight: `1px solid ${T.border}`, display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: F }}><div style={{ padding: "14px 16px 10px" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px 0 0" }}><div style={{ display: "flex", alignItems: "center", gap: 4 }}><SkipLogo /><span style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.02em", color: T.fg }}>Skip</span></div><CollapseIcon /></div><div style={{ marginTop: 8 }}><div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, fontSize: 14, color: T.fg }}><PlusIconSm /><span>Novo chat</span></div></div></div><div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}><div style={{ padding: "0 8px" }}>{[{ l: "Artefatos", i: Fd }, { l: "Skills", i: Sp }, { l: "Conectores", i: Lk }, { l: "Automações", i: Cl }, { l: "Memória", i: Ly }].map(n => <div key={n.l} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 12px", borderRadius: 8, fontSize: 14, color: T.fg, opacity: n.l === activeLabel ? 1 : 0.7, backgroundColor: n.l === activeLabel ? T.accent : "transparent", fontWeight: n.l === activeLabel ? 500 : 400 }}><n.i /><span>{n.l}</span></div>)}</div><div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "8px 8px 0" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 12px" }}><span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em" }}>Conversas</span><SearchIcon /></div><div style={{ flex: 1, overflow: "hidden" }}>{SESS.map((s, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", borderRadius: 6, fontSize: 13, color: T.mutedFg, overflow: "hidden" }}><MsgIcon /><span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s}</span></div>)}</div></div></div><div style={{ borderTop: `1px solid ${T.border}`, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: T.fg }}><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", backgroundColor: T.success }} /><span style={{ fontWeight: 500, opacity: 0.9 }}>Cledisvaldo</span><span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, marginLeft: "auto" }}>ATIVO</span></div></div>; }

function GitHubLogo() { return <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: "#1b1b19", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg></div>; }
function CalendarLogo() { return <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: "#f2f2f0", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1b1b19" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></div>; }
function SlackLogo() { return <div style={{ width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 15.5a2.5 2.5 0 0 0 2.5-2.5V7H5a2.5 2.5 0 0 0 0 5z" fill="#36C5F0"/><path d="M8.5 5a2.5 2.5 0 0 0 0 5H11V7.5A2.5 2.5 0 0 0 8.5 5z" fill="#2EB67D"/><path d="M8.5 19a2.5 2.5 0 0 0 2.5-2.5V14H8.5a2.5 2.5 0 0 0 0 5z" fill="#ECB22E"/><path d="M15.5 8.5a2.5 2.5 0 0 0-2.5 2.5v2.5h2.5a2.5 2.5 0 0 0 0-5z" fill="#E01E5A"/><path d="M19 8.5A2.5 2.5 0 0 0 16.5 11H14V8.5a2.5 2.5 0 0 0 5 0z" fill="#36C5F0"/><path d="M16.5 19a2.5 2.5 0 0 0 0-5H14v2.5a2.5 2.5 0 0 0 2.5 2.5z" fill="#2EB67D"/><path d="M15.5 16.5a2.5 2.5 0 0 0 0-5h-2.5v2.5a2.5 2.5 0 0 0 2.5 2.5z" fill="#ECB22E"/><path d="M9.5 13a2.5 2.5 0 1 1 5 0v5.5a2.5 2.5 0 0 1-5 0V13z" fill="#E01E5A"/></svg></div>; }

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

const MainSequence: React.FC<Props> = (props) => (
  <PropsProvider value={props}>
    <IntroTypewriter />
    <Sequence from={CHAT_START} durationInFrames={CHAT_LEN}><SkipSendMessage /></Sequence>
    <Sequence from={REWRITE_START} durationInFrames={REWRITE_END - REWRITE_START}><RewriterTypewriter /></Sequence>
    <Sequence from={REWRITE_END} durationInFrames={CONNECTORS_LEN}><ConnectorsScene /></Sequence>
    <Sequence from={SKILLS_START} durationInFrames={PAGE_LEN}><SkillsPage /></Sequence>
    <Sequence from={ARTIFACTS_START} durationInFrames={PAGE_LEN}><ArtifactsPage /></Sequence>
    <Sequence from={AUTOMATIONS_START} durationInFrames={PAGE_LEN}><AutomationsPage /></Sequence>
    <Sequence from={MEMORY_START} durationInFrames={PAGE_LEN}><MemoryPage /></Sequence>
  </PropsProvider>
);

const SkillsPage: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const activeSkills = [{ name: "posthog-analysis", desc: "Queries HogQL e análise de funis, retenção e eventos", enabled: true },{ name: "competitor-changelog", desc: "Monitora RSS/API de concorrentes e deduplica por URL", enabled: true },{ name: "daily-report", desc: "Gera relatório diário com métricas e insights do dia", enabled: true }];
  const librarySkills = [{ name: "vsl-analyzer", registry: "GitHub", summary: "Analisa scripts de VSL com métricas de persuasão" },{ name: "frontend-design", registry: "skills.sh", summary: "Gera landing pages e componentes React/Tailwind" }];
  return (<AbsoluteFill style={{ backgroundColor: T.bg, fontFamily: F }}>{PageSidebar("Skills")}<div style={{ position: "absolute", left: SIDEBAR_W, top: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", opacity: fadeIn, transform: `translateX(${interpolate(frame, [0, 12], [30, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}><div style={{ padding: "28px 40px 16px" }}><h1 style={{ fontSize: 24, fontWeight: 600, color: T.fg, margin: 0 }}>Skills</h1><p style={{ fontSize: 13, color: T.mutedFg, marginTop: 4 }}>Instruções reutilizáveis que o agente aplica quando a tarefa pede.</p></div><div style={{ display: "flex", gap: 4, padding: "0 40px 12px", borderBottom: `1px solid ${T.border}`, margin: "0 40px" }}><div style={{ padding: "6px 14px", fontSize: 13, fontWeight: 500, borderRadius: 6, backgroundColor: T.muted, color: T.fg }}>Skills</div><div style={{ padding: "6px 14px", fontSize: 13, color: T.mutedFg }}>Ferramentas</div></div><div style={{ flex: 1, overflow: "auto", padding: "0 40px" }}><div style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Ativas</div><div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{activeSkills.map((s, i) => (<div key={s.name} style={{ opacity: interpolate(frame, [10 + i * 8, 16 + i * 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), transform: `translateY(${interpolate(frame, [10 + i * 8, 16 + i * 8], [8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`, borderRadius: 12, border: `1px solid ${T.border}`, backgroundColor: T.card, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 36, height: 36, borderRadius: 9, border: `1px solid ${T.border}`, backgroundColor: T.muted, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 16 }}>✨</div><div style={{ minWidth: 0, flex: 1 }}><div style={{ fontSize: 14, fontWeight: 500, color: T.fg }}>{s.name}</div><div style={{ fontSize: 12, color: T.mutedFg, marginTop: 1 }}>{s.desc}</div></div><div style={{ flexShrink: 0, width: 36, height: 22, borderRadius: 11, backgroundColor: T.primary, position: "relative" }}><div style={{ position: "absolute", top: 2, right: 2, width: 18, height: 18, borderRadius: "50%", backgroundColor: "#fff" }} /></div></div>))}</div><div style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em", marginTop: 24, marginBottom: 10 }}>Biblioteca</div><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>{librarySkills.map((item, i) => (<div key={item.name} style={{ opacity: interpolate(frame, [30 + i * 10, 38 + i * 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), borderRadius: 12, border: `1px solid ${T.border}`, backgroundColor: T.card, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 36, height: 36, borderRadius: 9, border: `1px solid ${T.border}`, backgroundColor: T.muted, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 16 }}>✨</div><div style={{ minWidth: 0, flex: 1 }}><div style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ fontSize: 14, fontWeight: 500, color: T.fg }}>{item.name}</span><span style={{ fontSize: 10, fontFamily: M, color: T.mutedFg, padding: "1px 5px", borderRadius: 4, border: `1px solid ${T.border}`, flexShrink: 0 }}>{item.registry}</span></div><p style={{ fontSize: 12, color: T.mutedFg, marginTop: 2 }}>{item.summary}</p></div><div style={{ flexShrink: 0, padding: "6px 12px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 13, color: T.fg, whiteSpace: "nowrap" }}>Instalar</div></div>))}</div><div style={{ marginTop: 16, padding: "8px 0", borderTop: `1px solid ${T.border}` }}><div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em" }}><span style={{ fontSize: 12 }}>▸</span> Instalação no boot</div></div></div></div></AbsoluteFill>);
};

const ArtifactsPage: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const items = [{ kind: "image", name: "dashboard-preview.png", ext: "PNG", size: "245 KB" },{ kind: "document", name: "relatorio-semanal.pdf", ext: "PDF", size: "1.2 MB" },{ kind: "document", name: "automacao-email.js", ext: "JS", size: "4.8 KB" },{ kind: "link", name: "github.com/Curling-AI/seucaranguejo", domain: "github.com" },{ kind: "image", name: "hero-banner.png", ext: "PNG", size: "890 KB" }];
  return (<AbsoluteFill style={{ backgroundColor: T.bg, fontFamily: F }}>{PageSidebar("Artefatos")}<div style={{ position: "absolute", left: SIDEBAR_W, top: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", opacity: fadeIn, transform: `translateX(${interpolate(frame, [0, 12], [30, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}><div style={{ padding: "28px 40px 16px" }}><h1 style={{ fontSize: 24, fontWeight: 600, color: T.fg, margin: 0 }}>Artefatos</h1><p style={{ fontSize: 13, color: T.mutedFg, marginTop: 4 }}>Tudo que você e o agente criaram ou anexaram — imagens, documentos e links, em um só lugar.</p></div><div style={{ display: "flex", gap: 8, padding: "0 40px 12px", alignItems: "center" }}><div style={{ flex: 1, position: "relative" }}><div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.mutedFg, fontSize: 14 }}>🔍</div><input disabled placeholder="Buscar artefatos..." style={{ width: "100%", padding: "8px 12px 8px 36px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 13, backgroundColor: T.card, color: T.fg, outline: "none" }} /></div><div style={{ display: "flex", borderRadius: 6, border: `1px solid ${T.border}`, overflow: "hidden" }}><div style={{ width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: T.accent, color: T.fg, fontSize: 14 }}>☰</div><div style={{ width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg, fontSize: 14 }}>⊞</div></div></div><div style={{ display: "flex", gap: 8, padding: "0 40px 14px" }}>{["Todos","Imagens","Documentos","Links"].map((f, i) => (<div key={f} style={{ padding: "6px 16px", borderRadius: 20, fontSize: 13, fontWeight: i === 0 ? 500 : 400, backgroundColor: i === 0 ? T.primary : T.card, color: i === 0 ? T.primaryFg : T.mutedFg, border: i === 0 ? "none" : `1px solid ${T.border}` }}>{f}</div>))}</div><div style={{ flex: 1, overflow: "hidden", padding: "0 40px" }}>{items.map((it, i) => (<div key={i} style={{ opacity: interpolate(frame, [8 + i * 5, 14 + i * 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), display: "flex", alignItems: "center", gap: 12, padding: "10px 8px", borderBottom: `1px solid ${T.border}` }}><div style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: T.muted, border: `1px solid ${it.kind === "link" ? T.border : "transparent"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 16 }}>{it.kind === "image" ? "🖼️" : it.kind === "link" ? "🔗" : "📄"}</div><div style={{ minWidth: 0, flex: 1 }}><div style={{ fontSize: 14, fontWeight: 500, color: T.fg }}>{it.name}</div><div style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em", marginTop: 2 }}>{it.kind === "link" ? it.domain : `${it.ext} · ${it.size}`}</div></div><span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em", flexShrink: 0 }}>{it.kind === "image" ? "Imagem" : it.kind === "link" ? "Link" : "Documento"}</span>{it.kind === "link" && <span style={{ fontSize: 14, color: T.mutedFg }}>↗</span>}</div>))}</div></div></AbsoluteFill>);
};

const AutomationsPage: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const autos = [{ name: "Resumo da manhã", desc: "Toda manhã às 8h, resume e-mails não lidos, reuniões do dia e pendências", conns: ["slack","telegram"], active: true, cron: "0 8 * * *" },{ name: "Lembrete de revisão de PR", desc: "Quando um webhook do GitHub avisar de PR parado há 2h, envia lembrete", conns: ["github","slack"], active: true },{ name: "Fechamento do dia", desc: "Toda noite às 19h, resume o que foi concluído e prepara lista de tarefas", conns: ["telegram"], active: true, cron: "0 19 * * 1-5" }];
  return (<AbsoluteFill style={{ backgroundColor: T.bg, fontFamily: F }}>{PageSidebar("Automações")}<div style={{ position: "absolute", left: SIDEBAR_W, top: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", opacity: fadeIn, transform: `translateX(${interpolate(frame, [0, 12], [30, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}><div style={{ padding: "28px 40px 16px" }}><h1 style={{ fontSize: 24, fontWeight: 600, color: T.fg, margin: 0 }}>Automações</h1><p style={{ fontSize: 13, color: T.mutedFg, marginTop: 4 }}>Fluxos que rodam em horários agendados ou reagem a eventos externos via webhooks.</p></div><div style={{ display: "flex", gap: 4, padding: "0 40px 16px" }}>{["Produtividade","Crescimento"].map((t, i) => (<div key={t} style={{ padding: "6px 14px", borderRadius: 6, fontSize: 13, backgroundColor: i === 0 ? T.muted : "transparent", color: i === 0 ? T.fg : T.mutedFg, fontWeight: i === 0 ? 500 : 400 }}>{t}</div>))}</div><div style={{ flex: 1, overflow: "auto", padding: "0 40px" }}>{autos.map((a, i) => (<div key={a.name} style={{ opacity: interpolate(frame, [8 + i * 7, 14 + i * 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), transform: `translateY(${interpolate(frame, [8 + i * 7, 14 + i * 7], [8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`, borderRadius: 12, border: `1px solid ${T.border}`, backgroundColor: T.card, padding: "14px 16px", marginBottom: 10 }}><div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}><div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: T.muted, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 14 }}>🕐</div><div style={{ minWidth: 0, flex: 1 }}><div style={{ fontSize: 14, fontWeight: 500, color: T.fg }}>{a.name}</div><p style={{ fontSize: 12, color: T.mutedFg, marginTop: 2, lineHeight: 1.4 }}>{a.desc}</p><div style={{ display: "flex", gap: 4, marginTop: 8, alignItems: "center", flexWrap: "wrap" }}>{a.conns.map(c => (<span key={c} style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, padding: "2px 6px", borderRadius: 4, backgroundColor: T.accent }}>{c}</span>))}{a.cron && (<span style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, padding: "2px 6px", borderRadius: 4, backgroundColor: T.accent }}>{a.cron}</span>)}</div></div><div style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}><div style={{ width: 36, height: 22, borderRadius: 11, backgroundColor: a.active ? T.primary : T.border, position: "relative" }}><div style={{ position: "absolute", top: 2, right: 2, width: 18, height: 18, borderRadius: "50%", backgroundColor: "#fff" }} /></div><div style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: T.muted, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>▶</div></div></div></div>))}</div></div></AbsoluteFill>);
};

const MemoryPage: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (<AbsoluteFill style={{ backgroundColor: T.bg, fontFamily: F }}>{PageSidebar("Memória")}<div style={{ position: "absolute", left: SIDEBAR_W, top: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", opacity: fadeIn, transform: `translateX(${interpolate(frame, [0, 12], [30, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}><div style={{ padding: "28px 40px 16px" }}><h1 style={{ fontSize: 24, fontWeight: 600, color: T.fg, margin: 0 }}>Memória</h1><p style={{ fontSize: 13, color: T.mutedFg, marginTop: 4 }}>O que o agente aprendeu sobre você e seus projetos para personalizar as respostas.</p></div><div style={{ display: "flex", gap: 8, padding: "0 40px 16px", alignItems: "center" }}><div style={{ flex: 1, position: "relative" }}><div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.mutedFg, fontSize: 14 }}>🔍</div><input disabled placeholder="Buscar na memória..." style={{ width: "100%", padding: "8px 12px 8px 36px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 13, backgroundColor: T.card, color: T.fg, outline: "none" }} /></div><div style={{ padding: "8px 14px", borderRadius: 8, backgroundColor: T.primary, color: T.primaryFg, fontSize: 13, fontWeight: 500, display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}><span>+</span>Nova seção</div></div><div style={{ flex: 1, overflow: "auto", padding: "0 40px" }}><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 22 }}><div style={{ opacity: interpolate(frame, [10, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), borderRadius: 12, border: `1px solid ${T.border}`, backgroundColor: T.card }}><div style={{ padding: "12px 16px", borderBottom: `1px solid ${T.border}` }}><div style={{ fontSize: 14, fontWeight: 600, color: T.fg }}>Sobre você (aprendido)</div><div style={{ fontSize: 12, color: T.mutedFg, marginTop: 2 }}>Fatos que o agente aprendeu sobre você</div></div><div style={{ padding: "12px 16px", fontSize: "13.5px", lineHeight: 1.65, color: T.fg, opacity: 0.85 }}><div style={{ marginBottom: 4 }}><strong style={{ fontWeight: 600 }}>## User</strong></div><div>Sou Giampaolo Lepore, CEO da Adapta (adapta.org).</div></div></div><div style={{ opacity: interpolate(frame, [14, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), borderRadius: 12, border: `1px solid ${T.border}`, backgroundColor: T.card }}><div style={{ padding: "12px 16px", borderBottom: `1px solid ${T.border}` }}><div style={{ fontSize: 14, fontWeight: 600, color: T.fg }}>Persona (aprendida)</div><div style={{ fontSize: 12, color: T.mutedFg, marginTop: 2 }}>Ajustes de comportamento do agente</div></div><div style={{ padding: "12px 16px", fontSize: "13.5px", lineHeight: 1.65, color: T.fg, opacity: 0.85 }}><div style={{ marginBottom: 4 }}><strong style={{ fontWeight: 600 }}>## Soul</strong></div><div>Tom caloroso e direto. Valoriza eficácia.</div></div></div></div><div style={{ fontSize: "10.5px", fontFamily: M, color: T.mutedFg, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Memória de trabalho · 3</div>{[{ title: "Hermes — Webhook & Notificações Slack", content: "Projeto Skip ID: 38537\nHostname: hermes/skip\nsales_webhook.js — só salva no banco\non_sale_create.js — POST pro webhook do picoclaw" },{ title: "DayList — Regra de Ouro", content: "SEMPRE usar browser/web para adicionar tarefas\nLogin: giam@usecurling.com\nFluxo: open → login → navegar dia → snapshot" },{ title: "Correção: Receita Aprovada", content: "status = approved já exclui reembolsos\nNÃO subtrair reembolsos do aprovado\nReembolsos = métrica de fluxo de caixa" }].map((sec, i) => (<div key={i} style={{ opacity: interpolate(frame, [22 + i * 8, 28 + i * 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), transform: `translateY(${interpolate(frame, [22 + i * 8, 28 + i * 8], [8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`, borderRadius: 12, border: `1px solid ${T.border}`, backgroundColor: T.card, marginBottom: 12 }}><div style={{ padding: "10px 16px", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}><h2 style={{ fontSize: 14, fontWeight: 600, color: T.fg, margin: 0, flex: 1 }}>{sec.title}</h2><div style={{ display: "flex", gap: 4, flexShrink: 0 }}><div style={{ width: 28, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg, fontSize: 14 }}>✏️</div><div style={{ width: 28, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: T.mutedFg, fontSize: 14 }}>🗑️</div></div></div><div style={{ padding: "12px 16px", fontSize: "13.5px", lineHeight: 1.65, color: T.fg, opacity: 0.85, whiteSpace: "pre-wrap" }}>{sec.content}</div></div>))}</div></div></AbsoluteFill>);
};