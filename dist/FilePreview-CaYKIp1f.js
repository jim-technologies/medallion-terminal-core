import { E as e, g as t, i as n, m as r } from "./States-D1XobC-f.js";
import { t as i } from "./utils-lOoEiIAx.js";
import { _ as a } from "./sourceError-OYiqeyLj.js";
import { Suspense as o, forwardRef as s, lazy as c, useEffect as l, useId as u, useImperativeHandle as d, useRef as f } from "react";
import { jsx as p, jsxs as m } from "react/jsx-runtime";
// src/components/SearchField.tsx
function h(e) {
	return e instanceof HTMLElement && (e.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName));
}
var g = s(function({ value: n, onValueChange: o, label: s, tokens: c = [], onRemoveToken: u, onSubmit: g, shortcut: _, clearLabel: v, size: y = "medium", className: b, placeholder: x, onKeyDown: S, ...C }, w) {
	let T = e(), E = f(null);
	return d(w, () => E.current), l(() => {
		if (!_) return;
		let e = (e) => {
			e.key !== _ || e.metaKey || e.ctrlKey || e.altKey || h(e.target) || (e.preventDefault(), E.current?.focus());
		};
		return document.addEventListener("keydown", e), () => document.removeEventListener("keydown", e);
	}, [_]), /* @__PURE__ */ m("form", {
		role: "search",
		"aria-label": s,
		className: i("mtc-search-field", b),
		"data-size": y,
		onSubmit: (e) => {
			e.preventDefault(), g?.(n);
		},
		children: [
			/* @__PURE__ */ p(t, {
				name: "search",
				className: "mtc-search-field-icon"
			}),
			c.map((e) => /* @__PURE__ */ m("span", {
				className: "mtc-search-token",
				children: [
					e.icon,
					/* @__PURE__ */ p("span", { children: e.label }),
					u && /* @__PURE__ */ p("button", {
						type: "button",
						className: "mtc-search-token-remove",
						"aria-label": T("search.removeToken", { label: e.label }),
						onClick: () => {
							u(e.id), E.current?.focus();
						},
						children: /* @__PURE__ */ p(t, { name: "close" })
					})
				]
			}, e.id)),
			/* @__PURE__ */ p("input", {
				...C,
				ref: E,
				type: "search",
				"aria-label": s,
				placeholder: x,
				value: n,
				className: "mtc-search-field-input",
				onChange: (e) => o(e.target.value),
				onKeyDown: (e) => {
					S?.(e), !e.defaultPrevented && (e.key === "Backspace" && n === "" && c.length > 0 && u ? (e.preventDefault(), u(c[c.length - 1].id)) : e.key === "Escape" && n !== "" && (e.preventDefault(), o("")));
				}
			}),
			n === "" ? _ ? /* @__PURE__ */ p(a, {
				"aria-hidden": "true",
				className: "mtc-search-field-hint",
				children: _
			}) : null : /* @__PURE__ */ p(r, {
				icon: /* @__PURE__ */ p(t, { name: "close" }),
				"aria-label": v ?? T("search.clear"),
				variant: "ghost",
				size: "small",
				onClick: () => {
					o(""), E.current?.focus();
				}
			})
		]
	});
}), _ = s(function({ items: e, value: t, onValueChange: n, label: r, orientation: a = "horizontal", activationMode: o = "automatic", density: s, keepMounted: c = !1, className: l, ...d }, h) {
	let g = u(), _ = f(/* @__PURE__ */ new Map()), v = e.find((e) => e.id === t && !e.disabled) ?? e.find((e) => !e.disabled), y = (t, r) => {
		let i = e.filter((e) => !e.disabled);
		if (i.length === 0) return;
		let a = i[(i.findIndex((e) => e.id === t) + r + i.length) % i.length];
		a && (_.current.get(a.id)?.focus(), _.current.get(a.id)?.scrollIntoView({
			block: "nearest",
			inline: "nearest"
		}), o === "automatic" && n(a.id));
	}, b = (t, r) => {
		let i = a === "horizontal" ? "ArrowLeft" : "ArrowUp", s = a === "horizontal" ? "ArrowRight" : "ArrowDown";
		if (t.key === i || t.key === s) t.preventDefault(), y(r.id, t.key === s ? 1 : -1);
		else if (t.key === "Home" || t.key === "End") {
			t.preventDefault();
			let r = e.filter((e) => !e.disabled), i = t.key === "Home" ? r[0] : r[r.length - 1];
			i && (_.current.get(i.id)?.focus(), _.current.get(i.id)?.scrollIntoView({
				block: "nearest",
				inline: "nearest"
			}), o === "automatic" && n(i.id));
		} else (t.key === "Enter" || t.key === " ") && o === "manual" && (t.preventDefault(), n(r.id));
	};
	return /* @__PURE__ */ m("div", {
		...d,
		ref: h,
		className: i("mtc-tabs", s && `mtc-density-${s}`, l),
		"data-orientation": a,
		children: [/* @__PURE__ */ p("div", {
			role: "tablist",
			"aria-label": r,
			"aria-orientation": a,
			className: "mtc-tabs-list",
			children: e.map((e) => {
				let t = e.id === v?.id, r = `${g}-tab-${e.id}`, i = `${g}-panel-${e.id}`;
				return /* @__PURE__ */ m("button", {
					ref: (t) => {
						t ? _.current.set(e.id, t) : _.current.delete(e.id);
					},
					type: "button",
					role: "tab",
					id: r,
					"aria-controls": i,
					"aria-selected": t,
					disabled: e.disabled,
					tabIndex: t ? 0 : -1,
					className: "mtc-tab",
					onClick: () => n(e.id),
					onKeyDown: (t) => b(t, e),
					children: [/* @__PURE__ */ p("span", { children: e.label }), e.count != null && /* @__PURE__ */ p("span", {
						className: "mtc-tab-count",
						children: e.count
					})]
				}, e.id);
			})
		}), /* @__PURE__ */ p("div", {
			className: "mtc-tabs-panels",
			children: e.map((e) => {
				let t = e.id === v?.id;
				return !t && !c ? null : /* @__PURE__ */ p("div", {
					role: "tabpanel",
					id: `${g}-panel-${e.id}`,
					"aria-labelledby": `${g}-tab-${e.id}`,
					tabIndex: 0,
					hidden: !t,
					className: "mtc-tab-panel",
					children: e.panel
				}, e.id);
			})
		})]
	});
}), v = s(function({ items: n, label: r, maxItems: a, className: o, ...s }, c) {
	let l = e(), u = y(n, a);
	return /* @__PURE__ */ p("nav", {
		...s,
		ref: c,
		"aria-label": r ?? l("breadcrumbs.label"),
		className: i("mtc-breadcrumbs", o),
		children: /* @__PURE__ */ p("ol", { children: u.map((e, n) => {
			let r = n === u.length - 1;
			return /* @__PURE__ */ m("li", { children: [n > 0 && /* @__PURE__ */ p(t, {
				name: "chevron-right",
				className: "mtc-breadcrumb-separator"
			}), r ? /* @__PURE__ */ p("span", {
				"aria-current": "page",
				className: "mtc-breadcrumb-current",
				children: e.label
			}) : e.href ? /* @__PURE__ */ p("a", {
				href: e.href,
				className: "mtc-breadcrumb-action",
				children: e.label
			}) : e.onSelect ? /* @__PURE__ */ p("button", {
				type: "button",
				onClick: e.onSelect,
				className: "mtc-breadcrumb-action",
				children: e.label
			}) : /* @__PURE__ */ p("span", {
				className: "mtc-breadcrumb-muted",
				children: e.label
			})] }, `${e.id ?? "item"}:${n}`);
		}) })
	});
});
function y(e, t) {
	if (t == null || !Number.isFinite(t)) return e;
	let n = Math.max(1, Math.floor(t));
	return e.length <= n ? e : n === 1 ? e.slice(-1) : n === 2 ? [e[0], e[e.length - 1]] : [
		e[0],
		{ label: "…" },
		...e.slice(-(n - 2))
	];
}
// src/files/previewPolicy.ts
var b = {
	textBytes: 1e6,
	delimitedBytes: 2e6,
	imageBytes: 2e7,
	pdfBytes: 5e7,
	rows: 1e3,
	columns: 100,
	cellCharacters: 2e4
}, x = {
	png: "png",
	jpg: "jpeg",
	jpeg: "jpeg",
	gif: "gif",
	webp: "webp",
	avif: "avif"
}, S = /* @__PURE__ */ new Set([
	"mp4",
	"m4v",
	"webm",
	"mov"
]), C = /* @__PURE__ */ new Set([
	"mp3",
	"m4a",
	"aac",
	"wav",
	"ogg",
	"oga",
	"opus",
	"flac"
]), w = /* @__PURE__ */ new Set([
	"txt",
	"log",
	"text",
	"sum",
	"lock",
	"mod",
	"work",
	"bazelversion",
	"nvmrc",
	"python-version",
	"node-version",
	"tool-versions",
	"browserslistrc",
	"mailmap"
]), T = /* @__PURE__ */ new Set(["md", "markdown"]), E = {
	build: "Starlark",
	workspace: "Starlark",
	gnumakefile: "Makefile",
	justfile: "Just",
	procfile: "Procfile",
	vagrantfile: "Ruby",
	gemfile: "Ruby",
	rakefile: "Ruby",
	brewfile: "Ruby",
	"cmakelists.txt": "CMake",
	"go.mod": "Go",
	"go.work": "Go",
	"cargo.lock": "TOML",
	"uv.lock": "TOML",
	"buf.lock": "YAML",
	"flake.lock": "JSON",
	".bashrc": "Shell",
	".zshrc": "Shell",
	".profile": "Shell",
	".envrc": "Shell"
}, D = /* @__PURE__ */ new Set([
	"license",
	"notice",
	"authors",
	"codeowners",
	"changelog",
	"readme",
	"copying",
	"owners",
	"version"
]), O = new Set("zip tar gz tgz zst bz2 xz 7z rar wasm parquet binpb age gpg sqlite sqlite3 db exe dll so dylib bin jar war class pyc pyo o a obj lib ttf otf woff woff2 eot ico icns dmg iso img deb rpm msi pkg apk mkv heic heif avi doc docx xls xlsx ppt pptx avro orc arrow onnx safetensors gguf h5 p12 pfx der".split(" ")), k = {
	ts: "TypeScript",
	tsx: "TypeScript",
	mts: "TypeScript",
	cts: "TypeScript",
	js: "JavaScript",
	jsx: "JavaScript",
	mjs: "JavaScript",
	cjs: "JavaScript",
	py: "Python",
	pyi: "Python",
	go: "Go",
	rs: "Rust",
	java: "Java",
	kt: "Kotlin",
	kts: "Kotlin",
	scala: "Scala",
	c: "C",
	h: "C",
	cc: "C++",
	cpp: "C++",
	cxx: "C++",
	hpp: "C++",
	hh: "C++",
	cs: "C#",
	swift: "Swift",
	rb: "Ruby",
	php: "PHP",
	lua: "Lua",
	r: "R",
	sh: "Shell",
	bash: "Shell",
	zsh: "Shell",
	fish: "Shell",
	ps1: "PowerShell",
	bat: "Batch",
	cmd: "Batch",
	sql: "SQL",
	proto: "Protocol Buffers",
	graphql: "GraphQL",
	gql: "GraphQL",
	yaml: "YAML",
	yml: "YAML",
	yamllint: "YAML",
	toml: "TOML",
	ini: "INI",
	cfg: "INI",
	flake8: "INI",
	editorconfig: "INI",
	gitmodules: "INI",
	npmrc: "INI",
	conf: "Config",
	properties: "Properties",
	env: "Dotenv",
	dotenv: "Dotenv",
	xml: "XML",
	plist: "XML",
	svg: "SVG",
	html: "HTML",
	htm: "HTML",
	css: "CSS",
	scss: "SCSS",
	sass: "Sass",
	less: "LESS",
	tf: "Terraform",
	tfvars: "Terraform",
	hcl: "HCL",
	jsonc: "JSON",
	json5: "JSON",
	prettierrc: "JSON",
	eslintrc: "JSON",
	babelrc: "JSON",
	stylelintrc: "JSON",
	ndjson: "NDJSON",
	jsonl: "NDJSON",
	bzl: "Starlark",
	bazel: "Starlark",
	bzlmod: "Starlark",
	star: "Starlark",
	bazelrc: "Bazel",
	bazelignore: "Ignore",
	gitignore: "Ignore",
	dockerignore: "Ignore",
	prettierignore: "Ignore",
	eslintignore: "Ignore",
	helmignore: "Ignore",
	npmignore: "Ignore",
	gitattributes: "Git",
	dockerfile: "Dockerfile",
	containerfile: "Dockerfile",
	makefile: "Makefile",
	mk: "Makefile",
	gradle: "Groovy",
	cmake: "CMake",
	just: "Just",
	nix: "Nix",
	diff: "Diff",
	patch: "Diff",
	mdx: "Markdown",
	rst: "reStructuredText",
	adoc: "AsciiDoc",
	tex: "LaTeX",
	zig: "Zig",
	ex: "Elixir",
	exs: "Elixir",
	erl: "Erlang",
	hs: "Haskell",
	ml: "OCaml",
	dart: "Dart",
	vue: "Vue",
	svelte: "Svelte",
	astro: "Astro",
	cue: "CUE",
	rego: "Rego"
}, A = (e, t) => Object.prototype.hasOwnProperty.call(e, t);
function j(e) {
	let t = e.split("/").pop()?.toLowerCase() ?? "", n = t.lastIndexOf(".");
	return n < 0 ? t : t.slice(n + 1);
}
function M(e) {
	let t = e.split("/").pop()?.toLowerCase() ?? "", n = t.lastIndexOf(".");
	return n > 0 && O.has(t.slice(n + 1));
}
function N(e, t = !1) {
	if (e.length === 0) return !0;
	let n = 0;
	for (let t = 0; t < e.length; t += 1) {
		let r = e[t];
		if (r === 0) return !1;
		(r < 32 && r !== 8 && r !== 9 && r !== 10 && r !== 12 && r !== 13 || r === 127) && (n += 1);
	}
	if (n / e.length > .05) return !1;
	try {
		return new TextDecoder("utf-8", { fatal: !0 }).decode(e, { stream: t }), !0;
	} catch {
		return !1;
	}
}
function P(e, t) {
	let n = e.split("/").pop()?.toLowerCase() ?? "", r = n.lastIndexOf("."), i = r < 0 ? n : n.slice(r + 1);
	if (r > 0) {
		if (A(x, i)) return {
			kind: "image",
			raster: x[i]
		};
		if (i === "pdf") return { kind: "pdf" };
		if (S.has(i)) return { kind: "video" };
		if (C.has(i)) return { kind: "audio" };
		if (i === "csv") return { kind: "csv" };
		if (i === "tsv") return { kind: "tsv" };
		if (i === "json") return {
			kind: "json",
			language: "JSON"
		};
		if (T.has(i)) return { kind: "markdown" };
	}
	if (A(E, n)) return {
		kind: "code",
		language: E[n]
	};
	if (D.has(n)) return { kind: "text" };
	if (A(k, i)) return {
		kind: "code",
		language: k[i]
	};
	if (w.has(i)) return { kind: "text" };
	if (!M(n)) {
		if (n.startsWith(".env.")) return {
			kind: "code",
			language: "Dotenv"
		};
		if (n.startsWith(".bazelrc.")) return {
			kind: "code",
			language: "Bazel"
		};
		if (n.startsWith(".yamllint.")) return {
			kind: "code",
			language: "YAML"
		};
		if (n.startsWith(".prettierrc.") || n.startsWith(".eslintrc.")) return {
			kind: "code",
			language: "JSON"
		};
		if (n.startsWith("dockerfile.") || n.startsWith("containerfile.")) return {
			kind: "code",
			language: "Dockerfile"
		};
		if (n.startsWith("makefile.")) return {
			kind: "code",
			language: "Makefile"
		};
		if (n.startsWith("license.") || n.startsWith("license-")) return { kind: "text" };
	}
	if (n.includes(".") || !t) return { kind: "unsupported" };
	let a = t.split(";")[0].trim().toLowerCase();
	return a === "image/png" ? {
		kind: "image",
		raster: "png"
	} : a === "image/jpeg" ? {
		kind: "image",
		raster: "jpeg"
	} : a === "image/gif" ? {
		kind: "image",
		raster: "gif"
	} : a === "image/webp" ? {
		kind: "image",
		raster: "webp"
	} : a === "image/avif" ? {
		kind: "image",
		raster: "avif"
	} : a === "application/pdf" ? { kind: "pdf" } : a === "application/json" ? {
		kind: "json",
		language: "JSON"
	} : a === "text/csv" ? { kind: "csv" } : a === "text/markdown" ? { kind: "markdown" } : a === "text/plain" ? { kind: "text" } : a.startsWith("video/") ? { kind: "video" } : a.startsWith("audio/") ? { kind: "audio" } : { kind: "unsupported" };
}
function F(e) {
	return e.length >= 5 && e[0] === 37 && e[1] === 80 && e[2] === 68 && e[3] === 70 && e[4] === 45;
}
function I(e, t) {
	switch (e) {
		case "png": return t.length >= 8 && t[0] === 137 && t[1] === 80 && t[2] === 78 && t[3] === 71 && t[4] === 13 && t[5] === 10 && t[6] === 26 && t[7] === 10;
		case "jpeg": return t.length >= 3 && t[0] === 255 && t[1] === 216 && t[2] === 255;
		case "gif": return t.length >= 6 && t[0] === 71 && t[1] === 73 && t[2] === 70 && t[3] === 56 && (t[4] === 55 || t[4] === 57) && t[5] === 97;
		case "webp": return t.length >= 12 && t[0] === 82 && t[1] === 73 && t[2] === 70 && t[3] === 70 && t[8] === 87 && t[9] === 69 && t[10] === 66 && t[11] === 80;
		case "avif": {
			if (t.length < 16 || String.fromCharCode(...t.slice(4, 8)) !== "ftyp") return !1;
			let e = new DataView(t.buffer, t.byteOffset, t.byteLength).getUint32(0);
			if (e < 16) return !1;
			let n = (e) => ["avif", "avis"].includes(String.fromCharCode(...t.slice(e, e + 4)));
			if (n(8)) return !0;
			for (let r = 16; r + 4 <= Math.min(e, t.length); r += 4) if (n(r)) return !0;
			return !1;
		}
	}
}
async function L(e, t) {
	if (!e.body) {
		let n = new Uint8Array(await e.arrayBuffer());
		return {
			bytes: n.slice(0, t),
			truncated: n.length > t
		};
	}
	let n = e.body.getReader(), r = [], i = 0, a = !1;
	for (;;) {
		let { done: e, value: o } = await n.read();
		if (e) break;
		let s = t - i;
		if (o.length > s) {
			r.push(o.slice(0, s)), i += s, a = !0, await n.cancel();
			break;
		}
		r.push(o), i += o.length;
	}
	let o = new Uint8Array(i), s = 0;
	for (let e of r) o.set(e, s), s += e.length;
	return {
		bytes: o,
		truncated: a
	};
}
function R(e) {
	let t = e ? /\/(\d+)\s*$/.exec(e) : null;
	return t ? Number(t[1]) : void 0;
}
function z(e, t) {
	let n = new TextDecoder("utf-8", { fatal: !1 }).decode(e, { stream: t });
	return n.charCodeAt(0) === 65279 ? n.slice(1) : n;
}
function B(e, t, { rows: n, columns: r, cellCharacters: i } = b) {
	let a = e.charCodeAt(0) === 65279 ? e.slice(1) : e, o = [];
	if (!a) return {
		rows: o,
		sourceRowCount: 0,
		sourceColumnCount: 0,
		truncatedRows: !1,
		truncatedColumns: !1,
		truncatedCells: !1
	};
	let s = [], c = "", l = 0, u = 0, d = 0, f = !1, p = !1, m = !1, h = !1, g = !1, _ = !1, v = (e) => {
		if (c.length < i) {
			let t = i - c.length;
			c += e.slice(0, t), e.length > t && (_ = !0);
		} else e.length > 0 && (_ = !0);
	}, y = () => {
		l < r ? s.push(c) : g = !0, l += 1, c = "", p = !1, m = !1;
	}, x = () => {
		y(), u += 1, d = Math.max(d, l), o.length < n && o.push(s), s = [], l = 0;
	};
	for (let e = 0; e < a.length; e += 1) {
		let n = a[e];
		if (h = !1, f) n === "\"" ? a[e + 1] === "\"" ? (v("\""), e += 1) : (f = !1, m = !0) : v(n);
		else {
			if (m && n !== t && n !== "\r" && n !== "\n") throw Error("Unexpected character after a closing quote.");
			if (n === "\"") {
				if (c.length > 0 || p) throw Error("Unexpected quote in an unquoted field.");
				p = !0, f = !0;
			} else n === t ? y() : n === "\r" || n === "\n" ? (n === "\r" && a[e + 1] === "\n" && (e += 1), x(), h = !0) : v(n);
		}
	}
	if (f) throw Error("The final quoted field is not closed.");
	return h || x(), {
		rows: o,
		sourceRowCount: u,
		sourceColumnCount: d,
		truncatedRows: u > n,
		truncatedColumns: g || d > r,
		truncatedCells: _
	};
}
// src/files/FilePreview.tsx
var V = c(() => import("./FilePreviewContent-qjx2wXQF.js").then((e) => ({ default: e.FilePreviewContent })));
function H(t) {
	let r = e();
	return /* @__PURE__ */ p(o, {
		fallback: /* @__PURE__ */ p("div", {
			className: i("mtc-file-preview", t.className),
			"data-kind": P(t.file.name, t.file.contentType).kind,
			"data-state": "loading",
			children: /* @__PURE__ */ p(n, {
				label: r("preview.loading"),
				compact: !0
			})
		}),
		children: /* @__PURE__ */ p(V, { ...t })
	});
}
export { j as a, M as c, P as d, L as f, g as h, z as i, N as l, _ as m, b as n, F as o, v as p, R as r, I as s, H as t, B as u };
