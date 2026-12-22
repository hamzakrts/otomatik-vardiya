import { CalendarDay, FairnessSummary, MemberStats, MonthSchedule, Team } from '../types';
import { formatMonthLabel } from './calendar';
import { teamShortName, getCellDisplayInfo, getWorkAreaName, getWorkAreaShort, hourGapText } from './shifts';

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(';') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeHtml(val: string | number): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInlineCellColors(code: string, team: Team, isNonWork: boolean): string {
  if (code === 'Nİ') return 'background:#f1f5f9;color:#64748b;';
  if (code === 'Yİ') return 'background:#fef3c7;color:#78350f;font-weight:600;';
  if (code === 'R') return 'background:#ffedd5;color:#9a3412;font-weight:600;';
  if (code === 'B') return 'background:#ffe4e6;color:#9f1239;font-weight:600;';
  const shift = team.rules.shifts.find((s) => s.id === code);
  if (shift) {
    if (shift.category === 'day') return 'background:#e0f2fe;color:#0c4a6e;font-weight:600;';
    if (shift.category === 'night' || shift.isNight)
      return 'background:#ccfbf1;color:#115e59;font-weight:600;';
    if (shift.category === 'intermediate') return 'background:#e0e7ff;color:#312e81;font-weight:600;';
    return 'background:#ede9fe;color:#4c1d95;font-weight:600;';
  }
  return isNonWork ? 'background:#f8fafc;color:#94a3b8;' : 'background:#ffffff;color:#94a3b8;';
}

/** Exports monthly schedule as Excel-compatible UTF-8 BOM CSV without exposing profession */
export function downloadTeamScheduleCsv(
  team: Team,
  monthKey: string,
  calendarDays: CalendarDay[],
  schedule: MonthSchedule,
  memberStats: MemberStats[]
): void {
  const statsMap = new Map(memberStats.map((s) => [s.memberId, s]));
  const activeMembers = team.members.filter((m) => m.active && m.approvalStatus !== 'pending');

  const headerRow = [
    'Ad Soyad',
    ...calendarDays.map((d) => `${d.day} ${d.weekdayShort}`),
    ...team.rules.shifts.map((s) => s.name),
    'Yıllık İzin (gün)',
    'Boşluk (gün)',
    'Toplam Saat',
    'Fark',
    'Fazla Mesai (s)',
  ];

  const rows: (string | number)[][] = [
    [`${team.name} — ${formatMonthLabel(monthKey)} Aylık Çalışma Çizelgesi`],
    headerRow,
  ];

  for (const m of activeMembers) {
    const st = statsMap.get(m.id);
    const dayCells = calendarDays.map((d) => {
      const code = schedule.cells[m.id]?.[d.day]?.code ?? '';
      return getCellDisplayInfo(code, team.rules.shifts, team.rules.shortNames).short;
    });
    rows.push([
      m.name,
      ...dayCells,
      ...team.rules.shifts.map((s) => st?.countsByShift[s.id] ?? 0),
      st?.annualLeaveDays ?? 0,
      st?.blankOffDays ?? 0,
      st?.totalHours ?? 0,
      st?.diffFromAverage ?? 0,
      st?.overtimeHours ?? 0,
    ]);
  }

  for (const s of team.rules.shifts) {
    rows.push([
      `${s.name} (Fiili / Hedef)`,
      ...calendarDays.map((d) => {
        const actual = activeMembers.filter(
          (m) => (schedule.cells[m.id]?.[d.day]?.code ?? '') === s.id
        ).length;
        return `${actual}/${d.requiredCounts[s.id] ?? 0}`;
      }),
    ]);
  }

  const csvBody = rows.map((r) => r.map(escapeCsvCell).join(';')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `otomatik-vardiya-${monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Downloads a standalone A4 landscape printable HTML file (works reliably even when preview iframes block window.print) */
export function downloadPrintableScheduleHtml(
  team: Team,
  monthKey: string,
  calendarDays: CalendarDay[],
  schedule: MonthSchedule,
  memberStats: MemberStats[],
  summary: FairnessSummary
): void {
  const monthLabel = formatMonthLabel(monthKey);
  const statsMap = new Map(memberStats.map((s) => [s.memberId, s]));
  const activeMembers = team.members.filter((m) => m.active && m.approvalStatus !== 'pending');

  const workAreas = team.rules.workAreas ?? [];
  const legendItems = [
    ...team.rules.shifts.map((s) => `<strong>${escapeHtml(teamShortName(s.id, team.rules.shifts, team.rules.shortNames) || '(boş hücre)')}</strong> ${escapeHtml(s.name)} (${s.hours}s)`),
    `<strong>Nİ</strong> Dinlenme`,
    `<strong>Yİ</strong> Yıllık İzin (${team.rules.annualLeaveHoursPerDay}s)`,
    `<strong>B</strong> Boşluk (0s)`,
    ...(workAreas.length > 1
      ? [
          `Alanlar: ${workAreas
            .map((a) => `<strong>${escapeHtml(getWorkAreaShort(a.name))}</strong>=${escapeHtml(a.name)}`)
            .join(', ')}`,
        ]
      : []),
  ].join(' &nbsp;·&nbsp; ');

  const headCols = calendarDays
    .map((d) => {
      const bg = d.isHoliday ? '#ffe4e6' : d.isWeekend ? '#f1f5f9' : '#f8fafc';
      const badge = d.isAdminLeave ? `<div style="font-size:6.5px;font-weight:700;color:#be123c;">İİ</div>` : '';
      return `<th style="background:${bg};min-width:22px;padding:3px 1px;text-align:center;">
        <div style="font-weight:700;font-size:9px;">${d.day}</div>
        <div style="font-size:7.5px;color:#475569;">${escapeHtml(d.weekdayShort)}</div>
        ${badge}
      </th>`;
    })
    .join('');

  const bodyRows = activeMembers
    .map((m) => {
      const st = statsMap.get(m.id);
      const dayTds = calendarDays
        .map((d) => {
          const cell = schedule.cells[m.id]?.[d.day];
          const code = cell?.code ?? '';
          const info = getCellDisplayInfo(code, team.rules.shifts, team.rules.shortNames);
          const style = getInlineCellColors(code, team, d.isWeekend || d.isHoliday);
          const isWorkShift =
            Boolean(code) && code !== 'Nİ' && code !== 'Yİ' && code !== 'R' && code !== 'B';
          const areaName =
            isWorkShift && workAreas.length > 1
              ? getWorkAreaName(cell?.areaId, workAreas)
              : '';
          const areaShort = areaName ? getWorkAreaShort(areaName) : '';
          const areaHtml = areaShort
            ? `<div style="font-size:6.5px;font-family:sans-serif;opacity:.8;">${escapeHtml(areaShort)}</div>`
            : '';
          return `<td style="text-align:center;font-family:monospace;font-size:8.5px;padding:3px 1px;line-height:1.1;${style}">${escapeHtml(info.short)}${areaHtml}</td>`;
        })
        .join('');
      const diff = st?.diffFromAverage ?? 0;
      const ot = st?.overtimeHours ?? 0;
      return `<tr>
        <td style="text-align:left;padding:4px 6px;font-weight:600;white-space:nowrap;">${escapeHtml(m.name)}</td>
        ${dayTds}
        <td style="text-align:center;font-family:monospace;font-size:8.5px;">${st?.totalNightShifts ?? 0}</td>
        <td style="text-align:center;font-family:monospace;font-size:8.5px;">${st?.weekendHolidayNightShifts ?? 0}</td>
        <td style="text-align:right;font-family:monospace;font-size:8.5px;font-weight:700;padding:4px;">${st?.totalHours ?? 0}</td>
        <td style="text-align:right;font-family:monospace;font-size:8px;padding:4px;">${diff > 0 ? `+${diff}` : diff}</td>
        <td style="text-align:right;font-family:monospace;font-size:8.5px;font-weight:700;padding:4px;">${ot > 0 ? `+${ot}s` : `${ot}s`}</td>
      </tr>`;
    })
    .join('');

  const footerRows = team.rules.shifts
    .map((s) => {
      const tds = calendarDays
        .map((d) => {
          const actual = activeMembers.filter(
            (m) => (schedule.cells[m.id]?.[d.day]?.code ?? '') === s.id
          ).length;
          const target = d.requiredCounts[s.id] ?? 0;
          const color = actual < target ? '#9f1239;font-weight:700' : target === 0 ? '#cbd5e1' : '#065f46';
          return `<td style="text-align:center;font-family:monospace;font-size:7.5px;color:${color};padding:3px 1px;">${actual}/${target}</td>`;
        })
        .join('');
      return `<tr style="background:#f8fafc;">
        <td style="text-align:left;padding:3px 6px;font-weight:600;font-size:8px;">${escapeHtml(s.name)} (${escapeHtml(s.code)})</td>
        ${tds}
        <td colspan="5"></td>
      </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(team.name)} — ${escapeHtml(monthLabel)} | Otomatik Vardiya</title>
  <style>
    @page { size: A4 landscape; margin: 8mm; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 16px; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0; }
    .print-btn { background: #0f766e; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; font-size: 12px; cursor: pointer; }
    .print-btn:hover { background: #115e59; }
    h1 { font-size: 15px; margin: 0 0 3px 0; }
    .meta { font-size: 10.5px; color: #475569; margin: 0; }
    .legend { font-size: 9.5px; color: #334155; margin: 8px 0 10px 0; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; }
    @media print {
      body { margin: 0; }
      .toolbar { display: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span style="font-size:12px;color:#475569;">Yazdırmak veya PDF olarak kaydetmek için sağdaki butona basın.</span>
    <button class="print-btn" onclick="window.print()">Yazdır / PDF Kaydet</button>
  </div>
  <h1>${escapeHtml(team.name)} — ${escapeHtml(monthLabel)} Aylık Çalışma Çizelgesi</h1>
  <p class="meta">Zorunlu: ${summary.mandatoryMonthlyHours}s · Fazla mesai farkı: ${summary.spreadHours}s (Limit: ${hourGapText(team.rules)}) · Ortalama: ${summary.averageHours}s · Aktif Çalışan: ${summary.activeCount}</p>
  <div class="legend">${legendItems}</div>
  <table>
    <thead>
      <tr style="background:#f8fafc;">
        <th style="text-align:left;padding:4px 6px;font-size:9px;min-width:125px;">Ad Soyad</th>
        ${headCols}
        <th style="padding:3px 4px;font-size:8.5px;">Nöb.</th>
        <th style="padding:3px 4px;font-size:8.5px;">HS</th>
        <th style="padding:3px 4px;font-size:8.5px;">Saat</th>
        <th style="padding:3px 4px;font-size:8.5px;">Fark</th>
        <th style="padding:3px 4px;font-size:8.5px;">Mesai</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
    <tfoot>${footerRows}</tfoot>
  </table>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `otomatik-vardiya-${monthKey}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
