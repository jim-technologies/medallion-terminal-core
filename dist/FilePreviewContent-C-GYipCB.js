import { E as e, T as t, _ as n, f as r, g as i, i as a, n as o, r as s } from "./States-D1XobC-f.js";
import { t as c } from "./utils-lOoEiIAx.js";
import { E as l, s as u, t as d, u as f } from "./sourceError-OYiqeyLj.js";
import { a as p, c as m, d as h, f as g, i as _, l as v, n as y, o as b, r as x, s as S, u as C } from "./FilePreview-4QEaJnGW.js";
import { t as w } from "./DataGrid-D7tPxAIr.js";
import { t as T } from "./CodeView-Cfw8CdmG.js";
import { t as E } from "./markdown-BwPs0Fkt.js";
import { useEffect as D, useMemo as O, useRef as k, useState as A } from "react";
import { Fragment as j, jsx as M, jsxs as N } from "react/jsx-runtime";
// src/files/previewProbe.ts
async function P(e, t, n, r) {
	let i = new AbortController(), a, o, s = () => {}, c = new Promise((e, t) => {
		s = () => {
			i.abort(), a?.cancel().catch(() => {}), t(r?.reason ?? new DOMException("Preview cancelled", "AbortError"));
		}, r?.addEventListener("abort", s, { once: !0 }), o = setTimeout(() => {
			i.abort(), a?.cancel().catch(() => {}), t(new DOMException("Preview probe timed out", "TimeoutError"));
		}, 1e4), r?.aborted && s();
	}), l = async () => {
		let r = await n(e, {
			credentials: "same-origin",
			headers: { Range: `bytes=0-${t - 1}` },
			signal: i.signal
		});
		if (i.signal.aborted) throw r.body?.cancel().catch(() => {}), new DOMException("Preview cancelled", "AbortError");
		let o = new Uint8Array(t), s = 0;
		if (r.body && (a = r.body.getReader(), r.ok)) for (; s < t;) {
			let { done: e, value: n } = await a.read();
			if (i.signal.aborted) throw new DOMException("Preview cancelled", "AbortError");
			if (e) break;
			let r = n.subarray(0, t - s);
			o.set(r, s), s += r.length;
		}
		return {
			response: r,
			bytes: o.slice(0, s)
		};
	};
	try {
		return await Promise.race([l(), c]);
	} finally {
		clearTimeout(o), r?.removeEventListener("abort", s), a?.cancel().catch(() => {}), i.abort();
	}
}
// src/files/MediaPreview.tsx
var F = {
	mp4: "video/mp4",
	m4v: "video/mp4",
	webm: "video/webm",
	mov: "video/quicktime",
	mp3: "audio/mpeg",
	m4a: "audio/mp4",
	aac: "audio/aac",
	wav: "audio/wav",
	ogg: "audio/ogg",
	oga: "audio/ogg",
	opus: "audio/ogg",
	flac: "audio/flac"
};
function I({ file: t, kind: n, fetch: c, session: l, onDownload: m }) {
	let h = e(), g = t.contentType?.trim(), _ = g?.toLowerCase().startsWith(`${n}/`) ? g : F[p(t.name)] ?? `${n}/*`, v = JSON.stringify([
		t.url,
		t.name,
		_,
		n
	]), [y, b] = A({
		source: v,
		phase: "checking"
	}), x = k(null), S = k(0), C = k({
		url: t.url,
		done: !1
	}), w = k(null), T = k({
		time: 0,
		playing: !1
	}), E = k(null), O = () => {
		let e = w.current;
		e && (w.current = null, clearTimeout(e.timer), e.controller.abort());
	};
	D(() => {
		S.current += 1, C.current.url !== t.url && (C.current = {
			url: t.url,
			done: !1
		}), T.current = {
			time: 0,
			playing: !1
		}, E.current = null;
		let e = document.createElement(n).canPlayType(_) !== "";
		return b({
			source: v,
			phase: e ? "ready" : "unsupported"
		}), () => {
			S.current += 1, O();
		};
	}, [
		v,
		n,
		_,
		t.url
	]);
	let j = (e) => w.current === e && e.generation === S.current && !e.controller.signal.aborted, I = (e, t) => {
		j(e) && (O(), b({
			source: v,
			...t
		}));
	}, L = () => new d(h("preview.mediaProbeTimeout"), {
		kind: "unavailable",
		code: "deadline_exceeded"
	}), R = async () => {
		let e = x.current;
		if (!e) return;
		if (w.current) {
			if (!w.current.metadata) return;
			O();
		}
		Number.isFinite(e.currentTime) && e.currentTime > 0 && (T.current.time = e.currentTime), E.current = null;
		let n = {
			controller: new AbortController(),
			generation: S.current,
			metadata: !1,
			...T.current
		};
		n.timer = setTimeout(() => I(n, {
			phase: "error",
			error: L()
		}), 15e3), w.current = n, b({
			source: v,
			phase: "recovering"
		});
		try {
			let { response: r } = await P(t.url, 1, c ?? globalThis.fetch, n.controller.signal);
			if (!j(n)) return;
			if (r.status === 401 && l && !C.current.done) {
				C.current.done = !0;
				let t;
				try {
					t = await l.renew();
				} catch (e) {
					I(n, {
						phase: "error",
						error: new d(f(e).message, {
							kind: "unauthenticated",
							status: 401
						})
					});
					return;
				}
				if (!j(n)) return;
				if (!t.authenticated) {
					I(n, {
						phase: "error",
						error: await u(r)
					});
					return;
				}
				n.metadata = !0, e.load();
			} else r.ok ? I(n, { phase: "unsupported" }) : I(n, {
				phase: "error",
				error: await u(r)
			});
		} catch (e) {
			if (!j(n)) return;
			I(n, {
				phase: "error",
				error: e instanceof DOMException && e.name === "TimeoutError" ? L() : f(e)
			});
		}
	}, z = () => {
		let e = E.current, t = x.current;
		!e || !t || t.seeking || w.current || t.error || e.generation !== S.current || (t.readyState >= 3 || t.currentTime > e.time + .01) && (C.current.done = !1, E.current = null);
	}, B = () => {
		let e = w.current, t = x.current;
		if (e && t && e.metadata && j(e)) try {
			let n = Number.isFinite(t.duration) ? Math.max(0, t.duration - .001) : e.time;
			if (t.currentTime = Math.min(e.time, n), T.current = {
				time: t.currentTime,
				playing: e.playing
			}, E.current = {
				generation: S.current,
				time: t.currentTime
			}, I(e, { phase: "ready" }), e.playing) {
				let e = S.current;
				t.play().catch(() => {
					e === S.current && (T.current.playing = !1);
				});
			}
		} catch (t) {
			I(e, {
				phase: "error",
				error: f(t)
			});
		}
	}, V = m && /* @__PURE__ */ M(r, {
		startIcon: /* @__PURE__ */ M(i, { name: "download" }),
		onClick: m,
		children: h("preview.download")
	});
	if (y.source !== v || y.phase === "checking") return /* @__PURE__ */ M(a, {
		label: h("preview.loading"),
		compact: !0
	});
	if (y.phase === "unsupported") return /* @__PURE__ */ M(o, {
		compact: !0,
		icon: /* @__PURE__ */ M(i, { name: "file" }),
		title: h("preview.cannotPlay.title", { format: _ }),
		description: h("preview.cannotPlay.description"),
		actions: V
	});
	if (y.phase === "error") return /* @__PURE__ */ M(s, {
		error: y.error,
		compact: !0,
		actions: V
	});
	let H = {
		ref: (e) => {
			x.current = e;
		},
		src: t.url,
		controls: !0,
		preload: "metadata",
		"aria-label": t.name,
		onError: () => {
			R();
		},
		onLoadedMetadata: B,
		onCanPlay: z,
		onTimeUpdate: () => {
			let e = x.current, t = w.current;
			e && !e.error && !t?.metadata && Number.isFinite(e.currentTime) && (T.current.time = e.currentTime, t && (t.time = e.currentTime)), z();
		},
		onSeeking: () => {
			let e = x.current, t = w.current;
			e && !e.error && !t?.metadata && Number.isFinite(e.currentTime) && (T.current.time = e.currentTime, t && (t.time = e.currentTime));
		},
		onPlay: () => {
			let e = w.current;
			e?.metadata || (T.current.playing = !0, e && (e.playing = !0));
		},
		onPause: () => {
			let e = w.current;
			!e?.metadata && !x.current?.error && (T.current.playing = !1, e && (e.playing = !1));
		}
	};
	return /* @__PURE__ */ N("div", {
		"aria-busy": y.phase === "recovering" || void 0,
		children: [y.phase === "recovering" && /* @__PURE__ */ M(a, {
			label: h("preview.loading"),
			compact: !0
		}), n === "video" ? /* @__PURE__ */ M("video", {
			...H,
			className: "mtc-file-preview-media",
			playsInline: !0
		}, "media") : /* @__PURE__ */ M("audio", {
			...H,
			className: "mtc-file-preview-audio"
		}, "media")]
	});
}
// src/files/FilePreviewContent.tsx
var L = {
	png: "image/png",
	jpeg: "image/jpeg",
	gif: "image/gif",
	webp: "image/webp",
	avif: "image/avif"
};
function R({ file: u, fetch: d, session: f, limits: p, onDownload: w, height: k = 480, markdown: F, allowTextFallback: R = !1, className: V }) {
	let H = e(), { locale: U } = t(), W = O(() => ({
		...y,
		...p
	}), [p]), G = O(() => h(u.name, u.contentType), [u.name, u.contentType]), [K, q] = A({ state: "loading" });
	D(() => {
		let e = new AbortController(), t;
		return q({ state: "loading" }), (async () => {
			let n = d ?? globalThis.fetch, r = async (t) => {
				let r = await n(u.url, {
					headers: { Range: `bytes=0-${t - 1}` },
					signal: e.signal
				});
				if (r.status === 416 && x(r.headers.get("content-range")) === 0) return {
					bytes: /* @__PURE__ */ new Uint8Array(),
					truncated: !1,
					total: 0
				};
				if (!r.ok) throw r;
				let i = x(r.headers.get("content-range")) ?? u.sizeBytes, { bytes: a, truncated: o } = await g(r, t);
				return {
					bytes: a,
					truncated: o || i !== void 0 && i > a.length,
					total: i
				};
			};
			switch (G.kind) {
				case "unsupported": {
					if (!R || m(u.name)) return { state: "unsupported" };
					let { bytes: e, truncated: t, total: n } = await r(W.textBytes);
					return v(e, t) ? {
						state: "text",
						text: _(e, t),
						truncated: t,
						total: n
					} : { state: "unsupported" };
				}
				case "video":
				case "audio": return { state: "media" };
				case "image":
				case "pdf": {
					let r = G.kind === "pdf" ? W.pdfBytes : W.imageBytes, i = G.kind === "pdf" ? "application/pdf" : L[G.raster], a = {
						state: "blocked",
						kind: G.kind === "pdf" ? "PDF" : G.raster.toUpperCase()
					}, o = (e) => e.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() === i ? {
						state: "direct",
						url: u.url
					} : a;
					if (u.sizeBytes === void 0 || u.sizeBytes > r) {
						let t = await P(u.url, 16, n, e.signal);
						if (!t.response.ok) throw t.response;
						let i = G.kind === "pdf" ? b(t.bytes) : S(G.raster, t.bytes), s = x(t.response.headers.get("content-range")) ?? (t.response.status === 200 && Number(t.response.headers.get("content-length")) || void 0) ?? u.sizeBytes;
						if (s !== void 0 && s > r) return i ? o(t.response) : a;
						if (!i && (G.raster !== "avif" || String.fromCharCode(...t.bytes.slice(4, 8)) !== "ftyp")) return a;
					}
					let s = await n(u.url, { signal: e.signal });
					if (!s.ok) throw s;
					let { bytes: c, truncated: l } = await g(s, r);
					return (G.kind === "pdf" ? b(c) : S(G.raster, c)) ? l ? o(s) : (t = URL.createObjectURL(new Blob([c], { type: G.kind === "pdf" ? "application/pdf" : L[G.raster] })), {
						state: "blob",
						url: t
					}) : {
						state: "blocked",
						kind: G.kind === "pdf" ? "PDF" : G.raster.toUpperCase()
					};
				}
				default: {
					let e = G.kind === "csv" || G.kind === "tsv", { bytes: t, truncated: n, total: i } = await r(e ? W.delimitedBytes : W.textBytes), a = _(t, n);
					if (e) try {
						let e = n ? a.slice(0, Math.max(0, a.lastIndexOf("\n"))) : a;
						return {
							state: "table",
							table: C(e, G.kind === "tsv" ? "	" : ",", {
								...W,
								rows: W.rows + 1
							}),
							truncatedBytes: n
						};
					} catch {
						return {
							state: "unreadable",
							kind: G.kind.toUpperCase()
						};
					}
					if (G.kind === "markdown") return {
						state: "markdown",
						html: await E(a, F),
						truncated: n,
						total: i
					};
					if (G.kind === "json" && !n) try {
						return {
							state: "text",
							text: JSON.stringify(JSON.parse(a), null, 2),
							truncated: n,
							total: i
						};
					} catch {
						return {
							state: "text",
							text: a,
							truncated: n,
							total: i
						};
					}
					return {
						state: "text",
						text: a,
						truncated: n,
						total: i
					};
				}
			}
		})().then((n) => {
			e.signal.aborted ? t && URL.revokeObjectURL(t) : q(n);
		}, async (t) => {
			if (e.signal.aborted) return;
			let n = await B(t);
			e.signal.aborted || q({
				state: "error",
				error: n
			});
		}), () => {
			e.abort(), t && URL.revokeObjectURL(t);
		};
	}, [
		u.url,
		u.name,
		u.sizeBytes,
		G,
		W,
		d,
		R
	]);
	let J = w && /* @__PURE__ */ M(r, {
		startIcon: /* @__PURE__ */ M(i, { name: "download" }),
		onClick: w,
		children: H("preview.download")
	}), Y = (e) => n(e, { locale: U }), X = (e, t, n) => e && /* @__PURE__ */ M(l, {
		intent: "neutral",
		className: "mtc-file-preview-notice",
		children: n === void 0 ? H("preview.truncatedStart", { shown: Y(t) }) : H("preview.truncatedBytes", {
			shown: Y(t),
			total: Y(n)
		})
	}), Z;
	switch (K.state) {
		case "loading":
			Z = /* @__PURE__ */ M(a, {
				label: H("preview.loading"),
				compact: !0
			});
			break;
		case "error":
			Z = /* @__PURE__ */ M(s, {
				error: K.error,
				compact: !0,
				actions: J
			});
			break;
		case "blocked":
			Z = /* @__PURE__ */ M(o, {
				compact: !0,
				icon: /* @__PURE__ */ M(i, { name: "shield" }),
				title: H("preview.blocked.title"),
				description: H("preview.blocked.description", { kind: K.kind }),
				actions: J
			});
			break;
		case "unreadable":
			Z = /* @__PURE__ */ M(o, {
				compact: !0,
				icon: /* @__PURE__ */ M(i, { name: "file" }),
				title: H("preview.unreadable", { kind: K.kind }),
				actions: J
			});
			break;
		case "unsupported":
			Z = /* @__PURE__ */ M(o, {
				compact: !0,
				icon: /* @__PURE__ */ M(i, { name: "file" }),
				title: H("preview.unsupported.title"),
				description: H("preview.unsupported.description"),
				actions: J
			});
			break;
		case "media":
			Z = /* @__PURE__ */ M(I, {
				file: u,
				kind: G.kind === "video" ? "video" : "audio",
				fetch: d,
				session: f,
				onDownload: w
			});
			break;
		case "blob":
		case "direct":
			Z = G.kind === "pdf" ? /* @__PURE__ */ N(j, { children: [/* @__PURE__ */ M("iframe", {
				className: "mtc-file-preview-pdf",
				src: K.url,
				title: u.name,
				sandbox: "",
				style: { height: k }
			}), J] }) : /* @__PURE__ */ M("img", {
				className: "mtc-file-preview-image",
				src: K.url,
				alt: u.name
			});
			break;
		case "markdown":
			Z = /* @__PURE__ */ N(j, { children: [X(K.truncated, W.textBytes, K.total), /* @__PURE__ */ M("div", {
				className: "mtc-markdown",
				style: { maxHeight: k },
				dangerouslySetInnerHTML: { __html: K.html }
			})] });
			break;
		case "table":
			Z = /* @__PURE__ */ M(z, {
				name: u.name,
				preview: K.table,
				truncatedBytes: K.truncatedBytes,
				height: k
			});
			break;
		case "text": Z = /* @__PURE__ */ M(T, {
			code: K.text,
			label: u.name,
			language: G.language,
			height: k,
			truncatedNotice: K.truncated ? K.total === void 0 ? H("preview.truncatedStart", { shown: Y(W.textBytes) }) : H("preview.truncatedBytes", {
				shown: Y(W.textBytes),
				total: Y(K.total)
			}) : void 0
		});
	}
	return /* @__PURE__ */ M("div", {
		className: c("mtc-file-preview", V),
		"data-kind": G.kind === "unsupported" && K.state === "text" ? "text" : G.kind,
		"data-state": K.state,
		children: Z
	});
}
function z({ name: n, preview: r, truncatedBytes: i, height: a }) {
	let o = e(), { locale: s } = t(), [c = [], ...u] = r.rows, d = Math.max(c.length, ...u.map((e) => e.length)), f = O(() => Array.from({ length: d }, (e, t) => ({
		id: String(t),
		header: c[t]?.trim() || o("preview.column", { index: t + 1 }),
		accessor: (e) => e.cells[t] ?? "",
		kind: "string"
	})), [
		c,
		d,
		o
	]), p = O(() => u.map((e, t) => ({
		id: t,
		cells: e
	})), [u]), m = r.truncatedRows || r.truncatedColumns || i, h = (e) => new Intl.NumberFormat(s).format(e);
	return /* @__PURE__ */ N(j, { children: [m && /* @__PURE__ */ M(l, {
		intent: "neutral",
		className: "mtc-file-preview-notice",
		children: o("preview.truncatedTable", {
			rows: h(u.length),
			totalRows: i ? `${h(r.sourceRowCount - 1)}+` : h(r.sourceRowCount - 1),
			columns: h(d),
			totalColumns: h(r.sourceColumnCount)
		})
	}), /* @__PURE__ */ M(w, {
		label: n,
		columns: f,
		rows: p,
		rowKey: (e) => String(e.id),
		height: a
	})] });
}
async function B(e) {
	return e instanceof Response ? u(e) : f(e);
}
export { R as FilePreviewContent };
