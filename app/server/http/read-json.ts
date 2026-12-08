/**
 * Read a JSON request body without throwing. Invalid or empty bodies become null
 * so route handlers can map them to the shared validation error response.
 */
export async function readJsonBody(request: Request): Promise<unknown | null> {
    try {
        return await request.json();
    } catch {
        return null;
    }
}
