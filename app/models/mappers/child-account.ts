import {childAccountDtoBrandKey, type ChildAccountDto} from "@models/dto/child-account";
import type {ChildAccountRecord} from "@models/records/child-account";

type ChildAccountFields = {
    _id?: string;
    username: string;
    displayName: string;
    parentId: string;
    balance: number;
    balanceLastUpdated: Date;
    interest: number;
};

/**
 * Builds a branded child-account DTO by copying only allowlisted fields.
 */
export function createChildAccountDto(fields: ChildAccountFields): ChildAccountDto {
    const dto: ChildAccountDto = {
        [childAccountDtoBrandKey]: "ChildAccountDto",
        username: fields.username,
        displayName: fields.displayName,
        parentId: fields.parentId,
        balance: fields.balance,
        balanceLastUpdated: fields.balanceLastUpdated,
        interest: fields.interest,
        isChildAccount: true,
    };
    if (fields._id !== undefined) dto._id = fields._id;
    return dto;
}

/**
 * Maps a persisted child-account projection to the browser-facing DTO.
 * Keep mapping explicit even while field shapes match, so wire evolution stays localized
 * and password-bearing user rows cannot be confused with account responses.
 */
export function toChildAccountDto(record: ChildAccountRecord): ChildAccountDto {
    return createChildAccountDto({
        _id: record._id,
        username: record.username,
        displayName: record.displayName,
        parentId: record.parentId,
        balance: record.balance,
        balanceLastUpdated: record.balanceLastUpdated,
        interest: record.interest,
    });
}

export function toChildAccountDtoList(records: ChildAccountRecord[]): ChildAccountDto[] {
    return records.map(toChildAccountDto);
}
