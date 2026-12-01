const models = {
  largeBindings: { base: "Phi-4-mini-instruct", name: "Phi-4 mini", revision: "c2ecf2bf3a81d201ccdbfb9019d67fb8f0dede52" },
  smallBindings: { base: "Phi-3.5-mini-instruct", name: "Phi-3.5 mini", revision: "206a7da25b5efbef7b50502993367fcb05183a1d" },
};
const libs = "https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/5b7251f3bdce957be2a7bf73a6f6c560d9874df4/web-llm-models/v0_2_87/base/";

export async function startLocalAI(onProgress) {
  if (!globalThis.isSecureContext || !navigator.gpu)
    throw new Error("Hardware WebGPU is unavailable. Open this page in an up-to-date Edge on the Surface. The native kit's CPU demos are an alternative.");
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  if (!adapter || adapter.info?.isFallbackAdapter || adapter.isFallbackAdapter ||
      /swiftshader|llvmpipe|basic render|software adapter/i.test(adapter.info?.description ?? ""))
    throw new Error("Edge did not offer a hardware graphics adapter. This edition cannot run a live GPU demo here.");
  if (!adapter.features.has("shader-f16"))
    throw new Error("The browser's graphics adapter does not support the 16-bit calculations this model requires.");
  // This WebLLM release requests 1 GiB bindings or falls back to 128 MiB. Phi-4's embedding needs 293 MiB.
  const spec = Math.min(adapter.limits.maxStorageBufferBindingSize, adapter.limits.maxBufferSize) >= 2 ** 30 ?
    models.largeBindings : models.smallBindings;
  const modelId = `${spec.base}-q4f16_1-MLC`;
  const model = `https://huggingface.co/mlc-ai/${modelId}/resolve/${spec.revision}/`;
  const modelLib = `${libs}${spec.base}-q4f16_1_cs1k-webgpu.wasm`;
  const { MLCEngine, prebuiltAppConfig } = await import("web-llm");
  const record = prebuiltAppConfig.model_list.find(item => item.model_id === modelId);
  if (!record) throw new Error(`The browser runtime does not include this ${spec.name} build.`);
  const engine = new MLCEngine({
    appConfig: { model_list: [{ ...record, model, model_lib: modelLib }], cacheBackend: "cache" },
    initProgressCallback: onProgress,
    logLevel: "WARN",
  });
  try {
    await engine.reload(modelId);
    onProgress({ text: `Checking that ${spec.name} can actually write on this graphics adapter...` });
    const probe = await engine.chat.completions.create({
      messages: [{ role: "user", content: "Reply with just the word BLUE and nothing else." }],
      max_tokens: 12, temperature: 0, stop: ["\n\n"],
    });
    const firstLine = (probe.choices[0]?.message?.content ?? "").trim().split(/\r?\n/, 1)[0].trim();
    if (!/^BLUE[.!]?$/i.test(firstLine))
      throw new Error("The downloaded model did not pass a short writing check on this graphics adapter. Live demos are not ready.");
    await engine.resetChat();
    return { engine, model: spec.name, adapter: adapter.info?.vendor || "hardware graphics adapter" };
  } catch (error) {
    await engine.unload();
    throw error;
  }
}

export function loadError(error) {
  const message = String(error?.message ?? error).replace(/(https?:\/\/[^\s?]+)\?[^\s]+/g, "$1");
  return message.length <= 450 ? message : message.slice(0, 447) + "...";
}

export function clean(text) {
  return text.replace(/\*\*|__|`/g, "").replace(/[\u2010\u2011\u2012\u2212]/g, "-")
    .replace(/[\u00a0\u2007\u2009\u200a\u202f]/g, " ").replace(/^[ \t]*#{1,6}[ \t]*/gm, "")
    .replace(/^([ \t]*)\*[ \t]+/gm, "$1- ").trim();
}

export function missingDetails(row, text, sample) {
  return [...row.sections, ...(sample ? row.facts : [])].filter(term =>
    !new RegExp("(?<![\\p{L}\\p{N}_])" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu").test(text));
}
