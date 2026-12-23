// The stage keeps its own banknote green in both themes; everything below it
// uses the owner's theme.
export const CSS = `
  * { box-sizing: border-box; }
  .pm-root {
    height: 100dvh; display: grid; grid-template-rows: minmax(0, 1fr) auto;
    color: var(--text); background: var(--bg); font-family: var(--font);
    font-size: 15px; line-height: 1.45;
  }
  .pm-stage { position: relative; min-height: 0; overflow: hidden; background: #1c6450; container-type: size; }
  .pm-headline {
    position: absolute; inset: clamp(14px, 5cqh, 44px) 16px auto; margin: 0;
    color: #fff3dc; text-align: center; text-wrap: balance; pointer-events: none;
    font-family: ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", var(--font);
    font-size: clamp(24px, min(7cqw, 9cqh), 52px); font-weight: 800; line-height: 1.08; letter-spacing: -0.015em;
  }
  .pm-cat {
    position: absolute; inset: clamp(40px, 13cqh, 110px) 0 0; width: 100%; padding: 0; border: 0;
    background: none; cursor: pointer; -webkit-tap-highlight-color: transparent;
  }
  .pm-cat:focus-visible { outline: 3px solid #fff3dc; outline-offset: -8px; border-radius: 16px; }
  .pm-cat canvas { display: block; width: 100%; height: 100%; }
  .pm-nocat { position: absolute; inset: 45% 24px auto; margin: 0; text-align: center; color: #fff3dc; }

  .pm-panel {
    width: min(100%, 600px); min-height: 150px; margin: 0 auto;
    padding: 18px 16px max(18px, env(safe-area-inset-bottom));
    display: flex; flex-direction: column; justify-content: center; gap: 10px; text-align: center;
  }
  .pm-panel p { margin: 0; text-wrap: pretty; overflow-wrap: anywhere; }
  .pm-panel .pm-note { color: var(--muted); font-size: 13px; }
  .pm-form { display: grid; gap: 12px; }
  .pm-amounts { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; margin: 0; padding: 0; border: 0; }
  .pm-amounts legend { padding: 0; margin: 0 auto 8px; }
  .pm-amount {
    position: relative; display: grid; place-items: center; min-height: 48px; border-radius: 12px; cursor: pointer;
    border: 1px solid var(--border); font-size: 17px; font-variant-numeric: tabular-nums;
  }
  .pm-amount input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
  .pm-amount:has(:checked) { background: var(--sel-fill, var(--surface-2)); border-color: var(--text); font-weight: 700; }
  .pm-pay, .pm-button {
    min-height: 44px; padding: 10px 18px; border-radius: 12px; cursor: pointer; font: inherit; font-weight: 700;
    border: 1px solid var(--btn-edge, var(--border)); background: var(--btn-fill, var(--surface-2)); color: var(--text);
  }
  .pm-button { align-self: center; }
  .pm-link {
    align-self: center; min-height: 44px; padding: 0 8px; border: 0; background: none; cursor: pointer;
    color: inherit; font: inherit; text-decoration: underline; text-underline-offset: 2px;
  }
  .pm-button:hover { background: var(--btn-fill-hover, var(--surface)); }
  .pm-pay { min-height: 50px; font-size: 17px; border-color: transparent; background: var(--strong-fill, var(--text)); color: var(--strong-fg, var(--bg)); }
  .pm-amount:has(:focus-visible), .pm-pay:focus-visible, .pm-button:focus-visible, .pm-link:focus-visible {
    outline: 2px solid var(--focus-edge, var(--accent)); outline-offset: 2px;
  }

  .pm-busy { display: flex; align-items: center; justify-content: center; gap: 10px; }
  .pm-spinner {
    flex: none; width: 18px; height: 18px; border-radius: 50%;
    border: 2px solid var(--border); border-top-color: var(--accent);
  }
  @media (prefers-reduced-motion: no-preference) {
    .pm-spinner { animation: pm-spin 0.9s linear infinite; }
  }
  @keyframes pm-spin { to { rotate: 1turn; } }
  @media (max-height: 460px) {
    .pm-panel { min-height: 0; padding-block: 10px; gap: 6px; }
  }
`
