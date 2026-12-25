"use client";

import { useState } from "react";
import {
  DAYS,
  DAY_END,
  DAY_START,
  KINDS,
  SLOT,
  type Kind,
  type ScheduleDay,
} from "./tstScheduleData";

const SLOTS = Array.from({ length: (DAY_END - DAY_START) / SLOT }, (_, i) => DAY_START + i * SLOT);

function timeLabel(t: number) {
  const h = Math.floor(t) % 24;
  const m = Math.round((t % 1) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function kindColor(kind: Kind, alpha = 1) {
  return `rgba(${KINDS[kind].rgb},${alpha})`;
}

function KindLegend() {
  return (
    <ul className="mb-5 flex flex-wrap gap-x-4 gap-y-2">
      {(Object.keys(KINDS) as Kind[]).map((kind) => (
        <li key={kind} className="flex items-center gap-1.5 text-[12px] text-white/70">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: kindColor(kind) }} />
          {KINDS[kind].label}
        </li>
      ))}
    </ul>
  );
}

function DayTabs({ dayIndex, onSelect }: { dayIndex: number; onSelect: (index: number) => void }) {
  return (
    <div className="mb-4 grid grid-cols-5 gap-1 rounded-2xl bg-white/[0.06] p-1">
      {DAYS.map((col, i) => {
        const on = dayIndex === i;
        return (
          <button
            key={col.date}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(i)}
            className={`rounded-xl py-2 text-center transition-colors duration-300 ${
              on ? "bg-[#f7f1e6] text-[#0a1738]" : "text-white/70"
            }`}
          >
            <span className="block text-[15px] font-medium">{col.day}</span>
            <span className="block text-[11px] tabular-nums opacity-80">{col.date}</span>
          </button>
        );
      })}
    </div>
  );
}

function DayList({ day }: { day: ScheduleDay }) {
  return (
    <>
      {day.role ? (
        <p className="mb-4 text-[17px] font-medium text-[#f7f1e6]">
          {day.role.ko}
          <span className="ml-2 text-[13px] font-normal text-white/60">{day.role.en}</span>
        </p>
      ) : null}
      <ol className="space-y-1.5">
        {day.cells.map((cell) => (
          <li
            key={cell.start}
            className="flex gap-3 rounded-xl px-3.5 py-3"
            style={{ backgroundColor: kindColor(cell.kind, 0.1) }}
          >
            <span className="w-[94px] shrink-0 whitespace-nowrap text-[13px] tabular-nums leading-6 text-white/65">
              {timeLabel(cell.start)} – {cell.openEnd ? "" : timeLabel(cell.start + cell.span)}
            </span>
            <span className="min-w-0 flex-1 text-[15px] font-medium leading-6 text-white/95">
              {cell.title}
              {cell.sub ? (
                <span className="block text-[13px] font-normal leading-5 text-white/65">
                  {cell.sub}
                </span>
              ) : null}
            </span>
            <span
              aria-hidden
              className="mt-2 h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: kindColor(cell.kind) }}
            />
          </li>
        ))}
      </ol>
    </>
  );
}

function TimeGrid({ compact = false }: { compact?: boolean }) {
  return (
    <table
      className={`w-full table-fixed border-separate text-center ${
        compact ? "border-spacing-0.5 text-[10.5px]" : "border-spacing-1 text-[13px]"
      }`}
    >
      <thead>
        <tr>
          <th className={compact ? "w-6" : "w-14"} />
          {DAYS.map((col) => (
            <th
              key={col.date}
              scope="col"
              className={`break-keep rounded-lg bg-white/[0.08] px-1 align-top font-medium text-white/90 ${
                compact ? "py-1.5" : "py-2.5"
              }`}
            >
              {col.day} {col.date}
              {col.role ? (
                <span
                  className={`mt-0.5 block font-normal leading-snug text-white/65 ${
                    compact ? "text-[9.5px]" : "text-[11.5px]"
                  }`}
                >
                  {col.role.ko}
                </span>
              ) : null}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {SLOTS.map((slot) => (
          <tr key={slot} className={compact ? "h-4" : "h-6"}>
            {Number.isInteger(slot) ? (
              <th
                scope="row"
                rowSpan={slot + SLOT < DAY_END ? 2 : 1}
                className={`text-right align-top font-normal tabular-nums text-white/60 ${
                  compact ? "pr-0.5 text-[10px]" : "pr-2 text-[12px]"
                }`}
              >
                {compact ? timeLabel(slot).slice(0, 2) : timeLabel(slot)}
              </th>
            ) : null}
            {DAYS.map((col) => {
              if (col.cells.some((c) => slot > c.start && slot < c.start + c.span)) return null;
              const cell = col.cells.find((c) => c.start === slot);
              if (!cell) return <td key={col.date} />;
              return (
                <td
                  key={col.date}
                  rowSpan={cell.span / SLOT}
                  className={`break-keep rounded-md align-middle leading-snug text-white/95 ${
                    compact ? "px-0.5 py-0.5" : "px-1.5 py-1"
                  }`}
                  style={{ backgroundColor: kindColor(cell.kind, 0.24) }}
                >
                  {cell.title}
                  {cell.sub ? (
                    <span
                      className={`block text-white/70 ${compact ? "text-[9.5px]" : "text-[11.5px]"}`}
                    >
                      {cell.sub}
                    </span>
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

export default function TstSchedule() {
  const [dayIndex, setDayIndex] = useState(0);
  // 5일을 한 화면에 넣으면 모바일에서 글자가 작아져, 일자별 보기를 기본으로 둔다
  const [showAll, setShowAll] = useState(false);

  return (
    <>
      <KindLegend />
      <div className="sm:hidden">
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="rounded-full border border-white/20 px-3.5 py-1.5 text-[13px] text-white/80 transition-colors active:bg-white/10"
          >
            {showAll ? "일자별로 보기" : "한꺼번에 보기"}
          </button>
        </div>
        {showAll ? (
          <div className="-mx-3">
            <TimeGrid compact />
          </div>
        ) : (
          <>
            <DayTabs dayIndex={dayIndex} onSelect={setDayIndex} />
            <DayList day={DAYS[dayIndex]} />
          </>
        )}
      </div>
      <div className="hidden sm:block">
        <TimeGrid />
      </div>
    </>
  );
}
