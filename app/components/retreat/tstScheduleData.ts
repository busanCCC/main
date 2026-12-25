export const KINDS = {
  worship: { label: "예배 · 메시지", rgb: "245,154,99" },
  prayer: { label: "기도", rgb: "190,170,240" },
  lecture: { label: "강의", rgb: "240,210,130" },
  soon: { label: "순모임", rgb: "125,180,250" },
  program: { label: "프로그램", rgb: "130,215,190" },
  life: { label: "식사 · 생활", rgb: "165,178,205" },
} as const;

export type Kind = keyof typeof KINDS;

// start·span 은 시간 단위 (12.5 = 12:30, span 1.5 = 90분). openEnd 는 종료 시각이 정해지지 않은 일정
export type TableCell = {
  start: number;
  span: number;
  title: string;
  sub?: string;
  kind: Kind;
  openEnd?: boolean;
};

export type ScheduleDay = {
  day: string;
  date: string;
  role?: { ko: string; en: string };
  cells: TableCell[];
};

// 30분 단위 슬롯. 24 는 다음 날 00:00
export const SLOT = 0.5;
export const DAY_START = 6;
export const DAY_END = 24.5;

const BREAKFAST: TableCell[] = [
  { start: 7, span: 1.5, title: "아침식사", kind: "life" },
  { start: 8.5, span: 1, title: "세면 및 준비", kind: "life" },
];
const LUNCH: TableCell = { start: 12, span: 1.5, title: "점심식사", kind: "life" };
const EVENING: TableCell[] = [
  { start: 17.5, span: 1.5, title: "저녁식사", kind: "life" },
  { start: 19, span: 1, title: "찬양 및 간증/영상", kind: "worship" },
  { start: 20, span: 1.5, title: "메시지", kind: "worship" },
];
const NIGHT: TableCell[] = [
  { start: 22.5, span: 1, title: "정리, 이동, 세면", kind: "life" },
  { start: 23.5, span: 0.5, title: "점호", kind: "life" },
  { start: 24, span: 0.5, title: "취침", kind: "life", openEnd: true },
];

export const DAYS: ScheduleDay[] = [
  {
    day: "월",
    date: "2/1",
    role: { ko: "보수하는 자", en: "Repairer" },
    cells: [
      { start: 9, span: 0.5, title: "센터 집합", sub: "9시까지", kind: "life" },
      { start: 9.5, span: 2.5, title: "이동", sub: "9:30 출발, 12:00 도착", kind: "life" },
      LUNCH,
      { start: 13.5, span: 1.5, title: "TST 입소식", sub: "OT, 짝순 발표", kind: "program" },
      { start: 15, span: 1, title: "팀빌드업", kind: "program" },
      { start: 16, span: 1.5, title: "짝순 나눔", kind: "soon" },
      ...EVENING,
      { start: 21.5, span: 1, title: "기도회", sub: "윤성근 간사", kind: "prayer" },
      ...NIGHT,
    ],
  },
  {
    day: "화",
    date: "2/2",
    role: { ko: "울며 씨를 뿌리는 자", en: "Sower" },
    cells: [
      { start: 6.5, span: 0.5, title: "새벽기도", sub: "유주미 간사", kind: "prayer" },
      ...BREAKFAST,
      { start: 9.5, span: 2.5, title: "강의 1", sub: "윤성근 간사", kind: "lecture" },
      LUNCH,
      { start: 13.5, span: 3, title: "순모임 1", kind: "soon" },
      { start: 16.5, span: 1, title: "순모임 전체 점검", sub: "1, 2과", kind: "soon" },
      ...EVENING,
      { start: 21.5, span: 1, title: "기도회", sub: "송나연 간사", kind: "prayer" },
      ...NIGHT,
    ],
  },
  {
    day: "수",
    date: "2/3",
    role: { ko: "예비하는 자", en: "Preparer" },
    cells: [
      { start: 6.5, span: 0.5, title: "새벽기도", sub: "오찬욱 간사", kind: "prayer" },
      ...BREAKFAST,
      { start: 9.5, span: 2.5, title: "강의 2", sub: "TST팀", kind: "lecture" },
      LUNCH,
      { start: 13.5, span: 3, title: "순모임 2", kind: "soon" },
      { start: 16.5, span: 1, title: "순모임 전체 점검", sub: "3, 4과", kind: "soon" },
      ...EVENING,
      { start: 21.5, span: 1, title: "기도회", sub: "이하민 간사", kind: "prayer" },
      ...NIGHT,
    ],
  },
  {
    day: "목",
    date: "2/4",
    role: { ko: "막아서는 자", en: "Gap-Stander" },
    cells: [
      { start: 6.5, span: 0.5, title: "새벽기도", sub: "송나연 간사", kind: "prayer" },
      ...BREAKFAST,
      { start: 9.5, span: 2.5, title: "순모임 3", kind: "soon" },
      LUNCH,
      { start: 13.5, span: 2.5, title: "행군", sub: "다포항", kind: "program" },
      { start: 16, span: 2, title: "저녁식사", kind: "life" },
      { start: 18, span: 0.5, title: "찬양", kind: "worship" },
      { start: 18.5, span: 1, title: "메시지", sub: "정선원 간사", kind: "worship" },
      { start: 19.5, span: 0.5, title: "수료식", kind: "worship" },
      { start: 20, span: 0.5, title: "기도회", sub: "총순장", kind: "prayer" },
      { start: 20.5, span: 0.5, title: "캠퍼스모임", kind: "soon" },
      { start: 21, span: 0.5, title: "전체 모임", kind: "soon" },
      { start: 21.5, span: 1, title: "순별나눔", kind: "soon" },
      ...NIGHT,
    ],
  },
  {
    day: "금",
    date: "2/5",
    cells: [
      { start: 6, span: 2.5, title: "기상 및 청소", kind: "life" },
      { start: 8.5, span: 1, title: "파송예배", sub: "이하민 간사", kind: "worship" },
      { start: 9.5, span: 2.5, title: "버스 탑승", sub: "부산 출발", kind: "life", openEnd: true },
    ],
  },
];
