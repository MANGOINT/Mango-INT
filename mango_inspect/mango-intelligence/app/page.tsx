/* Mobile experience: a dedicated phone layout, while desktop remains unchanged. */
@media (max-width: 600px) {
  html, body { min-height: 100%; overflow-x: hidden; }
  body { padding-bottom: env(safe-area-inset-bottom); }
  .app-shell { display: block; min-height: 100dvh; padding-bottom: calc(82px + env(safe-area-inset-bottom)); }

  /* Bottom navigation designed for one-handed phone use. */
  .sidebar {
    position: fixed; z-index: 50; inset: auto 0 0; width: 100%;
    height: auto; min-height: 0; padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
    display: flex; flex-direction: row; align-items: center; gap: 6px;
    background: color-mix(in srgb, var(--panel) 94%, transparent);
    border: 0; border-top: 1px solid var(--line);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  }
  .sidebar .brand, .sidebar .workspace-label { display: none; }
  .mobile-nav {
    flex: 1 1 auto; min-width: 0; display: flex; flex-direction: row;
    align-items: stretch; justify-content: space-around; gap: 4px;
    overflow-x: auto; overflow-y: hidden; padding: 0;
    scrollbar-width: none; -webkit-overflow-scrolling: touch;
  }
  .mobile-nav::-webkit-scrollbar { display: none; }
  .mobile-nav .nav-item {
    flex: 1 0 auto; min-width: 62px; width: auto; min-height: 54px;
    margin: 0; padding: 6px 8px; display: flex; flex-direction: column;
    justify-content: center; align-items: center; gap: 3px;
    border: 1px solid transparent; border-radius: 12px;
    background: transparent; color: var(--muted);
    font-size: 10px; font-weight: 700; line-height: 1.1;
  }
  .mobile-nav .nav-item .nav-icon {
    width: 34px; height: 31px; display: grid; place-items: center;
    border-radius: 11px;
    color: var(--orange2);
    background: color-mix(in srgb, var(--orange) 9%, transparent);
    transition: background .18s ease, color .18s ease, transform .18s ease;
  }
  .mobile-nav .nav-item .nav-icon svg {
    display: block; width: 21px; height: 21px; fill: none;
    stroke: currentColor; stroke-width: 1.65; stroke-linecap: round;
    stroke-linejoin: round;
  }
  .mobile-nav .nav-item.active .nav-icon {
    width: 36px; height: 33px;
    color: var(--orange2);
    background: color-mix(in srgb, var(--orange) 17%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--orange) 10%, transparent);
  }
  .mobile-nav .nav-item:active .nav-icon { transform: scale(.96); }
  .mobile-nav .nav-item.active {
    color: var(--orange2);
    background: color-mix(in srgb, var(--orange) 12%, transparent);
    border-color: color-mix(in srgb, var(--orange) 24%, transparent);
  }
  .sidebar-bottom {
    flex: 0 0 auto; margin: 0; padding: 0 0 0 5px;
    border: 0; border-left: 1px solid var(--line);
  }
  .sidebar-bottom .account, .sidebar-bottom .avatar { display: none; }
  .sidebar-bottom .icon-button {
    width: 42px; height: 48px; border-radius: 11px;
    color: var(--muted); font-size: 21px;
  }

  /* Clear, compact page header and phone-friendly action controls. */
  .main-panel { width: 100%; max-width: none; padding: 22px 15px 28px; }
  .topbar { display: flex; flex-direction: column; align-items: stretch; gap: 12px; margin-bottom: 20px; }
  .topbar h1 { margin: 0; font-size: clamp(25px, 7vw, 30px); line-height: 1.15; }
  .topbar .eyebrow { font-size: 9px; margin-bottom: 7px; }
  .top-actions { display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 7px; margin: 0; }
  .history-controls { display: none; }
  .top-actions .role-pill { font-size: 9px; padding: 6px 8px; }
  .top-actions .secondary { min-height: 38px; padding: 8px 11px; font-size: 11px; }

  .alert { margin: 0 0 13px; font-size: 13px; }
  .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-bottom: 15px; }
  .stat-card { min-width: 0; padding: 13px 12px; border-radius: 13px; }
  .stats-grid .stat-card:last-child { grid-column: auto; }
  .stat-card span { font-size: 11px; line-height: 1.35; }
  .stat-card strong { margin: 7px 0 3px; font-size: 25px; }
  .stat-card small { font-size: 10px; line-height: 1.35; }

  .category-stats { margin: 0 0 15px; padding: 15px 13px; border-radius: 14px; }
  .category-stats-heading { display: block; margin-bottom: 11px; }
  .category-stats-heading .eyebrow { margin-bottom: 5px; }
  .category-stats-heading > span { font-size: 10px; }
  .category-count-grid {
    display: flex; gap: 8px; overflow-x: auto; overflow-y: hidden;
    margin: 0 -2px; padding: 1px 2px 7px;
    scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch;
  }
  .category-count {
    flex: 0 0 118px; min-height: 94px; padding: 11px;
    scroll-snap-align: start; border-radius: 11px;
  }
  .category-count span { font-size: 11px; }
  .category-count strong { margin-top: 5px; font-size: 25px; }
  .category-count small { font-size: 9px; }

  .active-category-panel, .panel { padding: 16px 13px; border-radius: 14px; }
  .panel-heading { gap: 9px; margin-bottom: 13px; }
  .panel-heading h2 { font-size: 18px; line-height: 1.25; }
  .panel-heading .eyebrow { font-size: 9px; }
  .active-business-list { grid-template-columns: 1fr; gap: 7px; }
  .active-business-item { min-height: 58px; padding: 11px; }
  .active-business-item strong { font-size: 14px; }
  .active-business-item small { font-size: 10px; }
  .active-label { font-size: 9px; }
  .business-detail-card { padding: 13px; margin-top: 13px; }
  .business-detail-grid { grid-template-columns: 1fr 1fr; gap: 12px 9px; }
  .business-detail-grid small { font-size: 10px; }
  .business-detail-grid strong { font-size: 12px; line-height: 1.4; }

  .business-create-card {
    display: flex; flex-direction: column; align-items: stretch;
    gap: 7px; padding: 17px 15px; margin: 0 0 15px; border-radius: 14px;
  }
  .business-create-card h2 { font-size: 18px; }
  .business-create-card .muted { font-size: 12px; }
  .create-business-button { width: 100%; min-width: 0; min-height: 49px; font-size: 14px; }
  .content-grid { display: block; }
  .list-panel { padding: 15px 12px; }
  .list-panel .panel-heading h2 { font-size: 16px; }
  .search { min-height: 46px; margin-bottom: 8px; padding: 12px; font-size: 16px; border-radius: 11px; }
  .business-row { align-items: flex-start; gap: 9px; padding: 13px 0; }
  .business-icon { width: 36px; height: 36px; border-radius: 10px; }
  .business-info { padding-top: 1px; }
  .business-info > strong { display: block; font-size: 14px; line-height: 1.35; }
  .business-info p { white-space: normal; font-size: 11px; line-height: 1.4; }
  .business-info small { display: block; font-size: 10px; line-height: 1.4; overflow-wrap: anywhere; }
  .business-tags { gap: 4px; }
  .business-tags span { font-size: 9px; }
  .row-actions { gap: 0; }
  .row-actions button { min-width: 35px; min-height: 38px; padding: 6px; }
  .business-name-edit { align-items: stretch; }
  .business-name-edit input { max-width: 100%; min-height: 40px; font-size: 14px; }
  .business-name-edit button { min-height: 34px; font-size: 11px; }
  .delete-confirm { font-size: 11px; }

  .footer { display: flex; flex-direction: column; gap: 5px; margin-top: 22px; padding: 13px 0; font-size: 9px; }
  .table-wrap { max-width: 100%; border-radius: 9px; }
  table { font-size: 11px; }
  td, th { padding: 11px 9px; }
  .upload-control { display: flex; width: 100%; justify-content: space-between; min-height: 48px; }
  .upload-control input { max-width: 65%; font-size: 11px; }

  .theme-selector { max-width: 100%; }
  .theme-option, .theme-option.selected { min-height: 42px; }
  .password-history { margin-top: 23px; padding-top: 18px; }
  .password-history .panel-heading h2 { font-size: 15px; }

  /* Dedicated new-business form on small screens. */
  .business-page { min-height: 100dvh; padding: 13px 12px calc(28px + env(safe-area-inset-bottom)); }
  .business-page-header { margin-bottom: 13px; }
  .business-form-card { padding: 19px 14px; border-radius: 16px; }
  .business-form-card h1 { font-size: 25px; }
  .business-form-card > .muted { font-size: 13px; }
  .business-form-card .stack { gap: 17px; margin-top: 20px; }
  .business-form-card .stack label { font-size: 14px; }
  .business-form-card .stack input, .business-form-card .stack textarea { min-height: 47px; padding: 13px; font-size: 16px; }
  .business-form-card .category-options { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .business-form-card .category-option { min-height: 46px; padding: 10px 8px; font-size: 12px !important; }
  .business-form-card .form-actions { gap: 9px; }
  .business-form-card .form-actions button { min-height: 48px; }
}

@media (max-width: 380px) {
  .main-panel { padding-right: 11px; padding-left: 11px; }
  .mobile-nav .nav-item { min-width: 55px; padding-right: 5px; padding-left: 5px; font-size: 9px; }
  .sidebar { padding-right: 5px; padding-left: 5px; }
  .sidebar-bottom { padding-left: 3px; }
  .sidebar-bottom .icon-button { width: 36px; }
  .business-detail-grid { grid-template-columns: 1fr; }
}


.exit-button{color:var(--orange)!important;font-size:13px!important;font-weight:700;letter-spacing:.02em;white-space:nowrap;padding:7px 5px;border-radius:8px}.exit-button:hover{color:var(--orange2)!important;background:#f18b3714}

.account-logout{display:flex;justify-content:flex-end;margin-top:24px;padding-top:18px;border-top:1px solid var(--line)}.account-logout-button{color:var(--orange2);border-color:#f18b3740}.account-logout-button:hover{background:#f18b3714}


/* Mapa: acceso central destacado en la navegación inferior */
@media(max-width:900px){
  .mobile-nav .map-nav-item{min-width:58px;position:relative;color:var(--text)}
  .mobile-nav .map-nav-item .nav-icon,
  .mobile-nav .map-nav-item.active .nav-icon{
    width:43px;height:43px;border-radius:50%;
    color:#fff;background:linear-gradient(145deg,#ffb15f,#f07827);
    box-shadow:0 5px 15px #e77b303d,inset 0 1px 0 #ffffff55;
  }
  .mobile-nav .map-nav-item .nav-icon svg{width:23px;height:23px;stroke:#fff}
  .mobile-nav .map-nav-item.active{background:transparent;border-color:transparent;color:var(--orange2)}
}


/* Mango Theme Refresh — responsive glass navigation and touch targets */
@media(max-width:600px){
 :root:not([data-theme="light"]) .sidebar{background:rgba(24,22,29,.88);border-top:1px solid rgba(255,255,255,.12);box-shadow:0 -10px 35px rgba(0,0,0,.24)}
 :root:not([data-theme="light"]) .mobile-nav .nav-item.active{background:rgba(255,150,56,.12);border-color:rgba(255,174,103,.25);color:#ffc078}
 :root:not([data-theme="light"]) .mobile-nav .nav-item .nav-icon{background:rgba(255,150,56,.11);color:#ffc078}
 :root:not([data-theme="light"]) .mobile-nav .nav-item.active .nav-icon{background:linear-gradient(145deg,#ffbd78,#ed812d);color:#25170d;box-shadow:0 5px 17px rgba(255,137,48,.25)}
 :root[data-theme="light"] .sidebar{background:rgba(255,250,245,.92);border-top:1px solid #e3d8cd;box-shadow:0 -8px 24px rgba(80,55,30,.09)}
 :root[data-theme="light"] .mobile-nav .nav-item.active{background:rgba(255,150,56,.1);border-color:rgba(217,110,29,.2);color:#99470e}
 :root[data-theme="light"] .mobile-nav .nav-item .nav-icon{background:#fff0df;color:#a94d10}
 :root[data-theme="light"] .mobile-nav .nav-item.active .nav-icon{background:linear-gradient(145deg,#ffbd78,#e87929);color:#fff}
 .main-panel:not(.map-main-panel){padding-top:20px}
 .panel,.stat-card,.category-stats,.business-create-card{border-radius:17px}
 .primary,.secondary{border-radius:13px}
}


/* Evita que los botones principales cambien de tamaño o se desplacen al tocarse. */
@media(max-width:600px){
  .mobile-nav .nav-item,
  .mobile-nav .nav-item:active,
  .mobile-nav .nav-item.active{transform:none!important;}
  .mobile-nav .nav-item .nav-icon,
  .mobile-nav .nav-item.active .nav-icon,
  .mobile-nav .nav-item:active .nav-icon{width:34px!important;height:31px!important;transform:none!important;}
}

/* Deslizamiento móvil real: una copia visual de la pestaña saliente y la nueva pestaña se mueven juntas. */
@media (max-width: 600px) {
  .app-shell { touch-action: pan-y; }
  .main-panel { backface-visibility: hidden; }
  .app-shell[data-mango-swipe-new="true"] .main-panel {
    transform: translate3d(var(--mango-swipe-new-x, 100vw),0,0);
    transition: transform var(--mango-swipe-transition, 0ms) cubic-bezier(.18,.78,.22,1);
    will-change: transform;
  }
  .mango-swipe-old-clone {
    background: var(--page-bg, #17151a);
    backface-visibility: hidden;
    transform: translate3d(var(--mango-swipe-old-x, 0px),0,0);
    transition: transform var(--mango-swipe-transition, 0ms) cubic-bezier(.22,.72,.2,1);
    will-change: transform;
    contain: paint;
  }
  .mango-swipe-brand {
    position: fixed;
    z-index: 10001;
    top: 50%;
    left: 50%;
    transform: translate(-50%,-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    pointer-events: none;
    user-select: none;
    white-space: nowrap;
    color: #ff9b4b;
    text-shadow: 0 2px 14px rgba(0,0,0,.45);
    animation: mango-swipe-brand-pulse 280ms ease-out forwards;
  }
  @keyframes mango-swipe-brand-pulse {
    0% { opacity: 0; scale: .94; }
    22% { opacity: .82; scale: 1; }
    100% { opacity: 0; scale: 1.04; }
  }
  .mango-swipe-brand-mark {
    width: 42px;
    height: 42px;
    display: grid;
    place-items: center;
    border: 2px solid rgba(255,155,75,.82);
    border-radius: 50%;
    background: rgba(238,119,35,.26);
    box-shadow: 0 0 0 8px rgba(255,145,54,.10), 0 8px 30px rgba(0,0,0,.2);
    font-size: 23px;
    line-height: 1;
    font-weight: 950;
    letter-spacing: -.06em;
  }
  .mango-swipe-brand-word {
    font-size: 8px;
    line-height: 1.2;
    font-weight: 900;
    letter-spacing: .2em;
  }
}
