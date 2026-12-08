/**
 * Browser-facing guardian (adult) account payload after auth or session restore.
 * Never includes passwordHash or other credential material.
 */
export interface GuardianAccountDto {
    _id?: string;
    username: string;
    displayName: string;
    isChildAccount?: boolean;
}
