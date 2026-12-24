// Instructivo de la azotea: videos realistas por paso + 3D para girar (gira.js, solo se baja si lo piden)
const GUION = await (await fetch("guion.json")).json();
const PZ = { A: "Piso", B: "Grande", C: "Chica", L: "Refuerzo", D: "Caseta", E: "Tinaco", F: "Techo", G: "Aire", H: "Caja", I: "Tapa", K: "Respaldo", J: "Asiento", p: "Cabeza", q: "Cuerpo", r: "Pierna", t: "Brazo" }, DOS = { L: 1, r: 1, t: 1 };
const PASOS = [                                                                       // [foto, nombre del objeto, piezas]
  { n: "El piso y las paredes", o: [["piso", "El piso", "A"], ["paredes", "Las paredes", "BC"], ["refuerzos", "Refuerzos de atrás", "L"]] },
  { n: "La caseta", o: [["caseta", "La caseta", "D"]] },
  { n: "El tinaco", o: [["tinaco", "El tinaco", "EF"]] },
  { n: "El aire y las chimis", o: [["aire", "El aire", "G"], ["caja", "Caja de chimichangas", "HI"]] },
  { n: "El sillón", o: [["sillon", "El sillón", "KJ"]] },
  { n: "Tus 2 personajes", s: "Cada uno lleva estas 6 piezas", o: [["personajes", "Tus personajes", "pqrt"]], tira: [["pza-p", "Cabeza", 0], ["pza-q", "Las otras 5", "Corta igual"], ["obj-personajes", "Únelas", "¡Ya tienes"]] },
  { n: "¡A jugar!", o: [] }];
const IC = { corta: '<path d="M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.4 7.8 20 18M8.4 16.2 20 6"/>', d: '<path d="M4 20V9l8-5v11zM12 4l8 5v11l-8-5"/>', m: '<path d="M4 20V9l8-5v11zM12 4l8 5v11l-8-5"/>', g: '<path d="M9 21h6V10H9zM10 10V6h4v4M8 3h8"/>', pon: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', fin: '<path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z"/>', play: '<path fill="currentColor" d="M8 5v14l11-7z"/>', pausa: '<path d="M8 5v14M16 5v14"/>', otra: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 3.5v5h5"/>', sig: '<path d="M5 12h14M13 6l6 6-6 6"/>', ant: '<path d="M19 12H5M11 6l-6 6 6 6"/>', gira: '<path d="M12 7c5 0 9 1.8 9 4.2 0 1.900-2.400 3.400-6 4M12 7c-5 0-9 1.800-9 4.200 0 2.300 3.600 4 8.200 4.200M9 12.500l2.700 2.900L9 18.300"/>', lento: '<path fill="currentColor" stroke="none" d="M3 14.500a7.500 7.500 0 0 1 15 0zM20.500 9.500a2.700 2.700 0 1 1-.1 5.400h-2zM5 15h3.500v3.500H5zM12.500 15H16v3.500h-3.500z"/>' };
const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const $ = s => document.querySelector(s), app = $("#app"), esc = $(".esc"), cuadro = $(".cuadro"), tar = $(".tar"), tira = $(".tira"), play = $(".play"), sig = $(".sig"), ant = $(".ant"), cap = $(".cap"), gira = $(".gira"), bGirar = $(".girar"), bLento = $(".lento"), vivo = $(".vivo");
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches, KEY = "cm-azotea2";
let hechos = {}; try { hechos = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
let i = 0, tarjeta = true, lento = false, V3 = null, pide3 = null, enVivo = false, capk = "", vid = null, luz = null;
const videos = {}, dur = () => GUION[i].dur;

// ---------- videos: el del paso y, ya que corre, el que sigue
const video = n => videos[n] ??= (() => { const v = document.createElement("video"); Object.assign(v, { muted: true, playsInline: true, preload: "auto", poster: `p-${n + 1}.webp`, src: `paso-${n + 1}.mp4` }); v.setAttribute("playsinline", ""); v.setAttribute("muted", ""); v.disablePictureInPicture = true;
  v.onended = () => { hechos[n] = 1; try { localStorage.setItem(KEY, JSON.stringify(hechos)); } catch (e) {} if (n === 6) confeti(); ui(); };
  v.onplaying = () => { gira.hidden = true; if (n < 6 && !navigator.connection?.saveData) video(n + 1); ui(); }; v.onwaiting = () => { if (vid === v) gira.hidden = false; }; v.onpause = v.onseeked = () => { if (vid === v) { gira.hidden = true; ui(); } };
  v.onerror = () => { if (vid === v) { gira.hidden = true; abre3(); } }; return v; })();
const marcas = n => { const P = PASOS[n], f = GUION[n].fases; if (P.tira) return P.tira.map(([im, tx, m]) => ({ im, tx, t: m === 0 ? 0 : f.find(x => x[3].startsWith(m))[0] })); return P.o.flatMap(o => [...o[2]]).map(l => ({ im: "pza-" + l, l, t: f.find(x => x[2] === l)[0] })); };

// ---------- pintar
const ui = () => {
  const P = PASOS[i], t = vid?.currentTime || 0, fin = !tarjeta && (vid?.ended || t >= dur() - .05), va = !!vid && !vid.paused && !fin;
  fin ? app.dataset.fin = 1 : delete app.dataset.fin; tar.hidden = !tarjeta; cap.hidden = tarjeta; $(".arr").hidden = tarjeta;
  nums.forEach((b, j) => { b.setAttribute("aria-current", j === i ? "step" : "false"); b.classList.toggle("ok", !!hechos[j]); });
  if (!tarjeta) { let f = GUION[i].fases[0]; for (const x of GUION[i].fases) if (x[0] <= t + .04) f = x; const k = fin && i < 6 ? "ya" : f.join(); if (k !== capk) { capk = k; cap.firstElementChild.innerHTML = k === "ya" ? `<span class="ic ok">${ico("fin")}</span>¡Ahora te toca a ti!` : `<span class="ic">${ico(f[1])}</span>${f[2] ? `<span class="le">${f[2]}</span>` : ""}${f[3]}`; } }
  const M = tira._m || []; M.forEach((m, j) => { const b = tira.children[j], a = tarjeta ? 0 : Math.min(1, Math.max(0, (t - m.t) / ((M[j + 1]?.t ?? dur()) - m.t))); b.lastElementChild.style.width = a * 100 + "%"; b.setAttribute("aria-current", !tarjeta && a > 0 && a < 1); });
  const modo = tarjeta ? "ver" : fin ? "otra" : va ? "pausa" : "sigue"; if (play.dataset.m !== modo) { play.dataset.m = modo; play.innerHTML = ico({ ver: "play", sigue: "play" }[modo] || modo) + `<span>${{ ver: "Ver cómo", otra: "Otra vez", pausa: "Pausa", sigue: "Seguir" }[modo]}</span>`; }
  ant.disabled = i === 0 && tarjeta; sig.disabled = i === 6; sig.classList.toggle("ya", fin && i < 6);
};
const abre = n => {                                                                   // tarjeta del paso: qué se arma y con qué piezas
  sale3(); vid?.pause(); i = Math.max(0, Math.min(6, n)); const P = PASOS[i], nueva = video(i); if (vid !== nueva) { vid = nueva; $(".videos").replaceChildren(vid); } try { vid.currentTime = 0; } catch (e) {} capk = ""; tarjeta = i < 6;
  tar.className = "tar " + ["", "uno", "", "tres"][P.o.length] + (i === 5 ? " seis" : ""); tar.scrollTop = 0;
  tar.innerHTML = `<h2>${i < 6 ? `Paso ${i + 1}: ` : ""}${P.n}</h2><p class="sub">${P.s || (P.o.flatMap(o => [...o[2]]).length > 1 ? "Necesitas estas piezas" : "Necesitas esta pieza")}</p><div class="obs">` + P.o.map(([f, n, z]) => `<div class="ob"><img src="obj-${f}.webp" alt="${n} armado" width="400" height="400"><div><h3>${n}</h3><div class="pzs">${[...z].map(l => `<button type="button" class="pz" data-l="${l}"><span><img src="pza-${l}.webp" alt=""></span><span>${l < "a" ? `<b class="le">${l}</b>` : ""}${DOS[l] ? "2 " : ""}${PZ[l]}${DOS[l] ? (l === "L" ? "s" : "s") : ""}</span></button>`).join("")}</div></div></div>`).join("") + "</div>";
  tira._m = i < 6 ? marcas(i) : null; tira.innerHTML = tira._m ? tira._m.map(m => `<button type="button" aria-label="${m.l ? "Ver la pieza " + m.l + ", " + PZ[m.l] : m.tx}"><img src="${m.im}.webp" alt="">${m.l ? `<span class="le">${m.l}</span>` : `<span>${m.tx}</span>`}<i></i></button>`).join("") : `<a href="../">Ver otros packs</a>`;
  if (i === 6) corre(0); else ui();
};
const corre = async t => { sale3(); tarjeta = false; if (t !== undefined) vid.currentTime = t; else if (vid.ended) vid.currentTime = 0; vid.playbackRate = lento ? .5 : 1; pantalla(); const v = vid; const lentoCarga = setTimeout(() => { if (vid === v && v.readyState < 3) gira.hidden = false; }, 250); try { await v.play(); } catch (e) {} clearTimeout(lentoCarga); ui(); };
const pausa = () => { vid.pause(); ui(); };
const reloj = () => { requestAnimationFrame(reloj); if (vid && !vid.paused) ui(); };

// ---------- botones
$(".num").innerHTML = PASOS.map((p, k) => `<button type="button" aria-label="${k < 6 ? "Paso " + (k + 1) + ": " : ""}${p.n}">${k < 6 ? k + 1 : "★"}</button>`).join(""); const nums = [...$(".num").children]; nums.forEach((b, k) => b.onclick = () => abre(k));
ant.innerHTML = ico("ant"); sig.innerHTML = `<span>Siguiente</span>${ico("sig")}`; bGirar.innerHTML = ico("gira") + "<span>Girar</span>"; bLento.innerHTML = ico("lento") + "<span>Lento</span>";
play.onclick = () => { if (tarjeta) corre(0); else if (app.dataset.fin) corre(0); else vid.paused ? corre() : pausa(); };
sig.onclick = () => abre(i + 1); ant.onclick = () => abre(tarjeta ? i - 1 : i);
bLento.onclick = () => { lento = !lento; bLento.setAttribute("aria-pressed", lento); if (vid) vid.playbackRate = lento ? .5 : 1; };
tar.onclick = e => { const b = e.target.closest(".pz"); if (b) { const m = tira._m.find(x => x.l === b.dataset.l); corre(m ? m.t : 0); } };
tira.onpointerdown = e => { const M = tira._m; if (!M || !e.target.closest("button")) return; let mueve = false; const x0 = e.clientX, b0 = [...tira.children].indexOf(e.target.closest("button")); try { tira.setPointerCapture(e.pointerId); } catch (x) {}   // toque = ir a esa pieza; arrastrar = adelantar o regresar
  tira.onpointermove = q => { if (!mueve && Math.abs(q.clientX - x0) < 9) return; if (!mueve) { mueve = true; sale3(); vid.pause(); tarjeta = false; } let j = [...tira.children].findIndex(b => q.clientX < b.getBoundingClientRect().right); if (j < 0) j = M.length - 1; const r = tira.children[j].getBoundingClientRect(), a = Math.min(1, Math.max(0, (q.clientX - r.left) / r.width)), f = M[j + 1]?.t ?? dur(); vid.currentTime = Math.min(dur() - .1, M[j].t + a * (f - M[j].t)); ui(); };
  tira.onpointerup = () => { tira.onpointermove = tira.onpointerup = null; if (!mueve) corre(M[b0].t); }; tira.onpointercancel = () => { tira.onpointermove = tira.onpointerup = null; }; };
tira.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { const j = [...tira.children].indexOf(e.target); if (tira._m && j >= 0) { e.preventDefault(); corre(tira._m[j].t); } } };
$(".ini button").onclick = () => { $(".ini").hidden = true; const p = [0, 1, 2, 3, 4, 5].find(k => !hechos[k]); abre(p ?? 0); };

// ---------- 3D para girar: se baja hasta que alguien arrastra o toca "Girar"
const carga3 = () => pide3 ??= import("./gira.js").then(m => m.crear(vivo, "./")).then(a => { V3 = a; const pinta = () => { requestAnimationFrame(pinta); if (enVivo && a.sucio) { a.sucio = false; a.pinta(i, Math.min(dur(), vid.currentTime)); } }; pinta(); }).catch(e => { console.error(e); bGirar.hidden = true; throw e; });
const abre3 = async () => { if (tarjeta) return; vid.pause(); if (enVivo) return; enVivo = true; bGirar.setAttribute("aria-pressed", true); if (!V3) gira.hidden = false; try { await carga3(); } catch (e) { enVivo = false; } gira.hidden = true; if (enVivo) { V3.sucio = false; V3.pinta(i, Math.min(dur(), vid.currentTime)); app.classList.add("enVivo"); } ui(); };
function sale3() { if (!enVivo) return; enVivo = false; app.classList.remove("enVivo"); bGirar.setAttribute("aria-pressed", false); if (V3) Object.assign(V3.giro, { y: 0, e: 0, z: 1 }); gira.hidden = true; }
bGirar.onclick = () => { if (enVivo) { sale3(); ui(); } else abre3(); };
const dedos = new Map(); let pin = 0, movio = 0;
esc.addEventListener("pointerdown", e => { if (tarjeta || e.target.closest("button")) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); try { esc.setPointerCapture(e.pointerId); } catch (x) {} pin = 0; if (dedos.size === 1) movio = 0; });
esc.addEventListener("pointermove", e => { const a = dedos.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; movio += Math.hypot(dx, dy); if (movio > 14 && !enVivo) abre3(); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (!V3 || !enVivo) return;
  if (dedos.size === 1) { V3.giro.y -= dx * .4; V3.giro.e = Math.max(-60, Math.min(60, V3.giro.e + dy * .3)); } else if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pin) V3.giro.z = Math.max(.7, Math.min(2.6, V3.giro.z * d / pin)); pin = d; } V3.sucio = true; });
const suelta = e => { if (!dedos.delete(e.pointerId)) return; pin = 0; if (e.type === "pointerup" && movio < 9 && !dedos.size) { const t = $(".toque"), va = !vid.paused; t.innerHTML = ico(va ? "pausa" : "play"); t.classList.remove("si"); void t.offsetWidth; t.classList.add("si"); va ? pausa() : corre(); } };
esc.addEventListener("pointerup", suelta); esc.addEventListener("pointercancel", suelta);
esc.addEventListener("wheel", e => { if (!enVivo || !V3) return; e.preventDefault(); V3.giro.z = Math.max(.7, Math.min(2.6, V3.giro.z * Math.exp(-e.deltaY * .001))); V3.sucio = true; }, { passive: false });

// ---------- encuadre: el video (3:4) llena el ancho; solo se recorta mesa vacía
const acomoda = () => { const w = esc.clientWidth, h = esc.clientHeight; if (!w || !h) return; let bw = w, bh = w * 4 / 3; if (bh > h * 1.2) { bh = h * 1.2; bw = bh * .75; } else if (bh < h) { bh = Math.min(h, bh * 1.1); bw = bh * .75; } cuadro.style.width = bw + "px"; cuadro.style.height = bh + "px"; };
new ResizeObserver(acomoda).observe(esc); acomoda();
// que no se apague la pantalla mientras arman
const pantalla = async () => { try { if (!luz) { luz = await navigator.wakeLock?.request("screen"); luz?.addEventListener("release", () => luz = null); } } catch (e) {} };
document.addEventListener("visibilitychange", () => { if (document.hidden) vid?.pause(); else if (vid && !tarjeta) pantalla(); });
function confeti() { if (quieto) return; const C = ["#c8323a", "#1f6b45", "#e8b33a", "#5bb8f0", "#ffd84d", "#fff"], r = esc.getBoundingClientRect(); for (let k = 0; k < 46; k++) { const p = document.createElement("i"), a = Math.random() * 6.283, d = 120 + Math.random() * 200; p.className = "px"; p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height * .45}px;background:${C[k % 6]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d + 60}px;--r:${(Math.random() - .5) * 540}deg`; document.body.appendChild(p); setTimeout(() => p.remove(), 1200); } }
reloj(); video(0); window.__az = { abre, corre, marcas, get vid() { return vid; }, get V3() { return V3; } };
