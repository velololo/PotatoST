import { makeAudio } from './audio.mjs';
import { svgArt } from './views.mjs';

const MAX_EFFECTS = 24;
const ribbon = `<svg viewBox="0 0 42 46" fill="#edb451" stroke="#925227" stroke-width="1.7" stroke-linejoin="round">
    <path d="M37 5C16 9 10 5 7 11 0 31 39 22 17 42 52 26 11 18 18 13 24 11 33 16 37 5Z"/>
    <path fill="#fff0a5" d="M7 11C11 4 25 8 37 5 32 14 19 10 18 15Z"/>
</svg>`;

export function feedback($) {
    const audio = makeAudio();
    let last = 0;
    const reduced = () => $('.game').classList.contains('reduced');
    const animate = () => !reduced() && !$('.game').classList.contains('still');

    function toast(message, art) {
        const container = $('.toasts');
        if (container.childElementCount >= 3) container.firstElementChild.remove();
        const item = document.createElement('div');
        if (art) item.innerHTML = svgArt(art);
        item.append(message);
        container.append(item);
        item.animate([{opacity:1},{opacity:1,offset:.87},{opacity:animate()?0:1}], 3300)
            .onfinish = () => item.remove();
    }
    function particle(x, y, kind, value, intensity) {
        const layer = $('.effects');
        if (layer.childElementCount >= MAX_EFFECTS) layer.firstElementChild.remove();
        const item = document.createElement('span');
        item.className = kind;
        item.style.left = x+'px';
        item.style.top = y+'px';
        const peel = kind === 'peel';
        if (peel) item.innerHTML = ribbon;
        else item.append(value);
        layer.append(item);
        const dir = (Math.random()>.5 ? 1 : -1);
        const travel = dir * (40 + 110*Math.random()) * intensity;
        const motion = animate();
        const frames = !motion ? [{opacity:1},{opacity:1}] : peel ? [
            { transform:'translate(-50%, -50%) scale(.6)' },
            { transform:`translate(${travel*.55}px,-45px) rotate(${dir*75}deg)`, offset:.34 },
            { transform:`translate(${travel}px,130px) rotate(${dir*180}deg)`, opacity:0 }
        ] : [
            { transform:'translate(-50%, -40%) scale(.65)' },
            { transform:'translate(-50%, -105%) scale(1.16)', offset:.25 },
            { transform:'translate(-50%, -220%)',opacity:0 }
        ];
        item.animate(frames, { duration:peel?565:810,easing:'ease-out' }).onfinish=()=>item.remove();
    }
    function action(s, result, x, y, t, fmt) {
        if (!result.changed) return;
        const settings = s.settings, now = performance.now(), strength = settings.intensity/100;
        const { gained, gold, critical } = result;
        const significant = gained || critical;
        if (gold) toast(t('gold'+gold),'coin');
        if (!significant && settings.mode==='swipe' && now-last < 58) return;
        last = now;
        audio.play(settings,critical?'critical':gained?'finish':'scrape');
        if (settings.vibrate && navigator.vibrate) {
            try { navigator.vibrate(critical?[24,22,32]:gained?24:8); } catch { /* Optional device API. */ }
        }
        const rect = $('.potato').getBoundingClientRect();
        const layer = $('.effects').getBoundingClientRect();
        const cx = rect.left - layer.left, cy = rect.top - layer.top;
        if (settings.particles && animate()) {
            for (let i=0; i<(significant?4:2); i++) {
                particle(cx+rect.width*x/300, cy+rect.height*y/300, 'peel','', strength);
            }
        }
        if (significant) {
            const amount = gained ? '+'+fmt(gained) : '';
            particle(cx + rect.width * .7, cy + rect.height * .22, critical?'crit':'gain',
                critical ? t('criticalHit')+' '+amount : amount,strength);
        }
        if (!animate() || (!gained && settings.mode==='swipe')) return;
        const sprite = $('.sprite');
        sprite.getAnimations().forEach(a=>a.cancel());
        const angle = x < 150 ? 1 : -1;
        const keyframes = gained ? [
            { transform:`translateY(${12*strength}px) scale(${1-.22*strength}) rotate(-7deg)` },
            { transform:`scale(${1+.08*strength})`,offset:.55 },
            { transform:'none' },
        ] : [
            { transform:`scale(${1-.06*strength},${1-.085*strength}) rotate(${angle*3*strength}deg)` },
            { transform:'none' },
        ];
        sprite.animate(keyframes,{duration:gained?265:155,easing:'ease-out'});
    }

    // Let the player see the fully peeled surface even though the next
    // potato is already playable. Only one outgoing sprite can exist.
    function complete() {
        $('.finished')?.remove();
        if (!animate()) return;
        const old = $('.sprite .tuber');
        old.querySelector('.skin-mask').removeAttribute('d');
        old.classList.add('finished');
        $('.potato').append(old);
        old.animate([
            {opacity:1,transform:'scale(1)'},
            {opacity:1,transform:'scale(1.035)',offset:.42},
            {opacity:0,transform:'translateY(-13%) scale(.91) rotate(6deg)'},
        ], {duration:184, easing:'ease-out'}).onfinish = () => old.remove();
    }
    return { audio, toast, action, complete };
}
