import * as game from './engine.mjs';
import { createStore } from './storage.mjs';
import { defaultSettings, validateSettings, COLORS } from './settings.mjs';
import { layout, renderPage, refreshRows, quantities, saveButtons, control, svgArt } from './views.mjs';
import { translator } from './i18n.mjs';
import { scene } from './scene.mjs';
import { renderPotato, updatePotato } from './potato.mjs';
import { hitTest } from './peeling.mjs';
import { icon } from './icons.mjs';
import { art } from './art.mjs';
import { feedback } from './feedback.mjs';

const css = new URL('../style.css', import.meta.url);
const fontUrl = new URL('../Nunito.ttf', import.meta.url);
const fallbackLanguage = locale => /^ru\b/i.test(locale) ? 'ru' : 'en';
const motion = '(prefers-reduced-motion: reduce)';

export function createGame({profile, locale, standalone = false}) {
    const host = document.createElement('div');
    host.id = 'potatost-root';
    host.hidden = true;
    const shadow = host.attachShadow({mode:'open'});
    const $ = sel => shadow.querySelector(sel);
    const all = sel => shadow.querySelectorAll(sel);
    const events = new AbortController();
    const listen = (element, type, fn) => element.addEventListener(type,fn,{signal:events.signal});
    const font = new FontFace('PotatoSTNunito',`url("${fontUrl.href}")`,{weight:'200 1000'});
    document.fonts.add(font);
    font.load().catch(()=>{});
    let lang = fallbackLanguage(locale), t = translator(lang);
    const fmt = amount => game.format(amount,lang);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = css;
    const body = document.createElement('div');
    body.className = 'body';
    shadow.append(link,body);
    document.body.append(host);

    const fx = feedback($);
    const store = createStore(profile,{onStatus() {
        queueMicrotask(() => { if (visible && !paused && !opening) storageNotice(); });
    }});
    const prefs = () => store.state?.settings || defaultSettings;
    let visible = false, paused = true, destroyed = false, opening = false;
    let page = 'tools', lastShop = 'tools', quantity = 1, compact = false;
    let playing, lastStage, held, awards, pointer, question, previousFocus;
    let ticker, drawFrame, ticket = 0, pageDirty = true;

    function reload() {
        const settings = prefs();
        lang = settings.language === 'auto' ? fallbackLanguage(locale) : settings.language;
        t = translator(lang);
        host.lang = lang;
        if (standalone) {
            document.documentElement.lang = lang;
            document.title = t('installTitle');
        }
        body.innerHTML = layout(t, standalone);
        playing = lastStage = held = pointer = question = undefined;
        awards = store.state?.achievements.length || 0;
        applySettings();
        storageNotice();
        if (store.writable) {
            showPage(page);
            draw();
        }
    }

    function storageNotice() {
        const box = $('.block'), status = store.status;
        if (!box || status === 'closed') return;
        const warning = $('.warning');
        warning.hidden = !['quota','memory'].includes(status);
        warning.textContent = warning.hidden ? '' : t(status);
        box.hidden = store.writable;
        if (box.hidden) {
            box.replaceChildren();
            return;
        }
        box.innerHTML = `<section><p>${t(status)}</p>` +
            (status==='busy' ? `<button data-action="retry">${t('retry')}</button>` : saveButtons(t)) +
            `<button data-action="minimize">${t('minimize')}</button></section>`;
    }

    function applySettings() {
        const settings = prefs(), ui = $('.game');
        host.toggleAttribute('data-compact', compact);
        ui.dataset.theme = settings.theme;
        for (const key of COLORS) ui.style.setProperty('--'+key, settings[key]);
        ui.style.setProperty('--scale', settings.potatoScale/100);
        ui.style.setProperty('--zoom', settings.uiScale/100);
        ui.style.setProperty('--motion', settings.intensity/100);
        ui.classList.toggle('still', !settings.animations || !settings.intensity);
        ui.classList.toggle('reduced', settings.reduced || matchMedia(motion).matches);
        const backdrop = $('.scene');
        backdrop.style.backgroundImage = settings.background ? `url("${settings.background}")` : '';
        backdrop.classList.toggle('custom', !!settings.background);
        $('[data-action="size"]').outerHTML = control('size', compact?'expand':'collapse',t(compact?'maximize':'shrink'));
        $('[data-action="sound"]').outerHTML = control('sound', settings.sound?'volume':'mute', t(settings.sound?'soundOff':'soundOn'));
        const swipe = settings.mode==='swipe';
        $('.tip').innerHTML = icon(swipe?'swipe':'tap')+t(swipe?'hintSwipe':'hintClick')+icon('switch');
        $('.potato').classList.toggle('swiping',swipe);
    }

    function showPage(id, scroll=false) {
        page = id;
        const shop = ['tools','auto','upgrades'].includes(page);
        if (shop) lastShop = id;
        $('.tabs').hidden = !shop;
        $('.pane-head').hidden = shop;
        $('.pane-head h2').textContent = t(page+'Tab');
        $('.quantities').hidden = page!=='auto';
        for (const button of all('aside [data-go]')) button.setAttribute('aria-pressed',String(button.dataset.go===id));
        for (const button of all('[data-qty]')) button.setAttribute('aria-pressed',String(button.dataset.qty===String(quantity)));
        pageDirty = true;
        drawPage();
        $('.list').scrollTop = 0;
        if (scroll && $('main').scrollHeight > $('main').clientHeight) $('main').scrollTop = $('aside').offsetTop;
    }

    function drawPage() {
        const s = store.state;
        const list = $('.list');
        if (pageDirty) {
            list.innerHTML = renderPage(page,s,t,fmt);
            list.dataset.page = page;
            pageDirty = false;
            if (page==='settings') {
                const vars = getComputedStyle($('.game'));
                for (const key of COLORS) {
                    const value = vars.getPropertyValue('--'+key).trim();
                    if (/^#[0-9a-f]{6}$/i.test(value)) $(`[data-pref="${key}"]`).value = value;
                }
            }
        }
        refreshRows(list,page,s,t,fmt,quantity);
    }

    function draw() {
        if (!store.writable || paused) return;
        const s = store.state;
        const next = game.stage(s);
        if (lastStage !== next) {
            const stageName = t(game.STAGES[next].id);
            if (lastStage !== undefined && next>lastStage) fx.toast(t('newStage')+' · '+stageName,'potato');
            lastStage = next;
            $('.scene').innerHTML = scene(next);
            $('.scene').classList.toggle('space', next >= 6);
            $('.stage span').textContent = stageName;
            if (page==='stages') pageDirty = true;
        }
        if (s.achievements.length > awards) {
            fx.toast(t(s.achievements.at(-1)), 'achievements');
            awards = s.achievements.length;
            if (page==='achievements') pageDirty = true;
        }
        if (held !== s.tool) {
            held = s.tool;
            const id = game.TOOLS[held].id;
            $('#held').innerHTML = art(id);
            $('.meter-title b').textContent = t(id);
        }
        if (playing !== s.potato) {
            if (playing && game.progress(playing) === 1) fx.complete();
            playing = s.potato;
            $('.sprite').innerHTML = renderPotato(playing,s.settings);
        } else if (playing.used !== lastUsed) updatePotato($('.sprite .tuber'),playing);
        lastUsed = playing.used;
        const pct = Math.min(99,Math.round(game.progress(playing)*100));
        $('.meter-title strong').textContent = pct+'%';
        $('.track').setAttribute('aria-valuenow',pct);
        $('.track span').style.width = pct+'%';
        const total = fmt(s.balance), starch = fmt(s.starch*game.UNIT);
        const speed = '+'+fmt(game.rate(s))+'/'+t('perSecond');
        $('#balance').textContent = total;
        $('#starch').textContent = starch;
        $('#rate').textContent = speed;
        $('.resources').classList.toggle('long', total.length+speed.length > 8 || starch.length > 5);
        $('.buffs').textContent = Object.entries(s.boosts).filter(([,end])=>end>s.at)
            .map(([k,end])=>t(k+'Buff')+' ×'+game.SPECIAL.multiplier+' · '+Math.ceil((end-s.at)/1000)+t('perSecond')).join(' / ');
        drawPage();
    }
    let lastUsed;
    function scheduleDraw() {
        if (!drawFrame) drawFrame = requestAnimationFrame(() => {drawFrame=0; draw();});
    }
    function tick() {
        if (!store.writable || paused) return;
        game.advance(store.state);
        draw();
    }

    function stopLoop() {
        ++ticket;
        opening = false;
        paused = true;
        clearInterval(ticker);
        cancelAnimationFrame(drawFrame);
        ticker = drawFrame = pointer = undefined;
        store.close();
    }

    async function resume() {
        if (!visible || !paused || opening || document.hidden) return;
        const current = ++ticket;
        opening = true;
        const gained = await store.open();
        if (current !== ticket) return;
        paused = opening = false;
        const scroll = $('main')?.scrollTop || 0, listScroll = $('.list')?.scrollTop || 0;
        reload();
        $('main').scrollTop = scroll;
        $('.list').scrollTop = listScroll;
        if (store.writable) {
            if (store.recovered) fx.toast(t('recovered'));
            if (gained) fx.toast(t('offlineGain')+' +'+fmt(gained),'coin');
            ticker = setInterval(tick, 300);
        }
    }

    async function open() {
        if (destroyed || visible) return;
        previousFocus = document.activeElement;
        visible = true;
        host.hidden = false;
        host.removeAttribute('data-mini');
        // A real zero is meaningful. Don't expose a provisional balance or
        // interactive buttons while waiting for the profile's writer lock.
        body.textContent = t('loading');
        await resume();
        if (visible && store.writable) {
            const target = $('.potato');
            // Space works immediately. Keep normal focus rings for Tab navigation.
            target.classList.add('initial');
            target.addEventListener('blur', () => target.classList.remove('initial'), {once:true});
            target.focus({preventScroll:true});
        }
    }

    function close(minimized=false) {
        visible = false;
        stopLoop();
        host.hidden = !minimized;
        host.toggleAttribute('data-mini',minimized);
        body.innerHTML = minimized ? `<button data-action="open" class="restore" title="${t('launch')}" aria-label="${t('launch')}">${svgArt('potato')}</button>` : '';
        previousFocus?.focus?.({preventScroll:true});
    }
    function destroy() {
        destroyed = true;
        close();
        events.abort();
        store.dispose();
        fx.audio.destroy();
        document.fonts.delete(font);
        host.remove();
    }

    function ask(message, callback) {
        const focus = shadow.activeElement;
        question = {callback, focus};
        $('#question').textContent = message;
        $('.veil').hidden = false;
        $('[data-action="cancel"]').focus();
    }
    function answer(confirmed) {
        const pending = question;
        question = null;
        $('.veil').hidden = true;
        pending?.focus?.focus?.();
        if (confirmed) pending?.callback();
    }
    function saveFile() {
        const blob = new Blob([store.exportJSON()],{type:'application/json'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'PotatoST-'+new Date().toISOString().slice(0,10)+'.json';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }
    function replaceSave(json) {
        try {
            const gained = json ? store.importJSON(json) : store.reset();
            page = lastShop = 'tools';
            quantity = 1;
            reload();
            if (json) fx.toast(t('imported') + (gained ? ' · +'+fmt(gained) : ''));
            if (!ticker) ticker = setInterval(tick,300);
        } catch { fx.toast(t('invalidFile')); }
    }
    async function readFile(input) {
        const file = input.files?.[0];
        if (!file) return;
        input.value = '';
        const importing = input.id === 'import';
        try {
            if (importing) {
                if (file.size > 8000000) throw new RangeError();
                const data = await file.text();
                game.decode(data);
                if (visible && !paused) ask(t('importWarning'),()=>replaceSave(data));
            } else {
                if (file.size > 1048576) throw new RangeError();
                const data = await new Promise((resolve,reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
                validateSettings({background:data});
                const image = new Image();
                image.src = data;
                await image.decode();
                if (visible && !paused && store.writable) {
                    prefs().background = data;
                    applySettings();
                    redrawPrefs();
                    store.save();
                }
            }
        } catch { if (visible) fx.toast(t(importing?'invalidFile':'invalidImage')); }
    }

    function redrawPrefs() {
        const scroll = $('.list').scrollTop;
        pageDirty = true;
        drawPage();
        $('.list').scrollTop = scroll;
    }

    function preference(input) {
        const key = input.dataset.pref;
        if (!store.writable || !key) return;
        const value = input.type==='checkbox' ? input.checked : input.type==='range' ? Number(input.value) : input.value;
        const settings = prefs();
        settings[key] = value;
        if (input.type==='range') input.nextElementSibling.textContent = value+'%';
        if (key==='language') {
            const offset = $('main').scrollTop;
            reload();
            $('main').scrollTop = offset;
        } else {
            if (key==='skin' || key==='flesh') playing = undefined;
            if (key==='theme') for (const color of COLORS) settings[color] = '';
            applySettings();
            if (key==='theme') redrawPrefs();
            draw();
        }
    }

    function press(event) {
        const button = event.target.closest('button');
        if (!button || button.disabled) return;
        const {action,go,qty,buy} = button.dataset;
        if (action==='open') return open();
        if (question) {
            if (action==='cancel' || action==='confirm') answer(action==='confirm');
            return;
        }
        if (action==='close' || action==='minimize') return close(action==='minimize');
        if (action==='retry') { stopLoop(); return resume(); }
        if (paused || !visible) return;
        if (action==='exportSave') return saveFile();
        if (action==='importSave') return $('#import').click();
        if (action==='resetSave') return ask(t('resetWarning'),()=>replaceSave());
        if (!store.writable) return;
        const s = store.state;
        game.advance(s);
        if (go) return showPage(go,true);
        if (qty) {
            quantity = quantities.find(value=>String(value)===qty);
            showPage(page);
            return;
        }
        if (buy) {
            if (prefs().sound) fx.audio.unlock();
            if (game.buy(s,buy,page==='auto'?quantity:1)) {
                fx.audio.play(prefs(),'buy');
                draw();
            }
            return;
        }
        switch (action) {
            case 'peel':
                // Pointer actions occur on down. Native buttons also supply keyboard / AT clicks.
                if (event.detail === 0) {
                    if (prefs().sound) fx.audio.unlock();
                    report(game.click(s),150,150);
                }
                break;
            case 'scroll-up': $('main').scrollTop=0; break;
            case 'back': showPage(lastShop); break;
            case 'settings': showPage(page==='settings'?lastShop:'settings',true); break;
            case 'size':
                compact = !compact;
                applySettings();
                $('main').scrollTop = 0;
                $('[data-action="size"]').focus({preventScroll:true});
                break;
            case 'sound':
                prefs().sound = !prefs().sound;
                if (prefs().sound) fx.audio.unlock();
                applySettings();
                if (page==='settings') $('[data-pref="sound"]').checked = prefs().sound;
                $('[data-action="sound"]').focus({preventScroll:true});
                break;
            case 'mode':
                prefs().mode = prefs().mode==='click'?'swipe':'click';
                applySettings();
                if (page==='settings') $('[data-pref="mode"]').value = prefs().mode;
                break;
            case 'cycle': {
                const reward = game.prestigeReward(s);
                const message = t('reward')+' · +'+fmt(reward*game.UNIT)+'\n\n'+t('cycleWarning');
                ask(message,()=>{
                    game.advance(s);
                    game.prestige(s);
                    store.save();
                    playing = undefined;
                    showPage('prestige');
                    draw();
                });
                break;
            }
            case 'background': $('#background').click(); break;
            case 'clearImage': prefs().background=''; applySettings(); redrawPrefs(); break;
            case 'resetLook':
                for (const key of COLORS) prefs()[key]='';
                playing=undefined;
                applySettings();
                redrawPrefs();
                draw();
                break;
        }
    }

    function report(result, x, y) {
        if (!result.changed) return;
        fx.action(store.state,result,x,y,t,fmt);
        scheduleDraw();
    }

    // The logical plane is fixed during a gesture. Cosmetic bounce never
    // changes the brush coordinate transform while pointer capture is held.
    function point(event,box) {
        return [(event.clientX-box.left)*300/box.width,(event.clientY-box.top)*300/box.height];
    }

    function down(event) {
        const button = event.target.closest('.potato');
        if (!button || pointer || !event.isPrimary || event.button!==0 || !store.writable || paused || question) return;
        const s = store.state;
        const box = $('.sprite .tuber').getBoundingClientRect();
        const [x,y] = point(event,box);
        const swiping = prefs().mode==='swipe';
        if (!swiping && !hitTest(s.potato,x,y)) return;
        if (prefs().sound) fx.audio.unlock();
        game.advance(s);
        pointer = { id:event.pointerId, button, box, x,y, stroke:swiping?game.beginStroke(s):null };
        button.setPointerCapture(event.pointerId);
        button.classList.add('pressed');
        if (!swiping) report(game.click(s),x,y);
    }

    function move(event) {
        const p = pointer;
        if (!p?.stroke || p.id!==event.pointerId || paused || !store.writable) return;
        const s = store.state;
        game.advance(s);
        const coalesced = event.getCoalescedEvents?.();
        for (const sample of coalesced?.length ? coalesced : [event]) {
            const [x,y] = point(sample,p.box);
            if (x===p.x && y===p.y) continue;
            report(game.swipe(s,p.stroke,p.x,p.y,x,y), x,y);
            p.x=x;
            p.y=y;
        }
    }
    function up(event) {
        if (pointer?.id!==event.pointerId) return;
        if (event.type==='pointerup') move(event);
        pointer.button.classList.remove('pressed');
        pointer = undefined;
    }

    listen(shadow,'click',press);
    listen(shadow,'pointerdown',down);
    listen(shadow,'pointermove',move);
    for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(shadow,type,up);
    listen(shadow,'input',event=>preference(event.target));
    listen(shadow,'change',event=>{
        if (event.target.type==='file') readFile(event.target);
        else if (event.target.dataset.pref) store.save();
    });
    listen(shadow,'keydown',event=>{
        event.stopPropagation();
        if (event.key==='Escape') {
            event.preventDefault();
            if (question) answer(false);
            else if (!visible) open();
            else if (store.writable && lastShop!==page) showPage(lastShop);
            else if ($('main').scrollTop>0) $('main').scrollTop=0;
            else close(true);
        } else if (question && event.key==='Tab') {
            event.preventDefault();
            const which = shadow.activeElement.dataset.action==='confirm' ? 'cancel' : 'confirm';
            $(`[data-action="${which}"]`).focus();
        }
    });
    listen(shadow,'keyup',event=>event.stopPropagation());
    listen(document,'visibilitychange',()=>{ if (visible) document.hidden ? stopLoop() : resume(); });
    listen(window,'pagehide',()=>{ if (visible) stopLoop(); });
    listen(window,'pageshow',resume);
    return {open,close:()=>close(),destroy};
}
