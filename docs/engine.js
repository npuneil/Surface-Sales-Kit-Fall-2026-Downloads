const modelId = "Phi-4-mini-instruct-q4f16_1-MLC";
const model = "https://huggingface.co/mlc-ai/Phi-4-mini-instruct-q4f16_1-MLC/resolve/c2ecf2bf3a81d201ccdbfb9019d67fb8f0dede52/";
const modelLib = "https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/5b7251f3bdce957be2a7bf73a6f6c560d9874df4/web-llm-models/v0_2_87/base/Phi-4-mini-instruct-q4f16_1_cs1k-webgpu.wasm";

export async function startLocalAI(onProgress) {
  if (!globalThis.isSecureContext || !navigator.gpu)
    throw new Error("Hardware WebGPU is unavailable. Open this page in an up-to-date Edge on the Surface. The native kit's CPU demos are an alternative.");
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  if (!adapter || adapter.info?.isFallbackAdapter || adapter.isFallbackAdapter ||
      /swiftshader|llvmpipe|basic render|software adapter/i.test(adapter.info?.description ?? ""))
    throw new Error("Edge did not offer a hardware graphics adapter. This edition cannot run a live GPU demo here.");
  if (!adapter.features.has("shader-f16"))
    throw new Error("The browser's graphics adapter does not support the 16-bit calculations this model requires.");
  const { MLCEngine, prebuiltAppConfig } = await import("web-llm");
  const record = prebuiltAppConfig.model_list.find(item => item.model_id === modelId);
  if (!record) throw new Error("The browser runtime does not include this Phi-4 mini build.");
  const engine = new MLCEngine({
    appConfig: { model_list: [{ ...record, model, model_lib: modelLib }], cacheBackend: "cache" },
    initProgressCallback: onProgress,
    logLevel: "WARN",
  });
  try {
    await engine.reload(modelId);
    return { engine, adapter: adapter.info?.vendor || "hardware graphics adapter" };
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
