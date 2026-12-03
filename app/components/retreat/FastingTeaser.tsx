"use client";

import {
  animate,
  motion,
  useMotionValue,
  useScroll,
  useTransform,
  type Variants,
} from "framer-motion";
import { Anton, Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import { useEffect, useRef, useState, type ReactNode } from "react";

const titleFont = Noto_Serif_KR({
  weight: "300",
  subsets: ["latin"],
  display: "swap",
});

const posterFont = Anton({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const posterSubFont = Noto_Sans_KR({
  weight: "900",
  subsets: ["latin"],
  display: "swap",
});

const EASE_IN_OUT: [number, number, number, number] = [0.42, 0, 0.58, 1];
const HIKER_DELAY = 0.2;
const HIKER_S = 1.2;
// 인물이 흑백 배경 위에 다 들어선 뒤 찢김이 시작된다
const TEAR_DELAY = HIKER_DELAY + HIKER_S + 0.15;
const CRACK_S = 0.55;
const PULL_S = 1.6;
const NAV_H = 52;
// 일정표 공개 여부. false 면 회색 자리표시만 보인다
const SCHEDULE_PUBLISHED = true;
const ACCENT = "#e8c983";
const POSTER_INK = "#2a237a";
const POSTER_SUB = "#6c62c4";

const HERO_IMAGES = [
  "/retreat/2026fasting-dawn.jpg",
  "/retreat/2026fasting-torn.webp",
  "/retreat/2026fasting-fiber.webp",
  "/retreat/2026fasting-keep.webp",
  "/retreat/2026fasting-hiker.png",
  "/retreat/2026fasting-hiker-gray.png",
] as const;
// 이미지가 끝내 오지 않아도 이 시간이 지나면 인트로를 시작한다
const PRELOAD_TIMEOUT_MS = 3000;

const TORN_VARIANTS = {
  intact: { x: "0%", y: "0%", rotate: 0, opacity: 1 },
  torn: {
    x: ["0%", "0.5%", "72%"],
    y: ["0%", "-0.4%", "-8%"],
    rotate: [0, 0.8, 17],
    opacity: [1, 1, 0],
    transition: {
      delay: TEAR_DELAY,
      duration: CRACK_S + PULL_S,
      times: [0, CRACK_S / (CRACK_S + PULL_S), 1],
      ease: ["easeOut", [0.55, 0, 0.8, 0.4]],
      opacity: {
        delay: TEAR_DELAY + CRACK_S + PULL_S * 0.7,
        duration: PULL_S * 0.3,
      },
    },
  },
} satisfies Variants;

// 찢김 모양·그림자·흑백 인물은 scripts/bake-fasting-hero.py 로 미리 구운 이미지다 (런타임 clip-path/filter 를 쓰지 않는다)

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.08 },
  transition: { duration: 0.85, ease: EASE_IN_OUT },
};

const SECTIONS = [
  { id: "theme", label: "주제" },
  { id: "info", label: "안내" },
  { id: "fee", label: "회비" },
  { id: "schedule", label: "일정" },
  { id: "apply", label: "신청" },
] as const;

const SCRIPTURE = [
  { n: 18, t: "너희는 이전 일을 기억하지 말며 옛날 일을 생각하지 말라" },
  {
    n: 19,
    t: "보라 내가 새 일을 행하리니 이제 나타낼 것이라 너희가 그것을 알지 못하겠느냐 반드시 내가 광야에 길을 사막에 강을 내리니",
  },
  {
    n: 20,
    t: "장차 들짐승 곧 승냥이와 타조도 나를 존경할 것은 내가 광야에 물을, 사막에 강들을 내어 내 백성, 내가 택한 자에게 마시게 할 것임이라",
  },
  { n: 21, t: "이 백성은 내가 나를 위하여 지었나니 나의 찬송을 부르게 하려 함이니라" },
] as const;

const KEY_VERSES = new Set<number>([19]);

const KINDS = {
  worship: { label: "예배 · 집회", rgb: "232,201,131" },
  lecture: { label: "특강", rgb: "143,184,232" },
  prayer: { label: "기도", rgb: "185,163,232" },
  meal: { label: "섭식", rgb: "127,209,185" },
  life: { label: "생활", rgb: "160,170,190" },
} as const;

type Kind = keyof typeof KINDS;

// 30분 단위 슬롯. 24 이상은 다음 날 새벽 (24 = 00:00, 24.5 = 00:30)
const SLOT = 0.5;
const DAY_START = 6;
const DAY_END = 25;
const SLOTS = Array.from({ length: (DAY_END - DAY_START) / SLOT }, (_, i) => DAY_START + i * SLOT);

// start·span 은 시간 단위 (12.5 = 12:30, span 1.5 = 90분)
type TableCell = { title: string; sub?: string; span: number; kind: Kind };

const COL_DAYS = [
  {
    label: "28일(월)",
    day: "월",
    date: "12.28",
    theme: "개인과 가정",
    cells: new Map<number, TableCell>([
      [10, { title: "등록 및 짐 정리", span: 1, kind: "life" }],
      [11, { title: "개회 예배", sub: "최향규 간사", span: 1.5, kind: "worship" }],
      [12.5, { title: "휴식", span: 0.5, kind: "life" }],
      [13, { title: "전체 집회 Ⅰ", sub: "서상복 목사", span: 2.5, kind: "worship" }],
      [15.5, { title: "휴식", span: 0.5, kind: "life" }],
      [16, { title: "기도 합주회 1", span: 2.5, kind: "prayer" }],
      [18.5, { title: "휴식", span: 0.5, kind: "life" }],
      [19, { title: "저녁집회 Ⅰ", sub: "주종훈 목사", span: 3, kind: "worship" }],
      [22, { title: "순별 기도회", span: 1, kind: "prayer" }],
      [23, { title: "취침", span: 2, kind: "life" }],
    ]),
  },
  {
    label: "29일(화)",
    day: "화",
    date: "12.29",
    theme: "나라와 캠퍼스",
    cells: new Map<number, TableCell>([
      [6, { title: "기상 및 세면", span: 1, kind: "life" }],
      [7, { title: "새벽 기도", sub: "최승재, 윤성근 간사", span: 1, kind: "prayer" }],
      [8, { title: "순별 Q.T 및 나눔", span: 1, kind: "prayer" }],
      [9, { title: "휴식 및 이동", span: 0.5, kind: "life" }],
      [9.5, { title: "전체 집회 Ⅱ", sub: "박성민 목사", span: 2, kind: "worship" }],
      [11.5, { title: "SOON OUTDOOR", span: 1, kind: "life" }],
      [12.5, { title: "기도 합주회 2", span: 2, kind: "prayer" }],
      [14.5, { title: "선택 특강", sub: "졸업반 모임", span: 2, kind: "lecture" }],
      [16.5, { title: "1차 섭식", span: 2, kind: "meal" }],
      [18.5, { title: "저녁집회 Ⅱ", sub: "정선원 간사", span: 3.5, kind: "worship" }],
      [22, { title: "지구 및 캠퍼스 모임", span: 3, kind: "life" }],
    ]),
  },
  {
    label: "30일(수)",
    day: "수",
    date: "12.30",
    theme: "파송",
    cells: new Map<number, TableCell>([
      [6, { title: "기상 및 세면", span: 1, kind: "life" }],
      [7, { title: "새벽 기도", sub: "최승재, 윤성근 간사", span: 1, kind: "prayer" }],
      [8, { title: "2차 섭식", sub: "청소 및 짐 정리", span: 1.5, kind: "meal" }],
      [9.5, { title: "폐회 예배", sub: "윤희영 간사", span: 1, kind: "worship" }],
    ]),
  },
] as const;

const PRE_REG_DEADLINE = "11월 27일(금)";
// 가등록 마감 다음 날 0시(KST). D-day 계산 기준
const PRE_REG_END = Date.parse("2026-11-28T00:00:00+09:00");

function preRegDday(now: number) {
  const days = Math.floor((PRE_REG_END - now) / 86_400_000);
  if (days < 0) return "마감";
  return days === 0 ? "D-DAY" : `D-${days}`;
}

const FEES = [
  {
    name: "가등록",
    price: "6만원",
    note: `가등록 기간 ${PRE_REG_DEADLINE}까지`,
    highlight: true,
    parts: [
      { label: "가등록금", price: "2만원", sub: `${PRE_REG_DEADLINE}까지`, strong: true },
      { label: "완등록금", price: "4만원", sub: "나머지 금액" },
    ],
  },
  { name: "현장등록", price: "7만원", note: "당일 현장에서 등록 시" },
] as const;

const APPLY_STEPS = [
  {
    title: "인터넷 등록",
    desc: "신청하기를 통해 인터넷 등록을 신청합니다.",
  },
  {
    title: "가등록",
    desc: `가등록 기간(2026년 ${PRE_REG_DEADLINE}까지) 내에 각 캠퍼스 재정담당자에게 가등록금 2만원을 납부하면 가등록이 완료됩니다.`,
    emphasis: `2026년 ${PRE_REG_DEADLINE}까지`,
  },
  {
    title: "특강 신청",
    desc: "특강 신청 기간에 선착순으로 앱에서 특강 신청을 진행합니다. 신청 오픈 날짜와 시각은 추후 공지됩니다.",
  },
  {
    title: "완등록",
    desc: "각 캠퍼스 재정담당자에게 완등록금 4만원을 납부하면 완등록이 완료됩니다.",
  },
] as const;

const MAP_URL = `https://map.naver.com/p/search/${encodeURIComponent("감림산기도원")}`;

function timeLabel(t: number) {
  const h = Math.floor(t);
  const m = Math.round((t - h) * 60);
  return `${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function cellEntries(cells: Map<number, TableCell>) {
  const entries: [number, TableCell][] = [];
  cells.forEach((cell, start) => entries.push([start, cell]));
  return entries;
}

function isCovered(cells: Map<number, TableCell>, slot: number) {
  return cellEntries(cells).some(([start, cell]) => slot > start && slot < start + cell.span);
}

function kindColor(kind: Kind, alpha = 1) {
  return `rgba(${KINDS[kind].rgb},${alpha})`;
}

function SectionCard({
  id,
  index,
  eyebrow,
  title,
  scrollMargin,
  children,
}: {
  id: string;
  index: number;
  eyebrow: string;
  title: string;
  scrollMargin: number;
  children: ReactNode;
}) {
  return (
    <motion.article
      id={id}
      className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-8"
      style={{ scrollMarginTop: scrollMargin }}
      {...fadeUp}
    >
      <header className="mb-6 flex items-baseline gap-3 border-b border-white/10 pb-4">
        <span className={`${titleFont.className} text-sm`} style={{ color: ACCENT }}>
          {String(index).padStart(2, "0")}
        </span>
        <h2 className={`${titleFont.className} text-[22px] text-[#f3efe6]`}>{title}</h2>
        <span className="ml-auto text-[11px] uppercase tracking-[0.2em] text-white/30">
          {eyebrow}
        </span>
      </header>
      {children}
    </motion.article>
  );
}

function KindLegend() {
  return (
    <ul className="mb-5 flex flex-wrap gap-x-4 gap-y-2">
      {(Object.keys(KINDS) as Kind[]).map((kind) => (
        <li key={kind} className="flex items-center gap-1.5 text-[12px] text-white/55">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: kindColor(kind) }}
          />
          {KINDS[kind].label}
        </li>
      ))}
    </ul>
  );
}

function DayList({ dayIndex }: { dayIndex: number }) {
  const col = COL_DAYS[dayIndex];
  return (
    <ol className="space-y-2">
      {cellEntries(col.cells).map(([start, cell]) => (
        <li
          key={start}
          className="flex items-stretch gap-3 rounded-xl border border-white/[0.06] p-3"
          style={{ backgroundColor: kindColor(cell.kind, 0.06) }}
        >
          <span
            className="w-1 shrink-0 rounded-full"
            style={{ backgroundColor: kindColor(cell.kind) }}
          />
          <div className="w-[74px] shrink-0 pt-0.5 text-[13px] tabular-nums leading-5 text-white/60">
            {timeLabel(start)}
            <span className="block text-[11px] text-white/30">
              ~ {timeLabel(start + cell.span)}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium leading-6 text-white/90">{cell.title}</p>
            {cell.sub ? (
              <p className="mt-0.5 text-[13px] leading-5 text-white/50">{cell.sub}</p>
            ) : null}
          </div>
          <span
            className="self-start rounded-full px-2 py-0.5 text-[11px]"
            style={{ color: kindColor(cell.kind), backgroundColor: kindColor(cell.kind, 0.12) }}
          >
            {KINDS[cell.kind].label.split(" ")[0]}
          </span>
        </li>
      ))}
    </ol>
  );
}

// muted: 일정 미공개 상태의 회색 자리표시 (필터 대신 색·텍스트를 직접 바꿔 스크롤 비용을 없앤다)
function TimeGrid({ compact = false, muted = false }: { compact?: boolean; muted?: boolean }) {
  const color = (kind: Kind, alpha = 1) =>
    muted ? `rgba(160,170,190,${alpha * 0.5})` : kindColor(kind, alpha);
  return (
    <table
      className={`w-full table-fixed border-separate text-center ${
        compact ? "border-spacing-[3px] text-[10.5px]" : "border-spacing-1 text-[13px]"
      }`}
    >
      <thead>
        <tr>
          <th className={compact ? "w-9" : "w-16"} />
          {COL_DAYS.map((col, i) => (
            <th
              key={col.label}
              className={`${titleFont.className} rounded-lg bg-white/[0.06] font-normal ${
                muted ? "text-white/40" : "text-white/80"
              } ${compact ? "py-1.5 text-[11px]" : "py-2.5 tracking-[0.06em]"}`}
            >
              {muted ? `${i + 1}일차` : col.label}
              {muted ? null : (
                <span
                  className={`mt-0.5 block font-sans text-white/45 ${
                    compact ? "text-[9px]" : "text-[11px] tracking-normal"
                  }`}
                >
                  {col.theme}
                </span>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {SLOTS.map((slot) => (
          <tr key={slot} className={compact ? "h-3.5" : "h-5"}>
            {Number.isInteger(slot) ? (
              <th
                rowSpan={2}
                className={`text-right align-top font-normal tabular-nums text-white/35 ${
                  compact ? "pr-1 text-[9.5px]" : "pr-2 text-[12px]"
                }`}
              >
                {compact ? String(slot % 24).padStart(2, "0") : timeLabel(slot)}
              </th>
            ) : null}
            {COL_DAYS.map((col) => {
              if (isCovered(col.cells, slot)) return null;
              const cell = col.cells.get(slot);
              if (!cell) return <td key={col.label} />;
              const short = cell.span <= SLOT;
              return (
                <td
                  key={col.label}
                  rowSpan={cell.span / SLOT}
                  className={`border-l-2 align-middle ${
                    compact
                      ? `rounded-md px-1 ${short ? "py-0" : "py-1"}`
                      : `rounded-lg px-2 ${short ? "py-0.5" : "py-1.5"}`
                  }`}
                  style={{
                    borderColor: color(cell.kind),
                    backgroundColor: color(cell.kind, 0.1),
                  }}
                >
                  {muted ? (
                    <span className="mx-auto block h-1.5 w-3/5 rounded-full bg-white/10" />
                  ) : (
                    <p className="break-keep leading-snug text-white/90">{cell.title}</p>
                  )}
                  {cell.sub && !muted ? (
                    <p
                      className={`mt-0.5 break-keep leading-snug text-white/50 ${
                        compact ? "text-[9px]" : "text-[11px]"
                      }`}
                    >
                      {cell.sub}
                    </p>
                  ) : null}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function FastingTeaser() {
  const [ready, setReady] = useState(false);
  const [vw, setVw] = useState(390);
  const [vh, setVh] = useState(844);
  const [active, setActive] = useState<string>(SECTIONS[0].id);
  const [dayIndex, setDayIndex] = useState(0);
  const [showAll, setShowAll] = useState(true);
  const [tornGone, setTornGone] = useState(false);
  // 서버/클라이언트 시각 차로 hydration 이 어긋나지 않도록 D-day 는 마운트 후에 계산한다
  const [dday, setDday] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const crack = useMotionValue(0);
  const crackMask = useTransform(crack, (t) => {
    if (t >= 1) return "none";
    const p = t * 110;
    return `linear-gradient(to bottom, #000 ${Math.max(0, p - 10)}%, transparent ${p}%)`;
  });

  const smallH = (vw * 9) / 16;
  const shrinkDist = Math.max(vh - smallH, 1);
  const scrollMargin = NAV_H + 16;
  const heroDim = useTransform(scrollY, (y) =>
    Math.min(0.6, Math.max(0, (y - shrinkDist) / smallH) * 0.6),
  );

  const heroH = useTransform(scrollY, (y) => {
    const t = easeInOut(Math.min(1, Math.max(0, y / shrinkDist)));
    return vh + (smallH - vh) * t;
  });
  const titleScale = useTransform(scrollY, (y) => {
    const t = easeInOut(Math.min(1, Math.max(0, y / shrinkDist)));
    return 1 - 0.42 * t;
  });
  const eventOpacity = useTransform(scrollY, (y) =>
    Math.max(0, 1 - y / (shrinkDist * 0.5)),
  );

  useEffect(() => {
    const update = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const toTop = () => window.scrollTo(0, 0);
    toTop();
    const raf = requestAnimationFrame(toTop);
    window.addEventListener("load", toTop);
    window.addEventListener("pageshow", toTop);
    setDday(preRegDday(Date.now()));
    let cancelled = false;
    const preload = Promise.all(
      HERO_IMAGES.map((src) => {
        const img = new Image();
        img.src = src;
        return img.decode().catch(() => undefined);
      }),
    );
    const timeout = new Promise((resolve) => setTimeout(resolve, PRELOAD_TIMEOUT_MS));
    Promise.race([preload, timeout]).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("load", toTop);
      window.removeEventListener("pageshow", toTop);
      window.history.scrollRestoration = prev;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const control = animate(crack, 1, {
      delay: TEAR_DELAY,
      duration: CRACK_S,
      ease: "easeIn",
    });
    return () => control.stop();
  }, [ready, crack]);

  // 스크롤 이벤트마다 레이아웃을 읽지 않도록, 섹션 경계가 네비 아래 기준선(line)을 넘거나
  // 섹션·페이지 끝 센티넬의 가시성이 바뀔 때만 IntersectionObserver 가 다시 계산하게 한다.
  useEffect(() => {
    const line = scrollMargin + 8;
    const sections = SECTIONS.map(({ id }) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    let atBottom = false;
    const update = () => {
      if (atBottom) {
        setActive(SECTIONS[SECTIONS.length - 1].id);
        return;
      }
      let current: string = SECTIONS[0].id;
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= line) current = el.id;
      }
      setActive(current);
    };

    const lineObserver = new IntersectionObserver(update, {
      rootMargin: `-${line}px 0px -${Math.max(0, vh - line - 1)}px 0px`,
    });
    const viewObserver = new IntersectionObserver(update);
    sections.forEach((el) => {
      lineObserver.observe(el);
      viewObserver.observe(el);
    });
    const bottomObserver = new IntersectionObserver(([entry]) => {
      atBottom = entry.isIntersecting;
      update();
    });
    if (bottomRef.current) bottomObserver.observe(bottomRef.current);

    return () => {
      lineObserver.disconnect();
      viewObserver.disconnect();
      bottomObserver.disconnect();
    };
  }, [scrollMargin, vh]);

  const goTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="w-full [overflow-anchor:none]" style={{ backgroundColor: "#050d1c" }}>
      <motion.section
        className="fixed inset-x-0 top-0 z-10 w-full overflow-hidden"
        style={{ height: heroH, containerType: "size" }}
      >
        {/* 16:9 무대를 cover 로 깔고, 세로 화면에서는 찢김선이 보이도록 왼쪽 42% 지점을 기준으로 자른다 */}
        <div
          className="absolute"
          style={{
            width: "max(100cqw, 177.78cqh)",
            height: "max(100cqh, 56.25cqw)",
            left: "calc((100cqw - max(100cqw, 177.78cqh)) * 0.42)",
            top: "calc((100cqh - max(100cqh, 56.25cqw)) * 0.5)",
          }}
        >
          <motion.img
            src="/retreat/2026fasting-dawn.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            // 찢긴 조각 이미지가 아직 없을 때 컬러가 먼저 비쳐 '크롭이 사라진' 화면이 되지 않도록 ready 전에는 숨긴다
            initial={{ scale: 1.08, opacity: 0 }}
            animate={ready ? { scale: 1, opacity: 1 } : { scale: 1.08, opacity: 0 }}
            transition={{
              delay: TEAR_DELAY + CRACK_S,
              duration: 2.6,
              ease: EASE_IN_OUT,
              opacity: { duration: 0 },
            }}
          />

          {tornGone ? null : (
            <motion.img
              src="/retreat/2026fasting-torn.webp"
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              style={{ transformOrigin: "100% 100%" }}
              variants={TORN_VARIANTS}
              initial="intact"
              animate={ready ? "torn" : "intact"}
              // 'intact' 제자리 애니메이션 완료 콜백이 ready 이후 호출되면 조각이 미리 사라지므로, 'torn' 완료만 받는다
              onAnimationComplete={(definition) => {
                if (definition === "torn") setTornGone(true);
              }}
            />
          )}

          <motion.img
            src="/retreat/2026fasting-fiber.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            style={{ WebkitMaskImage: crackMask, maskImage: crackMask }}
          />
          <img
            src="/retreat/2026fasting-keep.webp"
            alt="폭풍 구름 아래 절벽이 종이처럼 찢겨 나가고, 그 뒤로 해가 뜨는 산골짜기와 굽이치는 강이 드러나는 장면"
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* 원본 1672×941 캔버스에서 잘라낸 인물 영역의 위치(%) — 찢긴 조각이 사라진 뒤 흑백 위 레이어를 걷어 컬러로 바꾼다 */}
          <motion.div
            className="absolute"
            style={{ left: "39.713%", top: "49.734%", width: "7.895%", height: "35.069%" }}
            initial={{ opacity: 0, x: "-22%", y: "8%" }}
            animate={ready ? { opacity: 1, x: "0%", y: "0%" } : { opacity: 0, x: "-22%", y: "8%" }}
            transition={{ delay: HIKER_DELAY, duration: HIKER_S, ease: EASE_IN_OUT }}
          >
            <img src="/retreat/2026fasting-hiker.png" alt="" className="absolute inset-0 h-full w-full" />
            <motion.img
              src="/retreat/2026fasting-hiker-gray.png"
              alt=""
              className="absolute inset-0 h-full w-full"
              initial={{ opacity: 1 }}
              animate={{ opacity: ready ? 0 : 1 }}
              transition={{ delay: TEAR_DELAY + CRACK_S + PULL_S, duration: 0.9, ease: EASE_IN_OUT }}
            />
          </motion.div>
        </div>

        <motion.div
          className="absolute inset-x-0 top-[8%] z-30 origin-top px-5 text-center sm:left-auto sm:right-[5%] sm:origin-top-right sm:px-0 sm:text-right"
          style={{ scale: titleScale }}
          initial={{ opacity: 0, y: 14 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 1.2, ease: EASE_IN_OUT, delay: TEAR_DELAY + CRACK_S + 1 }}
        >
          <h1
            className={`${posterFont.className} text-[3.6rem] uppercase leading-[0.9] sm:text-[clamp(4rem,9vw,10.5rem)]`}
            style={{ color: POSTER_INK }}
          >
            No way?
            <br />
            God’s way!
          </h1>
          <p
            className={`${posterSubFont.className} mt-3 text-[1.2rem] leading-snug sm:text-[clamp(1.25rem,2.7vw,3.2rem)]`}
            style={{ color: POSTER_SUB }}
          >
            길이 없는 곳에
            <br />
            길을 만드시는 하나님
          </p>
          <p
            className={`${posterSubFont.className} mt-1 text-[12px] sm:text-[clamp(0.8rem,1.1vw,1.3rem)]`}
            style={{ color: POSTER_SUB }}
          >
            사 43:18–21
          </p>
        </motion.div>

        <motion.div
          className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+112px)] z-30 px-5 text-center text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.55)]"
          style={{ opacity: eventOpacity }}
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 1.2, ease: EASE_IN_OUT, delay: TEAR_DELAY + CRACK_S + 1.4 }}
          >
            <p className={`${posterSubFont.className} text-[1.6rem] sm:text-[clamp(1.8rem,3.6vw,4rem)]`}>
              2026 부산CCC 금식수련회
            </p>
            <p className="mt-1 text-[14px] font-medium sm:text-[clamp(0.95rem,1.7vw,1.9rem)]">
              12월 28–30일 / 감림산기도원
            </p>
          </motion.div>

          {/* 첫 화면이 히어로로 꽉 차 아래에 안내가 있다는 걸 알 수 없다는 피드백 → 스크롤 유도 */}
          <motion.button
            type="button"
            onClick={() => goTo(SECTIONS[0].id)}
            className="mx-auto mt-5 flex flex-col items-center gap-1 text-[12px] font-medium tracking-[0.12em] text-white/85"
            initial={{ opacity: 0 }}
            animate={{ opacity: ready ? 1 : 0 }}
            transition={{ duration: 0.8, ease: EASE_IN_OUT, delay: TEAR_DELAY + CRACK_S + 2.2 }}
          >
            스크롤해서 안내 보기
            <motion.svg
              aria-hidden
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.6, ease: EASE_IN_OUT, repeat: Infinity }}
            >
              <path d="m6 9 6 6 6-6" />
            </motion.svg>
          </motion.button>
        </motion.div>

        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-40 bg-[#050d1c]"
          style={{ opacity: heroDim }}
        />
      </motion.section>

      <div aria-hidden style={{ height: shrinkDist }} />

      <section
        className="relative z-20 rounded-t-3xl bg-[#050d1c] pb-24 shadow-[0_-24px_48px_rgba(0,0,0,0.55)]"
        style={{ marginTop: smallH }}
      >
        <nav
          className="sticky top-0 z-30 rounded-t-3xl border-b border-white/10 bg-[#050d1c]/95"
          style={{ height: NAV_H }}
          aria-label="섹션 바로가기"
        >
          <ul className="mx-auto flex h-full max-w-3xl items-center gap-1 overflow-x-auto px-4 sm:justify-center sm:px-8">
            {SECTIONS.map(({ id, label }) => {
              const on = active === id;
              return (
                <li key={id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => goTo(id)}
                    className={`rounded-full px-4 py-1.5 text-[14px] transition-colors duration-300 ${
                      on ? "bg-[#f3efe6] text-[#050d1c]" : "text-white/55 hover:text-white/85"
                    }`}
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mx-auto w-full max-w-3xl px-4 pt-10 sm:px-8">
          <motion.div className="mb-10 text-center" {...fadeUp}>
            <p className="text-[12px] tracking-[0.3em] text-white/40">
              2026 부산지구 CCC
            </p>
            <p className={`${titleFont.className} mt-2 text-[26px] text-[#f3efe6] sm:text-3xl`}>
              금식수련회
            </p>
          </motion.div>

          <motion.dl
            className="mb-10 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
            {...fadeUp}
          >
            {[
              { k: "일시", v: "12.28 – 12.30", s: "월 – 수 · 2박 3일" },
              { k: "장소", v: "감림산기도원", s: "경남 양산시" },
              { k: "회비", v: "6만원", s: "가등록 ~ 11.27(금)", accent: true },
              { k: "신청", v: "CCC 커뮤니티 앱", s: "앱에서만 신청" },
            ].map((item) => (
              <div
                key={item.k}
                className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3.5"
              >
                <dt className="text-[12px] text-white/45">{item.k}</dt>
                <dd className="mt-1 text-[16px] font-medium text-white/90">{item.v}</dd>
                <dd
                  className={`mt-0.5 text-[12px] ${"accent" in item ? "font-medium" : "text-white/40"}`}
                  style={"accent" in item ? { color: ACCENT } : undefined}
                >
                  {item.s}
                </dd>
              </div>
            ))}
          </motion.dl>

          <motion.button
            type="button"
            onClick={() => goTo("fee")}
            className="-mt-6 mb-10 flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left"
            style={{ borderColor: ACCENT, backgroundColor: `${ACCENT}1f` }}
            {...fadeUp}
          >
            <span
              className="shrink-0 rounded-full px-3 py-1 text-[13px] font-bold tabular-nums text-[#050d1c]"
              style={{ backgroundColor: ACCENT }}
            >
              {dday ?? "가등록"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] text-white/60">가등록 마감</span>
              <span
                className={`${titleFont.className} block text-[20px] leading-snug sm:text-[22px]`}
                style={{ color: ACCENT }}
              >
                <span className="hidden sm:inline">2026년 </span>
                {PRE_REG_DEADLINE}까지
              </span>
              <span className="mt-0.5 block text-[12px] text-white/55">
                <span className="hidden sm:inline">캠퍼스 재정담당자에게 </span>가등록금 2만원 납부
              </span>
            </span>
            <span aria-hidden className="shrink-0 text-white/40">
              →
            </span>
          </motion.button>

          <div className="space-y-5">
            <SectionCard id="theme" index={1} eyebrow="Theme" title="주제" scrollMargin={scrollMargin}>
              <p
                className={`${titleFont.className} text-center text-2xl leading-relaxed text-[#f3efe6] sm:text-[28px]`}
              >
                No Way? God’s Way!
              </p>
              <p className="mt-2 text-center text-[16px] text-white/70">
                길이 없는 곳에 길을 만드시는 하나님
              </p>
              <p className="mt-2 text-center text-[13px] text-white/45">
                이사야 43장 18–21절
              </p>
              <ol className="mt-7 space-y-3">
                {SCRIPTURE.map((verse) => {
                  const key = KEY_VERSES.has(verse.n);
                  return (
                    <li
                      key={verse.n}
                      className={`flex gap-3 rounded-xl px-3 py-2.5 text-[15px] leading-7 ${
                        key ? "bg-white/[0.05] text-white/90" : "text-white/55"
                      }`}
                    >
                      <span
                        className={`${titleFont.className} w-5 shrink-0 text-[13px] leading-7`}
                        style={{ color: key ? ACCENT : "rgba(255,255,255,0.3)" }}
                      >
                        {verse.n}
                      </span>
                      <span>{verse.t}</span>
                    </li>
                  );
                })}
              </ol>
            </SectionCard>

            <SectionCard id="info" index={2} eyebrow="Info" title="안내" scrollMargin={scrollMargin}>
              <dl className="space-y-5 text-[15px]">
                <div className="flex gap-4">
                  <dt className="w-14 shrink-0 text-[13px] leading-6 text-white/45">일시</dt>
                  <dd className="text-white/90">
                    2026년 12월 28일(월) – 30일(수)
                    <span className="mt-0.5 block text-[13px] text-white/45">
                      2박 3일
                    </span>
                  </dd>
                </div>
                <div className="flex gap-4">
                  <dt className="w-14 shrink-0 text-[13px] leading-6 text-white/45">장소</dt>
                  <dd className="min-w-0 flex-1 text-white/90">
                    감림산기도원
                    <span className="mt-0.5 block text-[13px] text-white/45">
                      경상남도 양산시 하북면 감림산길 55
                    </span>
                    <a
                      href={MAP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[13px] text-white/75 transition-colors hover:border-white/30 hover:text-white"
                    >
                      지도에서 보기
                      <span aria-hidden>→</span>
                    </a>
                  </dd>
                </div>
              </dl>
            </SectionCard>

            <SectionCard id="fee" index={3} eyebrow="Fee" title="회비" scrollMargin={scrollMargin}>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {FEES.map((fee) => {
                  const highlight = "highlight" in fee && fee.highlight;
                  return (
                    <li
                      key={fee.name}
                      className="rounded-2xl border px-4 py-4"
                      style={{
                        borderColor: highlight ? `${ACCENT}66` : "rgba(255,255,255,0.1)",
                        backgroundColor: highlight ? `${ACCENT}14` : "rgba(255,255,255,0.03)",
                      }}
                    >
                      <div className="flex items-center justify-between sm:flex-col sm:items-start sm:gap-3">
                        <div>
                          <p className="text-[15px] font-medium text-white/90">{fee.name}</p>
                          <p className="mt-0.5 text-[12px] text-white/45">{fee.note}</p>
                        </div>
                        <p
                          className={`${titleFont.className} shrink-0 whitespace-nowrap text-2xl`}
                          style={{ color: highlight ? ACCENT : "#f3efe6" }}
                        >
                          {fee.price}
                        </p>
                      </div>
                      {"parts" in fee ? (
                        <dl className="mt-4 grid grid-cols-2 gap-2">
                          {fee.parts.map((part) => {
                            const strong = "strong" in part && part.strong;
                            return (
                              <div
                                key={part.label}
                                className="rounded-xl border px-3 py-2.5"
                                style={{
                                  borderColor: strong ? ACCENT : "rgba(255,255,255,0.08)",
                                  backgroundColor: strong ? `${ACCENT}26` : "rgba(255,255,255,0.03)",
                                }}
                              >
                                <dt
                                  className="text-[12px] font-medium"
                                  style={{ color: strong ? ACCENT : "rgba(255,255,255,0.5)" }}
                                >
                                  {part.label}
                                </dt>
                                <dd
                                  className={`${titleFont.className} mt-0.5 ${strong ? "text-[22px]" : "text-[18px]"}`}
                                  style={{ color: strong ? ACCENT : "rgba(255,255,255,0.75)" }}
                                >
                                  {part.price}
                                </dd>
                                <dd className="text-[11px] text-white/40">{part.sub}</dd>
                              </div>
                            );
                          })}
                        </dl>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 flex gap-2 rounded-xl bg-white/[0.04] px-4 py-3 text-[13px] leading-6 text-white/60">
                <span aria-hidden style={{ color: ACCENT }}>
                  !
                </span>
                가등록 없이 당일 현장에서 등록하면 추가 비용이 발생합니다.
              </p>
            </SectionCard>

            <SectionCard id="schedule" index={4} eyebrow="Time Table" title="일정" scrollMargin={scrollMargin}>
              {SCHEDULE_PUBLISHED ? (
                <>
                <KindLegend />

                <div className="sm:hidden">
                  <div className="mb-3 flex justify-end">
                    <button
                      type="button"
                      aria-pressed={showAll}
                      onClick={() => setShowAll((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[13px] text-white/75 transition-colors active:bg-white/10"
                    >
                      <span aria-hidden>{showAll ? "☰" : "▦"}</span>
                      {showAll ? "일자별로 보기" : "한꺼번에 보기"}
                    </button>
                  </div>

                  {showAll ? (
                    <TimeGrid compact />
                  ) : (
                    <>
                      <div
                        role="tablist"
                        aria-label="날짜 선택"
                        className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-white/[0.05] p-1"
                      >
                        {COL_DAYS.map((col, i) => {
                          const on = dayIndex === i;
                          return (
                            <button
                              key={col.label}
                              type="button"
                              role="tab"
                              aria-selected={on}
                              onClick={() => setDayIndex(i)}
                              className={`rounded-xl py-2 text-center transition-colors duration-300 ${
                                on ? "bg-[#f3efe6] text-[#050d1c]" : "text-white/55"
                              }`}
                            >
                              <span className="block text-[11px] opacity-70">{i + 1}일차</span>
                              <span className="text-[14px] font-medium">
                                {col.date} ({col.day})
                              </span>
                              <span className="block text-[10px] opacity-60">{col.theme}</span>
                            </button>
                          );
                        })}
                      </div>
                      <DayList dayIndex={dayIndex} />
                    </>
                  )}
                </div>

                <div className="hidden sm:block">
                  <TimeGrid />
                </div>
                </>
              ) : (
                <div className="relative">
                  <div aria-hidden className="pointer-events-none select-none">
                    <div className="sm:hidden">
                      <TimeGrid compact muted />
                    </div>
                    <div className="hidden sm:block">
                      <TimeGrid muted />
                    </div>
                  </div>
                  <div className="absolute inset-0 flex items-start justify-center pt-24">
                    <p className="rounded-full border border-white/20 bg-[#050d1c] px-5 py-2.5 text-[15px] text-white/85">
                      일정표는 추후 공개됩니다
                    </p>
                  </div>
                </div>
              )}
            </SectionCard>

            <SectionCard id="apply" index={5} eyebrow="Apply" title="신청 방법" scrollMargin={scrollMargin}>
              <ol className="relative space-y-6 pl-11">
                <span
                  aria-hidden
                  className="absolute bottom-3 left-[15px] top-3 w-px bg-white/15"
                />
                {APPLY_STEPS.map((step, i) => (
                  <li key={step.title} className="relative">
                    <span
                      className="absolute -left-11 top-0 flex h-8 w-8 items-center justify-center rounded-full border text-[13px] font-medium"
                      style={{
                        borderColor: `${ACCENT}80`,
                        color: ACCENT,
                        backgroundColor: "#0b1426",
                      }}
                    >
                      {i + 1}
                    </span>
                    <p className="text-[16px] font-medium leading-8 text-white/90">{step.title}</p>
                    <p className="mt-0.5 text-[14px] leading-6 text-white/55">
                      {"emphasis" in step
                        ? step.desc.split(step.emphasis).flatMap((chunk, j) =>
                            j === 0
                              ? [chunk]
                              : [
                                  <strong key={j} className="font-semibold" style={{ color: ACCENT }}>
                                    {step.emphasis}
                                  </strong>,
                                  chunk,
                                ],
                          )
                        : step.desc}
                    </p>
                  </li>
                ))}
              </ol>
              <p className="mt-7 rounded-xl border border-white/10 px-4 py-3 text-center text-[13px] leading-6 text-white/55">
                신청은 <span className="text-white/85">CCC 커뮤니티 앱</span>에서만 진행됩니다.
              </p>
            </SectionCard>
          </div>
        </div>
      </section>
      <div ref={bottomRef} aria-hidden className="h-px" />
    </main>
  );
}
