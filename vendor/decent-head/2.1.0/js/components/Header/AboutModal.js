import { config } from '../../config.js';
import { wallet, loadEthers } from '../../wallet.js';
import { escapeHTML as esc, safeURL, modalStyles, bindModalClose } from '../../ui.js';
import { aboutSteps, aboutLinks, supporterMode, artSources, walletParts } from '../../about.js';

const root = new URL('../../../', import.meta.url).href;
const BUY_STEPS = ['Check', 'Approve', 'Confirm', 'Receipt'];
const aboutStyles = `
  dialog.about { width:min(660px,calc(100vw - 24px)); }
  section[data-view] { border:0; padding:0; margin:0; background:none; }
  a { color:var(--dh-text,#eef8ff); text-decoration:none; }
  .about-heading { gap:14px; }
  .about-heading h2 { flex:1; min-width:0; overflow-wrap:anywhere; }
  .heading-tools { display:flex; align-items:center; gap:12px; flex:none; }
  .about-token { position:relative; display:grid; place-items:center; width:64px; height:64px; padding:0; flex:none; border-radius:16px;
    border:1px solid color-mix(in srgb,var(--dh-accent,#80edd2) 75%,transparent); background:var(--dh-bg-2,#192c40); perspective:600px;
    animation:token-glow 4.8s ease-in-out infinite; transition:transform .2s ease; }
  button.about-token:hover { transform:translateY(-2px) scale(1.04); }
  .token-faces { --flip:0deg; position:absolute; inset:3px; border-radius:12px; transform:rotateY(var(--flip)); transform-style:preserve-3d; transition:transform .36s ease; }
  .token-face { position:absolute; inset:0; display:grid; place-items:center; overflow:hidden; border-radius:inherit; backface-visibility:hidden; background:#0d171f; color:var(--dh-accent,#80edd2); font-size:24px; }
  .token-face img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; }
  .token-face + .token-face { transform:rotateY(180deg); }
  .has-back:hover .token-faces, .has-back:focus-visible .token-faces { animation:flip-wiggle .7s ease-in-out; }
  .flip-hint { position:absolute; right:-7px; bottom:-7px; z-index:2; display:grid; place-items:center; width:24px; height:24px; border-radius:50%;
    border:1px solid #8ad3b1; background:#081810e6; color:#b7ffda; font:700 14px/1 system-ui; box-shadow:0 0 8px #64efac66; pointer-events:none; transition:transform .36s ease; }
  [aria-pressed=true] .token-faces { --flip:180deg; }
  [aria-pressed=true] .flip-hint { transform:rotate(180deg); }
  .is-loading .token-face, .token-face .glyph { animation:shimmer 1.6s ease-in-out infinite; }
  .is-unavailable .token-faces { filter:grayscale(.7) brightness(.8); }
  .about-token.is-soon { border-style:dashed; background:linear-gradient(120deg,#ffffff05 30%,color-mix(in srgb,var(--dh-accent,#80edd2) 16%,transparent) 50%,#ffffff05 70%) 0 0/300% 100%;
    color:var(--dh-accent,#80edd2); animation:soon-sheen 6s ease-in-out infinite; align-content:center; gap:0; }
  .about-token.is-soon span { font-size:22px; line-height:1; } .about-token.is-soon small { font:700 9px/1.2 system-ui; letter-spacing:.14em; text-transform:uppercase; color:var(--dh-muted,#bdd0e4); }
  .about-hero { display:block; width:min(240px,60%); margin:4px auto 8px; border-radius:18px; animation:float 7s ease-in-out infinite; }
  .about-summary { font-size:16px; line-height:1.6; margin:4px 0 14px; }
  .support-call { display:flex; align-items:center; flex-wrap:wrap; gap:8px 10px; margin:0 0 26px; padding:10px 14px; border-radius:14px;
    background:color-mix(in srgb,var(--dh-accent,#80edd2) 9%,transparent); border:1px solid color-mix(in srgb,var(--dh-accent,#80edd2) 32%,transparent); }
  .support-call .pulse { display:grid; place-items:center; width:26px; height:26px; border-radius:50%; background:color-mix(in srgb,var(--dh-accent,#80edd2) 22%,transparent); animation:pulse 2.8s ease-in-out infinite; }
  .support-call.is-soon { border-style:dashed; background:#ffffff05; }
  .support-call [data-call-price] { color:var(--dh-accent,#80edd2); font-weight:700; }
  .kicker { display:block; margin:0 0 12px; font:700 11px/1.3 system-ui; letter-spacing:.16em; text-transform:uppercase; color:var(--dh-muted,#bdd0e4); }
  .about-steps { list-style:none; margin:0 0 26px; padding:0; display:grid; grid-template-columns:repeat(var(--cols,3),minmax(0,1fr)); gap:14px; }
  .about-steps li { position:relative; padding:18px 12px 14px; border-radius:18px; text-align:center; background:#ffffff06; border:1px solid #ffffff14; animation:rise .55s ease both; animation-delay:calc(var(--i) * 90ms); }
  .step-num { position:absolute; top:8px; left:11px; font:700 11px/1 ui-monospace,Menlo,monospace; color:var(--dh-muted,#bdd0e4); }
  .step-icon { display:grid; place-items:center; width:56px; height:56px; margin:0 auto 10px; border-radius:50%; font-size:28px;
    background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--dh-accent,#80edd2) 32%,transparent),color-mix(in srgb,var(--dh-accent-2,#8d7cf7) 14%,transparent) 70%);
    animation:float 5.5s ease-in-out infinite; animation-delay:calc(var(--i) * -1.3s); }
  .step-icon img { width:40px; height:40px; object-fit:contain; border-radius:10px; }
  .about-steps strong { display:block; font-size:14px; } .about-steps p { margin:6px 0 0; font-size:13px; color:var(--dh-muted,#bdd0e4); }
  .info { display:inline-grid; place-items:center; width:24px; height:24px; padding:0; margin-left:2px; border-radius:50%; border:1px solid #ffffff33; background:#ffffff0a; font-size:13px; line-height:1; vertical-align:middle; }
  .info-pop { position:absolute; z-index:5; left:8px; right:8px; top:calc(100% - 6px); padding:12px 14px; border-radius:12px; text-align:left; font-size:13px;
    background:var(--dh-bg-2,#192c40); border:1px solid color-mix(in srgb,var(--dh-accent,#80edd2) 45%,transparent); box-shadow:0 12px 40px #000a; }
  .about-links { display:flex; flex-wrap:wrap; gap:10px; margin:0 0 18px; }
  .about-links a, a.chip { display:inline-flex; align-items:center; gap:7px; min-height:38px; padding:7px 14px; border-radius:999px; font-weight:650; color:var(--dh-text,#eef8ff);
    background:color-mix(in srgb,var(--dh-accent,#80edd2) 13%,transparent); border:1px solid color-mix(in srgb,var(--dh-accent,#80edd2) 70%,transparent); text-decoration:none; }
  .about-links a:hover, .about-links a:focus-visible, a.chip:hover, a.chip:focus-visible { background:var(--dh-accent,#80edd2); color:var(--dh-bg-1,#0b1424); }
  .about-links.related a { border-color:color-mix(in srgb,var(--dh-accent-2,#8d7cf7) 75%,transparent); background:color-mix(in srgb,var(--dh-accent-2,#8d7cf7) 14%,transparent); }
  .about-links.related a:hover, .about-links.related a:focus-visible { background:var(--dh-accent-2,#8d7cf7); color:#fff; }
  .about-foot { text-align:center; margin-top:22px; }
  .back { border:0; background:none; padding:6px 0; color:var(--dh-accent,#80edd2); font-weight:700; }
  .support-card { display:grid; grid-template-columns:minmax(0,220px) 1fr; gap:22px; align-items:start; margin-top:8px; }
  .support-art { position:relative; width:100%; aspect-ratio:1; padding:0; border-radius:18px; border:1px solid #ffffff22; background:#0d171f; perspective:900px; }
  .support-art .token-faces { inset:0; border-radius:18px; } .support-art .flip-hint { right:auto; left:50%; bottom:8px; margin-left:-14px; width:28px; height:28px; font-size:16px; }
  button.support-art { cursor:pointer; } button.support-art:hover .token-faces { animation:flip-wiggle .7s ease-in-out; }
  .support-meta h3 { font-size:20px; margin:2px 0 4px; } .support-meta .kicker { margin:0; }
  .maker { display:flex; align-items:center; flex-wrap:wrap; gap:4px; margin:4px 0 12px; color:var(--dh-muted,#bdd0e4); font-size:13px; }
  .breathe { display:inline-flex; gap:1px; vertical-align:middle; } .breathe img { width:14px; height:14px; }
  .price-line { position:relative; display:flex; align-items:center; flex-wrap:wrap; gap:6px 10px; margin:0 0 14px; }
  .price-line strong { font-size:22px; color:var(--dh-accent,#80edd2); } .price-line span { color:var(--dh-muted,#bdd0e4); font-size:13px; }
  .buy { width:100%; min-height:48px; font-weight:800; font-size:16px; border-radius:14px; border:0; color:var(--dh-bg-1,#0b1424);
    background:linear-gradient(120deg,var(--dh-accent,#80edd2),color-mix(in srgb,var(--dh-accent,#80edd2) 55%,var(--dh-accent-2,#8d7cf7))); box-shadow:0 8px 28px color-mix(in srgb,var(--dh-accent,#80edd2) 30%,transparent); }
  .buy:not(:disabled):hover { filter:brightness(1.08); }
  .buy-steps { display:flex; padding:0; margin:16px 0 8px; gap:6px; list-style:none; }
  .buy-steps li { flex:1; padding-top:6px; border-top:3px solid #ffffff22; color:var(--dh-muted,#bdd0e4); font:600 12px system-ui; text-align:center; transition:color .3s,border-color .3s; }
  .buy-steps [data-done] { color:var(--dh-text,#eef8ff); border-color:color-mix(in srgb,var(--dh-accent,#80edd2) 55%,transparent); }
  .buy-steps [aria-current=step] { color:#ffe09f; border-color:currentColor; }
  [data-busy=true] .buy-steps [aria-current=step] { animation:pulse 1.6s ease-in-out infinite; }
  .support-status { min-height:1.5em; font-size:14px; } .support-status a { color:var(--dh-accent,#80edd2); font-weight:700; }
  .support-links { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; } .support-links a.chip { min-height:32px; padding:5px 12px; font-size:13px; }
  .paypal { margin-top:16px; padding-top:12px; border-top:1px solid #ffffff14; }
  @keyframes token-glow { 50% { box-shadow:0 0 18px color-mix(in srgb,var(--dh-accent,#80edd2) 45%,transparent); } }
  @keyframes flip-wiggle { 0%,100% { transform:rotateY(var(--flip)); } 20% { transform:rotateY(calc(var(--flip) - 16deg)) rotateZ(-2deg); } 50% { transform:rotateY(calc(var(--flip) + 12deg)) rotateZ(1.5deg); } 80% { transform:rotateY(calc(var(--flip) - 5deg)); } }
  @keyframes float { 50% { transform:translateY(-5px); } }
  @keyframes rise { from { opacity:0; transform:translateY(10px); } }
  @keyframes pulse { 50% { opacity:.55; } }
  @keyframes shimmer { 50% { opacity:.45; } }
  @keyframes soon-sheen { 0%,100% { background-position:100% 0; } 50% { background-position:0 0; } }
  @media(max-width:600px) { .support-card { grid-template-columns:1fr; } .support-art { width:min(240px,100%); justify-self:center; } .about-token { width:56px; height:56px; } .about-steps[data-cols='3'] { grid-template-columns:repeat(2,minmax(0,1fr)); } }
  @media(prefers-reduced-motion:reduce) { *, *::before { animation:none !important; transition:none !important; } }
`;

function art(url, alt) {
  const sources = artSources(url), img = document.createElement('img');
  img.alt = alt; img.referrerPolicy = 'no-referrer'; img.decoding = 'async';
  const next = () => { if (sources.length) img.src = sources.shift(); else img.remove(); };
  img.onerror = next; next();
  return img;
}
function faces(target, info) {
  const wrap = target.querySelector('.token-faces');
  const face = (url, label) => {
    const span = document.createElement('span'), glyph = document.createElement('span');
    span.className = 'token-face'; glyph.className = 'glyph'; glyph.textContent = '◈'; glyph.setAttribute('aria-hidden', 'true');
    span.append(glyph);
    if (url) {
      const img = art(url, label);
      img.addEventListener('load', () => glyph.remove(), { once: true });
      span.append(img);
    }
    return span;
  };
  wrap.replaceChildren(face(info.art?.front, `${info.name} · front`));
  target.querySelector('.flip-hint')?.remove();
  target.classList.toggle('has-back', !!info.art?.back);
  if (info.art?.back) {
    wrap.append(face(info.art.back, `${info.name} · back`));
    const hint = document.createElement('span');
    hint.className = 'flip-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = '↻';
    target.append(hint);
  }
}
function walletHTML(address, ensName) {
  const parts = walletParts(address, ensName);
  if (!parts) return '';
  if (parts.name) return esc(parts.name);
  const icon = `<picture><source media="(prefers-reduced-motion: reduce)" srcset="${root}img/Ens_Eth_Breathe-still.png"><img src="${root}img/Ens_Eth_Breathe.png" alt=""></picture>`;
  return `<span title="${esc(parts.address)}" aria-label="${esc(parts.address)}">${esc(parts.head)}<span class="breathe" aria-hidden="true">${icon.repeat(4)}</span>${esc(parts.tail)}</span>`;
}
const chip = (link, rel = 'noopener noreferrer') =>
  `<a href="${esc(link.url)}" target="_blank" rel="${rel}">${link.icon ? `<span aria-hidden="true">${esc(link.icon)}</span>` : ''}${esc(link.label)} <span aria-hidden="true">↗</span></a>`;

export class AboutModal extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); this.generation = 0; }
  connectedCallback() { this.render(); }
  get dialog() { return this.shadowRoot.querySelector('dialog'); }
  open() { this.view('about'); if (!this.dialog.open) this.dialog.showModal(); void this.loadSupporter(); }
  close() { this.dialog.close(); }
  // Opens the purchase panel; `buy: true` starts the one-press purchase at once.
  async openSupport({ buy = false } = {}) {
    if (!this.dialog.open) this.dialog.showModal();
    if (this.mode === 'soon') { this.view('about'); return; }
    this.view('support');
    const info = await this.loadSupporter();
    if (buy && info?.available) await this.buy();
  }
  render() {
    const about = config.about || {}, cfg = config.supporterDnft, name = config.appName;
    const mode = supporterMode(cfg), steps = aboutSteps(about);
    const links = aboutLinks(config.links), related = aboutLinks(config.relatedDapps), track = safeURL(cfg?.trackUrl);
    this.generation++; this.mode = mode; this.info = null; this.loading = null; this.busy = false;
    const token = mode === 'soon'
      ? `<div class="about-token is-soon" role="img" aria-label="Supporter token coming soon" title="Supporter token coming soon"><span aria-hidden="true">✦</span><small aria-hidden="true">soon</small></div>`
      : `<button class="about-token is-loading" type="button" data-token aria-label="Support ${esc(name)}: open its Supporter token" title="Support ${esc(name)}"><span class="token-faces"><span class="token-face">◈</span></span></button>`;
    const call = mode === 'soon'
      ? `<p class="support-call is-soon"><span class="pulse" aria-hidden="true">✦</span><span>Supporter token coming soon.</span>${track ? `<a class="chip" href="${esc(track)}" target="_blank" rel="noopener noreferrer">Follow along <span aria-hidden="true">↗</span></a>` : ''}</p>`
      : `<p class="support-call"><span class="pulse" aria-hidden="true">☝</span><span>Tap the token above to support ${esc(name)}.</span><span data-call-price></span></p>`;
    this.shadowRoot.innerHTML = `<style>${modalStyles}${aboutStyles}</style><dialog class="about" aria-labelledby="about-title">
      <div class="modal-heading about-heading"><h2 id="about-title"><span aria-hidden="true">${esc(about.icon || '✦')}</span> ${esc(about.title || `About ${name}`)}</h2>
        <div class="heading-tools">${token}<button class="modal-close" data-close type="button" aria-label="Close" title="Close (Esc)">&#215;</button></div></div>
      <div data-view="about">
        ${safeURL(about.image) ? `<img class="about-hero" src="${esc(safeURL(about.image))}" alt="">` : ''}
        <p class="about-summary">${esc(about.summary)}</p>
        ${call}
        ${steps.length ? `<span class="kicker">${esc(about.stepsTitle || 'How it works')}</span><ol class="about-steps" data-cols="${steps.length === 4 ? 2 : Math.min(steps.length, 3)}" style="--cols:${steps.length === 4 ? 2 : Math.min(steps.length, 3)}">${steps.map((step, i) => `<li style="--i:${i}">
          <span class="step-num" aria-hidden="true">${i + 1}</span>
          <span class="step-icon" aria-hidden="true">${step.image ? `<img src="${esc(step.image)}" alt="">` : esc(step.icon)}</span>
          <strong>${esc(step.title)}${step.more ? ` <button class="info" type="button" data-info="step-${i}" aria-expanded="false" aria-label="More about ${esc(step.title)}">ⓘ</button>` : ''}</strong>
          ${step.body ? `<p>${esc(step.body)}</p>` : ''}
          ${step.more ? `<div class="info-pop" id="step-${i}" role="note" hidden>${esc(step.more)}</div>` : ''}</li>`).join('')}</ol>` : ''}
        ${links.length ? `<span class="kicker">Project links</span><nav class="about-links" aria-label="${esc(name)} links">${links.map(link => chip(link)).join('')}</nav>` : ''}
        ${related.length ? `<span class="kicker">Related Decent dapps</span><nav class="about-links related" aria-label="Related Decent dapps">${related.map(link => chip(link)).join('')}</nav>` : ''}
        <p class="quiet about-foot">Your wallet. Your data. Always your choice.</p>
      </div>
      <section data-view="support" aria-labelledby="support-title" hidden>
        <button class="back" type="button" data-back>← About ${esc(name)}</button>
        <div class="support-card">
          <div class="support-art" data-art><span class="token-faces"><span class="token-face">◈</span></span></div>
          <div class="support-meta">
            <span class="kicker">Supporter edition · Base</span>
            <h3 id="support-title" data-name>Supporting ${esc(name)}</h3>
            <p class="maker" data-maker hidden></p>
            <p class="price-line"><strong data-price>Checking…</strong><span data-stock></span><button class="info" type="button" data-info="econ" aria-expanded="false" aria-label="Where the payment goes">ⓘ</button>
              <span class="info-pop" id="econ" role="note" hidden></span></p>
            <button class="buy" type="button" data-buy disabled>Buy 1</button>
            <ol class="buy-steps" aria-label="Purchase progress">${BUY_STEPS.map(step => `<li>${step}</li>`).join('')}</ol>
            <p class="support-status" role="status" aria-live="polite" data-status></p>
            <nav class="support-links" data-links aria-label="Supporter token links"></nav>
            ${cfg?.paypal?.clientId ? `<div class="paypal"><label>Recipient wallet <input id="recipient" autocomplete="off" /></label><button id="paypal" type="button">Pay with PayPal — ${esc(cfg.paypal.amount)} ${esc(cfg.paypal.currency || 'USD')}</button><div id="paypal-buttons"></div><p class="quiet">Merchant-verified manual fulfillment. This payment does not mint on-chain.</p></div>` : ''}
          </div>
        </div>
      </section></dialog>`;
    const dialog = this.dialog;
    bindModalClose(dialog);
    this.shadowRoot.querySelector('[data-token]')?.addEventListener('click', () => void this.openSupport());
    this.shadowRoot.querySelector('[data-back]').onclick = () => this.view('about');
    this.shadowRoot.querySelector('[data-buy]').onclick = () => void this.buy();
    this.shadowRoot.querySelector('#paypal')?.addEventListener('click', () => this.paypal());
    dialog.addEventListener('click', event => {
      const trigger = event.target.closest?.('[data-info]');
      for (const pop of this.shadowRoot.querySelectorAll('.info-pop')) {
        const open = trigger && pop.id === trigger.dataset.info && pop.hidden;
        pop.hidden = !open;
        this.shadowRoot.querySelector(`[data-info="${pop.id}"]`)?.setAttribute('aria-expanded', String(open));
      }
    });
  }
  view(name) {
    for (const view of this.shadowRoot.querySelectorAll('[data-view]')) view.hidden = view.dataset.view !== name;
    (name === 'support' ? this.shadowRoot.querySelector('[data-buy]') : null)?.focus({ preventScroll: true });
  }
  status(message, html = false) {
    const status = this.shadowRoot.querySelector('[data-status]');
    if (html) status.innerHTML = message; else status.textContent = message;
  }
  stage(index, message) {
    this.shadowRoot.querySelectorAll('.buy-steps li').forEach((li, i) => {
      li.toggleAttribute('data-done', i < index);
      if (i === index) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    if (message) this.status(message);
  }
  async loadSupporter(force = false) {
    if (this.mode === 'soon') return null;
    if (this.info && !this.info.failed && !force) return this.info;
    const generation = this.generation, cfg = config.supporterDnft;
    this.loading ||= (async () => {
      let info;
      try {
        const { loadSupporterToken } = await import('../../supporter-listing.js');
        info = await loadSupporterToken(cfg, { ethers: await loadEthers(),
          onPreview: preview => { if (generation === this.generation && !this.info) this.paint(preview, true); } });
      } catch (error) {
        console.warn('[DecentHead About] Supporter token unavailable:', error);
        info = { mode: this.mode, tokenId: String(cfg.tokenId), name: cfg.title || `Supporter #${cfg.tokenId}`,
          art: { front: cfg.image || '', back: cfg.back || '' }, available: false, failed: true, reason: 'Supporter token details are unavailable right now. Reopen About to retry.' };
      }
      if (generation !== this.generation) return null;
      this.info = info; this.loading = null;
      this.paint(info);
      return info;
    })();
    return this.loading;
  }
  // `preview` paints art and name while the sale is still being verified.
  paint(info, preview = false) {
    const $ = selector => this.shadowRoot.querySelector(selector), name = config.appName, cfg = config.supporterDnft || {};
    const token = $('[data-token]'), buy = $('[data-buy]'), artKey = `${info.art?.front || ''} ${info.art?.back || ''}`;
    if (token.dataset.artKey !== artKey) { faces(token, info); token.classList.add('has-art'); token.dataset.artKey = artKey; }
    token.classList.remove('is-loading');
    token.classList.toggle('is-unavailable', !preview && !info.available);
    token.setAttribute('aria-label', `Support ${name}: ${info.name}${info.price ? ` · ${info.price}` : ''}`);
    token.title = preview ? info.name : info.available ? `${info.name} · ${info.price}` : info.reason;
    $('[data-call-price]').textContent = info.available ? info.price : '';
    $('[data-name]').textContent = info.name;
    const panel = $('[data-art]'), flip = !!info.art?.back;
    if (panel.dataset.artKey !== artKey) {
      const frame = document.createElement(flip ? 'button' : 'div');
      frame.className = 'support-art has-art'; frame.dataset.art = ''; frame.dataset.artKey = artKey;
      frame.innerHTML = '<span class="token-faces"></span>';
      if (flip) {
        frame.type = 'button'; frame.setAttribute('aria-pressed', 'false'); frame.setAttribute('aria-label', `Flip artwork: ${info.name}`);
        frame.onclick = () => frame.setAttribute('aria-pressed', String(frame.getAttribute('aria-pressed') !== 'true'));
      }
      panel.replaceWith(frame); faces(frame, info);
    }
    if (preview) return;
    $('[data-price]').textContent = info.price || (info.available ? '' : 'Not available');
    $('[data-stock]').textContent = info.available ? `${info.stock} left · Base` : '';
    const split = info.split;
    $('#econ').textContent = `${split ? `Per copy: creator ${split.seller} · royalty ${split.royalty} · Agency ${split.fee} ${split.symbol}. ` : ''}` +
      `${info.native ? '' : 'Exact token approval if needed. '}Base gas extra. A supporter keepsake, not an investment.`;
    const maker = $('[data-maker]'), who = info.creator && walletHTML(info.creator);
    maker.hidden = !who;
    if (who) {
      maker.innerHTML = `by ${who}`;
      if (config.ens?.enabled) import('../../ens.js').then(({ lookupWalletName }) => lookupWalletName(info.creator))
        .then(ens => { if (ens && this.info === info) maker.innerHTML = `by ${walletHTML(info.creator, ens)}`; }).catch(() => {});
    }
    buy.disabled = !info.available || this.busy;
    buy.textContent = info.available ? `Buy 1 · ${info.price}` : 'Not available right now';
    if (!this.busy) this.status(info.available ? '' : info.reason || '');
    const links = [];
    const market = safeURL(cfg.marketUrl);
    if (market) links.push({ url: market, label: 'Marketplace' });
    const nft = info.nft || cfg.contract || '0xe63EC9f8228720bAAC2fD528C0A6d06B3Dc5439B';
    if ((cfg.chain?.chainId ?? 8453) == 8453 && info.tokenId) links.push({ url: `https://basescan.org/token/${nft}?a=${info.tokenId}`, label: `Token #${info.tokenId} on BaseScan` });
    $('[data-links]').innerHTML = links.map(link => chip(link).replace('<a ', '<a class="chip" ')).join('');
  }
  async buy() {
    const info = this.info, button = this.shadowRoot.querySelector('[data-buy]');
    if (this.busy || !info?.available) return;
    const generation = this.generation;
    this.busy = true; button.disabled = true; button.textContent = 'Buying…'; this.dialog.dataset.busy = 'true';
    const stage = (index, message) => { if (generation === this.generation) this.stage(index, message); };
    try {
      const flows = await import('../../supporter-listing.js');
      const buyOne = info.mode === 'escrow' ? flows.buyEscrowSupporter : flows.buyListedSupporter;
      const result = await buyOne(info, { wallet, ethers: await loadEthers(), stage });
      if (generation !== this.generation) return;
      if (result?.completed === 'purchase') {
        this.stage(4);
        const chainId = info.chain?.chainId ?? 8453, explorer = chainId == 8453 ? 'https://basescan.org' : safeURL(info.chain?.blockExplorerUrls?.[0])?.replace(/\/$/, '');
        const receipt = explorer ? ` <a href="${esc(explorer)}/tx/${esc(result.hash)}" target="_blank" rel="noopener noreferrer">Receipt ↗</a>` : ` ${esc(result.hash)}`;
        this.status(`✓ Thank you! You support ${esc(config.appName)} with ${esc(info.name)}.${receipt}`, true);
        window.dispatchEvent(new CustomEvent('decenthead:supporter-purchased', { detail: { tokenId: info.tokenId, listingId: info.listingId, hash: result.hash } }));
        this.info = null;
        const fresh = await this.loadSupporter(true);
        if (fresh && !fresh.available) this.status(`✓ Purchase confirmed.${receipt}`, true);
      } else {
        this.status(result?.completed === 'approve' ? 'Approval confirmed. No purchase was sent yet; press Buy to finish.' :
          result?.reverted ? 'The transaction reverted. No purchase completed.' :
          result?.pending ? 'Waiting for two Base confirmations. Press Buy again shortly to verify; nothing new will be sent.' : 'No purchase was submitted.');
      }
    } catch (error) {
      if (generation !== this.generation) return;
      this.status(error.code === 'ACTION_REJECTED' || error.code === 4001 ? 'Request declined in your wallet. No purchase was made.' : error.shortMessage || error.message);
    } finally {
      if (generation === this.generation) {
        this.busy = false; this.dialog.dataset.busy = 'false';
        if (this.info) { button.disabled = !this.info.available; button.textContent = this.info.available ? `Buy 1 · ${this.info.price}` : 'Not available right now'; }
      }
    }
  }
  async paypal() {
    const cfg = config.supporterDnft.paypal, button = this.shadowRoot.querySelector('#paypal');
    const recipient = this.shadowRoot.querySelector('#recipient').value.trim();
    if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) { this.status('Enter a valid recipient wallet address.'); return; }
    if (!/^\d+(\.\d{1,2})?$/.test(String(cfg.amount)) || Number(cfg.amount) <= 0) { this.status('Configure a positive PayPal amount.'); return; }
    button.disabled = true;
    try {
      if (!window.paypal) await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(cfg.clientId)}&currency=${encodeURIComponent(cfg.currency || 'USD')}&intent=capture`;
        script.onload = resolve; script.onerror = () => reject(new Error('Could not load PayPal')); document.head.append(script);
      });
      const container = this.shadowRoot.querySelector('#paypal-buttons');
      container.replaceChildren();
      await window.paypal.Buttons({
        createOrder: (data, actions) => actions.order.create({ purchase_units: [{
          description: `${config.appName} Supporter DNFT`, custom_id: recipient,
          amount: { currency_code: cfg.currency || 'USD', value: String(cfg.amount) },
        }] }),
        onApprove: async (data, actions) => {
          try {
            const receipt = await actions.order.capture();
            if (receipt.status !== 'COMPLETED') throw new Error('Payment is not completed');
            this.status(`Payment captured: ${receipt.id}. Contact the merchant for verified manual fulfillment to ${recipient}.`);
            container.replaceChildren();
            if (cfg.adminEmail) {
              const link = document.createElement('a');
              link.className = 'chip';
              link.textContent = 'Email merchant with receipt';
              link.href = `mailto:${encodeURIComponent(cfg.adminEmail)}?subject=Supporter%20DNFT%20receipt&body=${encodeURIComponent(`Receipt: ${receipt.id}\nWallet: ${recipient}\nAmount: ${cfg.amount} ${cfg.currency || 'USD'}`)}`;
              container.append(link);
            }
          } catch (error) { this.status(error.message); }
        },
        onCancel: () => { this.status('Payment cancelled.'); button.disabled = false; },
        onError: error => { this.status(error.message || 'PayPal payment failed'); button.disabled = false; },
      }).render(container);
    } catch (error) { this.status(error.message); button.disabled = false; }
  }
}
if (!customElements.get('about-modal')) customElements.define('about-modal', AboutModal);
