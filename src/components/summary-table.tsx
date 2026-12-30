"use client";

import { Loader2 } from "lucide-react";
import { FaqLink } from "@/components/faq";
import type { VerificationSummary } from "@/components/verification";
import { cn } from "@/lib/utils";
import { MODE_LABEL, wrongForm, type KazusaMode } from "@/lib/variant/kazusa";
import { Button } from "@/components/ui/button";
import { accBase } from "@/lib/variant/refseq";
import { maneChoiceNotes, numberingNote, planEntries, pointNote, requestPoint, spanText } from "@/lib/variant/request-form";
import type { ConversionResult } from "@/lib/variant/types";

type ResultStatus = ConversionResult["status"];

const STATUS: Record<ResultStatus, { label: string; className: string }> = {
  ok: { label: "成功", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  warning: { label: "要確認", className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  error: { label: "エラー", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" },
};

const CHECK: Record<VerificationSummary, { label: string; className: string }> = {
  none: { label: "—", className: "text-muted-foreground" },
  pending: { label: "照合中", className: "text-muted-foreground" },
  unchecked: { label: "未照合", className: "text-amber-700 dark:text-amber-400" },
  match: { label: "一致", className: "text-emerald-700 dark:text-emerald-400" },
  partial: { label: "一部のみ確認", className: "text-amber-700 dark:text-amber-400" },
  unavailable: { label: "確認不可", className: "text-amber-700 dark:text-amber-400" },
  mismatch: { label: "不一致", className: "font-semibold text-destructive" },
};

export function SummaryTable({
  results,
  mode,
  statuses,
  summaries,
  maneConfirmed,
  onManeConfirm,
}: {
  results: ConversionResult[];
  mode: KazusaMode;
  statuses: ResultStatus[];
  summaries: VerificationSummary[];
  maneConfirmed: ReadonlySet<number>;
  onManeConfirm: (index: number, confirmed: boolean) => void;
}) {
  const plan = planEntries(
    results,
    mode,
    results.map((_, i) => ({
      warning: statuses[i] === "warning",
      mismatch: summaries[i] === "mismatch",
      maneConfirmed: maneConfirmed.has(i),
    })),
  );

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
          <tr className="sm:whitespace-nowrap">
            <th className="w-8 px-3 py-2 font-medium">#</th>
            <th className={cn("px-3 py-2 font-medium", mode === "cancer60" && "sm:w-2/5")}>入力</th>
            <th className="px-3 py-2 font-medium">遺伝子</th>
            <th className="px-3 py-2 font-medium">{mode === "sanger" ? "依頼書に書く内容（1行）" : "hg38 の位置（9 桁）"}</th>
            <th className="px-3 py-2 font-medium">変換</th>
            <th className="px-3 py-2 font-medium">外部照合</th>
          </tr>
        </thead>
        <tbody>
          {results.map((r, i) => {
            const entry = plan.entries.find((e) => e.index === i);
            const skip = plan.skipped.find((s) => s.index === i);
            const top = r.candidates[0];
            const point = entry?.point ?? (top ? requestPoint(top) : undefined);
            const maneWait = skip?.mane;
            const note = r.status === "error" ? r.message : maneWait ? undefined : (skip?.reason ?? entry?.notes[0]);
            const check = CHECK[summaries[i]];
            const toCancer =
              mode === "sanger" && r.status !== "error" && wrongForm(r.candidates, mode) === "cancer60"
                ? `${entry?.gene ?? top?.gene} はがん関連遺伝子のシングルサイト解析の対象（60 遺伝子）です。検査区分を「${MODE_LABEL.cancer60}」にして入力し直してください`
                : undefined;
            return (
              <tr key={i} className="border-t align-top">
                <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-2 font-mono max-sm:text-xs sm:leading-6">
                  <div className="wrap-anywhere max-sm:min-w-28 sm:w-max sm:max-w-[min(26rem,40vw)]">{r.input}</div>
                </td>
                <td className="px-3 py-2 font-semibold">{entry?.gene ?? top?.gene ?? "—"}</td>
                <td className="px-3 py-2">
                  <div className={cn("font-mono", mode === "sanger" ? "text-xs break-all" : "text-base font-semibold")}>
                    {entry
                      ? mode === "sanger"
                        ? entry.text
                        : String(entry.pos).padStart(9, "0")
                      : point
                        ? <span className="text-muted-foreground">
                            {mode === "sanger" || point.chrom === "chrM" ? `${point.chrom}:${point.pos}` : String(point.pos).padStart(9, "0")}
                          </span>
                        : "—"}
                  </div>
                  {point?.span && <div className="font-mono text-xs text-muted-foreground">{spanText(point)}</div>}
                  {toCancer && <div className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">{toCancer}</div>}
                  {numberingNote(top) && (
                    <div className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">{numberingNote(top)}</div>
                  )}
                  {note && (
                    <div className={cn("mt-0.5 text-xs", skip || r.status === "error" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
                      {note}
                      <FaqLink text={note} />
                    </div>
                  )}
                  {maneWait && (
                    <div className="mt-1 space-y-1 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                      {maneChoiceNotes(maneWait).map((n) => (
                        <p key={n}>{n}</p>
                      ))}
                      <Button size="sm" variant="outline" className="mt-1 h-auto py-1 text-xs" onClick={() => onManeConfirm(i, true)}>
                        報告書の NM 番号は {accBase(maneWait.transcript)} です（この位置で記入する）
                      </Button>
                    </div>
                  )}
                  {entry?.mane && (
                    <button
                      type="button"
                      className="mt-0.5 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
                      onClick={() => onManeConfirm(i, false)}
                    >
                      NM 番号の確認を取り消す
                    </button>
                  )}
                  {!entry && point && pointNote(point) && (
                    <div className="mt-0.5 text-xs text-muted-foreground">{pointNote(point)}</div>
                  )}
                </td>
                <td className="px-3 py-2">
                  <span className={cn("rounded px-1.5 py-0.5 text-xs font-medium whitespace-nowrap", STATUS[statuses[i]].className)}>
                    {STATUS[statuses[i]].label}
                  </span>
                </td>
                <td className={cn("px-3 py-2 text-xs whitespace-nowrap", check.className)}>
                  {summaries[i] === "pending" && <Loader2 className="mr-1 inline size-3 animate-spin" />}
                  {check.label}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
