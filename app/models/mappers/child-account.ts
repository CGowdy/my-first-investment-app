import type {ChildAccountDto} from "@models/dto/child-account";
import type {ChildAccountRecord} from "@models/records/child-account";

/**
 * Maps a persisted child-account projection to the browser-facing DTO.
 * Keep mapping explicit even while field shapes match, so wire evolution stays localized
 * and password-bearing user rows cannot be confused with account responses.
 */
export function toChildAccountDto(record: ChildAccountRecord): ChildAccountDto {
    const dto: ChildAccountDto = {
        username: record.username,
        displayName: record.displayName,
        parentId: record.parentId,
        balance: record.balance,
        balanceLastUpdated: record.balanceLastUpdated,
        interest: record.interest,
        isChildAccount: true,
    };
    if (record._id !== undefined) dto._id = record._id;
    return dto;
}

export function toChildAccountDtoList(records: ChildAccountRecord[]): ChildAccountDto[] {
    return records.map(toChildAccountDto);
}
