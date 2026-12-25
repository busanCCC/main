"use client";

import { motion, MotionConfig, useScroll, useTransform } from "framer-motion";
import { Noto_Serif_KR } from "next/font/google";
import { useEffect, useState, type ReactNode } from "react";
import TstSchedule from "./TstSchedule";
import { DAYS } from "./tstScheduleData";

const titleFont = Noto_Serif_KR({
  weight: ["400", "600"],
  subsets: ["latin"],
  display: "swap",
});

const EASE_IN_OUT: [number, number, number, number] = [0.42, 0, 0.58, 1];
const NAV_H = 52;
const SCROLL_MARGIN = NAV_H + 16;
const ACCENT = "#f7a56f";
const BG = "#0a1738";

const POSTER_SRC = "/retreat/2027tst-poster.webp";
const POSTER_RATIO = 1540 / 1078;
// 히어로가 16:9 로 줄었을 때 포스터 레터링이 가운데 오도록 올리는 양 (포스터 너비 대비)
const POSTER_LIFT = 0.045;
// 세로로 긴 폰에서는 레터링이 잘리지 않는 한도까지 포스터를 키워 아래 문구와의 빈틈을 줄인다
const POSTER_MAX_ZOOM = 1.22;
const HERO_INFO_H = 150;
// 가로 화면 히어로 조건. 아래 Tailwind 의 min-aspect-ratio:5/4 와 같은 값이어야 한다
const LANDSCAPE_QUERY = "(min-aspect-ratio: 5/4)";

const PRE_REG_START = Date.parse("2026-12-30T00:00:00+09:00");
// 가등록 마감 다음 날 0시(KST)
const PRE_REG_END = Date.parse("2027-01-18T00:00:00+09:00");
const DAY_MS = 86_400_000;

const MAP_URL = `https://map.naver.com/p/search/${encodeURIComponent("거제 썬트리팜")}`;

const SECTIONS = [
  { id: "theme", label: "주제" },
  { id: "info", label: "안내" },
  { id: "fee", label: "회비" },
  { id: "schedule", label: "일정" },
  { id: "apply", label: "신청" },
] as const;

const SUMMARY = [
  { k: "일시", v: "2.1 – 2.5", s: "월 – 금, 4박 5일" },
  { k: "장소", v: "썬트리팜", s: "경남 거제시" },
  { k: "회비", v: "18만원", s: "왕복 차비 3만원 별도" },
  { k: "가등록", v: "12.30 – 1.17", s: "CCC 커뮤니티 앱에서 신청" },
] as const;

const FEES = [
  { name: "회비", price: "180,000원" },
  { name: "왕복 차비", price: "30,000원" },
] as const;

const APPLY_STEPS = [
  {
    title: "앱에서 신청",
    desc: "2026년 12월 30일(수)부터 2027년 1월 17일(주일)까지 CCC 커뮤니티 앱에서 신청합니다. 신청은 앱에서만 받습니다.",
  },
  {
    title: "가등록금 납부",
    desc: "가등록 기간 안에 각 캠퍼스 재정담당자에게 가등록금 3만원을 납부합니다. 가등록금은 회비 18만원에 포함됩니다.",
  },
  {
    title: "완등록",
    desc: "각 캠퍼스 재정담당자에게 남은 회비 15만원과 왕복 차비 3만원을 납부합니다.",
  },
  {
    title: "출발",
    desc: "2월 1일(월) 오전 9시까지 센터로 모여 9시 30분에 함께 출발합니다.",
  },
] as const;

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.08 },
  transition: { duration: 0.8, ease: EASE_IN_OUT },
};

function preRegStatus(now: number) {
  if (now < PRE_REG_START) {
    return { badge: `D-${Math.ceil((PRE_REG_START - now) / DAY_MS)}`, label: "가등록 시작까지" };
  }
  const days = Math.floor((PRE_REG_END - now) / DAY_MS);
  if (days < 0) return { badge: "마감", label: "가등록이 마감되었습니다" };
  return { badge: days === 0 ? "D-DAY" : `D-${days}`, label: "가등록 마감까지" };
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function SectionCard({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <motion.article
      id={id}
      className="rounded-3xl bg-white/[0.055] p-5 sm:p-8"
      style={{ scrollMarginTop: SCROLL_MARGIN }}
      {...fadeUp}
    >
      <h2 className={`${titleFont.className} mb-6 text-[23px] font-semibold text-[#f7f1e6]`}>
        {title}
      </h2>
      {children}
    </motion.article>
  );
}

function Hero() {
  // 서버 렌더와 맞추기 위한 초깃값. 마운트 직후 실제 크기로 바뀐다
  const [viewport, setViewport] = useState({ w: 390, h: 844, landscape: false });
  const { scrollY } = useScroll();

  useEffect(() => {
    const media = window.matchMedia(LANDSCAPE_QUERY);
    const update = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight, landscape: media.matches });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const { w, h, landscape } = viewport;
  // 세로 화면은 16:9 띠로 줄어들고, 가로 화면은 전체 높이를 유지한 채 본문이 위로 덮는다
  const smallH = landscape ? h : Math.min(h, (w * 9) / 16);
  const shrinkDist = h - smallH;
  const posterW = Math.min(w * POSTER_MAX_ZOOM, Math.max(w, (h - HERO_INFO_H) / POSTER_RATIO));
  const progress = (y: number) =>
    shrinkDist > 0 ? Math.min(1, Math.max(0, y / shrinkDist)) : 0;

  const heroH = useTransform(scrollY, (y) => h - shrinkDist * progress(y));
  const posterY = useTransform(scrollY, (y) => -posterW * POSTER_LIFT * progress(y));
  const infoOpacity = useTransform(scrollY, (y) => Math.max(0, 1 - progress(y) * 2.5));
  const infoVisibility = useTransform(infoOpacity, (o) => (o > 0 ? "visible" : "hidden"));
  const dim = useTransform(scrollY, (y) =>
    Math.min(0.6, Math.max(0, (y - shrinkDist) / smallH) * 0.6),
  );

  return (
    <>
      <motion.section
        className="fixed inset-x-0 top-0 z-10 overflow-hidden"
        style={{ height: heroH, backgroundColor: BG }}
      >
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, ease: EASE_IN_OUT }}
        >
          {/* 가로 화면: 포스터 아래쪽(무너진 성벽과 기도하는 사람)만 채우고 레터링을 하늘 위에 따로 얹는다 */}
          <img
            src={POSTER_SRC}
            alt=""
            className="hidden h-full w-full object-cover object-[50%_97%] [@media(min-aspect-ratio:5/4)]:block"
          />
          <motion.div
            className="relative [@media(min-aspect-ratio:5/4)]:hidden"
            style={{
              y: posterY,
              width: posterW,
              height: posterW * POSTER_RATIO,
              marginLeft: (w - posterW) / 2,
            }}
          >
            <img
              src={POSTER_SRC}
              alt="2027 TST Stand in the Gap 포스터. 무너진 성벽 사이에서 무릎 꿇고 하늘을 보며 기도하는 사람"
              className="h-full w-full max-w-none"
            />
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-1/6"
              style={{ background: `linear-gradient(to top, ${BG}, transparent)` }}
            />
          </motion.div>
        </motion.div>

        <motion.div
          className="absolute inset-x-0 bottom-0 px-6 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] pt-24 text-white [@media(min-aspect-ratio:5/4)]:hidden"
          style={{
            opacity: infoOpacity,
            visibility: infoVisibility,
            background: `linear-gradient(to top, ${BG} 55%, transparent)`,
          }}
        >
          <HeroInfo />
        </motion.div>

        <motion.div
          className="absolute inset-y-0 left-[6vw] hidden w-[min(40vw,72vh)] flex-col justify-center text-white [@media(min-aspect-ratio:5/4)]:flex"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, ease: EASE_IN_OUT, delay: 0.5 }}
        >
          <img
            src="/retreat/2027tst-lettering.webp"
            alt="2027 TST, Stand in the Gap, Eze 22:30"
            className="mb-[5vh] w-full"
          />
          <HeroInfo />
        </motion.div>

        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ opacity: dim, backgroundColor: BG }}
        />
      </motion.section>
      <div aria-hidden style={{ height: h }} />
    </>
  );
}

function HeroInfo() {
  return (
    <div className="[text-shadow:0_1px_12px_rgba(10,23,56,0.7)]">
      <p className={`${titleFont.className} text-[21px] font-semibold leading-snug sm:text-[26px]`}>
        무너진 데를 막아서자
      </p>
      <p className="mt-2 text-[15px] leading-6 text-white/90 sm:text-[17px] sm:leading-7">
        2027년 2월 1일(월) – 5일(금)
        <br />
        거제 썬트리팜
      </p>
      <button
        type="button"
        onClick={() => scrollToSection(SECTIONS[0].id)}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#f7f1e6] px-5 py-2.5 text-[14px] font-medium text-[#0a1738] transition-colors [text-shadow:none] hover:bg-white"
      >
        안내 보기
        <svg
          aria-hidden
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}

function SectionNav() {
  const [active, setActive] = useState<string>(SECTIONS[0].id);

  // 스크롤마다 레이아웃을 읽지 않도록, 섹션 경계가 네비 아래 기준선을 넘을 때만 다시 계산한다
  useEffect(() => {
    const line = SCROLL_MARGIN + 8;
    const sections = SECTIONS.map(({ id }) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    const update = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = sections.filter((el) => el.getBoundingClientRect().top <= line);
      const current = atBottom ? sections[sections.length - 1] : passed[passed.length - 1];
      setActive(current?.id ?? SECTIONS[0].id);
    };
    const lineObserver = new IntersectionObserver(update, {
      rootMargin: `-${line}px 0px 0px 0px`,
      threshold: [0, 1],
    });
    sections.forEach((el) => lineObserver.observe(el));
    window.addEventListener("scrollend", update);
    return () => {
      lineObserver.disconnect();
      window.removeEventListener("scrollend", update);
    };
  }, []);

  return (
    <nav
      className="sticky top-0 z-30 rounded-t-3xl"
      style={{ height: NAV_H, backgroundColor: BG }}
      aria-label="섹션 바로가기"
    >
      <ul
        className="mx-auto flex h-full max-w-3xl items-center justify-center gap-1 px-3"
      >
        {SECTIONS.map(({ id, label }) => {
          const on = active === id;
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => scrollToSection(id)}
                className={`rounded-full px-4 py-1.5 text-[14px] transition-colors duration-300 ${
                  on ? "bg-[#f7f1e6] text-[#0a1738]" : "text-white/70 hover:text-white"
                }`}
              >
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PreRegBanner() {
  // 서버/클라이언트 시각 차로 hydration 이 어긋나지 않도록 마운트 후에 계산한다
  const [status, setStatus] = useState<ReturnType<typeof preRegStatus> | null>(null);
  useEffect(() => setStatus(preRegStatus(Date.now())), []);

  return (
    <motion.button
      type="button"
      onClick={() => scrollToSection("apply")}
      className="mb-10 flex w-full items-center gap-4 rounded-2xl px-5 py-4 text-left text-[#0a1738]"
      style={{ backgroundColor: ACCENT }}
      {...fadeUp}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[13px]">{status?.label ?? "가등록 기간"}</span>
        <span className="mt-0.5 block text-[17px] font-semibold leading-snug sm:text-[19px]">
          12월 30일(수) – 1월 17일(주일)
        </span>
      </span>
      <span className="shrink-0 text-[24px] font-bold tabular-nums">{status?.badge}</span>
    </motion.button>
  );
}

function ThemeSection() {
  return (
    <SectionCard id="theme" title="주제">
      <p
        className={`${titleFont.className} text-[27px] font-semibold leading-snug text-[#f7f1e6] sm:text-[34px]`}
      >
        Stand in the Gap
        <span className="mt-1 block text-[19px] font-normal sm:text-[22px]" style={{ color: ACCENT }}>
          무너진 데를 막아서자
        </span>
      </p>
      <blockquote
        className={`${titleFont.className} mt-6 break-keep text-[16px] leading-8 text-white/90 sm:text-[17px]`}
      >
        이 땅을 위하여 성을 쌓으며 성 무너진 데를 막아 서서 나로 하여금 멸하지 못하게 할 사람을 내가
        그 가운데에서 찾다가 찾지 못하였으므로
        <cite className="mt-2 block text-[14px] not-italic text-white/65">에스겔 22장 30절</cite>
      </blockquote>
      <dl className="mt-8 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        {DAYS.map((d) =>
          d.role ? (
            <div key={d.date}>
              <dt className="text-[13px] tabular-nums text-white/65">
                {d.date} ({d.day})
              </dt>
              <dd className="mt-1 break-keep text-[16px] font-medium leading-snug text-white/95">
                {d.role.ko}
                <span className="mt-0.5 block text-[13px] font-normal" style={{ color: ACCENT }}>
                  {d.role.en}
                </span>
              </dd>
            </div>
          ) : null,
        )}
      </dl>
    </SectionCard>
  );
}

function InfoSection() {
  return (
    <SectionCard id="info" title="안내">
      <dl className="space-y-5 text-[16px] text-white/95">
        <div className="flex gap-4">
          <dt className="w-12 shrink-0 text-[14px] leading-6 text-white/65">일시</dt>
          <dd>
            2027년 2월 1일(월) – 2월 5일(금)
            <span className="mt-0.5 block text-[14px] text-white/65">4박 5일</span>
          </dd>
        </div>
        <div className="flex gap-4">
          <dt className="w-12 shrink-0 text-[14px] leading-6 text-white/65">장소</dt>
          <dd>
            거제 썬트리팜
            <a
              href={MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block text-[14px] underline underline-offset-4"
              style={{ color: ACCENT }}
            >
              네이버 지도에서 보기
            </a>
          </dd>
        </div>
        <div className="flex gap-4">
          <dt className="w-12 shrink-0 text-[14px] leading-6 text-white/65">집합</dt>
          <dd>
            2월 1일(월) 오전 9시까지 센터
            <span className="mt-0.5 block text-[14px] text-white/65">9시 30분 출발</span>
          </dd>
        </div>
      </dl>
    </SectionCard>
  );
}

function FeeSection() {
  return (
    <SectionCard id="fee" title="회비">
      <dl className="divide-y divide-white/10">
        {FEES.map((fee) => (
          <div key={fee.name} className="flex items-baseline justify-between py-3.5 first:pt-0">
            <dt className="text-[16px] text-white/90">{fee.name}</dt>
            <dd className="text-[21px] font-semibold tabular-nums text-[#f7f1e6]">{fee.price}</dd>
          </div>
        ))}
      </dl>
      <dl
        className="mt-3 flex items-center justify-between gap-4 rounded-2xl px-4 py-4"
        style={{ backgroundColor: `${ACCENT}26` }}
      >
        <dt className="break-keep text-[16px] font-medium text-white/95">
          가등록금
          <span className="mt-0.5 block text-[13px] font-normal text-white/70">
            회비에 포함, 1월 17일(주일)까지
          </span>
        </dt>
        <dd className="shrink-0 text-[21px] font-semibold tabular-nums" style={{ color: ACCENT }}>
          30,000원
        </dd>
      </dl>
      <p className="mt-4 break-keep text-[14px] leading-6 text-white/70">
        가등록금과 남은 회비, 차비는 모두 각 캠퍼스 재정담당자에게 납부합니다.
      </p>
    </SectionCard>
  );
}

function ApplySection() {
  return (
    <SectionCard id="apply" title="신청 방법">
      <ol className="space-y-6">
        {APPLY_STEPS.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold text-[#0a1738]"
              style={{ backgroundColor: ACCENT }}
            >
              {i + 1}
            </span>
            <div>
              <p className="text-[17px] font-medium leading-8 text-white/95">{step.title}</p>
              <p className="mt-0.5 break-keep text-[15px] leading-6 text-white/70">{step.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </SectionCard>
  );
}

export default function TstTeaser() {
  return (
    <MotionConfig reducedMotion="user">
      <main className="w-full [overflow-anchor:none]" style={{ backgroundColor: BG }}>
        <h1 className="sr-only">2027 부산지구 CCC TST, Stand in the Gap</h1>
        <Hero />

        <section
          className="relative z-20 rounded-t-3xl pb-24"
          style={{ backgroundColor: BG }}
        >
          <SectionNav />
          <div className="mx-auto w-full max-w-3xl px-4 pt-10 sm:px-8">
            <motion.div className="mb-10 px-1" {...fadeUp}>
              <p className={`${titleFont.className} text-[30px] font-semibold text-[#f7f1e6] sm:text-4xl`}>
                2027 TST
              </p>
              <p className="mt-2 max-w-[24ch] text-[18px] leading-7 text-white/75 sm:max-w-none sm:text-[20px]">
                <Initial>T</Initial>raining for <Initial>S</Initial>tudents who want to{" "}
                <Initial>T</Initial>ruly follow Jesus
              </p>
            </motion.div>

            <motion.dl className="mb-8 grid grid-cols-2 gap-x-4 gap-y-6 px-1 sm:grid-cols-4" {...fadeUp}>
              {SUMMARY.map((item) => (
                <div key={item.k}>
                  <dt className="text-[13px] text-white/65">{item.k}</dt>
                  <dd className="mt-1 text-[18px] font-semibold text-white/95">{item.v}</dd>
                  <dd className="mt-0.5 text-[13px] text-white/65">{item.s}</dd>
                </div>
              ))}
            </motion.dl>

            <PreRegBanner />

            <div className="space-y-5">
              <ThemeSection />
              <InfoSection />
              <FeeSection />
              <SectionCard id="schedule" title="일정">
                <TstSchedule />
              </SectionCard>
              <ApplySection />
            </div>
          </div>
        </section>
      </main>
    </MotionConfig>
  );
}

function Initial({ children }: { children: string }) {
  return (
    <strong className="font-bold" style={{ color: ACCENT }}>
      {children}
    </strong>
  );
}
