#!/usr/bin/env python3
"""从 analysis/out 的 t26 / t28 / t29 生成交互页网络图数据 networks.json。

只做搬运与坐标取整，不改动数值口径：
- hub    头部 H 常客 × 视频二部网（t26）：714 条视频、9,360 位跨 ≥2 条视频的常客、22,967 条边
- islands 长尾 B 发送者 × 视频二部网（t28）：3,940 条视频、3,809 位发送者、10,039 条边
- flow   PageRank 加权前 15 名（t29）：无权名次、加权名次、跨过视频数、弹幕条数
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent.parent / "analysis" / "out"
DST = HERE / "networks.json"


def rd(name):
    with open(OUT / name, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def r3(v):
    return round(float(v), 3)


def bipartite(video_file, sender_file, edge_file, video_cols, sender_cols):
    vs = rd(video_file)
    ss = rd(sender_file)
    es = rd(edge_file)
    vidx = {r["bvid"]: i for i, r in enumerate(vs)}
    sidx = {r["h"]: i for i, r in enumerate(ss)}
    videos = [video_cols(r) for r in vs]
    senders = [sender_cols(r) for r in ss]
    edges = []
    for r in es:
        si, vi = sidx.get(r["h"]), vidx.get(r["bvid"])
        if si is None or vi is None:
            raise SystemExit(f"edge endpoint missing: {r}")
        edges.append([si, vi])
    return videos, senders, edges, len(es)


# ---- 头部 H：常客与视频 ----
regions = sorted({r["region"] for r in rd("t26_dm_h_videos.csv")})
ridx = {k: i for i, k in enumerate(regions)}
hv, hs, he, hn = bipartite(
    "t26_dm_h_videos.csv", "t26_dm_h_senders.csv", "t26_dm_h_edges.csv",
    lambda r: [r3(r["x"]), r3(r["y"]), ridx[r["region"]], int(float(r["n_multi"])), int(float(r["n_senders"])), int(float(r["n_dm"])), int(float(r["view_last"]))],
    lambda r: [r3(r["x"]), r3(r["y"]), int(float(r["deg"])), int(float(r["n_dm"]))],
)
# 前三位跨视频最多的常客（145、131、112 条视频）
top_senders = sorted(range(len(hs)), key=lambda i: -hs[i][2])[:3]

# ---- 长尾 B：发送者与视频 ----
bv, bs, be, bn = bipartite(
    "t28_dm_b_videos.csv", "t28_dm_b_senders.csv", "t28_dm_b_edges.csv",
    lambda r: [r3(r["x"]), r3(r["y"]), int(float(r["comp"])), int(float(r["n_multi"])), int(float(r["n_senders"]))],
    lambda r: [r3(r["x"]), r3(r["y"]), int(float(r["deg"]))],
)

# ---- PageRank：加权前 15 ----
ps = rd("t29_pagerank_senders.csv")
top = sorted(ps, key=lambda r: int(float(r["rank_w"])))[:15]
flow = [{
    "rankW": int(float(r["rank_w"])), "rankU": int(float(r["rank_u"])), "rankDeg": int(float(r["rank_deg"])),
    "deg": int(float(r["deg"])), "n_dm": int(float(r["n_dm"])), "shareW": float(r["share_w"]),
    "shareU": float(r["share_u"]), "dmPer": float(r["dm_per_video"]),
    "riser": int(float(r["deg"])) <= 8,
} for r in top]

summary = {r["key"]: float(r["value"]) for r in rd("t29_pagerank_summary.csv")}

data = {
    "hub": {"videos": hv, "senders": hs, "edges": he, "regions": regions, "top": top_senders,
            "n_videos": 714, "n_senders": 9360, "n_edges": 22967},
    "islands": {"videos": bv, "senders": bs, "edges": be},
    "flow": {"top": flow, "summary": {k: summary[k] for k in (
        "senders", "videos", "edges", "gini_deg", "gini_u", "gini_w", "spearman_deg_vs_pru",
        "spearman_ndm_vs_prw", "n_risers_into_top15", "senders_50pct_pr", "senders_50pct_prw", "senders_50pct_deg")}},
}
DST.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
print(f"wrote {DST.name} {DST.stat().st_size/1024:.0f} KB: hub {len(hv)}v/{len(hs)}s/{hn}e, islands {len(bv)}v/{len(bs)}s/{bn}e, flow {len(flow)} rows, top senders {top_senders}")
