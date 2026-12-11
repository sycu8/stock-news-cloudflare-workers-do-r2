import { themeAppearanceSwitcher, type Appearance } from "./theme";

export function productHeader(active: 'home' | 'portfolio' | 'calendar' | 'article', appearance: Appearance): string {
  const links = [['home','/','Hôm nay'],['portfolio','/portfolio','Theo dõi'],['calendar','/calendar','Lịch']];
  const nav = links.map(([id,href,label]) => `<a href="${href}"${id===active?' class="active" aria-current="page"':''}>${label}</a>`).join('');
  return `<a class="productSkip" href="#main-content">Đến nội dung chính</a><header class="productHeader"><div class="productHeaderInner"><a class="productBrand" href="/" aria-label="Nhịp Thị Trường — Trang chủ"><span class="productMark" aria-hidden="true">⌁</span><span><strong>Nhịp Thị Trường</strong><small>by Orange Cloud</small></span></a><nav class="productNav" aria-label="Điều hướng chính">${nav}</nav>${themeAppearanceSwitcher(appearance,'/')}</div></header><nav class="productMobileNav" aria-label="Điều hướng mobile">${nav}</nav>`;
}

export const productStyles = `
*{box-sizing:border-box}html{font-family:"Be Vietnam Pro",Arial,sans-serif;font-synthesis:none}
body.appBody.deskBody.productPage{background:var(--bg)}
body.productPage{font-family:"Be Vietnam Pro",Arial,sans-serif;background:var(--bg);color:var(--text);font-size:16px;line-height:1.7;margin:0}
.productPage button,.productPage input,.productPage select{font:inherit;max-width:100%}
.productPage a{color:var(--primary);text-underline-offset:4px}.productPage :focus-visible{outline:3px solid var(--primary);outline-offset:4px}
.productHeader{background:var(--surface);border-bottom:1px solid var(--border)}
.productHeaderInner{max-width:1200px;padding:20px 32px;margin:auto;min-height:96px;display:flex;gap:40px;align-items:center}
.productBrand{display:flex;gap:12px;align-items:center;text-decoration:none!important;color:var(--text)!important;min-width:0}
.productBrand strong{display:block;font-size:21px;line-height:1.4;letter-spacing:-.6px;white-space:nowrap}.productBrand small{display:block;color:var(--muted);font-size:11px;line-height:1.7}.productMark{font-size:30px;color:var(--primary)}
.productNav{display:flex;gap:28px}.productNav a,.productMobileNav a{display:flex;align-items:center;justify-content:center;min-height:44px;color:var(--text);font-size:14px;font-weight:600;text-decoration:none}.productNav a.active{color:var(--primary);border-bottom:2px solid var(--primary)}
.productHeader .appearanceSwitch{margin-left:auto}.appearanceSwitchBtn{min-height:44px;cursor:pointer;font-family:inherit!important}.productHeader .appearanceSwitchLabel{display:none}
.productMobileNav{display:none}.productSkip{position:absolute;top:-100px;left:16px;z-index:100;background:var(--surface);padding:12px}.productSkip:focus{top:8px}
.productPage .wrap,.productPage .deskMain{max-width:1200px;margin:auto;padding:40px 32px 80px;min-width:0}
.productPage h1,.productPage .deskHero h2{font-family:inherit;font-size:34px;line-height:1.35;letter-spacing:-.9px;font-weight:700;margin:0 0 16px;overflow-wrap:anywhere}
.productPage h2,.productPage h3{font-family:inherit;line-height:1.45}.productPage .meta{font-size:14px;line-height:1.7}
.productPage .card,.productPage .deskCard,.productPage .eventCard{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:28px;box-shadow:none;min-width:0;overflow-wrap:anywhere}
.productPage .deskHero{margin-bottom:28px}.productPage .deskHero p{font-size:16px;line-height:1.7;max-width:65ch}
.productPage .deskCard h3{font-size:18px;text-transform:none;letter-spacing:-.2px;color:var(--text);font-weight:600;margin-bottom:20px}
.productPage .deskGrid{gap:24px}.portfolioPage .deskGrid{grid-template-columns:340px minmax(0,1fr);align-items:start}.portfolioPage .deskCard.watchEditor,.portfolioPage .deskCard.watchFeed{grid-column:auto!important}.portfolioPage .watchFeed th:last-child{width:150px}.portfolioPage .watchFeed td a{color:var(--text)!important;font-weight:600}.portfolioPage .watchFeed td:last-child{font-size:12px!important}.portfolioPage .csvImport{border-top:1px solid var(--border);margin-top:20px;padding-top:12px}.portfolioPage .csvImport summary{min-height:44px;cursor:pointer;font-size:14px;display:list-item;padding:8px 0}.portfolioPage .deskForm label{font-size:13px!important}.productPage .deskList li,.productPage .prose{font-size:16px;line-height:1.7}
.productPage .btn{background:var(--primary);color:var(--surface);border-radius:8px;min-height:48px;font-size:14px;padding:12px 20px}
.productPage .btn.secondary{background:var(--surface);color:var(--text);border:1px solid var(--border)}
.productPage .deskForm input{background:var(--bg);border-radius:8px;min-height:48px;font-size:16px;min-width:0}
.productPage .deskForm label{font-size:14px!important;line-height:1.6}.productPage .deskForm input[type=file]{font-size:14px;padding:10px;width:100%}
.productPage table{table-layout:fixed;font-size:16px!important}.productPage th:first-child{width:70px}.productPage th:last-child{width:160px}.productPage td{padding:16px 8px;border-top:1px solid var(--border);vertical-align:top;overflow-wrap:anywhere;line-height:1.7}
.productPage .pill{color:var(--primary);background:var(--surface2);font-size:13px}.productPage .portfolioOnboarding{background:var(--surface);border-color:var(--border)}
.productPage .articleTopRow{margin-bottom:24px}.productPage .articleTopRow .appearanceSwitch{display:none}.productPage.articlePage .wrap{max-width:920px}.productPage.articlePage .card{padding:40px;border-top:3px solid var(--primary)}
.productPage .articlePanel{background:var(--bg);padding:24px;margin-top:24px;border-color:var(--border)}.productPage .articlePanel h2{font-size:20px;margin-bottom:16px}.productPage .articlePanel p{line-height:1.8}
.productPage .shareRow{margin-top:28px;padding-top:24px;border-top:1px solid var(--border)}.productPage .shareButton,.productPage .copyShareButton{display:inline-flex;align-items:center;min-height:44px;font-size:14px;font-weight:600}
.productPage .sentimentBadge.neu,.productPage .impactStock.neutral .impactStockHead span{color:var(--muted)}html[data-theme=dark] .productPage .sentimentBadge.pos,html[data-theme=dark] .productPage .impactStock.positive .impactStockHead span{color:#76dfb1}html[data-theme=dark] .productPage .sentimentBadge.neg,html[data-theme=dark] .productPage .impactStock.negative .impactStockHead span{color:#ff9b9b}
.productPage .calTop{display:none}.productPage.calendarPage .list{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.productPage.calendarPage .wrap>.card{background:none;border:0;padding:0;margin-bottom:28px}.productPage .eventCard{border-top:3px solid var(--primary)}.productPage .eventCard h3{font-size:21px;margin:20px 0 16px}.productPage .typeBadge{background:var(--surface2);color:var(--primary);border-color:var(--border);font-size:12px}.productPage .conf.high{background:var(--surface2);color:var(--muted);border-color:var(--border)}
@media(max-width:1000px){.portfolioPage .deskGrid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:900px){.productHeaderInner{gap:24px;flex-wrap:wrap}.productNav{order:3;width:100%}.productPage .wrap,.productPage .deskMain{padding-top:32px}}
@media(max-width:700px){.productHeaderInner{padding:18px 20px;min-height:88px;gap:8px}.productBrand{gap:8px}.productBrand strong{font-size:17px;letter-spacing:-.4px}.productBrand small{font-size:10px}.productMark{font-size:24px}.productHeader .appearanceSwitchBtn{font-size:12px;padding:8px 10px}.productNav{display:none}.productMobileNav{display:flex;position:fixed;bottom:0;left:0;right:0;z-index:90;justify-content:space-around;background:var(--surface);border-top:1px solid var(--border);padding:8px 12px calc(8px + env(safe-area-inset-bottom))}.productMobileNav a{min-width:84px}.productMobileNav a.active{color:var(--primary);border-top:2px solid var(--primary)}
.productPage .wrap,.productPage .deskMain{padding:28px 20px 100px}.productPage h1,.productPage .deskHero h2{font-size:27px;line-height:1.4;letter-spacing:-.6px}.productPage .card,.productPage .deskCard,.productPage .eventCard,.productPage.articlePage .card{padding:20px}.productPage .articlePanel{padding:18px}.productPage .articlePanel h2{font-size:19px}.productPage .impactStockGrid{grid-template-columns:minmax(0,1fr)}.productPage.calendarPage .list{grid-template-columns:minmax(0,1fr)}.productPage .eventCard h3{font-size:19px}.productPage .deskGrid{grid-template-columns:minmax(0,1fr);gap:20px}.productPage table,.productPage tbody,.productPage tr,.productPage td{display:block;width:100%}.productPage thead{display:none}.productPage td{padding:4px 0;border:0}.productPage tr{padding:16px 0;border-bottom:1px solid var(--border)}.productPage td:first-child{width:auto}.productPage .liveFeedBar{margin-bottom:64px}}
`;
