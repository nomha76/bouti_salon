#!/usr/bin/env python3
"""퇴사임당 스킬팩 검사 도구 (파이썬 표준 라이브러리만 사용, 인터넷 연결 없음)

사용법 (윈도우는 python 또는 py, 맥은 python3):
  python imdang.py hook  hooks.txt            훅 후보 점수 매기기 (한 줄에 하나)
  python imdang.py hook  --text "훅 한 줄"
  python imdang.py beats script.txt --target 30   릴스 대본 시간표 (한 줄 = 한 비트)
  python imdang.py human draft.txt             AI 말투 검사
  python imdang.py simsa draft.txt             심의 자체점검
  python imdang.py caption caption.txt --keyword 연말정산   캡션 미리보기
  python imdang.py audit posts.csv             게시물 성과 분석
  python imdang.py check draft.txt             human + simsa 한 번에
파일 대신 --text "내용" 으로 바로 넣을 수도 있다.
"""
import argparse
import csv
import json
import re
import statistics
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

DATA = Path(__file__).resolve().parent.parent / "data"
SIGNATURE = "— 퇴사임당의 가정 경제 공부"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def read_input(args):
    if getattr(args, "text", None):
        return args.text
    if getattr(args, "file", None):
        return Path(args.file).read_text(encoding="utf-8-sig")
    return sys.stdin.read()


def syllables(s):
    """말할 때 걸리는 길이를 음절로 어림. 한글 1, 숫자 1자리 1.5, 영문 2글자 1."""
    hangul = len(re.findall(r"[가-힣]", s))
    digits = len(re.findall(r"\d", s))
    latin = len(re.findall(r"[A-Za-z]", s))
    return hangul + digits * 1.5 + latin / 2


# ---------------------------------------------------------------- hook
READER = r"엄마|맘|부모|아빠|맞벌이|신혼|사회초년생|첫 월급|직장인|임산부|아이|자녀|우리 ?집|라면|당신|님"
TENSION = r"손해|날렸|후회|절대|몰랐|놓친|안 알려|아무도|실수|왜|진짜|반대로|아니에요|vs|가능할까|저만|금지|하면 안|망"
DEALBREAKERS = [
    (r"^\s*안녕하세요", "인사로 시작. 피드에서 인사를 들으러 온 사람은 없어요."),
    (r"^\s*(오늘은|이번 시간)", "'오늘은'으로 시작. 6초쯤에 나올 문장으로 바로 시작하세요."),
    (r"(에 대해|에 대하여)\s*(알아보|살펴보)", "교과서식 도입."),
    (r"스크롤\s*(멈|그만)|잠깐만요", "'스크롤 멈춰'는 관심을 구걸하는 말이에요."),
]


def score_hook(line):
    s = line.strip()
    parts, notes = {}, []
    parts["구체성"] = 25 if re.search(r"\d", s) else (12 if re.search(r"[한두세네다섯]\s*(가지|번|개)", s) else 0)
    parts["독자 호명"] = 15 if re.search(READER, s) else 0
    two_numbers = len(re.findall(r"\d[\d,.]*\s*(만\s*)?원|\d+\s*(배|년|개월|%)", s)) >= 2
    parts["긴장·반전"] = 20 if (re.search(TENSION, s) or two_numbers) else (8 if s.endswith("?") else 0)
    syl = syllables(s)
    parts["짧음"] = 20 if syl <= 18 else (12 if syl <= 24 else (5 if syl <= 32 else 0))
    parts["바로 본론"] = 20
    for rx, why in DEALBREAKERS:
        if re.search(rx, s):
            parts["바로 본론"] = 0
            notes.append(why)
    simsa = load("simsa-rules.json")["rules"]
    for r in simsa:
        if r["level"] == "high" and re.search(r["regex"], s):
            notes.append(f"심의 위험: {r['name']} — {r['fix']}")
    total = sum(parts.values())
    if notes:
        total = min(total, 40)
    full = {"구체성": 25, "독자 호명": 15, "긴장·반전": 20, "짧음": 20, "바로 본론": 20}
    weakest = min(parts, key=lambda k: parts[k] / full[k])
    if parts[weakest] == full[weakest]:
        weakest = "없음"
    grade = "강함" if total >= 75 else ("보통" if total >= 50 else "약함")
    return total, grade, weakest, syl, notes


def classify_hook(line):
    hooks = load("hooks.json")["hooks"]
    keys = {3: r"절대.*하면 안", 4: r"후회", 5: r"해요\s*마요", 6: r"우리\s*집은 왜|우리집은 왜", 7: r"라면", 8: r"반대로",
            9: r"\d+월\s*\d+일\s*전", 10: r"vs", 11: r"[×x]\s*\d", 12: r"가장 먼저", 13: r"내 꿈은", 14: r"아무도 안",
            16: r"하나라도", 17: r"뜻이 아니|아니에요", 18: r"가능할까", 19: r"저만 그런", 20: r"핵심은 딱", 2: r"만에", 1: r"날렸|손해|\d[\d,]*\s*만\s*원.*\d[\d,]*\s*만\s*원"}
    for hid, rx in keys.items():
        if re.search(rx, line):
            return next(h["name"] for h in hooks if h["id"] == hid)
    return "-"


def cmd_hook(args):
    lines = [l for l in read_input(args).splitlines() if l.strip()]
    rows = sorted(((score_hook(l), l) for l in lines), key=lambda x: -x[0][0])
    print("훅 순위")
    print("=" * 70)
    for i, ((total, grade, weakest, syl, notes), line) in enumerate(rows):
        mark = "->" if i == 0 else "  "
        print(f"{mark} {total:3d} {grade}  {line.strip()}")
        print(f"        공식: {classify_hook(line)} · 약 {syl/6:.1f}초 · 가장 약한 점: {weakest}")
        for n in notes:
            print(f"        ✗ {n}")
    if rows and rows[0][0][0] < 50:
        print("\n1등이 50점 미만이에요. 문장을 다듬기보다 훅 공식을 바꿔보세요.")


# ---------------------------------------------------------------- beats
CONCRETE = r"\d|원|만 원|년|개월|%|가지|통장|카드|계좌|가계부|아이|남편"


def cmd_beats(args):
    lines = [l.strip() for l in read_input(args).splitlines() if l.strip()]
    sps = args.sps
    t, flags, vague_run = 0.0, [], 0
    print(f"비트 시간표 · {len(lines)}줄 · 초당 {sps}음절 기준 · 목표 {args.target}초")
    print("=" * 72)
    for i, l in enumerate(lines):
        d = syllables(l) / sps
        tag = "훅" if i == 0 else ("마무리" if i == len(lines) - 1 else "")
        print(f"  {int(t//60)}:{t%60:04.1f}  {d:4.1f}초  {tag:4s} {l[:46]}{'…' if len(l) > 46 else ''}")
        if i == 0 and d > 3:
            flags.append(f"훅이 {d:.1f}초예요. 3초 안으로 줄이세요.")
        if d > 4:
            flags.append(f"{i+1}번째 줄이 {d:.1f}초예요. 나누거나 그 사이에 화면을 바꾸세요.")
        vague_run = 0 if re.search(CONCRETE, l) else vague_run + 1
        if vague_run == 3:
            flags.append(f"{i-1}~{i+1}번째 줄에 숫자나 구체적인 말이 없어요. 여기서 이탈해요.")
        t += d
    print("-" * 72)
    first = set(re.findall(r"[가-힣0-9]{2,}", lines[0])) if lines else set()
    last = set(re.findall(r"[가-힣0-9]{2,}", lines[-1])) if lines else set()
    common = first & last - {"그리고", "저는", "제가", "우리"}
    if common:
        flags.append(f"좋아요: 마지막 줄이 훅의 '{sorted(common)[0]}'을(를) 다시 말해요. 다시 보기가 늘어요.")
    else:
        flags.append("마지막 줄에 훅의 단어 하나를 다시 넣으면 반복 재생이 자연스러워요.")
    diff = t - args.target
    flags.append(f"총 {t:.1f}초 · 목표보다 {abs(diff):.1f}초 {'길어요. 줄이세요.' if diff > 0 else '짧아요. 짧으면 보통 더 좋아요.'}")
    for f in flags:
        print(f"  - {f}")
    print("\n※ 말하는 속도는 사람마다 달라요. 실제로 한 번 읽어보고 --sps 값을 맞추세요.")


# ---------------------------------------------------------------- human
def run_human(text):
    body = text.replace(SIGNATURE, "")
    hits, penalty = [], 0
    for p in load("ai-tells-ko.json")["patterns"]:
        found = re.findall(p["regex"], body)
        n = len(found)
        over = p.get("count_over")
        if over is not None:
            if n > over:
                hits.append((p, n))
                penalty += p["weight"]
        elif n:
            hits.append((p, n))
            penalty += p["weight"] * (1 if p.get("weak") else min(n, 2))
    strong = [h for h in hits if not h[0].get("weak")]
    weak = [h for h in hits if h[0].get("weak")]
    if not strong and len(weak) == 1:
        penalty = 0
    return max(0, 100 - penalty), hits


def cmd_human(args, text=None):
    text = text if text is not None else read_input(args)
    score, hits = run_human(text)
    verdict = "통과" if score >= 80 else ("손보기" if score >= 60 else "다시 쓰기")
    print(f"사람 냄새 점수 {score}/100 · {verdict}")
    for p, n in sorted(hits, key=lambda h: -h[0]["weight"]):
        tag = " (약한 신호)" if p.get("weak") else ""
        print(f"  - {p['name']} ×{n}{tag}: {p['fix']}")
    if not hits:
        print("  AI 티 나는 패턴이 없어요.")


# ---------------------------------------------------------------- simsa
def run_simsa(text):
    out = []
    for r in load("simsa-rules.json")["rules"]:
        m = re.findall(r["regex"], text)
        if not m:
            continue
        if "requires_any" in r:
            ok1 = any(re.search(x, text) for x in r["requires_any"])
            ok2 = any(re.search(x, text) for x in r.get("requires_any_2", [".*"]))
            if ok1 and ok2:
                continue
        if r.get("requires_year") and re.search(r"20\d\d\s*년", text):
            continue
        out.append(r)
    return out


def cmd_simsa(args, text=None):
    text = text if text is not None else read_input(args)
    hits = run_simsa(text)
    order = {"high": 0, "mid": 1, "low": 2}
    label = {"high": "🔴 높음", "mid": "🟡 중간", "low": "⚪ 낮음"}
    if any(h["level"] == "high" for h in hits):
        verdict = "🔴 고치기 전에는 올리지 마세요"
    elif hits:
        verdict = "🟡 확인하고 고치면 돼요"
    else:
        verdict = "🟢 자동 점검에서 걸린 것 없음"
    print(f"심의 자체점검: {verdict}")
    for h in sorted(hits, key=lambda h: order[h["level"]]):
        print(f"  {label[h['level']]} {h['name']}: {h['why']} → {h['fix']}")
    print("※ 자동 점검은 1차 필터예요. 문맥상 문제없는 경우(예: '원금 보장 아닙니다')는 Claude가 판단해요.")


def cmd_check(args):
    text = read_input(args)
    cmd_human(args, text)
    print()
    cmd_simsa(args, text)


# ---------------------------------------------------------------- caption
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿⭐✅❌]")


def cmd_caption(args):
    text = read_input(args).strip()
    lines = text.splitlines()
    preview = text[:125]
    print("피드에서 보이는 부분 (약 125자 또는 첫 2줄, 짧은 쪽)")
    print("+" + "-" * 58 + "+")
    shown = "\n".join(lines[:2])
    shown = shown if len(shown) < len(preview) else preview
    for l in shown.splitlines():
        print(f"| {l[:56]}")
    print("+" + "-" * 48 + " ... 더 보기 +")
    tags = re.findall(r"#\S+", text)
    emojis = EMOJI.findall(text)
    print(f"\n글자 수 {len(text)} · 해시태그 {len(tags)}개 · 이모지 {len(emojis)}개")
    if len(tags) > 5:
        print("  - 해시태그가 많아요. 3~5개로 줄이세요.")
    if len(emojis) > 4:
        print("  - 이모지가 많아요. 3~4개 이하로.")
    if lines and re.search(r"^(안녕하세요|오늘은)", lines[0]):
        print("  - 첫 줄이 인사·도입이에요. 더 보기를 누르게 할 문장으로 바꾸세요.")
    if args.keyword:
        if args.keyword in text:
            pos = text.find(args.keyword)
            print(f"  - '{args.keyword}' 키워드가 {'더 보기 전에 보여요' if pos < len(shown) else '더 보기 뒤에 있어요. 뒤쪽 CTA에도 한 번 더 넣으세요'}.")
        else:
            print(f"  - '{args.keyword}' 키워드가 캡션에 없어요.")


# ---------------------------------------------------------------- audit
def num(v):
    try:
        return float(str(v).replace(",", "").strip() or 0)
    except ValueError:
        return 0.0


def cmd_audit(args):
    with open(args.file, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        print("데이터가 없어요.")
        return
    need = ["제목", "도달", "저장", "공유", "팔로우"]
    miss = [c for c in need if c not in rows[0]]
    if miss:
        print(f"CSV에 이 열이 필요해요: {', '.join(miss)} (있으면 좋은 열: 날짜, 형식, 댓글, 훅공식)")
        return
    for r in rows:
        r["_reach"] = num(r["도달"]) or 1
        r["_sr"] = (num(r["저장"]) + num(r["공유"])) / r["_reach"] * 100
        r["_fr"] = num(r["팔로우"]) / r["_reach"] * 1000
    med_reach = statistics.median(r["_reach"] for r in rows) or 1
    med_sr = statistics.median(r["_sr"] for r in rows) or 0.0001
    med_fr = statistics.median(r["_fr"] for r in rows) or 0.0001
    for r in rows:
        r["_score"] = (r["_reach"] / med_reach) + (r["_sr"] / med_sr) + (r["_fr"] / med_fr)
    rows.sort(key=lambda r: -r["_score"])
    print(f"게시물 {len(rows)}개 · 내 중간값 대비 배수 (도달 / 저장+공유율 / 팔로우 전환)")
    print("=" * 78)
    for r in rows:
        print(f"  {r['_score']:4.1f}  도달 {r['_reach']/med_reach:3.1f}배 · 저장공유 {r['_sr']/med_sr:3.1f}배 · 팔로우 {r['_fr']/med_fr:3.1f}배  {r['제목'][:28]}"
              f"  [{r.get('형식', '')}{'/' + r['훅공식'] if r.get('훅공식') else ''}]")
    total_f = sum(num(r["팔로우"]) for r in rows)
    print("-" * 78)
    print(f"이 기간 팔로우 증가 합계 {int(total_f)}명 · 게시물당 평균 {total_f/len(rows):.1f}명")


def main():
    ap = argparse.ArgumentParser(description="퇴사임당 스킬팩 검사 도구")
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ["hook", "human", "simsa", "check", "caption", "beats"]:
        p = sub.add_parser(name)
        p.add_argument("file", nargs="?")
        p.add_argument("--text")
        if name == "beats":
            p.add_argument("--target", type=float, default=30)
            p.add_argument("--sps", type=float, default=6.0, help="초당 음절 수 (기본 6)")
        if name == "caption":
            p.add_argument("--keyword")
    p = sub.add_parser("audit")
    p.add_argument("file")
    args = ap.parse_args()
    {"hook": cmd_hook, "beats": cmd_beats, "human": cmd_human, "simsa": cmd_simsa,
     "check": cmd_check, "caption": cmd_caption, "audit": cmd_audit}[args.cmd](args)


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:
        pass
