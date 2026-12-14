export async function http(path, options = {}) {
  const { method = 'GET', body, headers = {}, ...rest } = options;
  const isForm = body instanceof FormData;

  const res = await fetch(path, {
    method,
    credentials: 'include',
    ...rest,
    headers: isForm
      ? headers
      : { 'Content-Type': 'application/json', ...headers },
    body: isForm
      ? body
      : body !== undefined
        ? JSON.stringify(body)
        : undefined,
  });

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    return {
      success: false,
      message: payload.message ?? `Greška ${res.status}`,
      errors: payload.errors,
      status: res.status,
    };
  }

  return { success: true, ...payload };
}
