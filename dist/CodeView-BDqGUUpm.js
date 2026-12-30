import { E as e, T as t, b as n } from "./States-D1XobC-f.js";
import { a as r, t as i } from "./utils-lOoEiIAx.js";
import { g as a } from "./sourceError-OYiqeyLj.js";
import { forwardRef as o, useMemo as s } from "react";
import { jsx as c, jsxs as l } from "react/jsx-runtime";
var u = {
	json: "json",
	jsonc: "json",
	json5: "json",
	geojson: "json",
	jsonl: "json",
	ndjson: "json",
	prettierrc: "json",
	eslintrc: "json",
	babelrc: "json",
	stylelintrc: "json",
	"flake.lock": "json",
	yaml: "yaml",
	yml: "yaml",
	yamllint: "yaml",
	"buf.lock": "yaml",
	toml: "toml",
	"cargo.lock": "toml",
	"uv.lock": "toml",
	ini: "ini",
	cfg: "ini",
	conf: "ini",
	config: "ini",
	properties: "ini",
	dotenv: "ini",
	env: "ini",
	ignore: "ini",
	gitignore: "ini",
	bazelignore: "ini",
	dockerignore: "ini",
	prettierignore: "ini",
	eslintignore: "ini",
	helmignore: "ini",
	npmignore: "ini",
	git: "ini",
	gitattributes: "ini",
	bazelrc: "ini",
	bazel: "ini",
	flake8: "ini",
	editorconfig: "ini",
	gitmodules: "ini",
	npmrc: "ini",
	sql: "sql",
	postgresql: "sql",
	postgres: "sql",
	mysql: "sql",
	sqlite: "sql",
	duckdb: "sql",
	clickhouse: "sql",
	rust: "rust",
	rs: "rust",
	python: "python",
	py: "python",
	pyi: "python",
	starlark: "starlark",
	bzl: "starlark",
	bzlmod: "starlark",
	star: "starlark",
	build: "starlark",
	workspace: "starlark",
	go: "go",
	golang: "go",
	"go.mod": "go",
	"go.work": "go",
	typescript: "typescript",
	ts: "typescript",
	tsx: "typescript",
	mts: "typescript",
	cts: "typescript",
	javascript: "javascript",
	js: "javascript",
	jsx: "javascript",
	mjs: "javascript",
	cjs: "javascript",
	"protocol buffers": "proto",
	protobuf: "proto",
	proto: "proto",
	shell: "shell",
	sh: "shell",
	bash: "shell",
	zsh: "shell",
	fish: "shell",
	bashrc: "shell",
	zshrc: "shell",
	profile: "shell",
	envrc: "shell",
	makefile: "makefile",
	mk: "makefile",
	gnumakefile: "makefile",
	dockerfile: "dockerfile",
	containerfile: "dockerfile",
	markdown: "markdown",
	md: "markdown",
	mdx: "markdown",
	css: "css",
	scss: "css",
	sass: "css",
	less: "css",
	html: "markup",
	htm: "markup",
	xml: "markup",
	plist: "markup",
	svg: "markup",
	nix: "nix",
	hcl: "hcl",
	terraform: "hcl",
	tf: "hcl",
	tfvars: "hcl"
};
function d(e) {
	return e ? u[e.trim().toLowerCase().replace(/^\./, "")] ?? null : null;
}
var f = (e) => new Set(e.split(" ")), p = f("select from where and or not in is as on join left right inner outer full cross group by order having limit offset union all distinct insert into values update set delete create table view index drop alter with case when then else end between like ilike exists asc desc returning primary key references default over partition window cast interval"), m = f("true false null"), h = f("True False None"), g = f("and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try type while with yield"), _ = f("and def elif else for if in lambda load not or pass return"), v = f("as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while"), y = f("break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var"), b = f("true false nil iota"), x = f("async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield"), S = f(`${[...x].join(" ")} abstract as declare enum implements interface keyof namespace override private protected public readonly satisfies type`), C = f("true false null undefined NaN Infinity"), w = f("edition enum extend extensions import map max message oneof option optional package public repeated required reserved returns rpc service stream syntax to weak"), T = f("break case continue do done elif else esac exit export fi for function if in local readonly return select set source then trap unset until while"), E = f("define else endef endif export ifdef ifeq ifndef ifneq include override unexport vpath"), D = f("add arg cmd copy entrypoint env expose from healthcheck label maintainer onbuild run shell stopsignal user volume workdir as"), O = f("assert builtins else if import in inherit let or rec then with"), k = f("count data dynamic for for_each if in locals module output provider required_providers resource terraform variable"), A = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y, j = /\b(?:0[xXbBoO][0-9a-fA-F_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?)\b/y, M = /\/\/.*|\/\*.*?(?:\*\/|$)/y, N = /#.*/y, P = /"(?:[^"\\]|\\.)*"?/y, F = /'(?:[^'\\]|\\.)*'?/y, I = /`(?:[^`\\]|\\.)*`?/y, L = /\b[A-Za-z_][A-Za-z0-9_]*\b/y, R = (e, t, n = !1) => [(r) => {
	let i = n ? r.toLowerCase() : r;
	return t.has(i) ? "literal" : e.has(i) ? "keyword" : "plain";
}, L], z = (e, t) => [(t, n) => /^\s*=(?!=)/.test(n) ? "key" : m.has(t) ? "literal" : e.has(t) ? "keyword" : "plain", t], B = {
	json: [
		[(e, t) => /^\s*:/.test(t) ? "key" : "string", P],
		["number", A],
		["literal", /\b(?:true|false|null)\b/y],
		["comment", /\/\/.*/y]
	],
	yaml: [
		["comment", N],
		["key", /(?<=^\s*(?:-\s+)?)(?!-\s)[^\s#:'"{}[\],&*!|>][^#:]*?(?=\s*:(?:\s|$))/y],
		["string", /"(?:[^"\\]|\\.)*"?|'(?:[^']|'')*'?/y],
		["literal", /(?<=[\s:[,-]|^)(?:true|false|null|yes|no|on|off|~)(?=\s*(?:$|[,\]}#]))/iy],
		["number", /(?<=[\s:[,-]|^)-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?=\s*(?:$|[,\]}#]))/y]
	],
	toml: [
		["comment", N],
		["key", /\[{1,2}[^\]\n]+\]{1,2}|(?<=^\s*)(?:[A-Za-z0-9_.-]+|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')(?=\s*=)/y],
		["string", /""".*?(?:"""|$)|'''.*?(?:'''|$)|"(?:[^"\\]|\\.)*"?|'(?:[^']|'')*'?/y],
		["literal", /\b(?:true|false)\b/y],
		["number", /-?\b\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?\b/y]
	],
	ini: [
		["comment", /[;#].*/y],
		["key", /\[[^\]\n]+\]|(?<=^\s*)(?:export\s+)?[A-Za-z0-9_.-]+(?=\s*[=:])/y],
		["string", P],
		["string", F],
		["literal", /\b(?:true|false|yes|no|on|off)\b/iy],
		["number", /-?\b\d+(?:\.\d+)?\b/y]
	],
	sql: [
		["comment", /--.*|\/\*.*?(?:\*\/|$)/y],
		["string", /'(?:[^']|'')*'?/y],
		["key", /"(?:[^"]|"")*"?/y],
		["number", /\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/y],
		R(p, m, !0)
	],
	rust: [
		["comment", M],
		["key", /#!?\[[^\]]*\]/y],
		["string", /b?r#*"[^"]*"#*|b?"(?:[^"\\]|\\.)*"?|b?'(?:[^'\\]|\\.)'/y],
		["number", /\b(?:0[xXbBoO][0-9a-fA-F_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?)(?:[iu](?:8|16|32|64|128|size)|f(?:32|64))?\b/y],
		R(v, m)
	],
	python: [
		["comment", N],
		["key", /@[A-Za-z_][A-Za-z0-9_.]*/y],
		["string", /[fFbBrRuU]{0,2}(?:""".*?(?:"""|$)|'''.*?(?:'''|$)|"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)/y],
		["number", j],
		R(g, h)
	],
	starlark: [
		["comment", N],
		["string", P],
		["string", F],
		["key", /\b[A-Za-z_][A-Za-z0-9_]*(?=\s*=(?!=))/y],
		["number", j],
		R(_, h)
	],
	go: [
		["comment", M],
		["string", P],
		["string", I],
		["string", /'(?:[^'\\]|\\.)'/y],
		["number", j],
		R(y, b)
	],
	typescript: [
		["comment", M],
		["key", /@[A-Za-z_][A-Za-z0-9_.]*|\b[A-Za-z_$][A-Za-z0-9_$]*(?=\s*:(?!:))/y],
		["string", P],
		["string", F],
		["string", I],
		["number", j],
		R(S, C)
	],
	javascript: [
		["comment", M],
		["key", /@[A-Za-z_][A-Za-z0-9_.]*|\b[A-Za-z_$][A-Za-z0-9_$]*(?=\s*:(?!:))/y],
		["string", P],
		["string", F],
		["string", I],
		["number", j],
		R(x, C)
	],
	proto: [
		["comment", M],
		["string", P],
		["string", F],
		["number", j],
		R(w, m)
	],
	shell: [
		["comment", N],
		["string", P],
		["string", F],
		["string", I],
		["key", /\$\{?[A-Za-z_][A-Za-z0-9_]*\}?|\b[A-Za-z_][A-Za-z0-9_]*(?==)/y],
		["number", j],
		R(T, m)
	],
	makefile: [
		["comment", N],
		["key", /(?<=^)\.?[A-Za-z0-9_./-]+(?=\s*:(?!=))|(?<=^\s*)[A-Za-z0-9_.-]+(?=\s*(?::=|\?=|\+=|=))|\$[({][A-Za-z0-9_.-]+[)}]/y],
		["string", P],
		["string", F],
		R(E, m)
	],
	dockerfile: [
		["comment", N],
		["string", P],
		["string", F],
		["key", /--[a-z0-9]+(?:-[a-z0-9]+)*(?==|\s|$)|\b[A-Za-z_][A-Za-z0-9_]*(?==)/y],
		["number", j],
		R(D, m, !0)
	],
	markdown: [
		["comment", /<!--.*?(?:-->|$)|(?<=^\s*)>.*/y],
		["keyword", /(?<=^\s*)#{1,6}\s+.*/y],
		["key", /\[[^\]]+\](?=\([^)]*\))|(?<=^\s*)(?:[-*+]|\d+\.)(?=\s)/y],
		["string", /`[^`]*`?/y]
	],
	css: [
		["comment", M],
		["string", P],
		["string", F],
		["literal", /#[0-9a-fA-F]{3,8}\b(?![A-Za-z0-9_-])|\b(?:inherit|initial|unset|none|auto|transparent|currentColor)\b|!important\b/y],
		["key", /(?<=^\s*)(?:--)?[A-Za-z-][A-Za-z0-9-]*(?=\s*:)|@[a-z-]+|[.#][A-Za-z_-][A-Za-z0-9_-]*/y],
		["number", /-?(?:\d+(?:\.\d+)?|\.\d+)(?:%|px|rem|em|vh|vw|ch|ms|s|deg|fr)?/y]
	],
	markup: [
		["comment", /<!--.*?(?:-->|$)/y],
		["string", P],
		["string", F],
		["keyword", /<\/[A-Za-z][A-Za-z0-9:._-]*>|\/?>|<[A-Za-z][A-Za-z0-9:._-]*/y],
		[(e, t) => /^\s*=/.test(t) ? "key" : "plain", /[A-Za-z_:][A-Za-z0-9:._-]*/y],
		["literal", /&(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/y]
	],
	nix: [
		["comment", /#.*|\/\*.*?(?:\*\/|$)/y],
		["string", /''.*?(?:''|$)|"(?:[^"\\]|\\.)*"?/y],
		z(O, /\b[A-Za-z_][A-Za-z0-9_.-]*/y),
		["number", j]
	],
	hcl: [
		["comment", /#.*|\/\/.*|\/\*.*?(?:\*\/|$)/y],
		["string", P],
		z(k, /\b[A-Za-z_][A-Za-z0-9_-]*/y),
		["number", j]
	]
}, V = /["'`#\-/;~<\[.@$*+>&!\w]/;
function H(e, t) {
	if (e.length > 2e3) return [{
		kind: "plain",
		text: e
	}];
	let n = B[t], r = [], i = (e, t) => {
		let n = r[r.length - 1];
		e === "plain" && n?.kind === "plain" ? n.text += t : r.push({
			kind: e,
			text: t
		});
	}, a = 0;
	for (; a < e.length;) {
		let t = !1;
		for (let [r, o] of n) {
			o.lastIndex = a;
			let n = o.exec(e);
			if (!n || n[0].length === 0) continue;
			let s = n[0];
			i(typeof r == "function" ? r(s, e.slice(a + s.length)) : r, s), a += s.length, t = !0;
			break;
		}
		if (!t) {
			let t = e.slice(a + 1).search(V), n = t < 0 ? e.length : a + 1 + t;
			i("plain", e.slice(a, n)), a = n;
		}
	}
	return r;
}
// src/files/CodeView.tsx
var U = o(function({ code: o, label: u, language: f, maxLines: p = 5e3, startLine: m = 1, highlightLines: h, wrap: g, defaultWrap: _ = !1, onWrapChange: v, truncatedNotice: y, copyable: b = !0, height: x, className: S, style: C, ...w }, T) {
	let E = e(), { locale: D } = t(), [O, k] = r({
		value: g,
		defaultValue: _,
		onChange: v
	}), A = s(() => {
		let e = o.replace(/\r\n?/g, "\n").split("\n");
		return e.length > 1 && e[e.length - 1] === "" && e.pop(), e;
	}, [o]), j = s(() => A.length > p ? A.slice(0, p) : A, [A, p]), M = s(() => new Set(h), [h]), N = d(f), P = s(() => N ? j.map((e) => H(e, N)) : null, [j, N]);
	return /* @__PURE__ */ l("div", {
		...w,
		ref: T,
		className: i("mtc-code-view", S),
		style: C,
		children: [
			/* @__PURE__ */ l("div", {
				className: "mtc-code-view-toolbar",
				children: [
					f && /* @__PURE__ */ c("span", {
						className: "mtc-code-view-language",
						children: f
					}),
					/* @__PURE__ */ c("span", {
						className: "mtc-code-view-count",
						children: E("code.lines", { count: n(A.length, { locale: D }) })
					}),
					/* @__PURE__ */ l("label", {
						className: "mtc-code-view-wrap",
						children: [/* @__PURE__ */ c("input", {
							type: "checkbox",
							checked: O,
							onChange: (e) => k(e.target.checked)
						}), E("code.wrap")]
					}),
					b && /* @__PURE__ */ c(a, {
						value: o,
						label: E("code.copy")
					})
				]
			}),
			(y || j.length < A.length) && /* @__PURE__ */ c("p", {
				className: "mtc-code-view-notice",
				role: "note",
				children: y ?? E("code.truncated", {
					shown: n(j.length, { locale: D }),
					total: n(A.length, { locale: D })
				})
			}),
			/* @__PURE__ */ c("pre", {
				className: "mtc-code-view-body",
				"data-wrap": O || void 0,
				tabIndex: 0,
				"aria-label": u,
				style: {
					"--mtc-code-start": m - 1,
					"--mtc-code-gutter": `${String(m + j.length - 1).length + 1}ch`,
					maxHeight: x
				},
				children: /* @__PURE__ */ c("code", { children: j.map((e, t) => /* @__PURE__ */ c("span", {
					className: "mtc-code-line",
					"data-highlight": M.has(m + t) || void 0,
					children: P ? P[t].map((e, t) => e.kind === "plain" ? e.text : /* @__PURE__ */ c("span", {
						className: "mtc-code-token",
						"data-token": e.kind,
						children: e.text
					}, t)) : e
				}, t)) })
			})
		]
	});
});
export { U as t };
