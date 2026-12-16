// La identidad procede del ingreso de Pages. Nunca se acepta la firma del cliente.
export async function firmarIdentidad(headers, request, target, env) {
  for (const nombre of ["x-abril-ip", "x-abril-timestamp", "x-abril-signature"]) {
    headers.delete(nombre);
  }
  const url = new URL(target);
  if (!/^\/(cx\/publico\/|c\/)/.test(url.pathname)) return true;
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const clave = env.PUBLIC_PERIMETER_HMAC_KEY || "";
  if (!/^[0-9a-fA-F:.]{2,45}$/.test(ip) || clave.length < 32) return false;
  const fecha = String(Math.floor(Date.now() / 1000));
  const mensaje = [fecha, ip, request.method, url.pathname + url.search].join("\n");
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(mensaje)));
  const firma = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  headers.set("X-Abril-IP", ip);
  headers.set("X-Abril-Timestamp", fecha);
  headers.set("X-Abril-Signature", firma);
  return true;
}
