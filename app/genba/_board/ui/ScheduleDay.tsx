// 本物の現場ボードの画面の部品を写したもの。変えたのは読み込み先だけ
"use client";
import { Case, Member } from "../lib/types.ts";
import { SCHEDULE_KINDS, type ScheduleItem, bandsOn, columnsOf, hourRange, layoutDay } from "../lib/schedule.ts";
import { clock } from "../lib/dates.ts";
import type { DayNote } from "./Schedule";

/** 人の列の最小の幅。人が多い日は、表の中だけ横に動かして見る */
const COL_MIN = 148;
const HOURS_W = 56;
/**
 * 枠の中の1行の高さ（px）と、上下の余白の合計。枠の高さ（1分＝1px）から、行き先が何行入るかを決める。
 * 入らない行は出さず、最後の行を「…」にする（文字が途中の高さで切れて半分だけ見えることを、作りで起こさない）
 */
const BLOCK_LINE = 16;
const BLOCK_PAD = 8;
const titleLines = (height: number) => Math.max(1, Math.floor((height - BLOCK_PAD - BLOCK_LINE) / BLOCK_LINE));

/** 時間割の枠に出す時刻（9:00–10:30。終わり未定は 9:00〜） */
function rangeOf(i: ScheduleItem): string {
  if (i.start_time === null) return "終日";
  return i.end_time === null ? `${clock(i.start_time)}〜` : `${clock(i.start_time)}–${clock(i.end_time)}`;
}

/**
 * 予定の1日（案A・パソコン）。列は人（columnsOf）、上から「その日いる工事」「終日」「時刻つき」。
 * 時刻つきは1分＝1px。重なりの列分けと見た目の長さは lib/schedule.ts の layoutDay が決める。
 * 枠は必ず時刻の範囲（hourRange）の内側に収まり、45分の高さを持つ（24時の近くの予定は layoutDay が24時で切って上へずらす）。
 */
export default function ScheduleDay({
  members, cases, items, day, note, onOpen,
}: {
  members: Member[];
  cases: Case[];
  items: ScheduleItem[];
  day: string;
  note: DayNote;
  onOpen: (item: ScheduleItem) => void;
}) {
  if (note) {
    return (
      <div className="sched">
        <p className="sched-empty" style={note.error ? { color: "var(--crit)" } : undefined}>{note.text}</p>
      </div>
    );
  }

  const bands = bandsOn(cases, day);
  const free = bands.get(null) ?? [];
  const lanes = columnsOf(members, items, bands).map((m) => ({ m, ...layoutDay(items, m.id) }));
  const { from, to } = hourRange(items);
  const top = from * 60;
  const bottom = to * 60;
  const hours = Array.from({ length: to - from }, (_, i) => from + i);

  return (
    <>
      {free.length > 0 && (
        <div className="sd-free">
          担当が決まっていない工事
          {free.map((c) => <span key={c.id} className="sd-band">{c.work_name}</span>)}
        </div>
      )}

      {lanes.length === 0 ? (
        <div className="sched">
          <p className="sched-empty">担当に出す社員がいません。社員の「担当に出す」を確かめてください。</p>
        </div>
      ) : (
        <div className="sd-table">
          <div
            className="sd-grid"
            style={{
              gridTemplateColumns: `${HOURS_W}px repeat(${lanes.length}, minmax(${COL_MIN}px, 1fr))`,
              minWidth: HOURS_W + lanes.length * COL_MIN,
            }}
          >
            <div className="sd-corner" />
            {lanes.map(({ m, allDay }) => (
              <div key={m.id} className="sd-head">
                <b>{m.short_name}</b>
                {(bands.get(m.id) ?? []).map((c) => <span key={c.id} className="sd-band">{c.work_name}</span>)}
                {allDay.map((i) => {
                  const k = SCHEDULE_KINDS[i.kind];
                  return (
                    <button key={i.id} className="sd-allday" style={{ background: k.bg, color: k.fg, boxShadow: `inset 3px 0 0 ${k.edge}` }}
                      title={`終日　${k.label}　${i.title}`} onClick={() => onOpen(i)}>
                      終日・{k.label}　{i.title}
                    </button>
                  );
                })}
              </div>
            ))}

            <div className="sd-hours" style={{ height: bottom - top }}>
              {hours.map((h) => <span key={h} className="tabnum" style={{ top: (h - from) * 60 }}>{h}:00</span>)}
            </div>
            {lanes.map(({ m, blocks }) => (
              <div key={m.id} className="sd-col" style={{ height: bottom - top }}>
                {blocks.map((b) => {
                  const k = SCHEDULE_KINDS[b.item.kind];
                  const range = rangeOf(b.item);
                  const height = b.end - b.start - 2;
                  return (
                    <button
                      key={b.item.id}
                      className="sd-block"
                      title={`${range}　${k.label}　${b.item.title}`}
                      style={{
                        top: b.start - top + 1,
                        height,
                        lineHeight: `${BLOCK_LINE}px`,
                        left: `calc(${(b.col * 100) / b.cols}% + 3px)`,
                        width: `calc(${100 / b.cols}% - 6px)`,
                        background: k.bg, color: k.fg, boxShadow: `inset 3px 0 0 ${k.edge}`,
                      }}
                      onClick={() => onOpen(b.item)}
                    >
                      <span><b className="tabnum">{range}</b>　{k.label}</span>
                      <b style={{ WebkitLineClamp: titleLines(height) }}>{b.item.title}</b>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="legend">
        {Object.values(SCHEDULE_KINDS).map((k) => (
          <div key={k.label}><span className="lg" style={{ background: k.bg, boxShadow: `inset 0 0 0 1px ${k.edge}` }} />{k.label}</div>
        ))}
        <div><span className="lg sd-lg-band" />その日いる工事（受注工事・工事中）</div>
      </div>
      {items.length === 0 && <p className="sched-note">この日の予定はまだありません。</p>}
    </>
  );
}
