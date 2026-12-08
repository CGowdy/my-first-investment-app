import type {TransactionDto} from "@models/dto/transaction";
import type {TransactionRecord} from "@models/records/transaction";

/**
 * Maps a persisted ledger/proposal row to the browser-facing DTO.
 * Keep mapping explicit even while field shapes match, so wire evolution stays localized.
 * Optional fields are omitted when unset so pending proposals do not advertise empty balances.
 */
export function toTransactionDto(record: TransactionRecord): TransactionDto {
    const dto: TransactionDto = {
        amount: record.amount,
        date: record.date,
        childId: record.childId,
        reason: record.reason,
        approved: record.approved,
    };
    if (record._id !== undefined) dto._id = record._id;
    if (record.originalBalance !== undefined) dto.originalBalance = record.originalBalance;
    if (record.finalBalance !== undefined) dto.finalBalance = record.finalBalance;
    if (record.approvedAt !== undefined) dto.approvedAt = record.approvedAt;
    if (record.actorId !== undefined) dto.actorId = record.actorId;
    return dto;
}

export function toTransactionDtoList(records: TransactionRecord[]): TransactionDto[] {
    return records.map(toTransactionDto);
}
