import { clean, loadError, missingDetails, startLocalAI } from "./engine.js";

const byId = id => document.getElementById(id);
let rows = [], live, phase = "opening", stopped = false;
function status(id, text, error = false) {
  const el = byId(id);
  el.textContent = text;
  el.dataset.error = String(error);
}
function controls(next) {
  phase = next;
  const busy = phase === "loading" || phase === "running";
  byId("start").disabled = !rows.length || busy || !!live;
  byId("start").textContent = live ? "Local AI started" : phase === "loading" ? "Starting..." : "Start local AI";
  byId("scenario").disabled = byId("input").disabled = byId("sample").disabled = !rows.length || phase === "running";
  byId("run").disabled = !live || busy || !byId("input").value.trim();
  byId("stop").disabled = phase !== "running" || stopped;
  byId("progress").hidden = phase !== "loading";
}
function selected() { return rows.find(row => row.id === byId("scenario").value); }
function clearDraft() {
  byId("output").textContent = byId("metrics").textContent = "";
  status("run-status", "");
}
function useSample() {
  const row = selected();
  byId("description").textContent = row.description;
  byId("input-label").textContent = row.inputLabel + " (fictional)";
  byId("input").value = row.sample;
  clearDraft();
  controls(phase);
}
byId("scenario").addEventListener("change", useSample);
byId("sample").addEventListener("click", useSample);
byId("input").addEventListener("input", () => { clearDraft(); controls(phase); });

byId("start").addEventListener("click", async () => {
  controls("loading");
  byId("progress").removeAttribute("value");
  status("status", "Checking the graphics adapter...");
  try {
    live = await startLocalAI(report => {
      status("status", report.text);
      if (Number.isFinite(report.progress) && report.progress > 0) byId("progress").value = report.progress;
    });
    status("status", `Ready: ${live.model} on WebGPU (${live.adapter}). Choose a demo below.`);
    controls("ready");
  } catch (error) {
    const detail = loadError(error);
    const retry = /failed to fetch|networkerror|network error|connection/i.test(detail) ?
      " Stay online and select Start local AI to retry the download. Edge can reuse the files it already cached." : "";
    status("status", "Not ready: " + detail + retry, true);
    controls("idle");
  }
});
byId("stop").addEventListener("click", () => {
  if (phase !== "running") return;
  stopped = true;
  live.engine.interruptGenerate();
  byId("stop").disabled = true;
  status("run-status", "Stopping...");
});
byId("run").addEventListener("click", async () => {
  if (!live || phase !== "ready") return;
  const row = selected(), input = byId("input").value.trim();
  if (!input) return;
  stopped = false;
  clearDraft();
  controls("running");
  status("run-status", "Writing on this device...");
  const start = performance.now();
  let first = null, text = "", usage, finish;
  try {
    await live.engine.resetChat();
    const layout = row.system.slice(row.system.indexOf("\n") + 1);
    const heading = layout.split(":", 1)[0] + ":";
    const prompt = `Source notes:\n${input}\n\nWrite the requested ${row.title} using only these notes. ` +
      `Begin your answer with "${heading}" and fill in every section below, including the first. ` +
      `Keep names, owners, numbers and dates exactly as given. Use the actual facts in place of parentheses.\n\n${layout}`;
    const stream = await live.engine.chat.completions.create({
      messages: [{ role: "system", content: row.system }, { role: "user", content: prompt }],
      stream: true, stream_options: { include_usage: true }, max_tokens: row.maxTokens, temperature: 0,
    });
    for await (const chunk of stream) {
      const choice = chunk.choices?.[0], delta = choice?.delta?.content;
      if (delta) { first ??= performance.now(); text += delta; byId("output").textContent = text; }
      if (choice?.finish_reason) finish = choice.finish_reason;
      if (chunk.usage) usage = chunk.usage;
    }
    if (stopped) { status("run-status", "Stopped. This is a partial draft."); return; }
    text = clean(text);
    if (!text || first === null) throw new Error("The runtime returned no draft.");
    if (text.includes("<|")) throw new Error("The model returned control markers instead of a finished draft.");
    const missing = missingDetails(row, text, input === row.sample.trim());
    if (row.footer && !text.toLowerCase().includes(row.footer.toLowerCase())) text += "\n\n" + row.footer;
    byId("output").textContent = text;
    const seconds = ms => (ms / 1000).toFixed(1) + " s";
    const count = usage?.completion_tokens;
    byId("metrics").textContent = `${live.model} | WebGPU (${live.adapter}) | First words: ${seconds(first - start)} | Total: ${seconds(performance.now() - start)}` +
      (Number.isInteger(count) ? ` | ${count} output tokens` : "");
    if (missing.length) status("run-status", "Review needed. Draft missed: " + missing.join(", ") + ".", true);
    else if (finish === "length") status("run-status", "Review needed. The draft reached its length limit.", true);
    else status("run-status", "Draft complete. Review against the notes before using it.");
  } catch (error) {
    status("run-status", "Draft failed: " + loadError(error), true);
    if (/device.{0,12}lost|already been disposed|model not loaded/i.test(`${error?.name} ${error?.message}`)) {
      live = undefined;
      status("status", "Edge released the graphics model. Close other GPU-heavy apps, then select Start local AI to load it again.", true);
    }
  } finally { controls(live ? "ready" : "idle"); }
});

try {
  const response = await fetch("./scenarios.json");
  if (!response.ok) throw new Error("Scenario download returned HTTP " + response.status);
  rows = await response.json();
  if (!Array.isArray(rows) || rows.length !== 9) throw new Error("The demo catalog is incomplete.");
  for (const row of rows) byId("scenario").add(new Option(row.group + " - " + row.title, row.id));
  useSample();
  status("status", "Not started. No model is downloaded until you select Start local AI.");
  controls("idle");
} catch (error) {
  rows = [];
  status("status", "Could not open the kit: " + loadError(error), true);
  controls("error");
}
