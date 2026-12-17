import * as game from './engine.mjs';
import { art } from './art.mjs';
import { icon } from './icons.mjs';
import { THEMES, COLORS, RANGES, FLAGS } from './settings.mjs';

export const shops = { tools:game.TOOLS, auto:game.PRODUCERS, upgrades:game.UPGRADES, prestige:game.PERMANENT };
export const starchAmount = (n, fmt) => n < 1_000_000_000n ? String(n) : fmt(n * game.UNIT);
export const quantities = [1,10,100,'max'];
const tabs = ['tools','auto','upgrades'];
export const nav = ['achievements','prestige','statistics'];
export const svgArt = (name, badge) => `<span class="art">${art(name,badge)}</span>`;

export function control(action, symbol, label, cls='') {
    return `<button data-action="${action}" class="round ${cls}" title="${label}" aria-label="${label}">${icon(symbol)}</button>`;
}

export function layout(t, standalone) {
    return `<div class="game">
        <header>
            <div class="logo">${svgArt('potato')}<span>Potato<b>ST</b></span></div>
            <div class="resources">
                <button class="counter" data-go="statistics" title="${t('balanceLabel')}">
                    ${svgArt('coin')}<strong id="balance">0</strong>
                    <span class="speed">${icon('bolt')}<span id="rate"></span></span>
                </button>
                <button class="counter crystal" data-go="prestige" title="${t('starchLabel')}">
                    ${svgArt('prestige')}<strong id="starch">0</strong>
                </button>
            </div>
            <div class="actions">
                ${control('sound','volume',t('soundOff'))}
                ${control('settings','settings',t('settingsTab'))}
                ${control('minimize','minimize',t('minimize'))}
                ${control('size','expand',t('maximize'))}
                ${standalone ? '' : control('close','close',t('close'))}
            </div>
        </header>
        <div class="warning" role="alert" hidden></div>
        <main>
            <div class="scene" aria-hidden="true"></div>
            <section class="kitchen" aria-label="${t('peelTab')}">
                <button class="stage" data-go="stages">${icon('home')}<span></span>${icon('down')}</button>
                <div class="buffs"></div>
                <div class="play">
                    <div class="shade"></div>
                    <button class="potato" data-action="peel" aria-label="${t('peelAction')}" aria-keyshortcuts="Enter Space">
                        <span class="sprite"></span>
                    </button>
                    <div class="glints" aria-hidden="true">${icon('sparkle').repeat(4)}</div>
                </div>
                <div class="toolbox">
                    <button class="tool" data-go="tools">
                        <span id="held" class="art"></span>
                        <span class="meter">
                            <span class="meter-title"><b></b><strong></strong></span>
                            <span role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${t('peelTab')}" class="track"><span></span></span>
                        </span>
                    </button>
                    <div class="tip" title="${t('comboHint')}">${icon('tap')}<span></span></div>
                </div>
            </section>
            <aside>
                <div class="tabs">
                    <button class="to-peel" data-action="scroll-up" aria-label="${t('peelTab')}">${icon('back')}</button>
                    ${tabs.map((key,i)=>`<button data-go="${key}">${icon(['tools','auto','bolt'][i])}${t(key+'Tab')}</button>`).join('')}
                </div>
                <div class="pane-head" hidden>${control('back','back',t('back'))}<h2></h2></div>
                <div class="quantities" aria-label="${t('quantity')}" hidden>
                    ${quantities.map(q=>`<button data-qty="${q}">${q==='max'?t('maxQty'):'×'+q}</button>`).join('')}
                </div>
                <div class="list" tabindex="0"></div>
                <nav>${nav.map(key=>`<button data-go="${key}">${svgArt(key)}${t(key+'Tab')}</button>`).join('')}</nav>
            </aside>
        </main>
        <div class="effects"></div>
        <div class="toasts" aria-live="polite"></div>
        <div class="block" hidden></div>
        <input hidden type="file" accept=".json,application/json" id="import">
        <input hidden type="file" accept="image/png,image/webp,image/jpeg" id="background">
        <div class="veil" hidden>
            <section role="alertdialog" aria-modal="true" aria-labelledby="question">
                <p id="question"></p>
                <button data-action="cancel">${t('cancel')}</button>
                <button class="primary" data-action="confirm">${t('confirm')}</button>
            </section>
        </div>
    </div>`;
}

function settingsView(t, settings) {
    const select = (name, keys, names={}) => `<label>${t(name)}<select data-pref="${name}">
        ${keys.map(k=>`<option value="${k}" ${settings[name]===k?'selected':''}>${names[k] || t(k)}</option>`).join('')}
    </select></label>`;
    const range = key => `<label>${t(key)}<input type="range" min="${RANGES[key][0]}" max="${RANGES[key][1]}" data-pref="${key}" value="${settings[key]}"><output>${settings[key]}%</output></label>`;
    const flag = key => `<label>${t(key)}<input type="checkbox" data-pref="${key}" ${settings[key]?'checked':''} ${key==='vibrate' && !navigator.vibrate ? 'disabled':''}></label>`;
    return `<div class="prefs">
        ${select('language',['auto','ru','en'],{auto:t('autoLocale'),ru:t('russian'),en:t('english')})}
        <p>${t('keyboardHint')}</p><p>${t('comboHint')}</p>
        <h3>${t('feedback')}</h3>
        ${FLAGS.map(flag).join('')}
        ${navigator.vibrate ? '' : `<p>${t('vibrationHint')}</p>`}
        ${range('volume')}${range('intensity')}
        <h3>${t('visuals')}</h3>
        ${select('theme',THEMES)}
        ${range('potatoScale')}${range('uiScale')}
        ${COLORS.map(key=>`<label>${t(key)}<input type="color" data-pref="${key}" value="${settings[key] || '#ffdd88'}"></label>`).join('')}
        <button data-action="resetLook">${t('resetLook')}</button>
        <button data-action="background">${t('background')}</button>
        ${settings.background ? `<button data-action="clearImage">${t('clearImage')}</button>` : ''}
        <p>${t('imageHint')}</p>
        <h3>${t('data')}</h3>${saveButtons(t)}
        <button data-action="archive" hidden>${t('archive')}</button>
        <button data-action="fresh">${t('fresh')}</button>
        <p>${t('freshHint')}</p>
    </div>`;
}

export function saveButtons(t) {
    return `<button data-action="exportSave">${t('exportSave')}</button>
        <button data-action="importSave">${t('importSave')}</button>
        <button data-action="resetSave" class="danger">${t('resetSave')}</button>`;
}

function rows(items) {
    return items.map(({id,art})=>`<article data-item="${id}">
        ${svgArt(art || id)}
        <div class="copy"><h3></h3><span></span><small></small></div>
        <button class="price" data-buy="${id}"><b></b></button>
    </article>`).join('');
}

function summary(title, value) {
    return `<div class="stat"><span>${title}</span> <b>${value}</b></div>`;
}

function statistics(s,t,fmt) {
    const pct = number => Math.round(number*100)+'%';
    return {
        cycleStat: fmt(s.cycle), lifetimeStat: fmt(s.lifetime), manualStat: fmt(s.manual),
        autoStat: fmt(s.auto), rateStat: fmt(game.rate(s)), powerStat: fmt(BigInt(Math.round(game.power(s)*1000))*1000n)+' / '+game.WORK,
        clicksStat: s.clicks, combo: '+'+game.comboBonus(s)+'%', critPower: '×'+game.criticalMultiplier(s).toFixed(2),
        critStat: pct(game.criticalChance(s)), critCount: s.crits, specialStat: pct(game.specialChance(s)),
        specialCount: s.specials, goldStat: s.golds, offlineRate: fmt(game.rate(s,true)), offlineStat: game.offlineHours(s)+' '+t('hours'), resetsStat: s.resets,
        starchLabel: starchAmount(s.starch,fmt), earnedStat: starchAmount(s.earned,fmt),
        spentStat: starchAmount(s.spent,fmt), recordStat: fmt(s.recordCycle),
    };
}

export function renderPage(page, s, t, fmt) {
    switch (page) {
        case 'auto':
        case 'tools':
            return rows(shops[page]);
        case 'upgrades':
            return ['hands','industry'].map((group,i) => '<h3 class="subhead">'+t(group+'Group')+'</h3>'+
                rows(game.UPGRADES.filter(u=>!!u.auto===!!i))).join('');
        case 'settings':
            return settingsView(t,s.settings);
        case 'stages':
            return summary(t('cycleLabel'),fmt(s.cycle)) + game.STAGES.map(({id,unlock},i) =>
                `<article class="stage-row ${game.stage(s)===i?'current':''}"><b>${i+1}</b>
                    <h3>${t(id)}</h3><span>${fmt(unlock)} ${icon(s.cycle>=unlock?'check':'lock')}</span>
                </article>`).join('');
        case 'achievements':
            return summary(t('complete'),s.achievements.length+' / '+game.ACHIEVEMENTS.length) +
                game.ACHIEVEMENTS.map(({id,medal}) => `<article class="achievement ${s.achievements.includes(id)?'earned':''}">
                    ${svgArt(id,medal)}<div class="copy"><h3>${t(id)}</h3><span>${t(id+'Desc')}</span></div>
                    ${icon(s.achievements.includes(id)?'check':'lock')}
                </article>`).join('');
        case 'statistics':
            return Object.entries(statistics(s,t,fmt)).map(([label,value]) => summary(t(label),value)).join('');
        case 'prestige':
            return `<div class="rebirth">
                ${summary(t('starchLabel'),starchAmount(s.starch,fmt))}
                <p>${t('prestigeInfo')}</p>
                <span>${t('toUnlock')} · ${fmt(game.PRESTIGE_THRESHOLD)}</span>
                <p>${t('cycleLabel')} <strong id="cycleTotal"></strong></p>
                <p>${t('reward')} <strong id="reward"></strong></p>
                <button class="primary" data-action="cycle">${t('cycleAction')}</button>
            </div><h3 class="subhead">${t('permanentHeading')}</h3>
                ${['industry','hands','start','yield'].map(group => `<details data-group="${group}">
                    <summary>${t(group+'Group')} <small></small></summary>
                    ${rows(game.PERMANENT.filter(item=>item.group===group))}
                </details>`).join('')}`;
    }
}

export function refreshRows(list, page, s, t, fmt, quantity) {
    const permanent = page === 'prestige', auto = page === 'auto';
    if (page === 'statistics') {
        const values = Object.values(statistics(s,t,fmt));
        list.querySelectorAll('.stat b').forEach((node,i)=>{
            if (node.textContent !== String(values[i])) node.textContent = values[i];
        });
    }
    if (page === 'stages') list.querySelector('.stat b').textContent = fmt(s.cycle);
    if (!Object.hasOwn(shops,page)) return;
    if (permanent) {
        list.querySelector('.stat b').textContent = starchAmount(s.starch,fmt);
        list.querySelector('#cycleTotal').textContent = fmt(s.cycle);
        for (const details of list.querySelectorAll('details')) {
            const branch = game.PERMANENT.filter(item=>item.group===details.dataset.group);
            const current = branch.reduce((a,item)=>a+s.permanent[item.id],0);
            const max = branch.reduce((a,item)=>a+item.max,0);
            const label = current+' / '+max;
            if (details.querySelector('small').textContent!==label) details.querySelector('small').textContent=label;
        }
        const reward = game.prestigeReward(s);
        list.querySelector('#reward').textContent = '+'+starchAmount(reward,fmt);
        list.querySelector('[data-action="cycle"]').disabled = !reward;
    }
    const items = shops[page];
    const nodes = list.querySelectorAll('[data-item]');
    nodes.forEach((node,index) => {
        const item = items[index], {id} = item;
        const q = game.quote(s,id,auto ? quantity : 1);
        const price = fmt(permanent ? q.cost*game.UNIT : q.cost);
        const label = q.owned ? (page==='tools' && s.tool===index ? t('equipped'):t('bought')) : price;
        const level = permanent ? s.permanent[id] : s.upgrades[id];
        const key = [label,level,q.canBuy,q.owned,q.unlocked,q.count,auto && game.producerRate(s,id),auto && s.producers[id]].join('/');
        if (node.dataset.key === key) return;
        node.dataset.key = key;
        const button = node.querySelector('button');
        const title = t(id);
        const count = auto ? ' · '+s.producers[id] : (permanent || item.max>1) ? ' · '+level+'/'+item.max : '';
        const name = node.querySelector('h3');
        name.textContent = title+count;
        if (!q.unlocked) name.insertAdjacentHTML('beforeend',icon('lock'));
        if (auto) node.title = t(id+'Desc');
        node.querySelector('.copy span').textContent = auto
            ? '+'+fmt(game.producerRate(s,id))+'/'+t('perSecond')+' '+t('fromEach')
            : t(id+'Desc');
        let note = '';
        if (q.unlocked && (permanent || page==='upgrades')) {
            const show = n => id==='heirloom' ? t(game.TOOLS[n].id) : String(n * item.effect);
            note = show(level)+(q.owned?'':' → '+show(level+1));
        }
        if (!q.unlocked) {
            if (auto) note = t('unlockAt')+' '+fmt(game.unlockAt(s,item));
            if (item.tech) note = t('blueprints')+' · '+item.tech;
            if (id==='batch') note = t('needPrevious')+' · '+t('electric');
            if (item.producer) note = t('needProducer')+' '+t(item.producer);
        } else if (auto) {
            const next = game.MILESTONES.find(n=>s.producers[id]<n);
            if (quantity==='max') note = q.count ? t('buyLabel')+' ×'+q.count : t('unavailable');
            else if (next) note = t('milestone')+' '+next+' · +'+(game.MILESTONE_PERCENT+game.effect(s,'milestones'))+'%';
        }
        node.querySelector('small').textContent = note;
        node.classList.toggle('locked', !q.unlocked);
        node.classList.toggle('owned', q.owned);
        button.disabled = !q.canBuy;
        button.title = !q.unlocked && page==='tools' ? t('needPrevious') : t('buyLabel')+' · '+title;
        button.setAttribute('aria-label',`${title} · ${label}`);
        button.innerHTML = (q.owned ? icon('check') : svgArt(permanent?'prestige':'coin'))+'<b>'+label+'</b>';
        button.classList.toggle('small',label.length>6);
    });
}
