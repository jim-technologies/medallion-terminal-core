import { t as e } from "./rolldown-runtime-CGnMp29N.js";
import { f as t, g as n, m as r } from "./States-D1XobC-f.js";
import { i } from "./FormControls-D_RYbh51.js";
import { t as a } from "./Pagination-7bX5XE0A.js";
import { t as o } from "./DataGrid-D7tPxAIr.js";
import { Lt as s, at as c, dt as l, jt as ee, ot as te, tt as u, ut as d } from "./MultiDashboard-BL_XziwV.js";
import { n as f, t as p } from "./CursorPager-CoDif4ci.js";
import { t as m } from "./useWatchAction-BTz4nqZc.js";
import { t as ne } from "./useSubmitAction-afJf4wqv.js";
import { n as re, r as h, t as g } from "./RecordFields-CIzJaaOI.js";
import { useEffect as _, useId as ie, useMemo as ae, useState as v } from "react";
import { jsx as y, jsxs as b } from "react/jsx-runtime";
// src/widgets/RecordGrid.tsx
var x = /* @__PURE__ */ e({ RecordGrid: () => S });
function oe(e) {
	return e.filter((e) => e.type === "grid" || e.type === "list");
}
function se(e, t) {
	return e == null && t == null ? 0 : e == null ? 1 : t == null ? -1 : typeof e == "number" && typeof t == "number" ? e - t : l(e).localeCompare(l(t), void 0, {
		numeric: !0,
		sensitivity: "base"
	});
}
function S({ data: e, options: x, widgetId: S }) {
	let w = ae(() => te(e), [e]), T = x ?? {}, { backendUrl: E, ctx: D, setCtx: O } = ee(), k = ne(S), [A, ce] = v(""), [le, j] = v(0), [M, N] = v(null), [P, F] = v(null), [I, L] = v(T.view_id ?? ""), R = ie();
	if (_(() => {
		L(T.view_id ?? "");
	}, [T.view_id]), !w) return /* @__PURE__ */ y(s, { children: "No record set" });
	let z = oe(w.views), B = z.find((e) => e.id === I) ?? z.find((e) => e.id === w.activeViewId) ?? z[0], V = (T.visible_fields?.length ? T.visible_fields : B?.visibleFields.length ? B.visibleFields : w.fields.map((e) => e.key)).map((e) => w.fields.find((t) => t.key === e)).filter((e) => !!e), H = Math.max(1, T.page_size ?? 25), U = f(S, T), W = !!w.nextPageToken || !!D[U], G = T.record_id_key ?? "record_id", K = T.table_id_key ?? "table_id", q = w.capabilities.update && T.inline_edit !== !1 && E !== void 0, J = (() => {
		let e = u(w.records, B), t = A.trim().toLowerCase();
		return t && (e = e.filter((e) => V.some((n) => l(e.values[n.key]).toLowerCase().includes(t)))), M && (e = [...e].sort((e, t) => {
			let n = se(e.values[M.field], t.values[M.field]);
			return M.descending ? -n : n;
		})), e;
	})(), Y = W ? 1 : Math.max(1, Math.ceil(J.length / H)), X = Math.min(le, Y - 1), Z = W ? J : J.slice(X * H, (X + 1) * H), Q = (e) => {
		O(K, w.tableId), O(G, e.id);
		for (let [t, n] of Object.entries(e.context)) O(t, n);
	}, ue = () => {
		O(K, w.tableId), O(G, T.new_record_value ?? "new");
	}, $ = async () => {
		P && !k.submitting && await k.submit({
			actionId: w.capabilities.updateActionId,
			params: {
				workspace_id: w.workspaceId,
				table_id: w.tableId,
				record_id: P.record.id,
				revision: P.record.revision,
				values: { [P.field.key]: P.value }
			},
			successMessage: `${d(w, P.record)} updated`,
			refreshTarget: "*",
			onComplete: (e) => {
				m(e.status) || F(null);
			}
		});
	}, de = V.map((e) => ({
		id: e.key,
		header: e.label,
		kind: C(e),
		grow: e.key === w.primaryField,
		primary: e.key === w.primaryField,
		accessor: (t) => t.values[e.key],
		align: e.type === "number" || e.type === "currency" || e.type === "percent" ? "end" : "start",
		cell: (i, { editing: a }) => {
			if (!a || !P) return /* @__PURE__ */ y(re, {
				field: e,
				value: i.values[e.key],
				context: "grid"
			});
			let o = h(e) === "overlay", s = /* @__PURE__ */ y(g, {
				field: e,
				value: P.value,
				onChange: (e) => F((t) => t && {
					...t,
					value: e
				}),
				label: e.label,
				describedBy: o && e.type === "long_text" ? R : void 0,
				autoFocus: !0,
				disabled: k.submitting,
				onCommit: () => void $(),
				onCancel: () => F(null)
			});
			return o ? /* @__PURE__ */ b("div", {
				className: "mtc-data-grid-editor",
				children: [s, /* @__PURE__ */ b("div", {
					className: "mtc-data-grid-editor-actions",
					children: [
						e.type === "long_text" && /* @__PURE__ */ y("span", {
							id: R,
							className: "mtc-data-grid-editor-hint",
							children: "Shift+Enter adds a line"
						}),
						/* @__PURE__ */ y(t, {
							size: "small",
							variant: "ghost",
							"aria-label": "Cancel edit",
							onClick: () => F(null),
							children: "Cancel"
						}),
						/* @__PURE__ */ y(t, {
							size: "small",
							intent: "primary",
							variant: "solid",
							"aria-label": `Save ${e.label}`,
							disabled: k.submitting,
							onClick: () => void $(),
							children: "Save"
						})
					]
				})]
			}) : /* @__PURE__ */ b("div", {
				className: "mtc-data-grid-editor",
				children: [
					s,
					/* @__PURE__ */ y(r, {
						icon: /* @__PURE__ */ y(n, { name: "check" }),
						size: "small",
						variant: "ghost",
						"aria-label": `Save ${e.label}`,
						disabled: k.submitting,
						onClick: () => void $()
					}),
					/* @__PURE__ */ y(r, {
						icon: /* @__PURE__ */ y(n, { name: "close" }),
						size: "small",
						variant: "ghost",
						"aria-label": "Cancel edit",
						onClick: () => F(null)
					})
				]
			});
		}
	}));
	return /* @__PURE__ */ b("div", {
		className: "h-full flex flex-col min-h-0 gap-2",
		children: [/* @__PURE__ */ b("div", {
			className: "flex items-center gap-2",
			children: [
				T.search !== !1 && /* @__PURE__ */ y(i, {
					type: "search",
					size: "small",
					value: A,
					onChange: (e) => {
						ce(e.target.value), j(0);
					},
					"aria-label": `Search ${w.tableName || "records"}`,
					placeholder: `Search ${w.tableName || "records"}…`,
					className: "min-w-0 flex-1"
				}),
				z.length > 1 && /* @__PURE__ */ y("select", {
					value: B?.id ?? "",
					onChange: (e) => {
						L(e.target.value), j(0), N(null);
					},
					className: "mtc-input max-w-[12rem]",
					"data-size": "small",
					"aria-label": "Saved view",
					children: z.map((e) => /* @__PURE__ */ y("option", {
						value: e.id,
						children: e.name
					}, e.id))
				}),
				w.capabilities.create && /* @__PURE__ */ y(t, {
					size: "small",
					intent: "primary",
					startIcon: /* @__PURE__ */ y(n, { name: "add" }),
					onClick: ue,
					children: "New"
				})
			]
		}), /* @__PURE__ */ y(o, {
			label: w.tableName || "Records",
			className: "min-h-0 flex-1",
			columns: de,
			rows: Z,
			rowKey: (e) => e.id,
			rowLabel: (e) => d(w, e),
			selection: "single",
			selectedKeys: D[G] ? [D[G]] : [],
			onSelectionChange: (e) => {
				let t = Z.find((t) => t.id === e[0]);
				t && Q(t);
			},
			onRowActivate: Q,
			onCellEdit: q ? (e, t) => {
				let n = V.find((e) => e.key === t);
				n && q && c(n) && F({
					record: e,
					field: n,
					value: e.values[n.key]
				});
			} : void 0,
			editingCell: P ? {
				rowKey: P.record.id,
				columnId: P.field.key,
				layout: h(P.field)
			} : null,
			onEditCancel: () => F(null),
			sort: M ? {
				columnId: M.field,
				direction: M.descending ? "descending" : "ascending"
			} : null,
			onSortChange: (e) => {
				N(e ? {
					field: e.columnId,
					descending: e.direction === "descending"
				} : null), j(0);
			},
			sortMode: "server",
			empty: /* @__PURE__ */ y(s, { children: "No matching records" }),
			rowProps: (e) => ({ "data-mtc-record-id": e.id }),
			footer: /* @__PURE__ */ b("div", {
				className: "flex w-full items-center justify-between gap-3",
				children: [/* @__PURE__ */ b("span", { children: [
					J.length,
					" shown",
					w.total != null && w.total !== J.length ? ` · ${w.total} total` : "",
					B ? ` · ${B.name}` : ""
				] }), W ? /* @__PURE__ */ y(p, {
					nextPageToken: w.nextPageToken,
					widgetId: S,
					options: T,
					ariaLabel: "Record pages"
				}) : Y > 1 && /* @__PURE__ */ y(a, {
					label: "Record pages",
					page: X + 1,
					pageCount: Y,
					onPageChange: (e) => j(e - 1)
				})]
			})
		})]
	});
}
function C(e) {
	let { type: t } = e;
	if (t === "date") return "date";
	if (t === "datetime" || t === "created_at" || t === "updated_at") return "datetime";
	if (t === "boolean") return "boolean";
	if (t === "multi_select" || e.allowMultiple) return "list";
	if (t === "single_select" || (t === "user" || t === "link") && e.choices.length > 0) return "enum";
}
export { x as n, S as t };
