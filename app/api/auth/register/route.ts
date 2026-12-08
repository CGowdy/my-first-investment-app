import {parseGuardianRegistration} from "../../../domain/guardian-registration";
import {registerGuardian} from "../../../server/auth/register-guardian";
import {apiErrorResponse} from "../../../server/http/api-response";
import {readJsonBody} from "../../../server/http/read-json";

export const POST = async (req: Request) => {
    try {
        const body = await readJsonBody(req);
        const registration = parseGuardianRegistration(body);
        if (!registration) {
            return apiErrorResponse(
                400,
                "INVALID_REGISTRATION",
                "Enter a username, display name, and non-empty password",
            );
        }

        const result = await registerGuardian(registration);
        if (!result.ok) {
            return apiErrorResponse(409, "USERNAME_TAKEN", "Username is already in use");
        }
        return Response.json(result.account, {status: 201});
    } catch {
        console.error("Guardian registration failed");
        return apiErrorResponse(500, "REGISTRATION_FAILED", "Unable to create account");
    }
};
