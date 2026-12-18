const transient = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EPIPE",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EAI_AGAIN",
  "ENOTFOUND",
  "57P01",
  "57P02",
  "57P03",
  "53300",
  "08000",
  "08001",
  "08003",
  "08006",
  "08007",
]);
export function connectionError(err) {
  return (
    transient.has(err?.code) ||
    /^(Connection terminated|Connection ended|timeout exceeded when trying to connect|Client has encountered a connection error)/i.test(
      err?.message,
    )
  );
}
export function logFailure(label, err) {
  console.error(label, transient.has(err?.code) ? err.code : "PG_ERROR");
}
export async function retryConnection(operation) {
  try {
    return await operation();
  } catch (err) {
    if (!connectionError(err)) throw err;
    return operation();
  }
}
export const unavailable = "Baza chwilowo niedostępna, spróbuj za chwilę";
