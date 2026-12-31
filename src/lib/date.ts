export interface LocalDateRange {
  startDate: string; // 'YYYY-MM-DD'
  endDate: string; // 'YYYY-MM-DD'
  days: string[];
}

export interface CalendarGridCell {
  date: string; // 'YYYY-MM-DD'
  dayNumber: number;
  isCurrentMonth: boolean;
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Mengonversi Date menjadi string 'YYYY-MM-DD' menggunakan zona waktu lokal
 * (menghindari pergeseran tanggal UTC saat menggunakan toISOString).
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = padTwo(date.getMonth() + 1);
  const day = padTwo(date.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Mem-parsing 'YYYY-MM-DD' ke objek Date lokal pada pukul 00:00:00.
 */
export function parseLocalDate(dateStr: string): Date {
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!year || !month || !day) {
    return new Date();
  }

  return new Date(year, month - 1, day);
}

function normalizeDate(input: string | Date): Date {
  return typeof input === 'string'
    ? parseLocalDate(input)
    : new Date(input.getFullYear(), input.getMonth(), input.getDate());
}

export function getTodayDateString(): string {
  return toLocalDateString(new Date());
}

export function isSameDay(dateA: string, dateB: string): boolean {
  return dateA === dateB;
}

export function addDays(dateInput: string | Date, days: number): string {
  const date = normalizeDate(dateInput);
  date.setDate(date.getDate() + days);
  return toLocalDateString(date);
}

export function addMonths(dateInput: string | Date, months: number): string {
  const date = normalizeDate(dateInput);
  const targetDay = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDayOfTargetMonth = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
  ).getDate();
  date.setDate(Math.min(targetDay, lastDayOfTargetMonth));
  return toLocalDateString(date);
}

export function addYears(dateInput: string | Date, years: number): string {
  return addMonths(dateInput, years * 12);
}

/**
 * Mengembalikan rentang 1 minggu (Senin–Minggu) yang memuat referenceDate.
 */
export function getWeekRange(
  referenceDate: string | Date = new Date(),
): LocalDateRange {
  const date = normalizeDate(referenceDate);
  const dayOfWeek = date.getDay(); // 0 = Min, 1 = Sen, ..., 6 = Sab
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMonday);

  const days: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    const current = new Date(monday);
    current.setDate(monday.getDate() + i);
    days.push(toLocalDateString(current));
  }

  return {
    startDate: days[0],
    endDate: days[6],
    days,
  };
}

/**
 * Mengembalikan seluruh tanggal di bulan yang memuat referenceDate.
 */
export function getMonthRange(
  referenceDate: string | Date = new Date(),
): LocalDateRange {
  const date = normalizeDate(referenceDate);
  const year = date.getFullYear();
  const month = date.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const days: string[] = [];
  for (let day = 1; day <= totalDays; day += 1) {
    days.push(toLocalDateString(new Date(year, month, day)));
  }

  return {
    startDate: days[0],
    endDate: days[days.length - 1],
    days,
  };
}

/**
 * Menghasilkan grid kalender 7 kolom (Senin–Minggu) untuk tampilan bulan penuh.
 */
export function getCalendarMonthGrid(
  referenceDate: string | Date = new Date(),
): CalendarGridCell[] {
  const date = normalizeDate(referenceDate);
  const year = date.getFullYear();
  const month = date.getMonth();

  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);

  const firstWeekday = firstOfMonth.getDay(); // 0 = Min, 1 = Sen
  const leadingDays = firstWeekday === 0 ? 6 : firstWeekday - 1;

  const lastWeekday = lastOfMonth.getDay();
  const trailingDays = lastWeekday === 0 ? 0 : 7 - lastWeekday;

  const gridStart = new Date(year, month, 1 - leadingDays);
  const totalCells = leadingDays + lastOfMonth.getDate() + trailingDays;

  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const current = new Date(gridStart);
    current.setDate(gridStart.getDate() + i);
    cells.push({
      date: toLocalDateString(current),
      dayNumber: current.getDate(),
      isCurrentMonth: current.getMonth() === month,
    });
  }

  return cells;
}

export function formatDisplayDate(
  dateStr: string,
  locale: string = 'id-ID',
): string {
  const date = parseLocalDate(dateStr);
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatShortDate(
  dateStr: string,
  locale: string = 'id-ID',
): string {
  const date = parseLocalDate(dateStr);
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function formatCompactDate(
  dateStr: string,
  referenceDate?: string,
  locale: string = 'id-ID',
): string {
  const date = parseLocalDate(dateStr);
  const includeYear =
    Boolean(referenceDate) &&
    parseLocalDate(referenceDate!).getFullYear() !== date.getFullYear();

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(date);
}

export function formatMonthYear(
  dateInput: string | Date,
  locale: string = 'id-ID',
): string {
  const date = normalizeDate(dateInput);
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export const WEEKDAY_LABELS_ID = [
  'Sen',
  'Sel',
  'Rab',
  'Kam',
  'Jum',
  'Sab',
  'Min',
] as const;
