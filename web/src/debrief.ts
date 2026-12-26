import { TOWERS, ENEMIES } from "./game/content";
import type { Simulation } from "./game/simulation";

function paragraph(text: string) {
  const p = document.createElement("p");
  p.textContent = text;
  return p;
}

export function debrief(game: Simulation, panel: HTMLElement) {
  const { ledger, breaches, arrivals } = game.analysis();
  const ranking = game.tacticalReport().filter(r => r.effectiveDamage > 0)
    .sort((a, b) => b.effectiveDamage - a.effectiveDamage);
  const total = ranking.reduce((sum, row) => sum + row.effectiveDamage, 0);
  const most = Math.max(...arrivals);
  const lanes = arrivals.flatMap((value, i) => value === most ? [i + 1] : []);
  const lead = ranking[0];
  const best = lead ? "Top damage · " + TOWERS[lead.kind].name : "No defender damage";
  panel.replaceChildren(paragraph(best));
  for (const row of ranking) {
    const bar = document.createElement("meter");
    bar.max = total;
    bar.value = row.effectiveDamage;
    bar.setAttribute("aria-label", TOWERS[row.kind].name + " share of defender damage");
    const line = paragraph(TOWERS[row.kind].name + " · " + Math.round(row.effectiveDamage / total * 100) +
      "% · " + (row.effectiveDamage / row.spent).toFixed(2) + " damage/credit");
    line.append(bar);
    panel.append(line);
  }
  panel.append(paragraph("Most arrivals · L" + lanes.join(", L") + " (" + most + " per lane)"));
  for (const event of breaches)
    panel.append(paragraph(Math.floor(event.elapsed) + "s · L" + (event.row + 1) + " · " +
      ENEMIES[event.kind].name + " broke through · −1 shield"));
  const unarmored = breaches.find(e => e.kind === "tank" && !e.piercing);
  const first = breaches[0];
  const advice = unarmored
    ? "No plating counter survived in lane " + (unarmored.row + 1) + " at breach. Protect Augie behind a barrier."
    : first ? "Reinforce lane " + (first.row + 1) + " before " + Math.floor(first.elapsed) + "s. Try a barrier ahead of your guns."
    : best + " · All shields held.";
  panel.append(paragraph(advice), paragraph("Cumulative credits · income incl. salvage / spending"));
  const chart = document.createElement("div");
  chart.className = "balance-chart";
  const peak = Math.max(1, ...ledger.flatMap(p => [p.income, p.spent]));
  for (const point of ledger) {
    const pair = document.createElement("div");
    const label = point.elapsed + "s · +" + point.income + " / −" + point.spent;
    pair.setAttribute("aria-label", label);
    pair.setAttribute("role", "img");
    pair.title = label;
    for (const value of [point.income, point.spent]) {
      const bar = document.createElement("i");
      bar.style.height = value / peak * 100 + "%";
      pair.append(bar);
    }
    chart.append(pair);
  }
  const last = ledger[ledger.length - 1];
  panel.append(chart, paragraph("0–" + last.elapsed + "s · +" + last.income + " earned / −" + last.spent + " spent"));
  return advice;
}
